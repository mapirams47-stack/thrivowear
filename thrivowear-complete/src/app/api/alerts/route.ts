import { NextRequest } from 'next/server'
import { createServerSupabaseClient, getServerUser } from '@/lib/supabase/server'
import { apiError, apiSuccess } from '@/lib/utils'

export async function GET(request: NextRequest) {
  const user = await getServerUser()
  if (!user) return apiError('Unauthorized', 401)

  const { searchParams } = new URL(request.url)
  const unreadOnly = searchParams.get('unread') === 'true'

  const supabase = createServerSupabaseClient()
  let query = supabase.from('alerts').select('*').order('created_at', { ascending: false }).limit(50)

  if (unreadOnly) query = query.eq('is_read', false)

  const { data, error } = await query
  if (error) return apiError(error.message, 500)
  return apiSuccess(data)
}

export async function PATCH(request: NextRequest) {
  const user = await getServerUser()
  if (!user) return apiError('Unauthorized', 401)

  const body = await request.json()
  const { ids, action } = body as { ids: string[]; action: 'read' | 'resolve' }

  if (!ids?.length) return apiError('No alert IDs provided')

  const supabase = createServerSupabaseClient()

  const updateData =
    action === 'resolve'
      ? { is_resolved: true, is_read: true, resolved_by: user.id, resolved_at: new Date().toISOString() }
      : { is_read: true, read_by: user.id }

  const { error } = await supabase
    .from('alerts')
    .update(updateData)
    .in('id', ids)

  if (error) return apiError(error.message, 500)
  return apiSuccess({ updated: ids.length })
}
