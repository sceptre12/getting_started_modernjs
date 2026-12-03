import { useId, type InputHTMLAttributes } from 'react';

interface FieldProps
  extends Omit<InputHTMLAttributes<HTMLInputElement>, 'id' | 'onChange'> {
  label: string;
  value: string;
  onValue: (value: string) => void;
}

/** A labelled input: the label text is the input's accessible name. */
export function Field({ label, value, onValue, ...rest }: FieldProps) {
  const id = useId();
  return (
    <p>
      <label htmlFor={id}>{label}</label>{' '}
      <input
        {...rest}
        id={id}
        value={value}
        onChange={event => onValue(event.target.value)}
      />
    </p>
  );
}
