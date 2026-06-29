import { NextRequest } from 'next/server'
import { getServerUser } from '@/lib/supabase/server'
import { apiError, apiSuccess } from '@/lib/utils'

export async function POST(request: NextRequest) {
  const user = await getServerUser()
  if (!user) return apiError('Unauthorized', 401)
  if (!['owner', 'manager', 'warehouse_staff'].includes(user.role))
    return apiError('Insufficient permissions', 403)

  const form = await request.formData()
  const file = form.get('file') as File | null
  const folder = (form.get('folder') as string) || 'products'

  if (!file) return apiError('No file provided')
  if (!file.type.startsWith('image/')) return apiError('File must be an image')
  if (file.size > 5 * 1024 * 1024) return apiError('File must be under 5MB')

  const cloudName = process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME!
  const uploadPreset = process.env.NEXT_PUBLIC_CLOUDINARY_UPLOAD_PRESET!

  const uploadData = new FormData()
  uploadData.append('file', file)
  uploadData.append('upload_preset', uploadPreset)
  uploadData.append('folder', `thrivowear/${folder}`)

  const res = await fetch(`https://api.cloudinary.com/v1_1/${cloudName}/image/upload`, {
    method: 'POST', body: uploadData,
  })

  if (!res.ok) {
    const err = await res.json()
    return apiError(err.error?.message || 'Upload failed', 500)
  }

  const data = await res.json()
  return apiSuccess({ url: data.secure_url, public_id: data.public_id })
}
