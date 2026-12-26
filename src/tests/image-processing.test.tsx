/**
 * Image Processing Integration Tests
 * 
 * These tests ensure that image processing functionality works correctly
 * and that the processing indicator displays properly during operations.
 */

import { describe, it, expect, beforeEach, vi } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import App from '../App';

// Mock WASM module
vi.mock('../pkg/image_app.js', () => ({
  default: vi.fn().mockResolvedValue(undefined),
  adjust_brightness: vi.fn((data: Uint8Array, value: number) => {
    // Simulate processing time
    return new Promise(resolve => {
      setTimeout(() => {
        resolve(new Uint8Array([...data].map(byte => Math.min(255, Math.max(0, byte + value)))));
      }, 100);
    });
  }),
  adjust_contrast: vi.fn((data: Uint8Array, value: number) => {
    return new Promise(resolve => {
      setTimeout(() => {
        resolve(new Uint8Array([...data].map(byte => Math.min(255, Math.max(0, byte * (1 + value))))));
      }, 100);
    });
  }),
  adjust_saturation: vi.fn((data: Uint8Array) => {
    return new Promise(resolve => {
      setTimeout(() => {
        resolve(new Uint8Array(data));
      }, 100);
    });
  }),
  rotate: vi.fn((data: Uint8Array) => {
    return new Promise(resolve => {
      setTimeout(() => {
        resolve(new Uint8Array(data));
      }, 50);
    });
  })
}));

// Mock Web Worker
class MockWorker {
  onmessage: ((event: MessageEvent) => void) | null = null;
  onerror: ((event: ErrorEvent) => void) | null = null;
  
  constructor() {
    // Simulate worker initialization
    setTimeout(() => {
      this.onmessage?.({ data: { type: 'WORKER_READY' } } as MessageEvent);
      setTimeout(() => {
        this.onmessage?.({ data: { type: 'WASM_INITIALIZED', success: true } } as MessageEvent);
      }, 50);
    }, 10);
  }
  
  postMessage(message: { type: string; data: { taskId: string } }) {
    if (message.type === 'CALCULATE_HISTOGRAM') {
      const histogram = new Uint32Array(768).fill(1);
      setTimeout(() => {
        this.onmessage?.({ data: { type: 'HISTOGRAM_COMPLETE', taskId: message.data.taskId, histogram } } as MessageEvent);
      }, 10);
    }
    // Simulate processing
    if (message.type === 'PROCESS_IMAGE') {
      setTimeout(() => {
        this.onmessage?.({
          data: {
            type: 'PROCESSING_PROGRESS',
            taskId: message.data.taskId,
            progress: 50,
            message: 'Processing...'
          }
        } as MessageEvent);
      }, 50);
      
      setTimeout(() => {
        this.onmessage?.({
          data: {
            type: 'PROCESSING_COMPLETE',
            taskId: message.data.taskId,
            result: new Uint8Array(100)
          }
        } as MessageEvent);
      }, 200);
    }
  }
  
  terminate() {}
}

globalThis.Worker = MockWorker as unknown as typeof Worker;

// Mock URL.createObjectURL
globalThis.URL.createObjectURL = vi.fn(() => 'mock-blob-url');
globalThis.URL.revokeObjectURL = vi.fn();

// Mock Canvas API
const mockCanvas = {
  toDataURL: vi.fn(() => 'data:image/png;base64,mock-data'),
  toBlob: vi.fn((callback) => {
    callback(new Blob(['mock'], { type: 'image/png' }));
  })
};

globalThis.HTMLCanvasElement.prototype.toDataURL = mockCanvas.toDataURL;
globalThis.HTMLCanvasElement.prototype.toBlob = mockCanvas.toBlob;

globalThis.HTMLCanvasElement.prototype.getContext = vi.fn(() => null);

// Mock FileReader
class MockFileReader {
  onload: ((event: ProgressEvent<FileReader>) => void) | null = null;
  onerror: (() => void) | null = null;
  result: ArrayBuffer | null = null;
  
  readAsArrayBuffer() {
    setTimeout(() => {
      this.result = new ArrayBuffer(100);
      const event = {
        target: { result: this.result }
      } as ProgressEvent<FileReader>;
      this.onload?.(event);
    }, 10);
  }
}

