'use client'
import { useState, useRef, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { Search, Bell, X } from 'lucide-react'
import { createClient } from '@/lib/supabase/client'
import type { Profile } from '@/types'

interface TopbarProps {
  title: string
  profile: Profile
  alertCount?: number
}

export default function Topbar({ title, profile, alertCount = 0 }: TopbarProps) {
  const router = useRouter()
  const supabase = createClient()
  const [query, setQuery] = useState('')
  const [results, setResults] = useState<any[]>([])
  const [searching, setSearching] = useState(false)
  const searchRef = useRef<HTMLDivElement>(null)

  // Close search on outside click
  useEffect(() => {
    function handler(e: MouseEvent) {
      if (searchRef.current && !searchRef.current.contains(e.target as Node)) {
        setResults([])
        setQuery('')
      }
    }
    document.addEventListener('mousedown', handler)
    return () => document.removeEventListener('mousedown', handler)
  }, [])

  async function handleSearch(q: string) {
    setQuery(q)
    if (q.length < 2) { setResults([]); return }
    setSearching(true)
    const [{ data: products }, { data: sellers }, { data: customers }] = await Promise.all([
      supabase.from('products').select('id,name,sku,category').textSearch('search_vector', q).limit(3),
      supabase.from('sellers').select('id,name,location').ilike('name', `%${q}%`).limit(2),
      supabase.from('customers').select('id,name,phone').ilike('name', `%${q}%`).limit(2),
    ])
    const combined = [
      ...(products || []).map(p => ({ ...p, _type: 'product', _href: `/inventory` })),
      ...(sellers  || []).map(s => ({ ...s, _type: 'seller',  _href: `/sellers`   })),
      ...(customers|| []).map(c => ({ ...c, _type: 'customer',_href: `/customers` })),
    ]
    setResults(combined)
    setSearching(false)
  }

  const typeColors: Record<string, string> = {
    product: 'bg-blue-900/40 text-blue-300',
    seller: 'bg-green-900/40 text-green-300',
    customer: 'bg-amber-900/40 text-amber-300',
  }

  return (
    <header className="topbar">
      <h1 className="text-base font-semibold text-white flex-1 pl-10 lg:pl-0">{title}</h1>

      {/* Global search */}
      <div ref={searchRef} className="relative hidden sm:block">
        <div className="flex items-center gap-2 px-3 py-2 rounded-lg text-sm w-56 cursor-text transition-all"
          style={{ background: 'rgba(15,32,64,.8)', border: '1px solid rgba(30,58,110,.7)' }}>
          <Search className="w-3.5 h-3.5 flex-shrink-0" style={{ color: '#64748b' }} />
          <input
            value={query}
            onChange={e => handleSearch(e.target.value)}
            placeholder="Search products, sellers…"
            className="flex-1 bg-transparent text-sm outline-none text-slate-200 placeholder-slate-500 min-w-0"
            aria-label="Global search"
          />
          {query && (
            <button onClick={() => { setQuery(''); setResults([]) }} aria-label="Clear search">
              <X className="w-3.5 h-3.5 text-slate-500 hover:text-slate-300" />
            </button>
          )}
        </div>

        {/* Results dropdown */}
        {results.length > 0 && (
          <div className="absolute top-full left-0 right-0 mt-1.5 rounded-xl overflow-hidden z-50 shadow-xl"
            style={{ background: '#0f2040', border: '1px solid rgba(30,58,110,.9)', minWidth: '280px' }}>
            {results.map(r => (
              <button key={r.id} onClick={() => { router.push(r._href); setResults([]); setQuery('') }}
                className="flex items-center gap-3 w-full px-4 py-3 text-left hover:bg-blue-900/20 transition-colors">
                <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full uppercase ${typeColors[r._type]}`}>
                  {r._type}
                </span>
                <span className="text-sm text-slate-200 truncate">{r.name}</span>
                {r.sku && <span className="text-xs text-slate-500 ml-auto">{r.sku}</span>}
                {r.location && <span className="text-xs text-slate-500 ml-auto">{r.location}</span>}
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Alert bell */}
      <button onClick={() => router.push('/notifications')}
        className="relative w-9 h-9 rounded-lg flex items-center justify-center transition-all"
        style={{ background: 'rgba(15,32,64,.8)', border: '1px solid rgba(30,58,110,.7)' }}
        aria-label="View alerts">
        <Bell className="w-4 h-4 text-slate-400" />
        {alertCount > 0 && (
          <span className="absolute -top-0.5 -right-0.5 w-4 h-4 rounded-full text-[9px] font-bold flex items-center justify-center"
            style={{ background: '#ef4444', color: '#fff', border: '2px solid #0a1628' }}>
            {alertCount > 9 ? '9+' : alertCount}
          </span>
        )}
      </button>
    </header>
  )
}
