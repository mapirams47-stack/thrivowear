'use client'
import { useState } from 'react'
import Link from 'next/link'
import { usePathname, useRouter } from 'next/navigation'
import {
  LayoutDashboard, Users, Package, Truck, CreditCard,
  BarChart2, Bell, Settings, LogOut, UserCog,
  ShoppingCart, Menu, X, ChevronRight
} from 'lucide-react'
import { createClient } from '@/lib/supabase/client'
import { cn } from '@/lib/utils'
import type { Profile } from '@/types'
import { ROLE_LABELS } from '@/lib/utils'

interface NavItem {
  href: string
  label: string
  icon: React.ElementType
  badge?: number
  roles?: string[]
}

const NAV_ITEMS: (NavItem | { section: string })[] = [
  { section: 'Main' },
  { href: '/dashboard',     label: 'Dashboard',    icon: LayoutDashboard },
  { href: '/sellers',       label: 'Sellers',      icon: Users },
  { href: '/customers',     label: 'Customers',    icon: ShoppingCart },
  { href: '/inventory',     label: 'Inventory',    icon: Package },
  { section: 'Operations' },
  { href: '/distribution',  label: 'Distribution', icon: Truck },
  { href: '/payments',      label: 'Payments',     icon: CreditCard },
  { section: 'Insights' },
  { href: '/analytics',     label: 'Analytics',    icon: BarChart2,  roles: ['owner', 'manager'] },
  { href: '/employees',     label: 'Employees',    icon: UserCog,    roles: ['owner', 'manager'] },
  { href: '/notifications', label: 'Alerts',       icon: Bell },
  { section: 'System' },
  { href: '/settings',      label: 'Settings',     icon: Settings,   roles: ['owner'] },
]

interface SidebarProps {
  profile: Profile
  alertCount?: number
}

export default function Sidebar({ profile, alertCount = 0 }: SidebarProps) {
  const pathname = usePathname()
  const router = useRouter()
  const supabase = createClient()
  const [mobileOpen, setMobileOpen] = useState(false)

  const initials = profile.full_name.split(' ').map(w => w[0]).join('').toUpperCase().slice(0, 2)

  async function handleLogout() {
    await supabase.auth.signOut()
    router.push('/auth/login')
    router.refresh()
  }

  function isActive(href: string) {
    return pathname === href || (href !== '/dashboard' && pathname.startsWith(href))
  }

  function canSee(item: NavItem) {
    if (!item.roles) return true
    return item.roles.includes(profile.role)
  }

  const SidebarContent = () => (
    <>
      {/* Logo */}
      <div className="flex items-center gap-2.5 px-5 py-5 flex-shrink-0"
        style={{ borderBottom: '1px solid rgba(30,58,110,0.7)' }}>
        <div className="w-9 h-9 rounded-xl flex items-center justify-center flex-shrink-0"
          style={{ background: 'linear-gradient(135deg, #2563eb, #1d4ed8)', boxShadow: '0 4px 12px rgba(37,99,235,0.4)' }}>
          <Package className="w-5 h-5 text-white" />
        </div>
        <div>
          <div className="text-sm font-bold text-white leading-tight">
            Thrivo <span style={{ color: '#f0b429' }}>Wear</span>
          </div>
          <div className="text-[10px] font-medium tracking-wider uppercase" style={{ color: '#64748b' }}>
            Distribution Hub
          </div>
        </div>
        {/* Mobile close */}
        <button className="ml-auto lg:hidden text-slate-400 hover:text-white"
          onClick={() => setMobileOpen(false)}>
          <X className="w-5 h-5" />
        </button>
      </div>

      {/* Navigation */}
      <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-0.5">
        {NAV_ITEMS.map((item, i) => {
          if ('section' in item) {
            return (
              <div key={i} className="px-2 pt-5 pb-1.5 text-[10px] font-semibold uppercase tracking-widest first:pt-2"
                style={{ color: '#1e3a6e' }}>
                {item.section}
              </div>
            )
          }
          if (!canSee(item)) return null
          const Icon = item.icon
          const active = isActive(item.href)
          const showBadge = item.href === '/notifications' && alertCount > 0
          return (
            <Link key={item.href} href={item.href}
              onClick={() => setMobileOpen(false)}
              className={cn('nav-link', active && 'active')}>
              <Icon className="nav-icon" />
              <span className="flex-1">{item.label}</span>
              {showBadge && (
                <span className="ml-auto text-[10px] font-bold px-1.5 py-0.5 rounded-full min-w-[18px] text-center"
                  style={{ background: 'rgba(239,68,68,.2)', color: '#f87171' }}>
                  {alertCount > 99 ? '99+' : alertCount}
                </span>
              )}
              {active && !showBadge && <ChevronRight className="w-3 h-3 opacity-40" />}
            </Link>
          )
        })}
      </nav>

      {/* User profile + logout */}
      <div className="flex-shrink-0 p-3" style={{ borderTop: '1px solid rgba(30,58,110,0.7)' }}>
        <div className="flex items-center gap-2.5 px-2 py-2 rounded-lg mb-1.5"
          style={{ background: 'rgba(37,99,235,0.05)' }}>
          <div className="avatar avatar-sm text-white font-bold flex-shrink-0"
            style={{ background: profile.avatar_color }}>
            {initials}
          </div>
          <div className="flex-1 min-w-0">
            <div className="text-xs font-semibold text-white truncate">{profile.full_name}</div>
            <div className="text-[10px] capitalize" style={{ color: '#64748b' }}>
              {ROLE_LABELS[profile.role]}
            </div>
          </div>
        </div>
        <button onClick={handleLogout}
          className="nav-link w-full text-left hover:text-red-400"
          style={{ color: '#64748b' }}>
          <LogOut className="w-4 h-4" />
          <span>Sign out</span>
        </button>
      </div>
    </>
  )

  return (
    <>
      {/* Desktop sidebar */}
      <aside className="sidebar hidden lg:flex flex-col">
        <SidebarContent />
      </aside>

      {/* Mobile hamburger */}
      <button
        className="lg:hidden fixed top-4 left-4 z-50 btn-icon"
        style={{ background: 'rgba(10,22,40,0.9)', backdropFilter: 'blur(8px)' }}
        onClick={() => setMobileOpen(true)}
        aria-label="Open navigation">
        <Menu className="w-5 h-5 text-white" />
      </button>

      {/* Mobile sidebar overlay */}
      {mobileOpen && (
        <>
          <div className="lg:hidden fixed inset-0 z-40 bg-black/60 fade-in"
            onClick={() => setMobileOpen(false)} />
          <aside className="sidebar flex flex-col lg:hidden open z-50 slide-up"
            style={{ transform: 'translateX(0)' }}>
            <SidebarContent />
          </aside>
        </>
      )}
    </>
  )
}
