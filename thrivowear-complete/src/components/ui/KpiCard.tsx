import { cn } from '@/lib/utils'
import { TrendingUp, TrendingDown, Minus } from 'lucide-react'

interface KpiCardProps {
  title: string
  value: string
  subtitle?: string
  trend?: 'up' | 'down' | 'neutral'
  trendLabel?: string
  icon: React.ReactNode
  iconClass?: string
  variant?: 'blue' | 'green' | 'red' | 'amber' | 'purple' | 'teal'
  loading?: boolean
}

export default function KpiCard({
  title, value, subtitle, trend, trendLabel, icon, iconClass = 'icon-box-blue', variant = 'blue', loading
}: KpiCardProps) {
  if (loading) {
    return (
      <div className={cn('kpi-card', `kpi-${variant}`)}>
        <div className="animate-pulse space-y-3">
          <div className="w-9 h-9 rounded-lg bg-white/5" />
          <div className="h-3 w-20 bg-white/5 rounded" />
          <div className="h-7 w-28 bg-white/5 rounded" />
          <div className="h-3 w-24 bg-white/5 rounded" />
        </div>
      </div>
    )
  }

  return (
    <div className={cn('kpi-card', `kpi-${variant}`)}>
      <div className={cn('mb-3', iconClass)}>{icon}</div>
      <div className="text-[10px] font-semibold uppercase tracking-wider mb-1" style={{ color: '#64748b' }}>
        {title}
      </div>
      <div className="text-2xl font-bold text-white tracking-tight leading-none mb-2">
        {value}
      </div>
      {(subtitle || trendLabel) && (
        <div className={cn(
          'flex items-center gap-1 text-xs',
          trend === 'up' ? 'text-emerald-400' : trend === 'down' ? 'text-red-400' : 'text-slate-500'
        )}>
          {trend === 'up'      && <TrendingUp  className="w-3 h-3" />}
          {trend === 'down'    && <TrendingDown className="w-3 h-3" />}
          {trend === 'neutral' && <Minus        className="w-3 h-3" />}
          <span>{trendLabel || subtitle}</span>
        </div>
      )}
    </div>
  )
}
