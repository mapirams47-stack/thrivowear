'use client'
import {
  AreaChart, Area, BarChart, Bar, PieChart, Pie, Cell,
  LineChart, Line, ResponsiveContainer, XAxis, YAxis,
  Tooltip, CartesianGrid, Legend
} from 'recharts'
import { TrendingUp, TrendingDown, Download, Award, AlertTriangle } from 'lucide-react'
import { formatCurrency, formatNumber, collectionRate, getInitials } from '@/lib/utils'
import { Badge } from '@/components/ui/index'
import type { DashboardKPIs } from '@/types'

const CHART_COLORS = ['#2563eb','#10b981','#8b5cf6','#f59e0b','#ef4444','#14b8a6','#f97316']

const TOOLTIP = {
  contentStyle: {
    background: '#162a52', border: '1px solid rgba(30,58,110,.9)',
    borderRadius: 10, fontSize: 12, color: '#e2e8f0',
  },
  cursor: { fill: 'rgba(37,99,235,.06)' },
}

interface Props {
  kpis: DashboardKPIs
  chartData: { date: string; amount: number; transactions: number }[]
  sellerData: any[]
  categoryData: { name: string; distributed: number; value: number }[]
}

export default function AnalyticsClient({ kpis, chartData, sellerData, categoryData }: Props) {
  const totalRevenue = chartData.reduce((s, d) => s + d.amount, 0)
  const totalTxns    = chartData.reduce((s, d) => s + d.transactions, 0)
  const avgDaily     = chartData.length > 0 ? totalRevenue / chartData.length : 0

  const topSeller    = sellerData[0]
  const worstSeller  = [...sellerData].sort((a, b) =>
    collectionRate(a.total_collected, a.outstanding_balance) -
    collectionRate(b.total_collected, b.outstanding_balance)
  )[0]

  const sellerChartData = sellerData.map(s => ({
    name: s.name,
    collected: Number(s.total_collected),
    outstanding: Number(s.outstanding_balance),
    rate: collectionRate(Number(s.total_collected), Number(s.outstanding_balance)),
  }))

  function handleExport() {
    const csv = [
      ['Date', 'Revenue', 'Transactions'],
      ...chartData.map(d => [d.date, d.amount, d.transactions]),
    ].map(r => r.join(',')).join('\n')

    const blob = new Blob([csv], { type: 'text/csv' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `thrivowear-report-${new Date().toISOString().split('T')[0]}.csv`
    a.click()
    URL.revokeObjectURL(url)
  }

  return (
    <div className="page-container space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="section-title">Analytics</h2>
          <p className="section-sub">Last 30 days performance overview</p>
        </div>
        <button onClick={handleExport} className="btn-secondary">
          <Download className="w-4 h-4" /> Export CSV
        </button>
      </div>

      {/* Summary KPIs */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {[
          { label: '30-Day Revenue', value: formatCurrency(totalRevenue), color: '#34d399', icon: TrendingUp, trend: '↑' },
          { label: 'Total Transactions', value: formatNumber(totalTxns), color: '#60a5fa', icon: TrendingUp, trend: '' },
          { label: 'Daily Average', value: formatCurrency(avgDaily), color: '#a78bfa', icon: TrendingUp, trend: '' },
          { label: 'Outstanding Debt', value: formatCurrency(kpis?.total_outstanding ?? 0), color: '#f87171', icon: TrendingDown, trend: '↓' },
        ].map(k => (
          <div key={k.label} className="card p-4">
            <div className="text-2xl font-bold" style={{ color: k.color }}>{k.value}</div>
            <div className="text-xs mt-1 uppercase tracking-wider" style={{ color: '#64748b' }}>{k.label}</div>
          </div>
        ))}
      </div>

      {/* Revenue trend */}
      <div className="card p-5">
        <h3 className="text-sm font-semibold text-white mb-1">Daily Revenue (Last 30 Days)</h3>
        <p className="text-xs mb-4" style={{ color: '#64748b' }}>Payment collections per day</p>
        <ResponsiveContainer width="100%" height={250}>
          <AreaChart data={chartData}>
            <defs>
              <linearGradient id="areaGrad" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%"  stopColor="#2563eb" stopOpacity={0.2}/>
                <stop offset="95%" stopColor="#2563eb" stopOpacity={0}/>
              </linearGradient>
            </defs>
            <CartesianGrid strokeDasharray="3 3" stroke="rgba(30,58,110,.4)" />
            <XAxis dataKey="date" tick={{ fontSize:10, fill:'#64748b' }} axisLine={false} tickLine={false} interval={4} />
            <YAxis tick={{ fontSize:11, fill:'#64748b' }} axisLine={false} tickLine={false}
              tickFormatter={v => `R${v >= 1000 ? `${(v/1000).toFixed(0)}k` : v}`} />
            <Tooltip {...TOOLTIP} formatter={(v: number) => [formatCurrency(v), 'Revenue']} />
            <Area type="monotone" dataKey="amount" stroke="#2563eb" strokeWidth={2}
              fill="url(#areaGrad)" dot={false}
              activeDot={{ r:4, fill:'#2563eb', stroke:'#0a1628', strokeWidth:2 }} />
          </AreaChart>
        </ResponsiveContainer>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* Seller performance */}
        <div className="card p-5">
          <h3 className="text-sm font-semibold text-white mb-1">Seller Performance</h3>
          <p className="text-xs mb-4" style={{ color: '#64748b' }}>Collected vs outstanding</p>
          <ResponsiveContainer width="100%" height={240}>
            <BarChart data={sellerChartData} barSize={12} barGap={2}>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(30,58,110,.4)" />
              <XAxis dataKey="name" tick={{ fontSize:11, fill:'#64748b' }} axisLine={false} tickLine={false} />
              <YAxis tick={{ fontSize:11, fill:'#64748b' }} axisLine={false} tickLine={false}
                tickFormatter={v => `R${v >= 1000 ? `${(v/1000).toFixed(0)}k` : v}`} />
              <Tooltip {...TOOLTIP} formatter={(v: number) => [formatCurrency(v), '']} />
              <Legend wrapperStyle={{ fontSize:11, color:'#64748b' }} />
              <Bar dataKey="collected"   name="Collected"   fill="#10b981" radius={[3,3,0,0]} />
              <Bar dataKey="outstanding" name="Outstanding" fill="#ef4444" radius={[3,3,0,0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>

        {/* Category distribution */}
        <div className="card p-5">
          <h3 className="text-sm font-semibold text-white mb-1">Stock Distribution by Category</h3>
          <p className="text-xs mb-4" style={{ color: '#64748b' }}>Units distributed last 30 days</p>
          {categoryData.length > 0 ? (
            <>
              <ResponsiveContainer width="100%" height={180}>
                <PieChart>
                  <Pie data={categoryData} dataKey="distributed" nameKey="name"
                    cx="50%" cy="50%" outerRadius={70} innerRadius={40} paddingAngle={2}>
                    {categoryData.map((_, i) => (
                      <Cell key={i} fill={CHART_COLORS[i % CHART_COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip {...TOOLTIP} formatter={(v: number) => [`${v} units`, '']} />
                </PieChart>
              </ResponsiveContainer>
              <div className="space-y-1.5 mt-2">
                {categoryData.map((d, i) => (
                  <div key={d.name} className="flex items-center gap-2 text-xs">
                    <span className="w-2.5 h-2.5 rounded-sm flex-shrink-0"
                      style={{ background: CHART_COLORS[i % CHART_COLORS.length] }} />
                    <span className="flex-1" style={{ color: '#94a3b8' }}>{d.name}</span>
                    <span className="font-medium text-white">{d.distributed} units</span>
                    <span style={{ color: '#64748b' }}>·</span>
                    <span className="text-blue-400">{formatCurrency(d.value)}</span>
                  </div>
                ))}
              </div>
            </>
          ) : (
            <div className="flex items-center justify-center h-48" style={{ color: '#64748b' }}>
              No distribution data for this period
            </div>
          )}
        </div>
      </div>

      {/* Top vs worst sellers */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {topSeller && (
          <div className="card p-5">
            <div className="flex items-center gap-2 mb-3">
              <div className="icon-box-green"><Award className="w-4 h-4" /></div>
              <div>
                <div className="text-sm font-semibold text-white">Top Performer</div>
                <div className="text-xs" style={{ color: '#64748b' }}>Highest collection this month</div>
              </div>
            </div>
            <div className="flex items-center gap-3">
              <div className="avatar avatar-lg text-white font-bold"
                style={{ background: topSeller.avatar_color }}>
                {getInitials(topSeller.name)}
              </div>
              <div className="flex-1">
                <div className="font-semibold text-white">{topSeller.name}</div>
                <div className="text-sm" style={{ color: '#34d399' }}>
                  {formatCurrency(topSeller.total_collected)} collected
                </div>
                <div className="text-xs mt-0.5" style={{ color: '#64748b' }}>
                  {collectionRate(Number(topSeller.total_collected), Number(topSeller.outstanding_balance))}% collection rate
                </div>
              </div>
              <Badge color="green">⭐ Top</Badge>
            </div>
          </div>
        )}

        {worstSeller && (
          <div className="card p-5">
            <div className="flex items-center gap-2 mb-3">
              <div className="icon-box-amber"><AlertTriangle className="w-4 h-4" /></div>
              <div>
                <div className="text-sm font-semibold text-white">Needs Follow-up</div>
                <div className="text-xs" style={{ color: '#64748b' }}>Lowest collection rate</div>
              </div>
            </div>
            <div className="flex items-center gap-3">
              <div className="avatar avatar-lg text-white font-bold"
                style={{ background: worstSeller.avatar_color }}>
                {getInitials(worstSeller.name)}
              </div>
              <div className="flex-1">
                <div className="font-semibold text-white">{worstSeller.name}</div>
                <div className="text-sm" style={{ color: '#f87171' }}>
                  {formatCurrency(worstSeller.outstanding_balance)} outstanding
                </div>
                <div className="text-xs mt-0.5" style={{ color: '#64748b' }}>
                  {collectionRate(Number(worstSeller.total_collected), Number(worstSeller.outstanding_balance))}% collection rate
                </div>
              </div>
              <Badge color="amber">⚠️ Follow up</Badge>
            </div>
          </div>
        )}
      </div>

      {/* Seller collection rates bar */}
      <div className="card p-5">
        <h3 className="text-sm font-semibold text-white mb-1">Collection Rate Ranking</h3>
        <p className="text-xs mb-4" style={{ color: '#64748b' }}>% of distributed stock value returned</p>
        <div className="space-y-3">
          {sellerData.map((s, i) => {
            const rate = collectionRate(Number(s.total_collected), Number(s.outstanding_balance))
            const color = rate >= 70 ? '#10b981' : rate >= 50 ? '#f59e0b' : '#ef4444'
            return (
              <div key={s.id} className="flex items-center gap-3">
                <span className="text-xs w-4 text-center" style={{ color: '#64748b' }}>#{i+1}</span>
                <div className="avatar avatar-sm text-white text-xs font-bold"
                  style={{ background: s.avatar_color }}>
                  {getInitials(s.name)}
                </div>
                <span className="text-sm text-white w-24 truncate">{s.name}</span>
                <div className="flex-1 progress-track">
                  <div className="progress-fill" style={{ width: `${rate}%`, background: color }} />
                </div>
                <span className="text-sm font-bold w-10 text-right" style={{ color }}>{rate}%</span>
                <span className="text-xs w-20 text-right" style={{ color: '#64748b' }}>
                  {formatCurrency(s.total_collected)}
                </span>
              </div>
            )
          })}
        </div>
      </div>
    </div>
  )
}
