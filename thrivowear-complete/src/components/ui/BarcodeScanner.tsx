'use client'
import { useEffect, useRef, useState } from 'react'
import { Camera, X, ScanLine } from 'lucide-react'

interface BarcodeScannerProps {
  onScan: (code: string) => void
  onClose: () => void
}

export default function BarcodeScanner({ onScan, onClose }: BarcodeScannerProps) {
  const scannerRef = useRef<any>(null)
  const mountedRef = useRef(false)
  const [error, setError] = useState<string | null>(null)
  const [scanning, setScanning] = useState(false)
  const SCANNER_ID = 'tw-barcode-scanner'

  useEffect(() => {
    if (mountedRef.current) return
    mountedRef.current = true

    async function startScanner() {
      try {
        const { Html5Qrcode } = await import('html5-qrcode')
        const scanner = new Html5Qrcode(SCANNER_ID)
        scannerRef.current = scanner

        await scanner.start(
          { facingMode: 'environment' },
          { fps: 10, qrbox: { width: 250, height: 120 } },
          (decodedText) => {
            scanner.stop().catch(() => {})
            onScan(decodedText)
          },
          undefined
        )
        setScanning(true)
      } catch (err: any) {
        setError(err?.message?.includes('Permission') 
          ? 'Camera access denied. Please allow camera permissions and try again.'
          : 'Could not start camera. Please type the barcode manually.')
      }
    }

    startScanner()

    return () => {
      scannerRef.current?.stop().catch(() => {})
    }
  }, [])

  return (
    <div className="space-y-4">
      <div className="relative rounded-xl overflow-hidden" style={{ background: '#000', minHeight: 240 }}>
        <div id={SCANNER_ID} className="w-full" />

        {/* Scan overlay line */}
        {scanning && (
          <div className="absolute inset-0 pointer-events-none flex items-center justify-center">
            <div className="w-64 h-28 border-2 rounded-lg relative"
              style={{ borderColor: '#2563eb' }}>
              <div className="absolute top-0 left-0 right-0 h-0.5 animate-bounce"
                style={{ background: 'linear-gradient(90deg, transparent, #2563eb, transparent)' }} />
              <ScanLine className="absolute bottom-2 right-2 w-4 h-4 text-blue-400 opacity-60" />
            </div>
          </div>
        )}

        {error && (
          <div className="absolute inset-0 flex items-center justify-center p-6 text-center"
            style={{ background: '#0f2040' }}>
            <div>
              <Camera className="w-10 h-10 mx-auto mb-3 text-slate-500" />
              <p className="text-sm text-slate-400">{error}</p>
            </div>
          </div>
        )}
      </div>

      <p className="text-xs text-center" style={{ color: '#64748b' }}>
        Point your camera at a barcode. It will scan automatically.
      </p>

      <button onClick={onClose} className="btn-secondary w-full justify-center">
        Cancel scan
      </button>
    </div>
  )
}
