'use client'
import {
  AreaChart, Area, BarChart, Bar, PieChart, Pie, Cell,
  ResponsiveContainer, XAxis, YAxis, Tooltip, CartesianGrid, Legend
} from 'recharts'
import {
  Package, DollarSign, AlertTriangle, Users, TrendingUp,
  ShoppingCart, Clock, Activity, ArrowUpRight, Box
} from 'lucide-react'
import Link from 'next/link'
import KpiCard from '@/components/ui/KpiCard'
import { Badge } from '@/components/ui/index'
import {
  formatCurrency, formatTimeAgo, getInitials, collectionRate,
  ratingLabel, MOVEMENT_LABELS, PAYMENT_METHOD_LABELS
} from '@/lib/utils'
import type { Profile, DashboardKPIs } from '@/types'

const CHART_COLORS = ['#2563eb','#10b981','#8b5cf6','#f59e0b','#ef4444','#14b8a6']

const TOOLTIP_STYLE = {
  contentStyle: {
    background: '#162a52', border: '1px solid rgba(30,58,110,.9)',
    borderRadius: 10, fontSize: 12, color: '#e2e8f0',
  },
  itemStyle: { color: '#94a3b8' },
  cursor: { fill: 'rgba(37,99,235,.06)' },
}

interface Props {
  profile: Profile
  kpis: DashboardKPIs
  sellers: any[]
  recentPayments: any[]
  recentMovements: any[]
  monthlyData: { month: string; amount: number }[]
}

