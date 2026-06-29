'use client'
import { useState, useMemo } from 'react'
import { useRouter } from 'next/navigation'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { Plus, Search, Phone, MapPin, Mail, ArrowLeft, TrendingUp, Package, DollarSign } from 'lucide-react'
import toast from 'react-hot-toast'
import Modal from '@/components/ui/Modal'
import { Badge, EmptyState, Spinner } from '@/components/ui/index'
import {
  formatCurrency, getInitials, collectionRate,
  ratingLabel, ratingStars, formatDate, PAYMENT_METHOD_LABELS
} from '@/lib/utils'
import { sellerSchema, type SellerInput } from '@/lib/validators/schemas'
import type { Profile } from '@/types'

const AVATAR_COLORS = [
  '#2563eb','#059669','#7c3aed','#d97706','#dc2626',
  '#0891b2','#db2777','#65a30d','#ea580c','#6366f1',
]

export default function SellersClient({ sellers, profile }: { sellers: any[]; profile: Profile }) {
  const router = useRouter()
  const [search, setSearch] = useState('')
  const [selected, setSelected] = useState<any>(null)
  const [addOpen, setAddOpen] = useState(false)
  const [saving, setSaving] = useState(false)
  const [sellerPayments, setSellerPayments] = useState<any[]>([])
  const [sellerMovements, setSellerMovements] = useState<any[]>([])
  const [detailLoading, setDetailLoading] = useState(false)
  const [avatarColor, setAvatarColor] = useState(AVATAR_COLORS[0])

  const canWrite = ['owner', 'manager', 'sales_staff'].includes(profile.role)

  const { register, handleSubmit, reset, formState: { errors } } = useForm<SellerInput>({
    resolver: zodResolver(sellerSchema),
  })

  const filtered = useMemo(() =>
    sellers.filter(s =>
      s.name.toLowerCase().includes(search.toLowerCase()) ||
      (s.location || '').toLowerCase().includes(search.toLowerCase())
    ), [sellers, search])

  async function onAddSeller(data: SellerInput) {
    setSaving(true)
    try {
      const res = await fetch('/api/sellers', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...data, avatar_color: avatarColor }),
      })
      const json = await res.json()
      if (!res.ok) throw new Error(json.error)
      toast.success(`${data.name} added successfully`)
      setAddOpen(false)
      reset()
      router.refresh()
    } catch (err: any) {
      toast.error(err.message || 'Failed to add seller')
    } finally {
      setSaving(false)
    }
  }

  async function openSellerDetail(seller: any) {
    setSelected(seller)
    setDetailLoading(true)
    try {
      const [payRes, mvRes] = await Promise.all([
        fetch(`/api/payments?seller_id=${seller.id}&limit=10`),
        fetch(`/api/stock-movements?seller_id=${seller.id}&limit=10`),
      ])
      const [payData, mvData] = await Promise.all([payRes.json(), mvRes.json()])
      setSellerPayments(payData.data?.items || [])
      setSellerMovements(mvData.data?.items || [])
    } catch {
      toast.error('Failed to load seller details')
    } finally {
      setDetailLoading(false)
    }
  }

  // ── DETAIL VIEW ─────────────────────────────────────────────────────────
  if (selected) {
    const rate = collectionRate(Number(selected.total_collected), Number(selected.outstanding_balance))
    const { label, color } = ratingLabel(rate)

    return (
      <div className="page-container">
        <button onClick={() => setSelected(null)} className="btn-ghost btn-sm mb-4 -ml-1">
          <ArrowLeft className="w-4 h-4" /> Back to sellers
        </button>

        {/* Hero card */}
        <div className="card overflow-hidden mb-4">
          <div className="p-6" style={{ background: 'linear-gradient(135deg, rgba(37,99,235,.1), rgba(15,32,64,.5))' }}>
            <div className="flex items-start gap-4">
              <div className="avatar avatar-xl text-white font-bold text-2xl"
                style={{ background: selected.avatar_color }}>
                {getInitials(selected.name)}
              </div>
              <div className="flex-1">
                <div className="flex items-center gap-3 flex-wrap">
                  <h2 className="text-xl font-bold text-white">{selected.name}</h2>
                  <Badge color={color as any}>{label}</Badge>
                </div>
                <div className="text-amber-400 text-sm mt-1">{ratingStars(rate)}</div>
                <div className="flex flex-wrap gap-4 mt-3">
                  {selected.phone && (
                    <span className="flex items-center gap-1.5 text-sm" style={{ color: '#94a3b8' }}>
                      <Phone className="w-3.5 h-3.5" />{selected.phone}
                    </span>
                  )}
                  {selected.location && (
                    <span className="flex items-center gap-1.5 text-sm" style={{ color: '#94a3b8' }}>
                      <MapPin className="w-3.5 h-3.5" />{selected.location}
                    </span>
                  )}
                  {selected.email && (
                    <span className="flex items-center gap-1.5 text-sm" style={{ color: '#94a3b8' }}>
                      <Mail className="w-3.5 h-3.5" />{selected.email}
                    </span>
                  )}
                </div>
              </div>
            </div>
          </div>

          {/* KPI strip */}
          <div className="grid grid-cols-2 md:grid-cols-4 divide-x divide-y md:divide-y-0"
            style={{ borderTop: '1px solid rgba(30,58,110,.5)', borderColor: 'rgba(30,58,110,.5)' }}>
            {[
              { label: 'Stock Distributed', value: `${selected.total_distributed_qty} units`, color: '#60a5fa' },
              { label: 'Total Collected',   value: formatCurrency(selected.total_collected),   color: '#34d399' },
              { label: 'Outstanding',       value: formatCurrency(selected.outstanding_balance), color: selected.outstanding_balance > 0 ? '#f87171' : '#34d399' },
              { label: 'Collection Rate',   value: `${rate}%`, color: rate >= 70 ? '#34d399' : rate >= 50 ? '#fbbf24' : '#f87171' },
            ].map(k => (
              <div key={k.label} className="p-4 text-center">
                <div className="text-xl font-bold" style={{ color: k.color }}>{k.value}</div>
                <div className="text-xs mt-0.5 uppercase tracking-wider" style={{ color: '#64748b' }}>{k.label}</div>
              </div>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {/* Payment history */}
          <div className="card overflow-hidden">
            <div className="px-5 py-3.5" style={{ borderBottom: '1px solid rgba(30,58,110,.5)' }}>
              <h3 className="text-sm font-semibold text-white">Payment History</h3>
            </div>
            {detailLoading ? (
              <div className="flex items-center justify-center py-10"><Spinner size="md" /></div>
            ) : sellerPayments.length === 0 ? (
              <EmptyState title="No payments yet" description="Payments from this seller will appear here." />
            ) : (
              <div>
                {sellerPayments.map((p: any) => (
                  <div key={p.id} className="stat-row px-5">
                    <div>
                      <div className="text-sm text-white font-medium">{formatCurrency(p.amount)}</div>
                      <div className="text-xs mt-0.5" style={{ color: '#64748b' }}>
                        {PAYMENT_METHOD_LABELS[p.payment_method]} · {formatDate(p.payment_date)}
                      </div>
                    </div>
                    <Badge color="green">Collected</Badge>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Stock history */}
          <div className="card overflow-hidden">
            <div className="px-5 py-3.5" style={{ borderBottom: '1px solid rgba(30,58,110,.5)' }}>
              <h3 className="text-sm font-semibold text-white">Stock History</h3>
            </div>
            {detailLoading ? (
              <div className="flex items-center justify-center py-10"><Spinner size="md" /></div>
            ) : sellerMovements.length === 0 ? (
              <EmptyState title="No movements" description="Stock distributions will appear here." />
            ) : (
              <div>
                {sellerMovements.map((m: any) => (
                  <div key={m.id} className="stat-row px-5">
                    <div className="flex items-center gap-2.5">
                      <div className="w-1.5 h-1.5 rounded-full flex-shrink-0"
                        style={{ background: m.movement_type === 'distributed' ? '#2563eb' : m.movement_type === 'returned' ? '#10b981' : '#f59e0b' }} />
                      <div>
                        <div className="text-sm text-white">{m.quantity} × {m.products?.name}</div>
                        <div className="text-xs mt-0.5" style={{ color: '#64748b' }}>{formatDate(m.created_at)}</div>
                      </div>
                    </div>
                    <span className="text-sm font-medium" style={{ color: '#94a3b8' }}>
                      {formatCurrency(m.total_value)}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    )
  }

  // ── LIST VIEW ─────────────────────────────────────────────────────────────
  return (
    <div className="page-container">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h2 className="section-title">Sellers</h2>
          <p className="section-sub">{sellers.length} active distribution agents</p>
        </div>
        {canWrite && (
          <button onClick={() => setAddOpen(true)} className="btn-primary">
            <Plus className="w-4 h-4" /> Add seller
          </button>
        )}
      </div>

      {/* Search */}
      <div className="flex items-center gap-2 px-3 py-2 rounded-lg mb-6 max-w-xs"
        style={{ background: 'rgba(15,32,64,.8)', border: '1px solid rgba(30,58,110,.7)' }}>
        <Search className="w-4 h-4 flex-shrink-0" style={{ color: '#64748b' }} />
        <input value={search} onChange={e => setSearch(e.target.value)}
          placeholder="Search by name or location…"
          className="flex-1 bg-transparent text-sm outline-none text-slate-200 placeholder-slate-500" />
      </div>

      {/* Cards grid */}
      {filtered.length === 0 ? (
        <EmptyState title="No sellers found" description="Add your first seller to get started." />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {filtered.map(s => {
            const rate = collectionRate(Number(s.total_collected), Number(s.outstanding_balance))
            const { label, color } = ratingLabel(rate)
            return (
              <div key={s.id}
                onClick={() => openSellerDetail(s)}
                className="card p-5 cursor-pointer transition-all duration-200 hover:scale-[1.01]"
                style={{ '--tw-ring-color': s.avatar_color } as any}
                onMouseEnter={e => (e.currentTarget.style.borderColor = s.avatar_color)}
                onMouseLeave={e => (e.currentTarget.style.borderColor = 'rgba(30,58,110,.7)')}>
                {/* Header */}
                <div className="flex items-start justify-between mb-4">
                  <div className="flex items-center gap-3">
                    <div className="avatar avatar-lg text-white font-bold"
                      style={{ background: s.avatar_color }}>
                      {getInitials(s.name)}
                    </div>
                    <div>
                      <div className="font-semibold text-white">{s.name}</div>
                      <div className="text-amber-400 text-xs mt-0.5">{ratingStars(rate)}</div>
                    </div>
                  </div>
                  <Badge color={color as any}>{label}</Badge>
                </div>

                {/* Contact */}
                <div className="space-y-1 mb-4">
                  {s.phone && (
                    <div className="flex items-center gap-1.5 text-xs" style={{ color: '#64748b' }}>
                      <Phone className="w-3 h-3" />{s.phone}
                    </div>
                  )}
                  {s.location && (
                    <div className="flex items-center gap-1.5 text-xs" style={{ color: '#64748b' }}>
                      <MapPin className="w-3 h-3" />{s.location}
                    </div>
                  )}
                </div>

                {/* Stats */}
                <div className="grid grid-cols-3 gap-2 mb-3">
                  <div className="text-center p-2 rounded-lg" style={{ background: 'rgba(37,99,235,.08)' }}>
                    <div className="text-xs font-bold text-blue-400">{s.total_distributed_qty}</div>
                    <div className="text-[10px] mt-0.5" style={{ color: '#64748b' }}>Units out</div>
                  </div>
                  <div className="text-center p-2 rounded-lg" style={{ background: 'rgba(16,185,129,.08)' }}>
                    <div className="text-xs font-bold" style={{ color: '#34d399' }}>
                      {formatCurrency(s.total_collected).replace('R ', 'R')}
                    </div>
                    <div className="text-[10px] mt-0.5" style={{ color: '#64748b' }}>Collected</div>
                  </div>
                  <div className="text-center p-2 rounded-lg" style={{ background: Number(s.outstanding_balance) > 0 ? 'rgba(239,68,68,.08)' : 'rgba(16,185,129,.08)' }}>
                    <div className="text-xs font-bold" style={{ color: Number(s.outstanding_balance) > 0 ? '#f87171' : '#34d399' }}>
                      {formatCurrency(s.outstanding_balance).replace('R ', 'R')}
                    </div>
                    <div className="text-[10px] mt-0.5" style={{ color: '#64748b' }}>Owing</div>
                  </div>
                </div>

                {/* Progress */}
                <div>
                  <div className="flex justify-between text-[10px] mb-1" style={{ color: '#64748b' }}>
                    <span>Collection rate</span>
                    <span style={{ color: rate >= 70 ? '#34d399' : rate >= 50 ? '#fbbf24' : '#f87171' }}>{rate}%</span>
                  </div>
                  <div className="progress-track">
                    <div className="progress-fill"
                      style={{ width: `${rate}%`, background: rate >= 70 ? '#10b981' : rate >= 50 ? '#f59e0b' : '#ef4444' }} />
                  </div>
                </div>
              </div>
            )
          })}
        </div>
      )}

      {/* Add Seller Modal */}
      <Modal
        open={addOpen} onClose={() => { setAddOpen(false); reset() }}
        title="Add new seller" subtitle="Enter the seller's details below"
        footer={
          <>
            <button onClick={() => { setAddOpen(false); reset() }} className="btn-secondary">Cancel</button>
            <button onClick={handleSubmit(onAddSeller)} disabled={saving} className="btn-primary">
              {saving ? <><Spinner size="sm" /> Adding...</> : 'Add seller'}
            </button>
          </>
        }>
        <form className="space-y-4" onSubmit={e => e.preventDefault()}>
          <div className="input-group">
            <label className="input-label">Full name *</label>
            <input {...register('name')} className="input" placeholder="e.g. Eunice Dlamini" />
            {errors.name && <p className="input-error">{errors.name.message}</p>}
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="input-group">
              <label className="input-label">Phone</label>
              <input {...register('phone')} className="input" placeholder="+27 71 234 5678" />
            </div>
            <div className="input-group">
              <label className="input-label">Email</label>
              <input {...register('email')} type="email" className="input" placeholder="seller@email.com" />
            </div>
          </div>
          <div className="input-group">
            <label className="input-label">Area / Location</label>
            <input {...register('location')} className="input" placeholder="e.g. Soweto, Gauteng" />
          </div>
          <div className="input-group">
            <label className="input-label">Profile colour</label>
            <div className="flex gap-2 flex-wrap mt-1">
              {AVATAR_COLORS.map(c => (
                <button key={c} type="button" onClick={() => setAvatarColor(c)}
                  className="w-7 h-7 rounded-full transition-transform hover:scale-110 flex-shrink-0"
                  style={{
                    background: c,
                    outline: avatarColor === c ? `3px solid ${c}` : '3px solid transparent',
                    outlineOffset: 2,
                  }}
                  aria-label={`Select colour ${c}`}
                />
              ))}
            </div>
          </div>
        </form>
      </Modal>
    </div>
  )
}
