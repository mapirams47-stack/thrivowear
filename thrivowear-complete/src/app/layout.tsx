import type { Metadata, Viewport } from 'next'
import { Toaster } from 'react-hot-toast'
import './globals.css'

export const metadata: Metadata = {
  title: { default: 'Thrivo Wear', template: '%s · Thrivo Wear' },
  description: 'Professional clothing distribution management platform for Thrivo Wear',
  keywords: ['clothing', 'distribution', 'inventory', 'management', 'south africa'],
  authors: [{ name: 'Thrivo Wear' }],
  robots: 'noindex, nofollow', // Keep private — internal business tool
  icons: {
    icon: '/icons/favicon.svg',
    apple: '/icons/apple-touch-icon.png',
  },
  manifest: '/manifest.json',
}

export const viewport: Viewport = {
  themeColor: '#0a1628',
  width: 'device-width',
  initialScale: 1,
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body>
        {children}
        <Toaster
          position="top-right"
          toastOptions={{
            style: {
              background: '#0f2040',
              color: '#f1f5f9',
              border: '1px solid rgba(30, 58, 110, 0.7)',
              borderRadius: '10px',
              fontSize: '13px',
            },
            success: { iconTheme: { primary: '#10b981', secondary: '#0f2040' } },
            error:   { iconTheme: { primary: '#ef4444', secondary: '#0f2040' } },
            duration: 4000,
          }}
        />
      </body>
    </html>
  )
}
