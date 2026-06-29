import { createServerSupabaseClient, getServerUser } from '@/lib/supabase/server'
import Topbar from '@/components/layout/Topbar'
import InventoryClient from './InventoryClient'
import Sidebar from '@/components/layout/Sidebar'

export const metadata = { title: 'Inventory' }

export default async function InventoryPage() {
  const [profile, supabase] = [await getServerUser(), createServerSupabaseClient()]

  const [{ data: products }, { data: categories }, { count: alertCount }] = await Promise.all([
    supabase.from('inventory_view').select('*').order('name'),
    supabase.from('products').select('category').not('category', 'is', null),
    supabase.from('alerts').select('*', { count: 'exact', head: true }).eq('is_read', false),
  ])

  const uniqueCategories = [...new Set((categories || []).map((c: any) => c.category).filter(Boolean))]

  return (
    <div className="flex min-h-screen">
      <Sidebar profile={profile!} alertCount={alertCount ?? 0} />
      <div className="main-content flex-1 flex flex-col">
        <Topbar title="Inventory" profile={profile!} alertCount={alertCount ?? 0} />
        <InventoryClient
          products={products || []}
          categories={uniqueCategories}
          profile={profile!}
        />
      </div>
    </div>
  )
}
