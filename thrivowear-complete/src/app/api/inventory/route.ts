import { NextRequest } from 'next/server'
import { createServerSupabaseClient, getServerUser } from '@/lib/supabase/server'
import { productSchema } from '@/lib/validators/schemas'
import { logActivity } from '@/lib/utils/activity'
import { apiError, apiSuccess, getPaginationRange } from '@/lib/utils'

export async function GET(request: NextRequest) {
  const user = await getServerUser()
  if (!user) return apiError('Unauthorized', 401)

  const { searchParams } = new URL(request.url)
  const page     = parseInt(searchParams.get('page') || '1')
  const limit    = parseInt(searchParams.get('limit') || '20')
  const search   = searchParams.get('search') || ''
  const category = searchParams.get('category') || ''
  const lowStock = searchParams.get('low_stock') === 'true'

  const supabase = createServerSupabaseClient()
  const { from, to } = getPaginationRange(page, limit)

  let query = supabase.from('inventory_view').select('*', { count: 'exact' })

  if (search) query = query.textSearch('search_vector', search)
  if (category) query = query.eq('category', category)
  if (lowStock) query = query.eq('is_low_stock', true)

  const { data, error, count } = await query
    .order('name')
    .range(from, to)

  if (error) return apiError(error.message, 500)
  return apiSuccess({ items: data, total: count, page, limit })
}

export async function POST(request: NextRequest) {
  const user = await getServerUser()
  if (!user) return apiError('Unauthorized', 401)
  if (!['owner', 'manager', 'warehouse_staff'].includes(user.role))
    return apiError('Insufficient permissions', 403)

  const body = await request.json()
  const parsed = productSchema.safeParse(body)
  if (!parsed.success) return apiError(parsed.error.issues[0].message)

  const supabase = createServerSupabaseClient()
  const { data, error } = await supabase
    .from('products')
    .insert({ ...parsed.data, created_by: user.id, updated_by: user.id })
    .select()
    .single()

  if (error) {
    if (error.code === '23505') return apiError('A product with this SKU or barcode already exists')
    return apiError(error.message, 500)
  }

  await logActivity(user.id, {
    action: 'create_product',
    entityType: 'product', entityId: data.id, entityName: data.name,
    details: { name: data.name, sku: data.sku, unit_price: data.unit_price, total_stock: data.total_stock },
    request,
  })

  return apiSuccess(data, 201)
}
