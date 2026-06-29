import { clsx, type ClassValue } from 'clsx'
import { twMerge } from 'tailwind-merge'
import { format, formatDistanceToNow, isToday, isYesterday } from 'date-fns'
import type { UserRole } from '@/types'

// --- CSS class merging ---
export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

// --- Currency ---
export function formatCurrency(amount: number | null | undefined, symbol = 'R'): string {
  if (amount == null) return `${symbol} 0.00`
  return `${symbol} ${Math.abs(amount).toLocaleString('en-ZA', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
}

export function formatNumber(n: number): string {
  return n.toLocaleString('en-ZA')
}

export function formatPercent(n: number): string {
  return `${Math.round(n)}%`
}

// --- Dates ---
export function formatDate(date: string | Date): string {
  return format(new Date(date), 'dd MMM yyyy')
}

export function formatDateTime(date: string | Date): string {
  return format(new Date(date), 'dd MMM yyyy, HH:mm')
}

export function formatTimeAgo(date: string | Date): string {
  const d = new Date(date)
  if (isToday(d)) return `Today at ${format(d, 'HH:mm')}`
  if (isYesterday(d)) return `Yesterday at ${format(d, 'HH:mm')}`
  return formatDistanceToNow(d, { addSuffix: true })
}

export function formatDateShort(date: string | Date): string {
  return format(new Date(date), 'dd MMM')
}

// --- String helpers ---
export function getInitials(name: string): string {
  return name
    .split(' ')
    .map(w => w[0])
    .join('')
    .toUpperCase()
    .slice(0, 2)
}

export function truncate(str: string, length: number): string {
  return str.length > length ? `${str.slice(0, length)}...` : str
}

export function slugify(str: string): string {
  return str.toLowerCase().replace(/\s+/g, '-').replace(/[^\w-]/g, '')
}

// --- SKU/Barcode generation ---
export function generateSKU(category: string, index: number): string {
  const prefix = category.slice(0, 3).toUpperCase()
  return `${prefix}-${String(index).padStart(3, '0')}`
}

// --- Role display ---
export const ROLE_LABELS: Record<UserRole, string> = {
  owner: 'Owner',
  manager: 'Manager',
  sales_staff: 'Sales Staff',
  warehouse_staff: 'Warehouse Staff',
}

export const ROLE_COLORS: Record<UserRole, string> = {
  owner: 'bg-purple-100 text-purple-800',
  manager: 'bg-blue-100 text-blue-800',
  sales_staff: 'bg-green-100 text-green-800',
  warehouse_staff: 'bg-amber-100 text-amber-800',
}

export const ROLE_COLORS_DARK: Record<UserRole, string> = {
  owner: 'bg-purple-900/30 text-purple-300',
  manager: 'bg-blue-900/30 text-blue-300',
  sales_staff: 'bg-green-900/30 text-green-300',
  warehouse_staff: 'bg-amber-900/30 text-amber-300',
}

// --- Collection rate ---
export function collectionRate(collected: number, outstanding: number): number {
  const total = collected + outstanding
  return total > 0 ? Math.round((collected / total) * 100) : 0
}

// --- Rating ---
export function ratingStars(rate: number): string {
  const full = Math.floor(rate / 20)
  return '★'.repeat(full) + '☆'.repeat(5 - full)
}

export function ratingLabel(rate: number): { label: string; color: string } {
  if (rate >= 80) return { label: 'Excellent', color: 'green' }
  if (rate >= 65) return { label: 'Good',      color: 'blue'  }
  if (rate >= 45) return { label: 'Fair',      color: 'amber' }
  return                  { label: 'Needs attention', color: 'red' }
}

// --- Movement type display ---
export const MOVEMENT_LABELS: Record<string, string> = {
  received: 'Stock Received',
  distributed: 'Distributed to Seller',
  returned: 'Returned from Seller',
  damaged: 'Damaged / Written Off',
  adjustment: 'Manual Adjustment',
  sale: 'Direct Sale',
}

export const MOVEMENT_COLORS: Record<string, string> = {
  received: 'text-green-400',
  distributed: 'text-blue-400',
  returned: 'text-amber-400',
  damaged: 'text-red-400',
  adjustment: 'text-gray-400',
  sale: 'text-teal-400',
}

// --- Payment method display ---
export const PAYMENT_METHOD_LABELS: Record<string, string> = {
  cash: 'Cash',
  eft: 'EFT',
  capitec_send: 'Capitec Send',
  fnb_ewallet: 'FNB eWallet',
  card: 'Card',
  other: 'Other',
}

// --- API response helpers ---
export function apiSuccess<T>(data: T, status = 200) {
  return Response.json({ success: true, data }, { status })
}

export function apiError(message: string, status = 400) {
  return Response.json({ success: false, error: message }, { status })
}

// --- Pagination ---
export interface PaginationParams {
  page?: number
  limit?: number
}

export function getPaginationRange(page = 1, limit = 20) {
  const from = (page - 1) * limit
  const to = from + limit - 1
  return { from, to }
}
