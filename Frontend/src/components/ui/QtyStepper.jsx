import { Icon } from './Icon';

export default function QtyStepper({
  value,
  min = 1,
  max = 99,
  onChange,
  label = 'Quantité',
  compact = false,
}) {
  const borner = (v) => Math.min(max, Math.max(min, v));

  const saisie = (e) => {
    const v = parseInt(e.target.value, 10);
    if (Number.isFinite(v)) onChange(borner(v));
  };

  return (
    <div className={`stepper${compact ? ' stepper--sm' : ''}`}>
      <button
        type="button"
        onClick={() => onChange(borner(value - 1))}
        disabled={value <= min}
        aria-label="Diminuer la quantité"
      >
        <Icon name="minus" size={16} />
      </button>
      <input
        type="number"
        inputMode="numeric"
        aria-label={label}
        value={value}
        min={min}
        max={max}
        onChange={saisie}
        onBlur={(e) => {
          if (!e.target.value) onChange(min);
        }}
      />
      <button
        type="button"
        onClick={() => onChange(borner(value + 1))}
        disabled={value >= max}
        aria-label="Augmenter la quantité"
      >
        <Icon name="plus" size={16} />
      </button>
    </div>
  );
}
