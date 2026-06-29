import { createServerSupabaseClient, getServerUser } from '@/lib/supabase/server'
import Topbar from '@/components/layout/Topbar'
import AnalyticsClient from './AnalyticsClient'
import Sidebar from '@/components/layout/Sidebar'
import { redirect } from 'next/navigation'

export const metadata = { title: 'Analytics' }

export default async function AnalyticsPage() {
  const profile = await getServerUser()
  if (!profile) redirect('/auth/login')
  if (!['owner', 'manager'].includes(profile.role)) redirect('/dashboard?error=unauthorized')

  const supabase = createServerSupabaseClient()

  const [
    { data: kpisRaw },
    { data: dailyRevenue },
    { data: sellerSummaries },
    { data: topMovements },
    { count: alertCount },
  ] = await Promise.all([
    supabase.rpc('get_dashboard_kpis'),
    supabase.from('daily_revenue').select('*').order('date').limit(30),
    supabase.from('seller_summary').select('*').eq('is_active', true).order('total_collected', { ascending: false }),
    supabase.from('stock_movements')
      .select('movement_type, quantity, total_value, products(name,category), created_at')
      .gte('created_at', new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString())
      .order('created_at', { ascending: false }),
    supabase.from('alerts').select('*', { count: 'exact', head: true }).eq('is_read', false),
  ])

  // Build category breakdown
  const catMap: Record<string, { distributed: number; value: number }> = {}
  for (const mv of topMovements || []) {
    if (mv.movement_type !== 'distributed') continue
    const cat = (mv as any).products?.category || 'Uncategorised'
    if (!catMap[cat]) catMap[cat] = { distributed: 0, value: 0 }
    catMap[cat].distributed += (mv as any).quantity
    catMap[cat].value += Number((mv as any).total_value) || 0
  }
  const categoryData = Object.entries(catMap)
    .map(([name, data]) => ({ name, ...data }))
    .sort((a, b) => b.distributed - a.distributed)

  // Format daily data
  const chartData = (dailyRevenue || []).map((d: any) => ({
    date: new Date(d.date).toLocaleDateString('en-ZA', { day: 'numeric', month: 'short' }),
    amount: Number(d.total_amount),
    transactions: d.transaction_count,
  }))

  return (
    <div className="flex min-h-screen">
      <Sidebar profile={profile} alertCount={alertCount ?? 0} />
      <div className="main-content flex-1 flex flex-col">
        <Topbar title="Analytics" profile={profile} alertCount={alertCount ?? 0} />
        <AnalyticsClient
          kpis={kpisRaw as any}
          chartData={chartData}
          sellerData={sellerSummaries || []}
          categoryData={categoryData}
        />
      </div>
    </div>
  )
}
