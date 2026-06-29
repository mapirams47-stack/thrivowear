import { cn } from '@/lib/utils'
import { PackageSearch } from 'lucide-react'

// ── Badge ──────────────────────────────────────────────────────────────────
type BadgeColor = 'green' | 'blue' | 'amber' | 'red' | 'purple' | 'gray' | 'teal'

export function Badge({ color, children, className }: {
  color: BadgeColor; children: React.ReactNode; className?: string
}) {
  return (
    <span className={cn('badge', `badge-${color}`, className)}>
      {children}
    </span>
  )
}

// ── Role Badge ─────────────────────────────────────────────────────────────
import { ROLE_LABELS } from '@/lib/utils'
import type { UserRole } from '@/types'

export function RoleBadge({ role }: { role: UserRole }) {
  return (
    <span className={cn('badge', `badge-${role}`)}>
      {ROLE_LABELS[role]}
    </span>
  )
}

// ── Status Badge ───────────────────────────────────────────────────────────
const STATUS_MAP: Record<string, { color: BadgeColor; label: string }> = {
  completed:   { color: 'green',  label: 'Completed' },
  pending:     { color: 'amber',  label: 'Pending'   },
  partial:     { color: 'blue',   label: 'Partial'   },
  overdue:     { color: 'red',    label: 'Overdue'   },
  written_off: { color: 'gray',   label: 'Written off'},
}

export function StatusBadge({ status }: { status: string }) {
  const { color, label } = STATUS_MAP[status] ?? { color: 'gray', label: status }
  return <Badge color={color}>{label}</Badge>
}

// ── Empty State ─────────────────────────────────────────────────────────────
export function EmptyState({ title = 'Nothing here yet', description, action, icon }: {
  title?: string; description?: string; action?: React.ReactNode; icon?: React.ReactNode
}) {
  return (
    <div className="empty-state">
      <div className="empty-state-icon">
        {icon ?? <PackageSearch className="w-7 h-7" />}
      </div>
      <h3 className="text-sm font-semibold text-white mb-1">{title}</h3>
      {description && <p className="text-xs max-w-xs mb-4" style={{ color: '#64748b' }}>{description}</p>}
      {action}
    </div>
  )
}

// ── Skeleton ───────────────────────────────────────────────────────────────
export function Skeleton({ className }: { className?: string }) {
  return <div className={cn('animate-pulse rounded', className)}
    style={{ background: 'rgba(255,255,255,.05)' }} />
}

// ── Loading spinner ────────────────────────────────────────────────────────
export function Spinner({ size = 'sm' }: { size?: 'sm' | 'md' | 'lg' }) {
  const s = { sm: 'w-4 h-4', md: 'w-6 h-6', lg: 'w-8 h-8' }
  return (
    <div className={cn('animate-spin rounded-full border-2 border-t-transparent', s[size])}
      style={{ borderColor: 'rgba(37,99,235,.3)', borderTopColor: '#2563eb' }} />
  )
}

// ── Confirm dialog ─────────────────────────────────────────────────────────
export function ConfirmDialog({ title, message, onConfirm, onCancel, loading, danger = false }: {
  title: string; message: string; onConfirm: () => void; onCancel: () => void;
  loading?: boolean; danger?: boolean;
}) {
  return (
    <div className="space-y-4">
      <p className="text-sm" style={{ color: '#94a3b8' }}>{message}</p>
      <div className="flex justify-end gap-2.5">
        <button onClick={onCancel} className="btn-secondary btn-sm">Cancel</button>
        <button onClick={onConfirm} disabled={loading}
          className={danger ? 'btn-danger btn-sm' : 'btn-primary btn-sm'}>
          {loading ? <><Spinner size="sm" /> Working...</> : 'Confirm'}
        </button>
      </div>
    </div>
  )
}
