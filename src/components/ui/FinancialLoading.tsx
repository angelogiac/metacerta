export function FinancialLoading() {
  return (
    <div role="status" className="panel space-y-4">
      <p className="text-sm font-medium text-muted">Carregando…</p>
      <div aria-hidden className="h-6 w-2/3 rounded-lg bg-canvas" />
      <div aria-hidden className="h-3 rounded-lg bg-canvas" />
      <div aria-hidden className="h-3 w-1/2 rounded-lg bg-canvas" />
    </div>
  );
}
