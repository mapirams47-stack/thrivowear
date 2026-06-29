import { NextRequest } from 'next/server'
import { createServerSupabaseClient, getServerUser } from '@/lib/supabase/server'
import { customerSchema } from '@/lib/validators/schemas'
import { logActivity } from '@/lib/utils/activity'
import { apiError, apiSuccess, getPaginationRange } from '@/lib/utils'

export async function GET(request: NextRequest) {
  const user = await getServerUser()
  if (!user) return apiError('Unauthorized', 401)

  const { searchParams } = new URL(request.url)
  const page   = parseInt(searchParams.get('page') || '1')
  const limit  = parseInt(searchParams.get('limit') || '20')
  const search = searchParams.get('search') || ''

  const supabase = createServerSupabaseClient()
  const { from, to } = getPaginationRange(page, limit)

  let query = supabase
    .from('customers')
    .select('*', { count: 'exact' })
    .eq('is_active', true)

  if (search) query = query.textSearch('search_vector', search)

  const { data, error, count } = await query.order('name').range(from, to)
  if (error) return apiError(error.message, 500)
  return apiSuccess({ items: data, total: count, page, limit })
}

export async function POST(request: NextRequest) {
  const user = await getServerUser()
  if (!user) return apiError('Unauthorized', 401)

  const body = await request.json()
  const parsed = customerSchema.safeParse(body)
  if (!parsed.success) return apiError(parsed.error.issues[0].message)

  const supabase = createServerSupabaseClient()
  const { data, error } = await supabase
    .from('customers')
    .insert({ ...parsed.data, created_by: user.id })
    .select()
    .single()

  if (error) return apiError(error.message, 500)

  await logActivity(user.id, {
    action: 'create_customer',
    entityType: 'customer', entityId: data.id, entityName: data.name,
    request,
  })

  return apiSuccess(data, 201)
}
