import { NextRequest } from 'next/server'
import { createServerSupabaseClient, getServerUser, createAdminSupabaseClient } from '@/lib/supabase/server'
import { employeeInviteSchema } from '@/lib/validators/schemas'
import { logActivity } from '@/lib/utils/activity'
import { apiError, apiSuccess } from '@/lib/utils'

export async function GET(request: NextRequest) {
  const user = await getServerUser()
  if (!user) return apiError('Unauthorized', 401)
  if (!['owner', 'manager'].includes(user.role)) return apiError('Insufficient permissions', 403)

  const supabase = createServerSupabaseClient()
  const { data, error } = await supabase
    .from('profiles')
    .select('*')
    .order('created_at', { ascending: false })

  if (error) return apiError(error.message, 500)
  return apiSuccess(data)
}

export async function POST(request: NextRequest) {
  const user = await getServerUser()
  if (!user) return apiError('Unauthorized', 401)
  if (user.role !== 'owner') return apiError('Only owners can invite employees', 403)

  const body = await request.json()
  const parsed = employeeInviteSchema.safeParse(body)
  if (!parsed.success) return apiError(parsed.error.issues[0].message)

  const adminSupabase = createAdminSupabaseClient()

  // Send invite via Supabase Auth (user receives email to set password)
  const { data: authData, error: authError } = await adminSupabase.auth.admin.inviteUserByEmail(
    parsed.data.email,
    {
      data: { full_name: parsed.data.full_name, role: parsed.data.role },
      redirectTo: `${process.env.NEXT_PUBLIC_APP_URL}/auth/login`,
    }
  )

  if (authError) {
    if (authError.message.includes('already been registered'))
      return apiError('A user with this email already exists')
    return apiError(authError.message, 500)
  }

  // Create profile record
  const { error: profileError } = await adminSupabase.from('profiles').upsert({
    id: authData.user.id,
    full_name: parsed.data.full_name,
    email: parsed.data.email,
    role: parsed.data.role,
    phone: parsed.data.phone || null,
    invited_by: user.id,
  })

  if (profileError) return apiError(profileError.message, 500)

  await logActivity(user.id, {
    action: 'create_employee',
    entityType: 'profile', entityId: authData.user.id,
    entityName: parsed.data.full_name,
    details: { email: parsed.data.email, role: parsed.data.role },
    request,
  })

  return apiSuccess({ message: `Invitation sent to ${parsed.data.email}` }, 201)
}
