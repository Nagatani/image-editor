import { describe, it, expect, vi, afterEach } from 'vitest';
import { toEditableImage } from '../utils/toEditableImage';
import { tiff_to_png } from '../pkg/image_app.js';

vi.mock('../pkg/image_app.js', () => ({
  tiff_to_png: vi.fn(() => new Uint8Array([1, 2, 3])),
}));

const data = new Uint8Array([9, 9]);
const fileOf = (type: string) => new File([data], 'image', { type });

describe('toEditableImage', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it.each(['image/png', 'image/jpeg'])('returns %s data unchanged', async (type) => {
    expect(await toEditableImage(fileOf(type), data)).toBe(data);
  });

  it('converts TIFF with WASM', async () => {
    expect(await toEditableImage(fileOf('image/tiff'), data)).toEqual(new Uint8Array([1, 2, 3]));
    expect(tiff_to_png).toHaveBeenCalledWith(data);
  });

  it.each(['image/webp', 'image/avif', 'image/bmp'])('converts %s to PNG with the browser', async (type) => {
    const bitmap = { width: 4, height: 3, close: vi.fn() };
    vi.stubGlobal('createImageBitmap', vi.fn().mockResolvedValue(bitmap));
    const drawImage = vi.fn();
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext')
      .mockReturnValue({ drawImage } as unknown as null);
    const toBlob = vi.spyOn(HTMLCanvasElement.prototype, 'toBlob')
      .mockImplementation(callback => callback({
        arrayBuffer: async () => new Uint8Array([7]).buffer,
      } as Blob));

    expect(await toEditableImage(fileOf(type), data)).toEqual(new Uint8Array([7]));
    expect(drawImage).toHaveBeenCalledWith(bitmap, 0, 0);
    expect(toBlob).toHaveBeenCalledWith(expect.any(Function), 'image/png');
    expect(bitmap.close).toHaveBeenCalled();
  });

  it('rejects when the browser cannot decode the file', async () => {
    vi.stubGlobal('createImageBitmap', vi.fn().mockRejectedValue(new Error('decode failed')));
    await expect(toEditableImage(fileOf('image/avif'), data)).rejects.toThrow('decode failed');
  });
});
