import { describe, it, expect } from 'vitest';
import { getHistoryShortcut } from '../utils/shortcuts';

const press = (init: KeyboardEventInit, target: EventTarget | null = document.body) => {
  const { key = '', ctrlKey = false, metaKey = false, shiftKey = false, altKey = false } = init;
  return getHistoryShortcut({ key, ctrlKey, metaKey, shiftKey, altKey, target });
};

const input = (type: string) => Object.assign(document.createElement('input'), { type });

describe('getHistoryShortcut', () => {
  it('recognizes undo and redo keys', () => {
    expect(press({ key: 'z', ctrlKey: true })).toBe('undo');
    expect(press({ key: 'z', metaKey: true })).toBe('undo');
    expect(press({ key: 'Z', ctrlKey: true, shiftKey: true })).toBe('redo');
    expect(press({ key: 'Z', metaKey: true, shiftKey: true })).toBe('redo');
    expect(press({ key: 'y', ctrlKey: true })).toBe('redo');
  });

  it('ignores other keys', () => {
    expect(press({ key: 'z' })).toBeNull();
    expect(press({ key: 'y', metaKey: true })).toBeNull();
    expect(press({ key: 'z', ctrlKey: true, altKey: true })).toBeNull();
  });

  it('leaves text fields to the browser but works on sliders', () => {
    expect(press({ key: 'z', ctrlKey: true }, input('text'))).toBeNull();
    expect(press({ key: 'z', ctrlKey: true }, input('number'))).toBeNull();
    expect(press({ key: 'z', ctrlKey: true }, input('range'))).toBe('undo');
  });
});