export default function DashboardClient({ profile, kpis, sellers, recentPayments, recentMovements, monthlyData }: Props) {
  const totalOutstanding = sellers.reduce((s, x) => s + Number(x.outstanding_balance), 0)

  // Pie chart data from sellers
  const sellerPieData = sellers.slice(0, 5).map(s => ({
    name: s.name,
    value: Number(s.total_distributed_value),
    color: s.avatar_color,
  }))

  return (
    <div className="page-container space-y-6">

      {/* Greeting */}
      <div className="flex items-center justify-between py-1">
        <div>
          <h2 className="text-xl font-bold text-white">
            Good {greeting()}, {profile.full_name.split(' ')[0]} 👋
          </h2>
          <p className="text-sm mt-0.5" style={{ color: '#64748b' }}>
            Here's what's happening at Thrivo Wear today.
          </p>
        </div>
        <Link href="/distribution" className="btn-primary hidden sm:flex">
          <Box className="w-4 h-4" /> Assign stock
        </Link>
      </div>

      {/* KPI Grid */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <KpiCard
          title="Today's Revenue" variant="green" iconClass="icon-box-green"
          value={formatCurrency(kpis?.today_revenue ?? 0)}
          icon={<DollarSign className="w-4 h-4" />}
          trend="up" trendLabel={`R${((kpis?.week_revenue ?? 0) / 7).toFixed(0)}/day avg`}
        />
        <KpiCard
          title="Month Revenue" variant="blue" iconClass="icon-box-blue"
          value={formatCurrency(kpis?.month_revenue ?? 0)}
          icon={<TrendingUp className="w-4 h-4" />}
          trend="up" trendLabel="This month"
        />
        <KpiCard
          title="Outstanding" variant="red" iconClass="icon-box-red"
          value={formatCurrency(totalOutstanding)}
          icon={<Clock className="w-4 h-4" />}
          trend="down" trendLabel="Owed by sellers"
        />
        <KpiCard
          title="Low Stock" variant="amber" iconClass="icon-box-amber"
          value={String(kpis?.low_stock_count ?? 0)}
          icon={<AlertTriangle className="w-4 h-4" />}
          trend={kpis?.low_stock_count > 0 ? 'down' : 'neutral'}
          trendLabel={kpis?.low_stock_count > 0 ? 'Items need restocking' : 'All stocked'}
        />
        <KpiCard
          title="Products" variant="purple" iconClass="icon-box-purple"
          value={String(kpis?.total_products ?? 0)}
          icon={<Package className="w-4 h-4" />}
          trend="neutral" trendLabel="Active items"
        />
        <KpiCard
          title="Active Sellers" variant="teal" iconClass="icon-box-teal"
          value={String(kpis?.total_sellers ?? 0)}
          icon={<Users className="w-4 h-4" />}
          trend="neutral" trendLabel="Distributing stock"
        />
        <KpiCard
          title="Customers" variant="blue" iconClass="icon-box-blue"
          value={String(kpis?.total_customers ?? 0)}
          icon={<ShoppingCart className="w-4 h-4" />}
          trend="up" trendLabel="Registered"
        />
        <KpiCard
          title="Employees" variant="purple" iconClass="icon-box-purple"
          value={String(kpis?.active_employees ?? 0)}
          icon={<Activity className="w-4 h-4" />}
          trend="neutral" trendLabel="With system access"
        />
      </div>

      {/* Charts row */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">

        {/* Revenue trend */}
        <div className="card p-5 lg:col-span-2">
          <div className="flex items-start justify-between mb-4">
            <div>
              <h3 className="text-sm font-semibold text-white">Revenue Trend</h3>
              <p className="text-xs mt-0.5" style={{ color: '#64748b' }}>Last 6 months · Collections</p>
            </div>
            <Link href="/analytics" className="text-xs text-blue-400 hover:text-blue-300 flex items-center gap-0.5">
              Full report <ArrowUpRight className="w-3 h-3" />
            </Link>
          </div>
          <ResponsiveContainer width="100%" height={200}>
            <AreaChart data={monthlyData}>
              <defs>
                <linearGradient id="grad1" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%"  stopColor="#2563eb" stopOpacity={0.15}/>
                  <stop offset="95%" stopColor="#2563eb" stopOpacity={0}/>
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(30,58,110,.4)" />
              <XAxis dataKey="month" tick={{ fontSize:11, fill:'#64748b' }} axisLine={false} tickLine={false} />
              <YAxis tick={{ fontSize:11, fill:'#64748b' }} axisLine={false} tickLine={false}
                tickFormatter={v => `R${v >= 1000 ? `${(v/1000).toFixed(0)}k` : v}`} />
              <Tooltip {...TOOLTIP_STYLE} formatter={(v: number) => [formatCurrency(v), 'Collected']} />
              <Area type="monotone" dataKey="amount" stroke="#2563eb" strokeWidth={2}
                fill="url(#grad1)" dot={false} activeDot={{ r:4, fill:'#2563eb', stroke:'#0a1628', strokeWidth:2 }} />
            </AreaChart>
          </ResponsiveContainer>
        </div>

        {/* Distribution pie */}
        <div className="card p-5">
          <h3 className="text-sm font-semibold text-white mb-1">Stock by Seller</h3>
          <p className="text-xs mb-4" style={{ color: '#64748b' }}>Distributed value</p>
          <ResponsiveContainer width="100%" height={160}>
            <PieChart>
              <Pie data={sellerPieData} dataKey="value" nameKey="name"
                cx="50%" cy="50%" outerRadius={65} innerRadius={38} paddingAngle={2}>
                {sellerPieData.map((d, i) => (
                  <Cell key={i} fill={d.color || CHART_COLORS[i % CHART_COLORS.length]} />
                ))}
              </Pie>
              <Tooltip {...TOOLTIP_STYLE} formatter={(v: number) => [formatCurrency(v), 'Distributed']} />
            </PieChart>
          </ResponsiveContainer>
          <div className="space-y-1.5 mt-3">
            {sellerPieData.map((d, i) => (
              <div key={d.name} className="flex items-center gap-2 text-xs">
                <span className="w-2.5 h-2.5 rounded-sm flex-shrink-0"
                  style={{ background: d.color || CHART_COLORS[i % CHART_COLORS.length] }} />
                <span className="flex-1 truncate" style={{ color: '#94a3b8' }}>{d.name}</span>
                <span className="font-medium text-white">{formatCurrency(d.value)}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Seller performance + activity */}
      <div className="grid grid-cols-1 lg:grid-cols-5 gap-4">

        {/* Seller collection bar */}
        <div className="card p-5 lg:col-span-3">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="text-sm font-semibold text-white">Seller Performance</h3>
              <p className="text-xs mt-0.5" style={{ color:'#64748b' }}>Collected vs outstanding</p>
            </div>
            <Link href="/sellers" className="text-xs text-blue-400 hover:text-blue-300 flex items-center gap-0.5">
              All sellers <ArrowUpRight className="w-3 h-3" />
            </Link>
          </div>
          <ResponsiveContainer width="100%" height={200}>
            <BarChart data={sellers.slice(0,5).map(s => ({
              name: s.name,
              collected: Number(s.total_collected),
              outstanding: Number(s.outstanding_balance),
            }))} barSize={14} barGap={3}>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(30,58,110,.4)" />
              <XAxis dataKey="name" tick={{ fontSize:11, fill:'#64748b' }} axisLine={false} tickLine={false} />
              <YAxis tick={{ fontSize:11, fill:'#64748b' }} axisLine={false} tickLine={false}
                tickFormatter={v => `R${v >= 1000 ? `${(v/1000).toFixed(0)}k` : v}`} />
              <Tooltip {...TOOLTIP_STYLE} formatter={(v: number) => [formatCurrency(v), '']} />
              <Legend wrapperStyle={{ fontSize:11, color:'#64748b' }} />
              <Bar dataKey="collected"   name="Collected"   fill="#10b981" radius={[3,3,0,0]} />
              <Bar dataKey="outstanding" name="Outstanding" fill="#ef4444" radius={[3,3,0,0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>

        {/* Recent activity */}
        <div className="card p-5 lg:col-span-2">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-sm font-semibold text-white">Recent Activity</h3>
            <Link href="/distribution" className="text-xs text-blue-400">View all</Link>
          </div>
          <div className="space-y-3">
            {recentMovements.slice(0, 6).map((m: any) => (
              <div key={m.id} className="flex items-start gap-3">
                <div className="w-7 h-7 rounded-lg flex items-center justify-center flex-shrink-0 mt-0.5"
                  style={{ background: 'rgba(37,99,235,.15)' }}>
                  <Package className="w-3.5 h-3.5 text-blue-400" />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-xs font-medium text-white truncate">
                    {m.quantity} × {m.products?.name}
                  </p>
                  <p className="text-[11px] mt-0.5" style={{ color:'#64748b' }}>
                    {m.movement_type === 'distributed' ? `→ ${m.sellers?.name}` : MOVEMENT_LABELS[m.movement_type]}
                    {' · '}{m.profiles?.full_name}
                  </p>
                </div>
                <span className="text-[10px] flex-shrink-0 mt-0.5" style={{ color:'#64748b' }}>
                  {formatTimeAgo(m.created_at)}
                </span>
              </div>
            ))}
            {recentMovements.length === 0 && (
              <p className="text-sm text-center py-8" style={{ color:'#64748b' }}>No activity yet</p>
            )}
          </div>
        </div>
      </div>

      {/* Sellers table */}
      <div className="card overflow-hidden">
        <div className="flex items-center justify-between px-5 py-4"
          style={{ borderBottom: '1px solid rgba(30,58,110,.5)' }}>
          <h3 className="text-sm font-semibold text-white">Sellers Overview</h3>
          <Link href="/sellers" className="btn-ghost btn-sm">Manage sellers →</Link>
        </div>
        <div className="overflow-x-auto">
          <table className="data-table">
            <thead>
              <tr>
                <th>Seller</th>
                <th>Stock value out</th>
                <th>Collected</th>
                <th>Outstanding</th>
                <th>Rate</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {sellers.map((s: any) => {
                const rate = collectionRate(Number(s.total_collected), Number(s.outstanding_balance))
                const { label, color } = ratingLabel(rate)
                return (
                  <tr key={s.id}>
                    <td>
                      <Link href={`/sellers/${s.id}`} className="flex items-center gap-2.5 hover:opacity-80">
                        <div className="avatar avatar-sm text-white text-xs font-bold"
                          style={{ background: s.avatar_color }}>
                          {getInitials(s.name)}
                        </div>
                        <span className="font-medium text-white">{s.name}</span>
                      </Link>
                    </td>
                    <td className="text-slate-300">{formatCurrency(s.total_distributed_value)}</td>
                    <td className="font-medium" style={{ color:'#34d399' }}>{formatCurrency(s.total_collected)}</td>
                    <td className="font-medium" style={{ color: Number(s.outstanding_balance) > 0 ? '#f87171' : '#34d399' }}>
                      {formatCurrency(s.outstanding_balance)}
                    </td>
                    <td>
                      <div className="flex items-center gap-2">
                        <div className="progress-track w-16">
                          <div className="progress-fill"
                            style={{ width: `${rate}%`, background: rate>=70?'#10b981':rate>=50?'#f59e0b':'#ef4444' }} />
                        </div>
                        <span className="text-xs" style={{ color:'#64748b' }}>{rate}%</span>
                      </div>
                    </td>
                    <td><Badge color={color as any}>{label}</Badge></td>
                  </tr>
                )
              })}
              {sellers.length === 0 && (
                <tr><td colSpan={6} className="text-center py-8" style={{ color:'#64748b' }}>No sellers found</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Recent payments */}
      <div className="card overflow-hidden">
        <div className="flex items-center justify-between px-5 py-4"
          style={{ borderBottom: '1px solid rgba(30,58,110,.5)' }}>
          <h3 className="text-sm font-semibold text-white">Recent Payments</h3>
          <Link href="/payments" className="btn-ghost btn-sm">All payments →</Link>
        </div>
        <div className="overflow-x-auto">
          <table className="data-table">
            <thead>
              <tr><th>From</th><th>Amount</th><th>Method</th><th>By</th><th>When</th></tr>
            </thead>
            <tbody>
              {recentPayments.map((p: any) => (
                <tr key={p.id}>
                  <td>
                    <div className="flex items-center gap-2">
                      <div className="avatar avatar-sm text-white text-xs font-bold"
                        style={{ background: p.sellers?.avatar_color || '#2563eb' }}>
                        {getInitials(p.sellers?.name || '?')}
                      </div>
                      <span className="text-white font-medium">{p.sellers?.name || 'Customer'}</span>
                    </div>
                  </td>
                  <td className="font-semibold" style={{ color:'#34d399' }}>{formatCurrency(p.amount)}</td>
                  <td><Badge color="blue">{PAYMENT_METHOD_LABELS[p.payment_method]}</Badge></td>
                  <td className="text-slate-400">{p.profiles?.full_name}</td>
                  <td className="text-slate-500 text-xs">{formatTimeAgo(p.created_at)}</td>
                </tr>
              ))}
              {recentPayments.length === 0 && (
                <tr><td colSpan={5} className="text-center py-8" style={{ color:'#64748b' }}>No payments yet</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}

function greeting() {
  const h = new Date().getHours()
  if (h < 12) return 'morning'
  if (h < 17) return 'afternoon'
  return 'evening'
}
