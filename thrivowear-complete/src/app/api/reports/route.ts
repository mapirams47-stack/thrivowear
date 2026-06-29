import { NextRequest } from 'next/server'
import { createServerSupabaseClient, getServerUser } from '@/lib/supabase/server'
import { apiError, apiSuccess } from '@/lib/utils'

export async function GET(request: NextRequest) {
  const user = await getServerUser()
  if (!user) return apiError('Unauthorized', 401)
  if (!['owner', 'manager'].includes(user.role))
    return apiError('Insufficient permissions', 403)

  const { searchParams } = new URL(request.url)
  const range = searchParams.get('range') || '30' // days

  const supabase = createServerSupabaseClient()
  const fromDate = new Date()
  fromDate.setDate(fromDate.getDate() - parseInt(range))

  const [
    { data: kpis },
    { data: dailyRevenue },
    { data: topSellers },
    { data: topProducts },
    { data: paymentMethods },
    { data: categoryDistribution },
  ] = await Promise.all([
    supabase.rpc('get_dashboard_kpis'),
    supabase.from('daily_revenue').select('*').gte('date', fromDate.toISOString().split('T')[0]).order('date'),
    supabase.from('seller_summary').select('name,total_collected,outstanding_balance,total_distributed_qty').eq('is_active', true).order('total_collected', { ascending: false }).limit(10),
    supabase.from('stock_movements')
      .select('product_id, products(name,category), quantity, total_value')
      .eq('movement_type', 'distributed')
      .gte('created_at', fromDate.toISOString())
      .limit(100),
    supabase.from('payments')
      .select('payment_method, amount')
      .gte('created_at', fromDate.toISOString()),
    supabase.from('stock_movements')
      .select('products(category), quantity')
      .eq('movement_type', 'distributed')
      .gte('created_at', fromDate.toISOString()),
  ])

  // Aggregate top products
  const productMap: Record<string, { name: string; qty: number; value: number }> = {}
  for (const mv of topProducts || []) {
    const p = (mv as any).products
    if (!p) continue
    if (!productMap[p.name]) productMap[p.name] = { name: p.name, qty: 0, value: 0 }
    productMap[p.name].qty   += (mv as any).quantity
    productMap[p.name].value += Number((mv as any).total_value) || 0
  }
  const topProductsList = Object.values(productMap).sort((a, b) => b.qty - a.qty).slice(0, 5)

  // Aggregate payment methods
  const methodMap: Record<string, number> = {}
  for (const p of paymentMethods || []) {
    const key = (p as any).payment_method
    methodMap[key] = (methodMap[key] || 0) + Number((p as any).amount)
  }

  // Aggregate categories
  const catMap: Record<string, number> = {}
  for (const mv of categoryDistribution || []) {
    const cat = (mv as any).products?.category || 'Unknown'
    catMap[cat] = (catMap[cat] || 0) + (mv as any).quantity
  }

  return apiSuccess({
    kpis,
    daily_revenue: dailyRevenue,
    top_sellers: topSellers,
    top_products: topProductsList,
    payment_methods: Object.entries(methodMap).map(([method, amount]) => ({ method, amount })),
    category_distribution: Object.entries(catMap).map(([category, quantity]) => ({ category, quantity })),
  })
}
