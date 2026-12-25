/** 画像データを表示するための URL を作る。不要になったら URL.revokeObjectURL で解放する */
export function createImageUrl(data: Uint8Array): string {
  // wasm-bindgen の型定義は ArrayBuffer に限定されないが、結果は常に通常の ArrayBuffer へコピーされている
  return URL.createObjectURL(new Blob([data as Uint8Array<ArrayBuffer>]));
}
