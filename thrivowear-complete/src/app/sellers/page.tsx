import { createServerSupabaseClient, getServerUser } from '@/lib/supabase/server'
import Topbar from '@/components/layout/Topbar'
import SellersClient from './SellersClient'

export const metadata = { title: 'Sellers' }

export default async function SellersPage() {
  const [profile, supabase] = [await getServerUser(), createServerSupabaseClient()]

  const { data: sellers } = await supabase
    .from('seller_summary')
    .select('*')
    .order('name')

  const { count: alertCount } = await supabase
    .from('alerts').select('*', { count: 'exact', head: true }).eq('is_read', false)

  return (
    <>
      <Topbar title="Sellers" profile={profile!} alertCount={alertCount ?? 0} />
      <SellersClient sellers={sellers || []} profile={profile!} />
    </>
  )
}
