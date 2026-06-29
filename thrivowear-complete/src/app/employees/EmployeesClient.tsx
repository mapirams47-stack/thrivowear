'use client'
import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { UserPlus, Shield, Activity, CheckCircle, XCircle, Clock } from 'lucide-react'
import toast from 'react-hot-toast'
import Modal from '@/components/ui/Modal'
import { RoleBadge, Spinner } from '@/components/ui/index'
import { getInitials, formatTimeAgo, formatDateTime, ROLE_LABELS } from '@/lib/utils'
import { employeeInviteSchema, type EmployeeInviteInput } from '@/lib/validators/schemas'
import type { Profile, ActivityLog, UserRole } from '@/types'

const ACTION_ICONS: Record<string, { icon: typeof CheckCircle; color: string }> = {
  login:            { icon: CheckCircle, color: '#34d399' },
  logout:           { icon: XCircle,     color: '#64748b' },
  create_product:   { icon: CheckCircle, color: '#60a5fa' },
  update_product:   { icon: CheckCircle, color: '#fbbf24' },
  distribute_stock: { icon: Activity,    color: '#a78bfa' },
  record_payment:   { icon: CheckCircle, color: '#34d399' },
  create_seller:    { icon: CheckCircle, color: '#60a5fa' },
  create_employee:  { icon: UserPlus,    color: '#34d399' },
}

const ACTION_LABELS: Record<string, string> = {
  login: 'Signed in', logout: 'Signed out',
  create_product: 'Added product', update_product: 'Updated product',
  distribute_stock: 'Distributed stock', return_stock: 'Recorded return',
  record_payment: 'Recorded payment', create_seller: 'Added seller',
  create_customer: 'Added customer', create_employee: 'Invited employee',
  update_employee: 'Updated employee', view_report: 'Viewed report',
  export_report: 'Exported report', update_settings: 'Updated settings',
}

interface Props {
  employees: Profile[]
  activityLogs: any[]
  profile: Profile
}

