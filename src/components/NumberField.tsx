import type { ComponentProps } from 'react';
import { cleanCaret, cleanNumber } from '@/lib/money';

interface Props extends Omit<ComponentProps<'input'>, 'value' | 'onChange'> {
  value: string;
  decimals: number;
  negative?: boolean;
  onValue: (value: string) => void;
}

export function NumberField({ decimals, negative, onValue, className = '', ...props }: Props) {
  return (
    <input
      {...props}
      type="text"
      inputMode={decimals > 0 ? 'decimal' : 'numeric'}
      autoComplete="off"
      maxLength={12}
      className={`field field-number ${className}`}
      onChange={({ target }) => {
        const text = target.value;
        const cleaned = cleanNumber(text, { decimals, negative });
        if (cleaned !== text) {
          // Correct the field here: if React did it, the caret would jump to the end.
          const caret = cleanCaret(text, target.selectionStart ?? text.length, cleaned);
          target.value = cleaned;
          target.setSelectionRange(caret, caret);
        }
        onValue(cleaned);
      }}
    />
  );
}
