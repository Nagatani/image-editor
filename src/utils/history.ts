/** 取り消し・やり直しの対象になる状態のキー */
const SNAPSHOT_KEYS = [
  'originalImage',
  'params',
  'blurParams',
  'sharpenParams',
  'vignetteParams',
  'noiseReductionParams',
  'highlightShadowParams',
  'curveParams',
  'levelsParams',
] as const;

type SnapshotKey = (typeof SNAPSHOT_KEYS)[number];
type Snapshotable = Record<SnapshotKey, object | null>;

/** 履歴の1件。画像本体は参照で共有するため、調整値だけの変更ならメモリをほとんど使わない */
export type Snapshot<S extends Snapshotable> = Pick<S, SnapshotKey>;

type WithHistory<S extends Snapshotable> = S & {
  history: Snapshot<S>[];
  historyIndex: number;
};

// メモリを使いすぎないための上限
const MAX_HISTORY = 20;

function takeSnapshot<S extends Snapshotable>(state: S): Snapshot<S> {
  return Object.fromEntries(SNAPSHOT_KEYS.map(key => [key, state[key]])) as Snapshot<S>;
}

function shallowEqual(a: object | null, b: object | null): boolean {
  if (a === b) return true;
  if (!a || !b) return false;
  const keys = Object.keys(a) as (keyof typeof a)[];
  return keys.length === Object.keys(b).length && keys.every(key => a[key] === b[key]);
}

/** 現在の状態が、履歴の現在位置に記録済みの内容と異なるか */
export function hasUnsavedChanges<S extends Snapshotable>(state: WithHistory<S>): boolean {
  if (!state.originalImage) return false;
  const current = state.history[state.historyIndex];
  return !current || SNAPSHOT_KEYS.some(key => !shallowEqual(state[key], current[key]));
}

/** 現在の状態を履歴に追加する。変化がなければ何もしない */
export function saveSnapshot<S extends Snapshotable>(state: WithHistory<S>): WithHistory<S> {
  if (!hasUnsavedChanges(state)) return state;
  const history = [...state.history.slice(0, state.historyIndex + 1), takeSnapshot<S>(state)].slice(-MAX_HISTORY);
  return { ...state, history, historyIndex: history.length - 1 };
}

export function canUndo<S extends Snapshotable>(state: WithHistory<S>): boolean {
  return state.historyIndex > 0 || (state.historyIndex === 0 && hasUnsavedChanges(state));
}

export function canRedo<S extends Snapshotable>(state: WithHistory<S>): boolean {
  return state.historyIndex < state.history.length - 1 && !hasUnsavedChanges(state);
}

export function undo<S extends Snapshotable>(state: WithHistory<S>): WithHistory<S> {
  if (!canUndo(state)) return state;
  // 記録前の変更があれば先に記録し、やり直しで戻れるようにする
  const saved = saveSnapshot(state);
  const historyIndex = saved.historyIndex - 1;
  return { ...saved, ...saved.history[historyIndex], historyIndex };
}

export function redo<S extends Snapshotable>(state: WithHistory<S>): WithHistory<S> {
  if (!canRedo(state)) return state;
  const historyIndex = state.historyIndex + 1;
  return { ...state, ...state.history[historyIndex], historyIndex };
}
