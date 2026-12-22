import { type KeyboardEvent, useCallback, useEffect, useRef } from 'react';

/** Marks an input as a cell. Row 0 is the header; the row after the last item holds the tax. */
export const cellProps = (row: number, col: number) => ({ 'data-cell': `${row},${col}` });

const STEPS: Record<string, readonly [row: number, col: number]> = {
  Enter: [1, 0],
  ArrowDown: [1, 0],
  ArrowUp: [-1, 0],
  ArrowRight: [0, 1],
  ArrowLeft: [0, -1],
};

/** Left and right leave a cell only from the edge of its text, so arrows still work for editing. */
function caretAtEdge(input: HTMLInputElement, step: number): boolean {
  const { selectionStart, selectionEnd, value } = input;
  return step > 0 ? selectionEnd === value.length : selectionStart === 0;
}

/**
 * Spreadsheet-style movement between cells with Enter and the arrow keys.
 * Pressing Enter on the last item calls `addItem` and moves to the new row.
 */
export function useCellNavigation(itemCount: number, addItem: () => void) {
  const container = useRef<HTMLDivElement>(null);
  const pending = useRef<string | null>(null);

  const focusCell = useCallback((row: number, col: number): boolean => {
    const input = container.current?.querySelector<HTMLInputElement>(`[data-cell="${row},${col}"]`);
    input?.focus();
    input?.select();
    return Boolean(input);
  }, []);

  // Focus a new row once it exists.
  // biome-ignore lint/correctness/useExhaustiveDependencies: runs when a row is added
  useEffect(() => {
    if (!pending.current) return;
    const [row, col] = pending.current.split(',').map(Number);
    pending.current = null;
    focusCell(row, col);
  }, [itemCount, focusCell]);

  const addItemAndFocus = (col = 0) => {
    pending.current = `${itemCount + 1},${col}`;
    addItem();
  };

  const onKeyDown = (event: KeyboardEvent<HTMLElement>) => {
    const input = event.target as HTMLInputElement;
    const step = STEPS[event.key];
    if (!step || !input.dataset.cell) return;
    // While composing Korean and similar scripts, Enter and arrows belong to the input method.
    // Safari ends the composition before this event and marks it only with key code 229.
    if (event.nativeEvent.isComposing || event.keyCode === 229) return;
    if (event.shiftKey || event.altKey || event.ctrlKey || event.metaKey) return;

    const [row, col] = input.dataset.cell.split(',').map(Number);
    const [rowStep, colStep] = step;
    if (colStep !== 0 && !caretAtEdge(input, colStep)) return;

    event.preventDefault();
    if (event.key === 'Enter' && row === itemCount) addItemAndFocus(col);
    else focusCell(row + rowStep, col + colStep);
  };

  return { container, onKeyDown, addItemAndFocus };
}
