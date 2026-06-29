import { redirect } from 'next/navigation'
import { getServerUser } from '@/lib/supabase/server'
import { createServerSupabaseClient } from '@/lib/supabase/server'
import Sidebar from '@/components/layout/Sidebar'

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const profile = await getServerUser()
  if (!profile) redirect('/auth/login')
  if (!profile.is_active) redirect('/auth/login?error=deactivated')

  // Get unread alert count
  const supabase = createServerSupabaseClient()
  const { count } = await supabase
    .from('alerts')
    .select('*', { count: 'exact', head: true })
    .eq('is_read', false)

  return (
    <div className="flex min-h-screen">
      <Sidebar profile={profile} alertCount={count ?? 0} />
      <div className="main-content flex-1 flex flex-col">
        {children}
      </div>
    </div>
  )
}
