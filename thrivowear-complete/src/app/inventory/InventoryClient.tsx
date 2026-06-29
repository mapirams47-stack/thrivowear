'use client'
import { useState, useMemo } from 'react'
import { useRouter } from 'next/navigation'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import Image from 'next/image'
import {
  Plus, Search, Filter, ScanLine, AlertTriangle,
  Package, BarChart2, Edit2, X, Loader2
} from 'lucide-react'
import toast from 'react-hot-toast'
import Modal from '@/components/ui/Modal'
import BarcodeScanner from '@/components/ui/BarcodeScanner'
import ImageUpload from '@/components/ui/ImageUpload'
import { Badge, EmptyState, Spinner } from '@/components/ui/index'
import { formatCurrency, formatNumber } from '@/lib/utils'
import { productSchema, type ProductInput } from '@/lib/validators/schemas'
import type { Profile, InventoryView } from '@/types'

export default function InventoryClient({
  products, categories, profile,
}: { products: InventoryView[]; categories: string[]; profile: Profile }) {
  const router = useRouter()
  const [search, setSearch] = useState('')
  const [category, setCategory] = useState('')
  const [lowStockOnly, setLowStockOnly] = useState(false)
  const [addOpen, setAddOpen] = useState(false)
  const [scanOpen, setScanOpen] = useState(false)
  const [saving, setSaving] = useState(false)
  const [imgUrl, setImgUrl] = useState<string | null>(null)
  const [imgPublicId, setImgPublicId] = useState<string | null>(null)

  const canWrite = ['owner', 'manager', 'warehouse_staff'].includes(profile.role)

  const { register, handleSubmit, reset, setValue, watch, formState: { errors } } = useForm<ProductInput>({
    resolver: zodResolver(productSchema),
    defaultValues: { low_stock_threshold: 20, total_stock: 0, unit_cost: 0, unit_price: 0 },
  })

  const filtered = useMemo(() => {
    let list = products
    if (search) {
      const q = search.toLowerCase()
      list = list.filter(p =>
        p.name.toLowerCase().includes(q) ||
        (p.sku || '').toLowerCase().includes(q) ||
        (p.barcode || '').includes(q)
      )
    }
    if (category) list = list.filter(p => p.category === category)
    if (lowStockOnly) list = list.filter(p => p.is_low_stock)
    return list
  }, [products, search, category, lowStockOnly])

  const totalValue = filtered.reduce((s, p) => s + Number(p.stock_value), 0)
  const totalUnits = filtered.reduce((s, p) => s + Number(p.available_stock), 0)
  const lowCount = products.filter(p => p.is_low_stock).length

  async function onAddProduct(data: ProductInput) {
    setSaving(true)
    try {
      const res = await fetch('/api/inventory', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...data,
          image_url: imgUrl,
          image_public_id: imgPublicId,
        }),
      })
      const json = await res.json()
      if (!res.ok) throw new Error(json.error)
      toast.success(`${data.name} added to inventory`)
      setAddOpen(false)
      reset()
      setImgUrl(null)
      setImgPublicId(null)
      router.refresh()
    } catch (err: any) {
      toast.error(err.message || 'Failed to add product')
    } finally {
      setSaving(false)
    }
  }

  function handleBarcodeScan(code: string) {
    setValue('barcode', code)
    setScanOpen(false)
    setAddOpen(true)
    toast.success(`Barcode scanned: ${code}`)
  }

  return (
    <div className="page-container">
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <div>
          <h2 className="section-title">Inventory</h2>
          <p className="section-sub">{products.length} products · {formatNumber(totalUnits)} units in stock</p>
        </div>
        {canWrite && (
          <div className="flex gap-2">
            <button onClick={() => setScanOpen(true)} className="btn-secondary">
              <ScanLine className="w-4 h-4" /> Scan barcode
            </button>
            <button onClick={() => setAddOpen(true)} className="btn-primary">
              <Plus className="w-4 h-4" /> Add product
            </button>
          </div>
        )}
      </div>

      {/* Summary KPIs */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-6">
        {[
          { label: 'Total stock value', value: formatCurrency(totalValue), color: '#60a5fa' },
          { label: 'Units available', value: formatNumber(totalUnits), color: '#34d399' },
          { label: 'Product lines', value: String(products.length), color: '#a78bfa' },
          { label: 'Low stock alerts', value: String(lowCount), color: lowCount > 0 ? '#f87171' : '#34d399' },
        ].map(k => (
          <div key={k.label} className="card p-4">
            <div className="text-xl font-bold" style={{ color: k.color }}>{k.value}</div>
            <div className="text-xs mt-1 uppercase tracking-wider" style={{ color: '#64748b' }}>{k.label}</div>
          </div>
        ))}
      </div>

      {/* Filters */}
      <div className="flex flex-wrap gap-3 mb-5">
        <div className="flex items-center gap-2 px-3 py-2 rounded-lg flex-1 min-w-[200px] max-w-xs"
          style={{ background: 'rgba(15,32,64,.8)', border: '1px solid rgba(30,58,110,.7)' }}>
          <Search className="w-4 h-4 flex-shrink-0" style={{ color: '#64748b' }} />
          <input value={search} onChange={e => setSearch(e.target.value)}
            placeholder="Search by name, SKU, barcode…"
            className="flex-1 bg-transparent text-sm outline-none text-slate-200 placeholder-slate-500" />
          {search && <button onClick={() => setSearch('')}><X className="w-3.5 h-3.5 text-slate-500" /></button>}
        </div>

        <select value={category} onChange={e => setCategory(e.target.value)}
          className="input w-auto min-w-[150px]">
          <option value="">All categories</option>
          {categories.map(c => <option key={c} value={c}>{c}</option>)}
        </select>

        <button
          onClick={() => setLowStockOnly(v => !v)}
          className={lowStockOnly ? 'btn-danger btn-sm' : 'btn-secondary btn-sm'}>
          <AlertTriangle className="w-3.5 h-3.5" />
          {lowStockOnly ? 'Showing low stock' : 'Low stock only'}
          {lowCount > 0 && !lowStockOnly && (
            <span className="ml-1 px-1.5 py-0.5 text-[10px] font-bold rounded-full"
              style={{ background: 'rgba(239,68,68,.3)', color: '#f87171' }}>
              {lowCount}
            </span>
          )}
        </button>
      </div>

      {/* Products grid */}
      {filtered.length === 0 ? (
        <EmptyState
          title={search || category || lowStockOnly ? 'No products match your filters' : 'No products yet'}
          description="Add your first product to get started."
          action={canWrite ? (
            <button onClick={() => setAddOpen(true)} className="btn-primary">
              <Plus className="w-4 h-4" /> Add product
            </button>
          ) : undefined}
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
          {filtered.map(p => (
            <div key={p.id} className="card overflow-hidden group transition-all duration-200"
              style={{ cursor: 'default' }}
              onMouseEnter={e => (e.currentTarget.style.borderColor = 'rgba(37,99,235,.5)')}
              onMouseLeave={e => (e.currentTarget.style.borderColor = 'rgba(30,58,110,.7)')}>
              {/* Product image */}
              <div className="relative h-36 flex items-center justify-center"
                style={{ background: 'rgba(15,32,64,.5)' }}>
                {p.image_url ? (
                  <Image src={p.image_url} alt={p.name} fill className="object-contain p-3" />
                ) : (
                  <Package className="w-12 h-12" style={{ color: 'rgba(30,58,110,.8)' }} />
                )}
                {p.is_low_stock && (
                  <div className="absolute top-2 right-2">
                    <Badge color="red"><AlertTriangle className="w-3 h-3" /> Low stock</Badge>
                  </div>
                )}
                {p.category && (
                  <div className="absolute top-2 left-2">
                    <Badge color="blue">{p.category}</Badge>
                  </div>
                )}
              </div>

              {/* Details */}
              <div className="p-4">
                <div className="font-semibold text-white text-sm mb-0.5 truncate">{p.name}</div>
                {p.sku && (
                  <div className="text-[11px] mb-3 font-mono" style={{ color: '#64748b' }}>
                    SKU: {p.sku}
                  </div>
                )}

                <div className="space-y-1.5 mb-3">
                  <div className="flex justify-between text-xs">
                    <span style={{ color: '#64748b' }}>Available</span>
                    <span className="font-semibold" style={{ color: p.is_low_stock ? '#f87171' : '#34d399' }}>
                      {formatNumber(p.available_stock)} units
                    </span>
                  </div>
                  <div className="flex justify-between text-xs">
                    <span style={{ color: '#64748b' }}>Distributed</span>
                    <span className="font-medium text-amber-400">{formatNumber(p.total_distributed)}</span>
                  </div>
                  <div className="flex justify-between text-xs">
                    <span style={{ color: '#64748b' }}>Unit price</span>
                    <span className="font-medium text-white">{formatCurrency(p.unit_price)}</span>
                  </div>
                </div>

                {/* Stock bar */}
                <div className="mb-3">
                  <div className="progress-track">
                    <div className="progress-fill" style={{
                      width: `${Math.min(100, (p.available_stock / (p.total_stock || 1)) * 100)}%`,
                      background: p.is_low_stock ? '#ef4444' : p.available_stock / (p.total_stock || 1) < 0.5 ? '#f59e0b' : '#10b981',
                    }} />
                  </div>
                </div>

                <div className="flex justify-between items-center">
                  <span className="text-xs font-semibold" style={{ color: '#64748b' }}>
                    Stock value
                  </span>
                  <span className="text-sm font-bold text-blue-400">
                    {formatCurrency(p.stock_value)}
                  </span>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Add Product Modal */}
      <Modal
        open={addOpen} onClose={() => { setAddOpen(false); reset(); setImgUrl(null) }}
        title="Add product" subtitle="New product to inventory"
        size="lg"
        footer={
          <>
            <button onClick={() => { setAddOpen(false); reset(); setImgUrl(null) }} className="btn-secondary">
              Cancel
            </button>
            <button onClick={handleSubmit(onAddProduct)} disabled={saving} className="btn-primary">
              {saving ? <><Spinner size="sm" /> Saving...</> : 'Add product'}
            </button>
          </>
        }>
        <form className="space-y-4" onSubmit={e => e.preventDefault()}>
          <ImageUpload
            value={imgUrl}
            onChange={(url, id) => { setImgUrl(url); setImgPublicId(id) }}
            onRemove={() => { setImgUrl(null); setImgPublicId(null) }}
          />

          <div className="input-group">
            <label className="input-label">Product name *</label>
            <input {...register('name')} className="input" placeholder="e.g. Classic Crew Shirt" />
            {errors.name && <p className="input-error">{errors.name.message}</p>}
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="input-group">
              <label className="input-label">SKU</label>
              <input {...register('sku')} className="input" placeholder="SHT-001" />
            </div>
            <div className="input-group">
              <label className="input-label">
                Barcode
                <button type="button" onClick={() => { setAddOpen(false); setScanOpen(true) }}
                  className="ml-2 text-blue-400 hover:text-blue-300 text-[10px] font-normal normal-case">
                  Scan →
                </button>
              </label>
              <input {...register('barcode')} className="input" placeholder="6001234567890" />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="input-group">
              <label className="input-label">Category</label>
              <input {...register('category')} className="input" placeholder="e.g. Shirts" list="categories" />
              <datalist id="categories">
                {categories.map(c => <option key={c} value={c} />)}
              </datalist>
            </div>
            <div className="input-group">
              <label className="input-label">Low stock threshold</label>
              <input {...register('low_stock_threshold')} type="number" className="input" min="1" />
            </div>
          </div>

          <div className="grid grid-cols-3 gap-3">
            <div className="input-group">
              <label className="input-label">Cost price (R) *</label>
              <input {...register('unit_cost')} type="number" step="0.01" className="input" placeholder="15.00" />
              {errors.unit_cost && <p className="input-error">{errors.unit_cost.message}</p>}
            </div>
            <div className="input-group">
              <label className="input-label">Selling price (R) *</label>
              <input {...register('unit_price')} type="number" step="0.01" className="input" placeholder="25.00" />
              {errors.unit_price && <p className="input-error">{errors.unit_price.message}</p>}
            </div>
            <div className="input-group">
              <label className="input-label">Opening stock</label>
              <input {...register('total_stock')} type="number" className="input" placeholder="0" />
            </div>
          </div>

          <div className="input-group">
            <label className="input-label">Description</label>
            <textarea {...register('description')} className="input" rows={2}
              placeholder="Optional product description…" />
          </div>
        </form>
      </Modal>

      {/* Barcode Scanner Modal */}
      <Modal
        open={scanOpen} onClose={() => setScanOpen(false)}
        title="Scan barcode" subtitle="Point camera at the product barcode">
        <BarcodeScanner onScan={handleBarcodeScan} onClose={() => setScanOpen(false)} />
      </Modal>
    </div>
  )
}
