// =============================================================================
// THRIVO WEAR — Application Types
// =============================================================================

export type UserRole = 'owner' | 'manager' | 'sales_staff' | 'warehouse_staff'
export type MovementType = 'received' | 'distributed' | 'returned' | 'damaged' | 'adjustment' | 'sale'
export type PaymentMethod = 'cash' | 'eft' | 'capitec_send' | 'fnb_ewallet' | 'card' | 'other'
export type PaymentStatus = 'pending' | 'partial' | 'completed' | 'overdue' | 'written_off'
export type AlertType = 'low_stock' | 'overdue_payment' | 'new_sale' | 'new_return' | 'employee_action' | 'system'
export type AlertSeverity = 'info' | 'warning' | 'critical'

// --- Profile / Employee ---
export interface Profile {
  id: string
  full_name: string
  email: string
  role: UserRole
  phone: string | null
  avatar_url: string | null
  avatar_color: string
  is_active: boolean
  last_login_at: string | null
  invited_by: string | null
  created_at: string
  updated_at: string
}

// --- Product ---
export interface Product {
  id: string
  name: string
  sku: string | null
  barcode: string | null
  category: string | null
  description: string | null
  image_url: string | null
  image_public_id: string | null
  unit_cost: number
  unit_price: number
  total_stock: number
  low_stock_threshold: number
  is_active: boolean
  created_by: string | null
  updated_by: string | null
  created_at: string
  updated_at: string
}

export interface InventoryView extends Product {
  available_stock: number
  total_distributed: number
  total_returned: number
  total_damaged: number
  total_sold: number
  stock_value: number
  is_low_stock: boolean
}

// --- Customer ---
export interface Customer {
  id: string
  name: string
  email: string | null
  phone: string | null
  address: string | null
  city: string | null
  notes: string | null
  total_spent: number
  is_active: boolean
  created_by: string | null
  created_at: string
  updated_at: string
}

// --- Seller ---
export interface Seller {
  id: string
  name: string
  phone: string | null
  email: string | null
  location: string | null
  avatar_color: string
  credit_limit: number
  is_active: boolean
  notes: string | null
  created_by: string | null
  created_at: string
  updated_at: string
}

export interface SellerSummary extends Seller {
  total_distributed_value: number
  total_distributed_qty: number
  total_returned_value: number
  total_collected: number
  outstanding_balance: number
}

// --- Stock Movement ---
export interface StockMovement {
  id: string
  product_id: string
  seller_id: string | null
  customer_id: string | null
  movement_type: MovementType
  quantity: number
  unit_price: number | null
  unit_cost: number | null
  total_value: number | null
  reference_no: string | null
  batch_id: string | null
  notes: string | null
  created_by: string
  created_at: string
  // Joined
  products?: Product
  sellers?: Seller
  customers?: Customer
  profiles?: Profile
}

// --- Payment ---
export interface Payment {
  id: string
  seller_id: string | null
  customer_id: string | null
  amount: number
  payment_method: PaymentMethod
  status: PaymentStatus
  reference_no: string | null
  notes: string | null
  payment_date: string
  due_date: string | null
  created_by: string
  created_at: string
  updated_at: string
  // Joined
  sellers?: Seller
  customers?: Customer
  profiles?: Profile
}

// --- Activity Log ---
export interface ActivityLog {
  id: string
  user_id: string
  action: string
  entity_type: string | null
  entity_id: string | null
  entity_name: string | null
  details: Record<string, unknown> | null
  ip_address: string | null
  user_agent: string | null
  created_at: string
  // Joined
  profiles?: Profile
}

// --- Alert ---
export interface Alert {
  id: string
  type: AlertType
  severity: AlertSeverity
  title: string
  message: string
  entity_type: string | null
  entity_id: string | null
  is_read: boolean
  is_resolved: boolean
  read_by: string | null
  resolved_by: string | null
  created_at: string
  resolved_at: string | null
}

// --- Dashboard KPIs ---
export interface DashboardKPIs {
  total_products: number
  total_stock_value: number
  low_stock_count: number
  total_sellers: number
  total_customers: number
  total_collected: number
  total_outstanding: number
  today_revenue: number
  week_revenue: number
  month_revenue: number
  unread_alerts: number
  active_employees: number
}

// --- Report ---
export interface DailyRevenue {
  date: string
  transaction_count: number
  total_amount: number
  cash_amount: number
  eft_amount: number
}

// --- Forms ---
export interface ProductForm {
  name: string
  sku?: string
  barcode?: string
  category?: string
  description?: string
  unit_cost: number
  unit_price: number
  total_stock: number
  low_stock_threshold: number
}

export interface SellerForm {
  name: string
  phone?: string
  email?: string
  location?: string
  credit_limit?: number
  notes?: string
}

export interface CustomerForm {
  name: string
  email?: string
  phone?: string
  address?: string
  city?: string
  notes?: string
}

export interface StockMovementForm {
  product_id: string
  seller_id?: string
  customer_id?: string
  movement_type: MovementType
  quantity: number
  unit_price?: number
  notes?: string
  reference_no?: string
}

export interface PaymentForm {
  seller_id?: string
  customer_id?: string
  amount: number
  payment_method: PaymentMethod
  reference_no?: string
  notes?: string
  payment_date: string
}

export interface EmployeeInviteForm {
  full_name: string
  email: string
  role: UserRole
  phone?: string
}

// --- Permissions ---
export const ROLE_PERMISSIONS: Record<UserRole, string[]> = {
  owner: ['*'],
  manager: ['view_reports', 'manage_products', 'manage_sellers', 'manage_customers', 'manage_payments', 'view_employees', 'manage_inventory'],
  sales_staff: ['view_products', 'manage_sellers', 'manage_customers', 'record_payments', 'view_inventory'],
  warehouse_staff: ['view_products', 'manage_inventory', 'receive_stock', 'view_movements'],
}

export function hasPermission(role: UserRole, permission: string): boolean {
  const perms = ROLE_PERMISSIONS[role]
  return perms.includes('*') || perms.includes(permission)
}

export function canAccess(role: UserRole, route: string): boolean {
  const routeMap: Record<string, string[]> = {
    '/employees': ['owner', 'manager'],
    '/settings':  ['owner'],
    '/analytics': ['owner', 'manager'],
    '/customers': ['owner', 'manager', 'sales_staff'],
    '/payments':  ['owner', 'manager', 'sales_staff'],
    '/distribution': ['owner', 'manager', 'sales_staff'],
    '/inventory': ['owner', 'manager', 'warehouse_staff'],
    '/sellers':   ['owner', 'manager', 'sales_staff'],
    '/dashboard': ['owner', 'manager', 'sales_staff', 'warehouse_staff'],
  }
  const allowed = routeMap[route] || ['owner', 'manager', 'sales_staff', 'warehouse_staff']
  return allowed.includes(role)
}

// --- System Settings ---
export interface SystemSettings {
  business_name: string
  business_email: string
  business_phone: string
  currency: string
  currency_symbol: string
  low_stock_threshold: number
  backup_enabled: boolean
  email_alerts: boolean
}
