import { NextRequest } from 'next/server'
import { createServerSupabaseClient, getServerUser } from '@/lib/supabase/server'
import { stockMovementSchema } from '@/lib/validators/schemas'
import { logActivity } from '@/lib/utils/activity'
import { apiError, apiSuccess, getPaginationRange } from '@/lib/utils'
import { v4 as uuidv4 } from 'uuid'

export async function GET(request: NextRequest) {
  const user = await getServerUser()
  if (!user) return apiError('Unauthorized', 401)

  const { searchParams } = new URL(request.url)
  const page       = parseInt(searchParams.get('page') || '1')
  const limit      = parseInt(searchParams.get('limit') || '20')
  const seller     = searchParams.get('seller_id') || ''
  const product    = searchParams.get('product_id') || ''
  const mvType     = searchParams.get('type') || ''

  const supabase = createServerSupabaseClient()
  const { from, to } = getPaginationRange(page, limit)

  let query = supabase
    .from('stock_movements')
    .select('*, products(name,sku,image_url), sellers(name,avatar_color), customers(name), profiles(full_name)', { count: 'exact' })

  if (seller)  query = query.eq('seller_id', seller)
  if (product) query = query.eq('product_id', product)
  if (mvType)  query = query.eq('movement_type', mvType)

  const { data, error, count } = await query
    .order('created_at', { ascending: false })
    .range(from, to)

  if (error) return apiError(error.message, 500)
  return apiSuccess({ items: data, total: count, page, limit })
}

export async function POST(request: NextRequest) {
  const user = await getServerUser()
  if (!user) return apiError('Unauthorized', 401)

  const body = await request.json()

  // Support batch: array of movements or single
  const movements = Array.isArray(body) ? body : [body]

  const results = []
  const batchId = uuidv4()
  const supabase = createServerSupabaseClient()

  for (const mv of movements) {
    const parsed = stockMovementSchema.safeParse(mv)
    if (!parsed.success) return apiError(parsed.error.issues[0].message)

    const { data: product } = await supabase
      .from('products')
      .select('total_stock, name, unit_price, unit_cost')
      .eq('id', parsed.data.product_id)
      .single()

    if (!product) return apiError(`Product not found: ${parsed.data.product_id}`)

    // Check sufficient stock for outgoing movements
    if (['distributed', 'damaged', 'sale'].includes(parsed.data.movement_type)) {
      if (product.total_stock < parsed.data.quantity) {
        return apiError(`Insufficient stock for "${product.name}". Available: ${product.total_stock}, requested: ${parsed.data.quantity}`)
      }
    }

    const unitPrice = parsed.data.unit_price ?? product.unit_price
    const totalValue = unitPrice * parsed.data.quantity

    const insertData: Record<string, any> = {
      product_id: parsed.data.product_id,
      movement_type: parsed.data.movement_type,
      quantity: parsed.data.quantity,
      unit_price: unitPrice,
      unit_cost: product.unit_cost,
      total_value: totalValue,
      reference_no: parsed.data.reference_no || null,
      notes: parsed.data.notes || null,
      batch_id: movements.length > 1 ? batchId : null,
      created_by: user.id,
    }
    if (parsed.data.seller_id)   insertData.seller_id   = parsed.data.seller_id
    if (parsed.data.customer_id) insertData.customer_id = parsed.data.customer_id

    const { data, error } = await supabase
      .from('stock_movements')
      .insert(insertData)
      .select()
      .single()

    if (error) return apiError(error.message, 500)
    results.push(data)
  }

  const actionMap: Record<string, string> = {
    received: 'receive_stock', distributed: 'distribute_stock',
    returned: 'return_stock',  damaged: 'damage_stock',
    sale: 'distribute_stock',  adjustment: 'distribute_stock',
  }

  await logActivity(user.id, {
    action: actionMap[movements[0].movement_type] || 'distribute_stock',
    entityType: 'stock_movement',
    entityId: results[0]?.id,
    details: { count: results.length, batch_id: batchId },
    request,
  })

  return apiSuccess(results.length === 1 ? results[0] : results, 201)
}
