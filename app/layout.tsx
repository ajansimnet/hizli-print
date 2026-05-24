import type { Metadata } from 'next'
import './globals.css'

export const metadata: Metadata = {
  title: 'Hızlı Print — 1 Saatte Kapında',
  description: 'Baskını yükle, 1 saat içinde kapında olsun. A4/A3 poster, kartvizit, katalog, broşür.',
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="tr">
      <body className="bg-gray-50 min-h-screen">{children}</body>
    </html>
  )
}
