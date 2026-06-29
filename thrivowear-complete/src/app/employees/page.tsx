import { createServerSupabaseClient, getServerUser } from '@/lib/supabase/server'
import Topbar from '@/components/layout/Topbar'
import EmployeesClient from './EmployeesClient'
import Sidebar from '@/components/layout/Sidebar'
import { redirect } from 'next/navigation'

export const metadata = { title: 'Employees' }

export default async function EmployeesPage() {
  const profile = await getServerUser()
  if (!profile) redirect('/auth/login')
  if (!['owner', 'manager'].includes(profile.role)) redirect('/dashboard?error=unauthorized')

  const supabase = createServerSupabaseClient()
  const [{ data: employees }, { data: recentLogs }, { count: alertCount }] = await Promise.all([
    supabase.from('profiles').select('*').order('created_at', { ascending: false }),
    supabase.from('activity_logs')
      .select('*, profiles(full_name, avatar_color, role)')
      .order('created_at', { ascending: false })
      .limit(30),
    supabase.from('alerts').select('*', { count: 'exact', head: true }).eq('is_read', false),
  ])

  return (
    <div className="flex min-h-screen">
      <Sidebar profile={profile} alertCount={alertCount ?? 0} />
      <div className="main-content flex-1 flex flex-col">
        <Topbar title="Employees" profile={profile} alertCount={alertCount ?? 0} />
        <EmployeesClient
          employees={employees || []}
          activityLogs={recentLogs || []}
          profile={profile}
        />
      </div>
    </div>
  )
}
