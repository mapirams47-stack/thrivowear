import { NextRequest } from 'next/server'
import { createServerSupabaseClient, getServerUser } from '@/lib/supabase/server'
import { sellerSchema } from '@/lib/validators/schemas'
import { logActivity } from '@/lib/utils/activity'
import { apiError, apiSuccess } from '@/lib/utils'

export async function GET() {
  const user = await getServerUser()
  if (!user) return apiError('Unauthorized', 401)
  const supabase = createServerSupabaseClient()
  const { data, error } = await supabase.from('seller_summary').select('*').order('name')
  if (error) return apiError(error.message, 500)
  return apiSuccess(data)
}

export async function POST(request: NextRequest) {
  const user = await getServerUser()
  if (!user) return apiError('Unauthorized', 401)
  if (!['owner', 'manager', 'sales_staff'].includes(user.role))
    return apiError('Insufficient permissions', 403)

  const body = await request.json()
  const parsed = sellerSchema.safeParse(body)
  if (!parsed.success) return apiError(parsed.error.issues[0].message)

  const supabase = createServerSupabaseClient()
  const { data, error } = await supabase
    .from('sellers')
    .insert({
      ...parsed.data,
      avatar_color: body.avatar_color || '#2563eb',
      created_by: user.id,
    })
    .select()
    .single()

  if (error) return apiError(error.message, 500)

  await logActivity(user.id, {
    action: 'create_seller',
    entityType: 'seller', entityId: data.id, entityName: data.name,
    request,
  })

  return apiSuccess(data, 201)
}
