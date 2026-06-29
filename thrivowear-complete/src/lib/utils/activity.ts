import { createServerSupabaseClient } from '@/lib/supabase/server'
import type { NextRequest } from 'next/server'

interface LogOptions {
  action: string
  entityType?: string
  entityId?: string
  entityName?: string
  details?: Record<string, unknown>
  request?: NextRequest
}

export async function logActivity(userId: string, options: LogOptions) {
  try {
    const supabase = createServerSupabaseClient()
    await supabase.from('activity_logs').insert({
      user_id: userId,
      action: options.action,
      entity_type: options.entityType ?? null,
      entity_id: options.entityId ?? null,
      entity_name: options.entityName ?? null,
      details: options.details ?? null,
      ip_address: options.request?.ip ?? options.request?.headers.get('x-forwarded-for') ?? null,
      user_agent: options.request?.headers.get('user-agent') ?? null,
    })
  } catch (err) {
    // Never throw — logging failure must not break the main request
    console.error('[ActivityLog] Failed to write log:', err)
  }
}
