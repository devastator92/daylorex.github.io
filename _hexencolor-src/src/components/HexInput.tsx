import { forwardRef, useEffect, useState, type InputHTMLAttributes } from 'react';
import { normalizeHex } from '../lib/color/convert';

type Props = Omit<InputHTMLAttributes<HTMLInputElement>, 'value' | 'onChange'> & {
  value: string; // "#RRGGBB"
  onChange: (hex: string) => void; // solo con un hex completo y válido
  label: string;
};

/** Campo hex con "#" fijo: no se puede borrar ni duplicar, solo acepta dígitos hexadecimales y admite pegar con o sin #. */
export const HexInput = forwardRef<HTMLInputElement, Props>(function HexInput({ value, onChange, label, className = '', ...rest }, ref) {
  const [text, setText] = useState(value.replace('#', ''));
  useEffect(() => setText(value.replace('#', '')), [value]);

  const accept = (raw: string) => {
    const clean = raw.replace(/^#+/, '').replace(/[^0-9a-f]/gi, '').slice(0, 6).toUpperCase();
    setText(clean);
    const hex = clean.length === 6 || clean.length === 3 ? normalizeHex(clean) : null;
    if (hex && clean.length === 6) onChange(hex);
  };

  return (
    <span className={`field inline-flex items-center gap-0.5 px-2 focus-within:outline-2 focus-within:outline-text ${className}`}>
      <span aria-hidden="true" className="mono select-none text-muted">#</span>
      <input
        ref={ref}
        {...rest}
        aria-label={label}
        className="mono w-[6.5ch] min-w-0 flex-1 bg-transparent uppercase outline-none"
        inputMode="text"
        autoComplete="off"
        spellCheck={false}
        value={text}
        onChange={(e) => accept(e.target.value)}
        onPaste={(e) => {
          e.preventDefault();
          accept(e.clipboardData.getData('text').trim());
        }}
        onBlur={(e) => {
          const hex = normalizeHex(text);
          if (hex) onChange(hex);
          else setText(value.replace('#', ''));
          rest.onBlur?.(e);
        }}
      />
    </span>
  );
});
