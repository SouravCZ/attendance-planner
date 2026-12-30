const VARIANT_MAP = {
  Safe: 'badge-safe',
  Risky: 'badge-risky',
  "Don't miss": 'badge-danger',
  'Cannot reach target': 'badge-unreachable',
  Present: 'badge-safe',
  Absent: 'badge-danger',
  Cancelled: 'badge-muted',
  Unmarked: 'badge-muted',
};

export default function StatusBadge({ label }) {
  const cls = VARIANT_MAP[label] || 'badge-muted';
  return <span className={`badge ${cls}`}>{label}</span>;
}
