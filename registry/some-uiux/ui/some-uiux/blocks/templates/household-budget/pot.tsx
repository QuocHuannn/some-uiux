/** @registry part-of="template-household-budget" */
/** An enamel pot, filled as far as it has got. Without a goal it is simply a pot. */
export function EnamelPot({ enamel, fill, className }: { enamel: 1 | 2 | 3 | 4 | 5 | 6; fill?: number; className?: string }) {
  const level = 48 - 29 * Math.min(1, Math.max(0, fill ?? 1));
  return (
    <svg viewBox="0 0 64 56" aria-hidden="true" className={className}>
      <path d="M4 24h8v5H8v5h4v5H4ZM60 24h-8v5h4v5h-4v5h8Z" fill="var(--pot-rim)" />
      <path d="M10 18h44v24q0 8-8 8H18q-8 0-8-8Z" fill={`var(--pot-${enamel})`} opacity=".28" />
      {level < 47 && <path d={`M10 ${Math.min(level, 42)}h44V42q0 8-8 8H18q-8 0-8-8Z`} fill={`var(--pot-${enamel})`} />}
      <path d="M7 15h50v4H7Z" fill="var(--pot-rim)" />
      <path d="M12 15q2-8 20-8t20 8Z" fill={`var(--pot-${enamel})`} />
      <path d="M28 7q0-4 4-4t4 4Z" fill="var(--pot-rim)" />
    </svg>
  );
}
