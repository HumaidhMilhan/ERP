import React, { useEffect, useMemo, useState } from 'react';

type Props = {
  length?: number;
  disabled?: boolean;
  onSubmit: (pin: string) => void;
};

export default function PinPad({ length = 4, disabled, onSubmit }: Props) {
  const [value, setValue] = useState('');
  const dots = useMemo(() => Array.from({ length }, () => null), [length]);

  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      if (disabled) return;
      if (e.key >= '0' && e.key <= '9') { e.preventDefault(); pushDigit(e.key); }
      else if (e.key === 'Backspace') { e.preventDefault(); backspace(); }
      else if (e.key === 'Escape') { e.preventDefault(); clear(); }
    }
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [disabled, value]);

  function pushDigit(d: string) {
    if (value.length >= length) return;
    const next = `${value}${d}`;
    setValue(next);
    if (next.length === length) onSubmit(next);
  }

  function backspace() { setValue(value.slice(0, -1)); }
  function clear() { setValue(''); }

  const numBtn = (n: number | string, action: () => void, label?: string) => (
    <button
      key={String(n)}
      type="button"
      disabled={disabled}
      onClick={action}
      style={{
        width: 64, height: 64,
        borderRadius: 16,
        fontSize: typeof n === 'number' ? 22 : 14,
        fontWeight: 700,
        fontFamily: 'var(--font-sans)',
        background: 'var(--panel-solid)',
        color: 'var(--fg)',
        border: '1px solid var(--border-solid)',
        cursor: disabled ? 'not-allowed' : 'pointer',
        transition: 'all 0.12s ease',
        display: 'flex', alignItems: 'center', justifyContent: 'center',
      }}
      onMouseOver={(e) => { if (!disabled) e.currentTarget.style.background = 'var(--primary-glow)'; }}
      onMouseOut={(e) => { e.currentTarget.style.background = 'var(--panel-solid)'; }}
    >
      {label ?? n}
    </button>
  );

  return (
    <div style={{ width: 232, margin: '0 auto' }}>
      {/* PIN Dots */}
      <div style={{ display: 'flex', gap: 14, justifyContent: 'center', marginBottom: 28 }}>
        {dots.map((_, idx) => (
          <div
            key={idx}
            style={{
              width: 16, height: 16,
              borderRadius: 999,
              background: idx < value.length ? 'var(--primary)' : 'transparent',
              border: idx < value.length ? '2px solid var(--primary)' : '2px solid var(--border-solid)',
              transition: 'all 0.15s ease',
              boxShadow: idx < value.length ? '0 0 8px var(--primary-glow)' : 'none',
            }}
          />
        ))}
      </div>

      {/* Number Grid */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 10, justifyItems: 'center' }}>
        {[1,2,3,4,5,6,7,8,9].map(n => numBtn(n, () => pushDigit(String(n))))}
        {numBtn('C', clear, 'C')}
        {numBtn(0, () => pushDigit('0'))}
        {numBtn('←', backspace, '←')}
      </div>
    </div>
  );
}
