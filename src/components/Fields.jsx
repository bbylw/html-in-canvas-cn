export function RangeField({ label, value, display, min, max, step = 1, onChange, disabled = false }) {
  const num = Number(value)
  const pct = max > min ? Math.min(100, Math.max(0, ((num - min) / (max - min)) * 100)) : 0
  return (
    <label className={`field-range ${disabled ? 'disabled' : ''}`}>
      <span className="field-head">
        <span className="field-name">{label}</span>
        <span className="field-val">{display ?? value}</span>
      </span>
      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        disabled={disabled}
        style={{ '--p': `${pct}%` }}
        onChange={(e) => onChange(Number(e.target.value))}
      />
    </label>
  )
}

export function CheckField({ checked, onChange, children, className = '' }) {
  return (
    <label className={`check-row ${className}`}>
      <input type="checkbox" checked={checked} onChange={(e) => onChange(e.target.checked)} />
      <span className="check-text">{children}</span>
    </label>
  )
}
