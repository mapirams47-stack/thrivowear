import { NextRequest } from 'next/server'
import { createServerSupabaseClient, getServerUser } from '@/lib/supabase/server'
import { paymentSchema } from '@/lib/validators/schemas'
import { logActivity } from '@/lib/utils/activity'
import { apiError, apiSuccess, getPaginationRange } from '@/lib/utils'

export async function GET(request: NextRequest) {
  const user = await getServerUser()
  if (!user) return apiError('Unauthorized', 401)

  const { searchParams } = new URL(request.url)
  const page     = parseInt(searchParams.get('page') || '1')
  const limit    = parseInt(searchParams.get('limit') || '20')
  const seller   = searchParams.get('seller_id') || ''

  const supabase = createServerSupabaseClient()
  const { from, to } = getPaginationRange(page, limit)

  let query = supabase
    .from('payments')
    .select('*, sellers(name,avatar_color), customers(name), profiles(full_name)', { count: 'exact' })

  if (seller) query = query.eq('seller_id', seller)

  const { data, error, count } = await query
    .order('created_at', { ascending: false })
    .range(from, to)

  if (error) return apiError(error.message, 500)
  return apiSuccess({ items: data, total: count, page, limit })
}

export async function POST(request: NextRequest) {
  const user = await getServerUser()
  if (!user) return apiError('Unauthorized', 401)
  if (!['owner', 'manager', 'sales_staff'].includes(user.role))
    return apiError('Insufficient permissions', 403)

  const body = await request.json()
  const parsed = paymentSchema.safeParse(body)
  if (!parsed.success) return apiError(parsed.error.issues[0].message)

  const supabase = createServerSupabaseClient()

  const insertData: Record<string, any> = {
    amount: parsed.data.amount,
    payment_method: parsed.data.payment_method,
    reference_no: parsed.data.reference_no || null,
    notes: parsed.data.notes || null,
    payment_date: parsed.data.payment_date,
    created_by: user.id,
    status: 'completed',
  }
  if (parsed.data.seller_id)   insertData.seller_id   = parsed.data.seller_id
  if (parsed.data.customer_id) insertData.customer_id = parsed.data.customer_id

  const { data, error } = await supabase
    .from('payments')
    .insert(insertData)
    .select('*, sellers(name)')
    .single()

  if (error) return apiError(error.message, 500)

  await logActivity(user.id, {
    action: 'record_payment',
    entityType: 'payment', entityId: data.id,
    entityName: data.sellers?.name,
    details: { amount: data.amount, method: data.payment_method },
    request,
  })

  return apiSuccess(data, 201)
}
