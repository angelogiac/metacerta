export function ProgressBar({ value, label }: { value: number; label: string }) {
  return (
    <div role="progressbar" aria-label={label} aria-valuenow={value}
      className="h-2 overflow-hidden rounded-full bg-line">
      <div className="h-full rounded-full bg-accent" style={{ width: value + "%" }} />
    </div>
  );
}
