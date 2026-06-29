import { createServerSupabaseClient, getServerUser } from '@/lib/supabase/server'
import Topbar from '@/components/layout/Topbar'
import AlertsClient from './AlertsClient'
import Sidebar from '@/components/layout/Sidebar'

export const metadata = { title: 'Notifications' }

export default async function NotificationsPage() {
  const profile = await getServerUser()!
  const supabase = createServerSupabaseClient()

  const [{ data: alerts }, { count: alertCount }] = await Promise.all([
    supabase.from('alerts').select('*').order('created_at', { ascending: false }).limit(50),
    supabase.from('alerts').select('*', { count: 'exact', head: true }).eq('is_read', false),
  ])

  return (
    <div className="flex min-h-screen">
      <Sidebar profile={profile!} alertCount={alertCount ?? 0} />
      <div className="main-content flex-1 flex flex-col">
        <Topbar title="Notifications" profile={profile!} alertCount={alertCount ?? 0} />
        <AlertsClient alerts={alerts || []} />
      </div>
    </div>
  )
}
