import { createServerSupabaseClient, getServerUser } from '@/lib/supabase/server'
import Topbar from '@/components/layout/Topbar'
import DashboardClient from './DashboardClient'

export const metadata = { title: 'Dashboard' }

export default async function DashboardPage() {
  const [profile, supabase] = await Promise.all([
    getServerUser(),
    Promise.resolve(createServerSupabaseClient()),
  ])

  // Parallel data fetching
  const [
    { data: kpisRaw },
    { data: sellers },
    { data: recentPayments },
    { data: recentMovements },
    { data: lowStock },
    { data: monthlyRevenue },
    { data: topProducts },
    { count: alertCount },
  ] = await Promise.all([
    supabase.rpc('get_dashboard_kpis'),
    supabase.from('seller_summary').select('*').eq('is_active', true).order('outstanding_balance', { ascending: false }),
    supabase.from('payments').select('*, sellers(name,avatar_color), profiles(full_name)').order('created_at', { ascending: false }).limit(6),
    supabase.from('stock_movements').select('*, products(name,image_url), sellers(name), profiles(full_name)').order('created_at', { ascending: false }).limit(8),
    supabase.from('inventory_view').select('id,name,total_stock,low_stock_threshold,unit_price,image_url').lte('available_stock', supabase.rpc).limit(5),
    supabase.from('daily_revenue').select('*').order('date', { ascending: true }).limit(30),
    supabase.from('stock_movements').select('product_id, products(name), quantity').eq('movement_type', 'sale').order('created_at', { ascending: false }).limit(50),
    supabase.from('alerts').select('*', { count: 'exact', head: true }).eq('is_read', false),
  ])

  // Compute monthly data for chart (last 6 months)
  const monthlyData = buildMonthlyData(recentPayments || [])

  return (
    <>
      <Topbar title="Dashboard" profile={profile!} alertCount={alertCount ?? 0} />
      <DashboardClient
        profile={profile!}
        kpis={kpisRaw as any}
        sellers={sellers || []}
        recentPayments={recentPayments || []}
        recentMovements={recentMovements || []}
        monthlyData={monthlyData}
      />
    </>
  )
}

function buildMonthlyData(payments: any[]) {
  const months: Record<string, number> = {}
  const now = new Date()
  // Pre-fill last 6 months with 0
  for (let i = 5; i >= 0; i--) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1)
    const key = d.toLocaleString('en-ZA', { month: 'short', year: '2-digit' })
    months[key] = 0
  }
  for (const p of payments) {
    const d = new Date(p.payment_date || p.created_at)
    const key = d.toLocaleString('en-ZA', { month: 'short', year: '2-digit' })
    if (key in months) months[key] = (months[key] || 0) + Number(p.amount)
  }
  return Object.entries(months).map(([month, amount]) => ({ month, amount }))
}
