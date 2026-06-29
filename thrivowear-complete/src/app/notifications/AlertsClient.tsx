'use client'
import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { AlertTriangle, Package, DollarSign, Star, Bell, CheckCheck, Info } from 'lucide-react'
import toast from 'react-hot-toast'
import { EmptyState } from '@/components/ui/index'
import { formatTimeAgo } from '@/lib/utils'
import type { Alert } from '@/types'

const ALERT_CONFIG: Record<string, {
  icon: typeof Bell; bgColor: string; iconColor: string; borderColor: string
}> = {
  low_stock:        { icon: Package,       bgColor: 'rgba(245,158,11,.12)', iconColor: '#fbbf24', borderColor: 'rgba(245,158,11,.4)' },
  overdue_payment:  { icon: DollarSign,    bgColor: 'rgba(239,68,68,.12)',  iconColor: '#f87171', borderColor: 'rgba(239,68,68,.4)'  },
  new_sale:         { icon: Star,          bgColor: 'rgba(16,185,129,.12)', iconColor: '#34d399', borderColor: 'rgba(16,185,129,.4)' },
  new_return:       { icon: Info,          bgColor: 'rgba(37,99,235,.12)',  iconColor: '#60a5fa', borderColor: 'rgba(37,99,235,.4)'  },
  employee_action:  { icon: Bell,          bgColor: 'rgba(139,92,246,.12)', iconColor: '#a78bfa', borderColor: 'rgba(139,92,246,.4)' },
  system:           { icon: Info,          bgColor: 'rgba(100,116,139,.12)',iconColor: '#94a3b8', borderColor: 'rgba(100,116,139,.4)' },
}

export default function AlertsClient({ alerts }: { alerts: Alert[] }) {
  const router = useRouter()
  const [localAlerts, setLocalAlerts] = useState(alerts)
  const [marking, setMarking] = useState(false)

  const unread = localAlerts.filter(a => !a.is_read)
  const unreadIds = unread.map(a => a.id)

  async function markAllRead() {
    if (!unreadIds.length) return
    setMarking(true)
    try {
      await fetch('/api/alerts', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ids: unreadIds, action: 'read' }),
      })
      setLocalAlerts(prev => prev.map(a => ({ ...a, is_read: true })))
      toast.success('All alerts marked as read')
      router.refresh()
    } catch {
      toast.error('Failed to mark alerts as read')
    } finally {
      setMarking(false)
    }
  }

  async function markRead(id: string) {
    try {
      await fetch('/api/alerts', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ids: [id], action: 'read' }),
      })
      setLocalAlerts(prev => prev.map(a => a.id === id ? { ...a, is_read: true } : a))
    } catch {}
  }

  return (
    <div className="page-container">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h2 className="section-title">Notifications</h2>
          <p className="section-sub">
            {unread.length > 0 ? `${unread.length} unread · ` : ''}{localAlerts.length} total
          </p>
        </div>
        {unread.length > 0 && (
          <button onClick={markAllRead} disabled={marking} className="btn-secondary btn-sm">
            <CheckCheck className="w-3.5 h-3.5" />
            {marking ? 'Marking...' : 'Mark all read'}
          </button>
        )}
      </div>

      {localAlerts.length === 0 ? (
        <EmptyState
          title="No notifications"
          description="Alerts for low stock, overdue payments, and system events will appear here."
          icon={<Bell className="w-7 h-7" />}
        />
      ) : (
        <div className="space-y-2">
          {localAlerts.map(alert => {
            const config = ALERT_CONFIG[alert.type] || ALERT_CONFIG.system
            const Icon = config.icon
            return (
              <div
                key={alert.id}
                onClick={() => !alert.is_read && markRead(alert.id)}
                className={`flex items-start gap-3 p-4 rounded-xl border transition-all cursor-pointer ${!alert.is_read ? 'hover:opacity-90' : 'opacity-60'}`}
                style={{
                  background: config.bgColor,
                  borderColor: alert.is_read ? 'rgba(30,58,110,.4)' : config.borderColor,
                  borderLeftWidth: alert.is_read ? '1px' : '3px',
                }}>
                <div className="w-9 h-9 rounded-lg flex items-center justify-center flex-shrink-0"
                  style={{ background: `${config.bgColor}`, border: `1px solid ${config.borderColor}` }}>
                  <Icon className="w-4 h-4" style={{ color: config.iconColor }} />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="text-sm font-semibold text-white">{alert.title}</div>
                      <div className="text-sm mt-0.5" style={{ color: '#94a3b8' }}>{alert.message}</div>
                    </div>
                    <div className="flex flex-col items-end gap-1 flex-shrink-0">
                      <span className="text-[11px]" style={{ color: '#64748b' }}>
                        {formatTimeAgo(alert.created_at)}
                      </span>
                      {!alert.is_read && (
                        <span className="w-2 h-2 rounded-full bg-blue-500 flex-shrink-0" />
                      )}
                    </div>
                  </div>
                  <div className="flex items-center gap-2 mt-1.5">
                    <span className="text-[10px] font-semibold uppercase tracking-wider px-1.5 py-0.5 rounded"
                      style={{ background: config.bgColor, color: config.iconColor }}>
                      {alert.type.replace('_', ' ')}
                    </span>
                    <span className="text-[10px] uppercase tracking-wider"
                      style={{ color: alert.severity === 'critical' ? '#f87171' : alert.severity === 'warning' ? '#fbbf24' : '#64748b' }}>
                      {alert.severity}
                    </span>
                  </div>
                </div>
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}
