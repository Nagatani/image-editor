import * as wasm from '../pkg/image_app.js';

/**
 * 編集処理(Rust)が扱えるのは PNG と JPEG のみのため、それ以外の形式を PNG に変換する。
 * TIFF は多くのブラウザが表示できないので Rust で、残りはブラウザのデコーダーで変換する。
 */
export async function toEditableImage(file: File, data: Uint8Array): Promise<Uint8Array> {
  switch (file.type) {
    case 'image/png':
    case 'image/jpeg':
    case 'image/jpg':
      return data;
    case 'image/tiff':
      return wasm.tiff_to_png(data);
    default:
      return decodeWithBrowser(file);
  }
}

async function decodeWithBrowser(file: File): Promise<Uint8Array> {
  const bitmap = await createImageBitmap(file);
  try {
    const canvas = document.createElement('canvas');
    canvas.width = bitmap.width;
    canvas.height = bitmap.height;
    const context = canvas.getContext('2d');
    if (!context) throw new Error('Canvas 2D context is not available');
    context.drawImage(bitmap, 0, 0);

    const blob = await new Promise<Blob | null>(resolve => canvas.toBlob(resolve, 'image/png'));
    if (!blob) throw new Error('Failed to encode the image as PNG');
    return new Uint8Array(await blob.arrayBuffer());
  } finally {
    bitmap.close();
  }
}
