import { z } from 'zod'

export const productSchema = z.object({
  name: z.string().min(2, 'Name must be at least 2 characters').max(120),
  sku: z.string().max(50).optional().or(z.literal('')),
  barcode: z.string().max(50).optional().or(z.literal('')),
  category: z.string().max(60).optional().or(z.literal('')),
  description: z.string().max(500).optional().or(z.literal('')),
  unit_cost: z.coerce.number().min(0, 'Cost must be 0 or more'),
  unit_price: z.coerce.number().min(0, 'Price must be 0 or more'),
  total_stock: z.coerce.number().int().min(0, 'Stock must be 0 or more'),
  low_stock_threshold: z.coerce.number().int().min(1).default(20),
})

export const sellerSchema = z.object({
  name: z.string().min(2).max(100),
  phone: z.string().max(20).optional().or(z.literal('')),
  email: z.string().email().optional().or(z.literal('')),
  location: z.string().max(100).optional().or(z.literal('')),
  credit_limit: z.coerce.number().min(0).default(0),
  notes: z.string().max(500).optional().or(z.literal('')),
})

export const customerSchema = z.object({
  name: z.string().min(2).max(100),
  email: z.string().email().optional().or(z.literal('')),
  phone: z.string().max(20).optional().or(z.literal('')),
  address: z.string().max(200).optional().or(z.literal('')),
  city: z.string().max(60).optional().or(z.literal('')),
  notes: z.string().max(500).optional().or(z.literal('')),
})

export const stockMovementSchema = z.object({
  product_id: z.string().uuid('Invalid product'),
  seller_id: z.string().uuid().optional().or(z.literal('')),
  customer_id: z.string().uuid().optional().or(z.literal('')),
  movement_type: z.enum(['received', 'distributed', 'returned', 'damaged', 'adjustment', 'sale']),
  quantity: z.coerce.number().int().min(1, 'Quantity must be at least 1'),
  unit_price: z.coerce.number().min(0).optional(),
  notes: z.string().max(300).optional().or(z.literal('')),
  reference_no: z.string().max(60).optional().or(z.literal('')),
})

export const paymentSchema = z.object({
  seller_id: z.string().uuid().optional().or(z.literal('')),
  customer_id: z.string().uuid().optional().or(z.literal('')),
  amount: z.coerce.number().positive('Amount must be greater than 0'),
  payment_method: z.enum(['cash', 'eft', 'capitec_send', 'fnb_ewallet', 'card', 'other']),
  reference_no: z.string().max(60).optional().or(z.literal('')),
  notes: z.string().max(300).optional().or(z.literal('')),
  payment_date: z.string().refine(v => !isNaN(Date.parse(v)), 'Invalid date'),
}).refine(d => d.seller_id || d.customer_id, {
  message: 'Either a seller or customer must be selected',
  path: ['seller_id'],
})

export const employeeInviteSchema = z.object({
  full_name: z.string().min(2).max(100),
  email: z.string().email('Valid email required'),
  role: z.enum(['owner', 'manager', 'sales_staff', 'warehouse_staff']),
  phone: z.string().max(20).optional().or(z.literal('')),
})

export const loginSchema = z.object({
  email: z.string().email('Enter a valid email address'),
  password: z.string().min(8, 'Password must be at least 8 characters'),
})

export const changePasswordSchema = z.object({
  current_password: z.string().min(8),
  new_password: z.string().min(8, 'New password must be at least 8 characters'),
  confirm_password: z.string().min(8),
}).refine(d => d.new_password === d.confirm_password, {
  message: 'Passwords do not match',
  path: ['confirm_password'],
})

export type ProductInput       = z.infer<typeof productSchema>
export type SellerInput        = z.infer<typeof sellerSchema>
export type CustomerInput      = z.infer<typeof customerSchema>
export type StockMovementInput = z.infer<typeof stockMovementSchema>
export type PaymentInput       = z.infer<typeof paymentSchema>
export type EmployeeInviteInput = z.infer<typeof employeeInviteSchema>
export type LoginInput         = z.infer<typeof loginSchema>
