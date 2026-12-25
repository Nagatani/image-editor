import { describe, it, expect } from 'vitest';
import { canRedo, canUndo, hasUnsavedChanges, redo, saveSnapshot, undo, type Snapshot } from '../utils/history';

type TestState = Record<Exclude<keyof Snapshot<Base>, 'originalImage' | 'params'>, object> & {
  originalImage: { id: string } | null;
  params: { brightness: number };
  history: Snapshot<Base>[];
  historyIndex: number;
};
type Base = Record<
  'originalImage' | 'params' | 'blurParams' | 'sharpenParams' | 'vignetteParams' |
  'noiseReductionParams' | 'highlightShadowParams' | 'curveParams' | 'levelsParams',
  object | null
>;

const loaded = (): TestState => saveSnapshot({
  originalImage: { id: 'a' },
  params: { brightness: 0 },
  blurParams: {}, sharpenParams: {}, vignetteParams: {}, noiseReductionParams: {},
  highlightShadowParams: {}, curveParams: {}, levelsParams: {},
  history: [],
  historyIndex: -1,
} as TestState) as TestState;
const brighten = (state: TestState, brightness: number): TestState => ({ ...state, params: { brightness } });
const step = (fn: typeof undo, state: TestState) => fn(state) as TestState;

describe('history', () => {
  it('does not record the same state twice', () => {
    const state = loaded();
    expect(saveSnapshot(state)).toBe(state);
    // 値が同じなら、オブジェクトが別でも変更とみなさない
    expect(hasUnsavedChanges(brighten(state, 0))).toBe(false);
  });

  it('undoes and redoes recorded changes', () => {
    let state = saveSnapshot(brighten(loaded(), 10)) as TestState;
    state = saveSnapshot(brighten(state, 20)) as TestState;

    state = step(undo, state);
    expect(state.params.brightness).toBe(10);
    state = step(undo, state);
    expect(state.params.brightness).toBe(0);
    expect(canUndo(state)).toBe(false);

    state = step(redo, step(redo, state));
    expect(state.params.brightness).toBe(20);
    expect(canRedo(state)).toBe(false);
  });

  it('keeps a change that was not recorded yet when undoing', () => {
    const state = brighten(loaded(), 30);
    expect(canUndo(state)).toBe(true);
    const undone = step(undo, state);
    expect(undone.params.brightness).toBe(0);
    expect(step(redo, undone).params.brightness).toBe(30);
  });

  it('discards the redo branch after a new change', () => {
    const undone = step(undo, saveSnapshot(brighten(loaded(), 10)) as TestState);
    const changed = brighten(undone, 5);
    expect(canRedo(changed)).toBe(false);
    expect(saveSnapshot(changed).history).toHaveLength(2);
  });

  it('keeps at most 20 entries', () => {
    let state = loaded();
    for (let i = 1; i <= 30; i++) state = saveSnapshot(brighten(state, i)) as TestState;
    expect(state.history).toHaveLength(20);
    expect(state.historyIndex).toBe(19);
  });
});
