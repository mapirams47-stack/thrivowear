'use client'
import { useState, useRef } from 'react'
import Image from 'next/image'
import { Upload, X, Loader2, Image as ImageIcon } from 'lucide-react'
import toast from 'react-hot-toast'

interface ImageUploadProps {
  value?: string | null
  onChange: (url: string, publicId: string) => void
  onRemove?: () => void
  folder?: string
}

export default function ImageUpload({ value, onChange, onRemove, folder = 'products' }: ImageUploadProps) {
  const [uploading, setUploading] = useState(false)
  const [preview, setPreview] = useState<string | null>(value ?? null)
  const inputRef = useRef<HTMLInputElement>(null)

  async function handleFile(file: File) {
    if (!file.type.startsWith('image/')) {
      toast.error('Please upload an image file (JPG, PNG, WebP)')
      return
    }
    if (file.size > 5 * 1024 * 1024) {
      toast.error('Image must be under 5MB')
      return
    }

    setUploading(true)
    const localPreview = URL.createObjectURL(file)
    setPreview(localPreview)

    try {
      const formData = new FormData()
      formData.append('file', file)
      formData.append('folder', folder)

      const res = await fetch('/api/upload', { method: 'POST', body: formData })
      const json = await res.json()

      if (!res.ok) throw new Error(json.error || 'Upload failed')

      onChange(json.url, json.public_id)
      URL.revokeObjectURL(localPreview)
      setPreview(json.url)
    } catch (err: any) {
      toast.error(err.message || 'Image upload failed')
      setPreview(value ?? null)
    } finally {
      setUploading(false)
    }
  }

  function handleRemove() {
    setPreview(null)
    if (inputRef.current) inputRef.current.value = ''
    onRemove?.()
  }

  return (
    <div className="space-y-2">
      {preview ? (
        <div className="relative w-full h-40 rounded-xl overflow-hidden"
          style={{ border: '1px solid rgba(30,58,110,.7)', background: '#0f2040' }}>
          <Image src={preview} alt="Product" fill className="object-contain p-2" />
          <button onClick={handleRemove}
            className="absolute top-2 right-2 w-7 h-7 rounded-full flex items-center justify-center"
            style={{ background: 'rgba(0,0,0,.6)' }}
            aria-label="Remove image">
            <X className="w-4 h-4 text-white" />
          </button>
          {uploading && (
            <div className="absolute inset-0 flex items-center justify-center"
              style={{ background: 'rgba(10,22,40,.7)', backdropFilter: 'blur(4px)' }}>
              <Loader2 className="w-6 h-6 text-blue-400 animate-spin" />
            </div>
          )}
        </div>
      ) : (
        <div
          onClick={() => inputRef.current?.click()}
          className="w-full h-40 rounded-xl flex flex-col items-center justify-center gap-2 cursor-pointer transition-all"
          style={{ border: '2px dashed rgba(30,58,110,.7)', background: 'rgba(15,32,64,.5)' }}
          onDragOver={e => e.preventDefault()}
          onDrop={e => { e.preventDefault(); const f = e.dataTransfer.files[0]; if (f) handleFile(f) }}>
          {uploading ? (
            <Loader2 className="w-6 h-6 text-blue-400 animate-spin" />
          ) : (
            <>
              <ImageIcon className="w-8 h-8" style={{ color: '#1e3a6e' }} />
              <div className="text-center">
                <p className="text-sm font-medium text-blue-400">Click to upload</p>
                <p className="text-xs mt-0.5" style={{ color: '#64748b' }}>or drag and drop · PNG, JPG, WebP up to 5MB</p>
              </div>
            </>
          )}
        </div>
      )}
      <input ref={inputRef} type="file" accept="image/*" className="hidden"
        onChange={e => { const f = e.target.files?.[0]; if (f) handleFile(f) }} />
    </div>
  )
}