globalThis.FileReader = MockFileReader as unknown as typeof FileReader;

// 「画像調整」パネルのスライダーをラベルで取得する
const getAdjustmentSlider = (label: RegExp) => {
  const slider = screen
    .getByText(label)
    .closest('.adjustment-item')
    ?.querySelector<HTMLInputElement>('input[type="range"]');
  if (!slider) throw new Error(`slider not found: ${label}`);
  return slider;
};

describe('Image Processing Integration Tests', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('should process image when brightness slider is changed', async () => {
    render(<App />);
    
    // Wait for WASM to initialize
    await waitFor(() => {
      expect(screen.queryByText(/Worker Ready/)).toBeInTheDocument();
    });
    
    // Upload a test image
    const file = new File([new ArrayBuffer(100)], 'test.png', { type: 'image/png' });
    const input = screen.getByLabelText(/ファイルを開く/);
    
    fireEvent.change(input, { target: { files: [file] } });
    
    // Wait for image to load
    await waitFor(() => {
      expect(screen.queryByText(/画像を選択してください/)).not.toBeInTheDocument();
    });
    
    // Find brightness slider
    const brightnessSlider = getAdjustmentSlider(/Brightness/);
    
    // Change brightness value
    fireEvent.change(brightnessSlider, { target: { value: '50' } });
    
    // Should trigger processing
    await waitFor(() => {
      expect(screen.queryAllByText(/処理中|Processing|Worker処理/).length).toBeGreaterThan(0);
    }, { timeout: 1000 });
    
    // Processing should complete
    await waitFor(() => {
      expect(screen.queryAllByText(/処理中|Processing|Worker処理/)).toHaveLength(0);
    }, { timeout: 3000 });
  });

  it('should show processing indicator during worker processing', async () => {
    render(<App />);
    
    // Wait for worker to be ready
    await waitFor(() => {
      expect(screen.queryByText(/Worker Ready/)).toBeInTheDocument();
    });
    
    // Upload image
    const file = new File([new ArrayBuffer(100)], 'test.png', { type: 'image/png' });
    const input = screen.getByLabelText(/ファイルを開く/);
    fireEvent.change(input, { target: { files: [file] } });
    
    await waitFor(() => {
      expect(screen.queryByText(/画像を選択してください/)).not.toBeInTheDocument();
    });
    
    // Trigger processing by changing a parameter
    const contrastSlider = getAdjustmentSlider(/Contrast/);
    fireEvent.change(contrastSlider, { target: { value: '1' } });
    
    // Should show processing indicator
    await waitFor(() => {
      const processingElements = screen.queryAllByText(/処理中|Processing|Worker処理/);
      expect(processingElements.length).toBeGreaterThan(0);
    }, { timeout: 1000 });
    
    // Processing should eventually complete
    await waitFor(() => {
      const processingElements = screen.queryAllByText(/処理中|Processing|Worker処理/);
      expect(processingElements.length).toBe(0);
    }, { timeout: 5000 });
  });

  it('should handle rapid parameter changes without breaking', async () => {
    render(<App />);
    
    await waitFor(() => {
      expect(screen.queryByText(/Worker Ready/)).toBeInTheDocument();
    });
    
    // Upload image
    const file = new File([new ArrayBuffer(100)], 'test.png', { type: 'image/png' });
    const input = screen.getByLabelText(/ファイルを開く/);
    fireEvent.change(input, { target: { files: [file] } });
    
    await waitFor(() => {
      expect(screen.queryByText(/画像を選択してください/)).not.toBeInTheDocument();
    });
    
    // Rapidly change multiple parameters
    fireEvent.change(getAdjustmentSlider(/Brightness/), { target: { value: '25' } });
    fireEvent.change(getAdjustmentSlider(/Contrast/), { target: { value: '10' } });
    fireEvent.change(getAdjustmentSlider(/Brightness/), { target: { value: '50' } });
    fireEvent.change(getAdjustmentSlider(/Contrast/), { target: { value: '20' } });
    
    // The last values win
    expect(getAdjustmentSlider(/Brightness/)).toHaveValue('50');
    expect(getAdjustmentSlider(/Contrast/)).toHaveValue('20');
    
    // Processing should start
    await waitFor(() => {
      expect(screen.queryAllByText(/処理中|Processing|Worker処理/).length).toBeGreaterThan(0);
    }, { timeout: 2000 });
    
    // Eventually processing should complete
    await waitFor(() => {
      const processingElements = screen.queryAllByText(/処理中|Processing|Worker処理/);
      expect(processingElements.length).toBe(0);
    }, { timeout: 10000 });
  });

  it('should undo and redo slider changes', async () => {
    render(<App />);
    await screen.findByText(/Worker Ready/);
    const file = new File([new ArrayBuffer(100)], 'test.png', { type: 'image/png' });
    fireEvent.change(screen.getByLabelText(/ファイルを開く/), { target: { files: [file] } });
    const undoButton = await screen.findByText(/元に戻す/);
    const redoButton = screen.getByText(/やり直し/);
    const settle = () => new Promise(resolve => setTimeout(resolve, 700));
    await settle();
    expect(undoButton).toBeDisabled();

    // 続けて動かした分は1回の操作としてまとまる
    fireEvent.change(getAdjustmentSlider(/Brightness/), { target: { value: '10' } });
    fireEvent.change(getAdjustmentSlider(/Brightness/), { target: { value: '40' } });
    await settle();
    // 記録される前でも取り消せる
    fireEvent.change(getAdjustmentSlider(/Contrast/), { target: { value: '15' } });

    fireEvent.click(undoButton);
    expect(getAdjustmentSlider(/Contrast/)).toHaveValue('0');
    expect(getAdjustmentSlider(/Brightness/)).toHaveValue('40');
    fireEvent.click(undoButton);
    expect(getAdjustmentSlider(/Brightness/)).toHaveValue('0');
    expect(undoButton).toBeDisabled();

    fireEvent.click(redoButton);
    fireEvent.click(redoButton);
    expect(getAdjustmentSlider(/Brightness/)).toHaveValue('40');
    expect(getAdjustmentSlider(/Contrast/)).toHaveValue('15');
    expect(redoButton).toBeDisabled();

    // キーボードでも操作できる
    fireEvent.keyDown(document.body, { key: 'z', ctrlKey: true });
    expect(getAdjustmentSlider(/Contrast/)).toHaveValue('0');
    fireEvent.keyDown(document.body, { key: 'Z', metaKey: true, shiftKey: true });
    expect(getAdjustmentSlider(/Contrast/)).toHaveValue('15');

    // ダイアログを開いている間は、背後の画像を変えない
    fireEvent.click(screen.getByText(/💾 保存/));
    fireEvent.keyDown(document.body, { key: 'z', ctrlKey: true });
    expect(getAdjustmentSlider(/Contrast/)).toHaveValue('15');
  });

  it('should draw the histogram of the opened image', async () => {
    const context = { clearRect: vi.fn(), fillRect: vi.fn() };
    const getContext = vi.spyOn(HTMLCanvasElement.prototype, 'getContext')
      .mockReturnValue(context as unknown as null);
    render(<App />);
    await screen.findByText(/Worker Ready/);
    expect(context.fillRect).not.toHaveBeenCalled();

    const file = new File([new ArrayBuffer(100)], 'test.png', { type: 'image/png' });
    fireEvent.change(screen.getByLabelText(/ファイルを開く/), { target: { files: [file] } });
    await waitFor(() => expect(context.fillRect).toHaveBeenCalledTimes(768));
    getContext.mockRestore();
  });

  it('should show worker status correctly', async () => {
    render(<App />);
    
    // Main UI (and the worker status) appears once the main-thread WASM is ready
    expect(await screen.findByText(/Worker Starting/)).toBeInTheDocument();
    
    // Should progress to WASM loading
    await waitFor(() => {
      expect(screen.queryByText(/WASM Loading/)).toBeInTheDocument();
    }, { timeout: 500 });
    
    // Finally should show ready
    await waitFor(() => {
      expect(screen.queryByText(/Worker Ready/)).toBeInTheDocument();
    }, { timeout: 1000 });
  });
});