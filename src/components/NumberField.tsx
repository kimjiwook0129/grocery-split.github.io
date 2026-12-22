import type { ComponentProps } from 'react';
import { cleanNumber } from '@/lib/money';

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
      onChange={(event) => onValue(cleanNumber(event.target.value, { decimals, negative }))}
    />
  );
}
