import type { ChangeEvent } from 'react';

type FieldProps = {
  id: string;
  label: string;
  value: string;
  type?: 'text' | 'email' | 'password';
  autoComplete?: string;
  onChange: (value: string) => void;
};

/** One labelled input; the label text is the accessible name used by the contract. */
export function Field({
  id,
  label,
  value,
  type = 'text',
  autoComplete,
  onChange,
}: FieldProps) {
  return (
    <p>
      <label htmlFor={id}>{label}</label>{' '}
      <input
        id={id}
        name={id}
        type={type}
        value={value}
        autoComplete={autoComplete}
        onChange={(event: ChangeEvent<HTMLInputElement>) =>
          onChange(event.target.value)
        }
      />
    </p>
  );
}
