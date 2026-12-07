import React, { useRef } from 'react';

const STEP = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 };

// Radio group styled as a segmented control. Only the selected option is in
// the tab order; arrow keys move the selection, as a native radio group does.
const Segmented = ({ label, options, value, onChange, isDisabled = () => false }) => {
  const buttons = useRef([]);

  const handleKeyDown = (e) => {
    if (!(e.key in STEP)) return;
    e.preventDefault();
    const enabled = options.filter((o) => !isDisabled(o.value));
    if (enabled.length < 2) return;
    const current = enabled.findIndex((o) => o.value === value);
    const next = enabled[(current + STEP[e.key] + enabled.length) % enabled.length];
    onChange(next.value);
    buttons.current[options.indexOf(next)]?.focus();
  };

  return (
    <div className="segmented" role="radiogroup" aria-label={label} onKeyDown={handleKeyDown}>
      {options.map((o, i) => (
        <button
          key={o.value}
          ref={(el) => { buttons.current[i] = el; }}
          type="button"
          role="radio"
          aria-checked={value === o.value}
          tabIndex={value === o.value ? 0 : -1}
          disabled={isDisabled(o.value)}
          onClick={() => onChange(o.value)}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
};

export default Segmented;
