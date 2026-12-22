/**
 * Call before removing a person or item with its `data-remove` button. Moves focus to the next
 * remove button, or to the matching `data-add` button once the last one can no longer be removed.
 */
export function keepFocus(button: HTMLButtonElement) {
  const kind = button.dataset.remove;
  const buttons = [...document.querySelectorAll<HTMLElement>(`[data-remove="${kind}"]`)];
  const idx = buttons.indexOf(button);
  const next =
    buttons.length > 2
      ? (buttons[idx + 1] ?? buttons[idx - 1])
      : document.querySelector<HTMLElement>(`[data-add="${kind}"]`);
  next?.focus();
}
