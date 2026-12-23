export function ProgressBar({ value, label }: { value: number; label: string }) {
  return (
    <div role="progressbar" aria-label={label} aria-valuemin={0} aria-valuemax={100}
      aria-valuenow={value} aria-valuetext={value.toLocaleString("pt-BR") + "%"}
      className="h-2 overflow-hidden rounded-full bg-line">
      <div className="h-full rounded-full bg-emerald-700" style={{ width: value + "%" }} />
    </div>
  );
}
