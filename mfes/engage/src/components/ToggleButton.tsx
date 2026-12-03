type ToggleButtonProps = {
  label: string;
  pressed: boolean;
  disabled?: boolean;
  onToggle: () => void;
};

/** A button that exposes its state through aria-pressed; the accessible name is the fixed label. */
export function ToggleButton({
  label,
  pressed,
  disabled,
  onToggle,
}: ToggleButtonProps) {
  return (
    <button
      type="button"
      aria-pressed={pressed}
      disabled={disabled}
      onClick={onToggle}
    >
      {label}
    </button>
  );
}
