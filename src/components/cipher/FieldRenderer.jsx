import { useTranslation } from 'react-i18next';
import { Input } from '../ui/Input.jsx';
import { PasswordInput } from '../ui/PasswordInput.jsx';
import { NumberStepper } from '../ui/NumberStepper.jsx';
import { Select } from '../ui/Select.jsx';
import { Toggle } from '../ui/Toggle.jsx';
import { cn } from '../../utils/cn.js';

function MatrixField({ field, value, onChange, size, error, label, helper }) {
  const dim = Number(size) === 3 ? 3 : 2;
  const fallback =
    dim === 3
      ? [
          [6, 24, 1],
          [13, 16, 10],
          [20, 17, 15],
        ]
      : [
          [3, 3],
          [2, 5],
        ];
  const matrix =
    Array.isArray(value) && value.length === dim && value.every((r) => Array.isArray(r) && r.length === dim)
      ? value
      : fallback;

  const updateCell = (r, c, nextVal) => {
    const next = matrix.map((row, ri) =>
      row.map((cell, ci) => (ri === r && ci === c ? (nextVal === '' ? '' : Number(nextVal)) : cell))
    );
    onChange(next);
  };

  return (
    <div className="flex flex-col gap-1.5">
      <span className="text-sm font-medium text-[var(--color-text)]">{label}</span>
      <div
        className="inline-grid gap-2 w-fit ltr-island"
        style={{ gridTemplateColumns: `repeat(${dim}, minmax(0, 64px))` }}
      >
        {matrix.map((row, r) =>
          row.map((cell, c) => (
            <input
              key={`${field.id}-${r}-${c}`}
              type="number"
              min={0}
              max={25}
              value={cell}
              aria-label={`${label} (${r + 1}, ${c + 1})`}
              onChange={(e) => updateCell(r, c, e.target.value)}
              className={cn(
                'h-11 w-16 rounded-[var(--radius-control)] border bg-[var(--color-input-bg)] text-center font-mono text-base text-[var(--color-text)]',
                error ? 'border-[var(--color-status-broken)]' : 'border-[var(--color-border)]'
              )}
            />
          ))
        )}
      </div>
      {error ? (
        <p role="alert" className="text-sm text-[var(--color-status-broken)]">
          {error}
        </p>
      ) : helper ? (
        <p className="text-sm text-[var(--color-text-muted)]">{helper}</p>
      ) : null}
    </div>
  );
}

export function FieldRenderer({ field, value, onChange, error, allValues = {} }) {
  const { t } = useTranslation();
  const label = t(field.labelKey);
  const helper = field.helperKey ? t(field.helperKey) : undefined;
  const translatedError = error ? t(error) : undefined;

  if (field.type === 'password') {
    return (
      <PasswordInput
        id={`field-${field.id}`}
        label={label}
        helper={helper}
        error={translatedError}
        value={value ?? ''}
        onChange={(e) => onChange(e.target.value)}
        autoComplete="off"
      />
    );
  }

  if (field.type === 'number') {
    const useLargeRange = (field.max ?? 100) > 50;
    if (useLargeRange) {
      return (
        <Input
          id={`field-${field.id}`}
          type="number"
          dir="ltr"
          mono
          min={field.min}
          max={field.max}
          label={label}
          helper={helper}
          error={translatedError}
          value={value ?? ''}
          onChange={(e) => onChange(e.target.value === '' ? '' : Number(e.target.value))}
        />
      );
    }
    return (
      <NumberStepper
        id={`field-${field.id}`}
        label={label}
        helper={helper}
        error={translatedError}
        value={value ?? field.default ?? 0}
        min={field.min ?? 0}
        max={field.max ?? 100}
        onChange={onChange}
      />
    );
  }

  if (field.type === 'select') {
    const options = (field.options || []).map((opt) => ({
      value: opt.value,
      label: opt.labelKey ? t(opt.labelKey) : opt.label,
    }));
    return (
      <Select
        id={`field-${field.id}`}
        label={label}
        helper={helper}
        error={translatedError}
        value={value ?? field.default}
        options={options}
        onChange={(e) => onChange(e.target.value)}
      />
    );
  }

  if (field.type === 'toggle') {
    return (
      <Toggle
        id={`field-${field.id}`}
        label={label}
        description={helper}
        checked={Boolean(value)}
        onChange={onChange}
      />
    );
  }

  if (field.type === 'matrix') {
    return (
      <MatrixField
        field={field}
        value={value}
        onChange={onChange}
        size={allValues.size ?? '2'}
        error={translatedError}
        label={label}
        helper={helper}
      />
    );
  }

  return (
    <Input
      id={`field-${field.id}`}
      type="text"
      dir="ltr"
      mono
      label={label}
      helper={helper}
      error={translatedError}
      value={value ?? ''}
      onChange={(e) => onChange(e.target.value)}
      placeholder={field.type === 'pairs' ? t('enigma.plugboardPlaceholder') : undefined}
    />
  );
}
