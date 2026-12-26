type KeyInput = Pick<KeyboardEvent, 'key' | 'ctrlKey' | 'metaKey' | 'shiftKey' | 'altKey' | 'target'>;

/**
 * キー操作が取り消し・やり直しのどちらに当たるかを返す。
 * 取り消しは Ctrl/Cmd+Z、やり直しは Ctrl/Cmd+Shift+Z または Ctrl+Y。
 */
export function getHistoryShortcut(event: KeyInput): 'undo' | 'redo' | null {
  if (event.altKey || !(event.ctrlKey || event.metaKey) || isTextInput(event.target)) return null;
  const key = event.key.toLowerCase();
  if (key === 'z') return event.shiftKey ? 'redo' : 'undo';
  // Cmd+Y は macOS のブラウザが履歴の表示に使う
  if (key === 'y' && event.ctrlKey && !event.metaKey && !event.shiftKey) return 'redo';
  return null;
}

/** 文字入力欄では、入力内容を取り消すブラウザ標準の動作を優先する */
function isTextInput(target: EventTarget | null): boolean {
  if (target instanceof HTMLInputElement) return !['range', 'checkbox', 'file'].includes(target.type);
  return target instanceof HTMLTextAreaElement;
}