export default function EmployeesClient({ employees, activityLogs, profile }: Props) {
  const router = useRouter()
  const [inviteOpen, setInviteOpen] = useState(false)
  const [saving, setSaving] = useState(false)
  const [activeTab, setActiveTab] = useState<'team' | 'activity'>('team')

  const { register, handleSubmit, reset, formState: { errors } } = useForm<EmployeeInviteInput>({
    resolver: zodResolver(employeeInviteSchema),
    defaultValues: { role: 'sales_staff' },
  })

  const isOwner = profile.role === 'owner'

  async function onInvite(data: EmployeeInviteInput) {
    setSaving(true)
    try {
      const res = await fetch('/api/employees', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
      })
      const json = await res.json()
      if (!res.ok) throw new Error(json.error)
      toast.success(`Invitation sent to ${data.email}`)
      setInviteOpen(false)
      reset()
      router.refresh()
    } catch (err: any) {
      toast.error(err.message || 'Failed to send invitation')
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="page-container">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h2 className="section-title">Employees</h2>
          <p className="section-sub">{employees.length} team members with system access</p>
        </div>
        {isOwner && (
          <button onClick={() => setInviteOpen(true)} className="btn-primary">
            <UserPlus className="w-4 h-4" /> Invite employee
          </button>
        )}
      </div>

      {/* Tabs */}
      <div className="flex gap-1 p-1 rounded-xl mb-6 w-fit"
        style={{ background: 'rgba(15,32,64,.6)', border: '1px solid rgba(30,58,110,.5)' }}>
        {(['team', 'activity'] as const).map(tab => (
          <button key={tab} onClick={() => setActiveTab(tab)}
            className="px-4 py-1.5 rounded-lg text-sm font-medium transition-all capitalize"
            style={activeTab === tab
              ? { background: '#2563eb', color: '#fff' }
              : { color: '#64748b' }}>
            {tab === 'team' ? '👥 Team' : '📋 Activity Log'}
          </button>
        ))}
      </div>

      {/* Team view */}
      {activeTab === 'team' && (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {employees.map(emp => {
            const initials = getInitials(emp.full_name)
            const isCurrentUser = emp.id === profile.id
            return (
              <div key={emp.id} className="card p-5">
                <div className="flex items-start gap-3 mb-4">
                  <div className="avatar avatar-lg text-white font-bold"
                    style={{ background: emp.avatar_color }}>
                    {initials}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="font-semibold text-white truncate">{emp.full_name}</span>
                      {isCurrentUser && (
                        <span className="text-[10px] px-1.5 py-0.5 rounded-full font-medium"
                          style={{ background: 'rgba(37,99,235,.2)', color: '#60a5fa' }}>you</span>
                      )}
                    </div>
                    <p className="text-xs mt-0.5 truncate" style={{ color: '#64748b' }}>{emp.email}</p>
                  </div>
                  <div className={`w-2 h-2 rounded-full mt-1.5 flex-shrink-0 ${emp.is_active ? 'bg-green-400' : 'bg-red-400'}`} />
                </div>

                <div className="space-y-2">
                  <div className="stat-row">
                    <span className="stat-label flex items-center gap-1.5">
                      <Shield className="w-3 h-3" /> Role
                    </span>
                    <RoleBadge role={emp.role} />
                  </div>
                  {emp.phone && (
                    <div className="stat-row">
                      <span className="stat-label">Phone</span>
                      <span className="stat-value text-xs">{emp.phone}</span>
                    </div>
                  )}
                  <div className="stat-row">
                    <span className="stat-label flex items-center gap-1.5">
                      <Clock className="w-3 h-3" /> Last seen
                    </span>
                    <span className="text-xs" style={{ color: '#94a3b8' }}>
                      {emp.last_login_at ? formatTimeAgo(emp.last_login_at) : 'Never'}
                    </span>
                  </div>
                  <div className="stat-row">
                    <span className="stat-label">Status</span>
                    <span className={`text-xs font-semibold ${emp.is_active ? 'text-green-400' : 'text-red-400'}`}>
                      {emp.is_active ? '● Active' : '● Inactive'}
                    </span>
                  </div>
                </div>
              </div>
            )
          })}
        </div>
      )}

      {/* Activity log */}
      {activeTab === 'activity' && (
        <div className="card overflow-hidden">
          <div className="px-5 py-3.5" style={{ borderBottom: '1px solid rgba(30,58,110,.5)' }}>
            <h3 className="text-sm font-semibold text-white">Employee Activity Log</h3>
            <p className="text-xs mt-0.5" style={{ color: '#64748b' }}>
              Last 30 actions across all employees
            </p>
          </div>
          <div className="divide-y" style={{ borderColor: 'rgba(30,58,110,.3)' }}>
            {activityLogs.map((log: any) => {
              const iconData = ACTION_ICONS[log.action] || { icon: Activity, color: '#64748b' }
              const Icon = iconData.icon
              return (
                <div key={log.id} className="flex items-start gap-3 px-5 py-3.5 hover:bg-blue-950/20 transition-colors">
                  <div className="w-8 h-8 rounded-lg flex items-center justify-center flex-shrink-0 mt-0.5"
                    style={{ background: `${iconData.color}18` }}>
                    <Icon className="w-4 h-4" style={{ color: iconData.color }} />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <div className="avatar avatar-sm text-white text-xs font-bold flex-shrink-0"
                        style={{ background: log.profiles?.avatar_color || '#2563eb' }}>
                        {getInitials(log.profiles?.full_name || '?')}
                      </div>
                      <span className="text-sm font-medium text-white">{log.profiles?.full_name}</span>
                      <RoleBadge role={log.profiles?.role as UserRole} />
                    </div>
                    <p className="text-sm mt-0.5" style={{ color: '#94a3b8' }}>
                      {ACTION_LABELS[log.action] || log.action}
                      {log.entity_name && (
                        <span className="font-medium text-white"> · {log.entity_name}</span>
                      )}
                    </p>
                    {log.ip_address && (
                      <p className="text-[11px] mt-0.5" style={{ color: '#475569' }}>
                        IP: {log.ip_address}
                      </p>
                    )}
                  </div>
                  <div className="text-[11px] flex-shrink-0 mt-0.5" style={{ color: '#64748b' }}>
                    {formatTimeAgo(log.created_at)}
                  </div>
                </div>
              )
            })}
            {activityLogs.length === 0 && (
              <div className="py-16 text-center" style={{ color: '#64748b' }}>
                No activity logged yet.
              </div>
            )}
          </div>
        </div>
      )}

      {/* Invite Modal */}
      <Modal
        open={inviteOpen} onClose={() => { setInviteOpen(false); reset() }}
        title="Invite employee"
        subtitle="They'll receive an email with a link to set their password"
        footer={
          <>
            <button onClick={() => { setInviteOpen(false); reset() }} className="btn-secondary">Cancel</button>
            <button onClick={handleSubmit(onInvite)} disabled={saving} className="btn-primary">
              {saving ? <><Spinner size="sm" /> Sending...</> : 'Send invitation'}
            </button>
          </>
        }>
        <form className="space-y-4" onSubmit={e => e.preventDefault()}>
          <div className="input-group">
            <label className="input-label">Full name *</label>
            <input {...register('full_name')} className="input" placeholder="Employee full name" />
            {errors.full_name && <p className="input-error">{errors.full_name.message}</p>}
          </div>
          <div className="input-group">
            <label className="input-label">Email address *</label>
            <input {...register('email')} type="email" className="input" placeholder="employee@email.com" />
            {errors.email && <p className="input-error">{errors.email.message}</p>}
          </div>
          <div className="input-group">
            <label className="input-label">Phone</label>
            <input {...register('phone')} className="input" placeholder="+27 71 000 0000" />
          </div>
          <div className="input-group">
            <label className="input-label">Role *</label>
            <select {...register('role')} className="input">
              {(Object.entries(ROLE_LABELS) as [UserRole, string][])
                .filter(([r]) => r !== 'owner' || isOwner)
                .map(([value, label]) => (
                  <option key={value} value={value}>{label}</option>
                ))}
            </select>
            {errors.role && <p className="input-error">{errors.role.message}</p>}
          </div>

          {/* Role info */}
          <div className="p-3 rounded-lg" style={{ background: 'rgba(37,99,235,.08)', border: '1px solid rgba(37,99,235,.2)' }}>
            <p className="text-xs font-semibold text-blue-400 mb-2">Role permissions:</p>
            <ul className="text-xs space-y-1" style={{ color: '#94a3b8' }}>
              <li><strong className="text-white">Manager</strong> — All modules, analytics, cannot manage settings</li>
              <li><strong className="text-white">Sales Staff</strong> — Sellers, customers, payments, distributions</li>
              <li><strong className="text-white">Warehouse Staff</strong> — Inventory, receive and assign stock</li>
            </ul>
          </div>
        </form>
      </Modal>
    </div>
  )
}
