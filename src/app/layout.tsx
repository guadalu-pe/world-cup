import type { Metadata } from 'next'
import { Geist } from 'next/font/google'
import './globals.css'
import Navbar from '@/components/Navbar'
import SessionProvider from '@/components/SessionProvider'

const geist = Geist({ subsets: ['latin'] })

export const metadata: Metadata = {
  title: 'World Cup 2026 Betting Pool',
  description: 'Predict match scores and compete with your friends!',
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className={`${geist.className} bg-[#060f1e] text-white min-h-screen`}>
        <SessionProvider>
          <Navbar />
          <main className="max-w-6xl mx-auto px-4 py-8">{children}</main>
          <footer className="text-center text-gray-700 text-xs py-6">
            World Cup 2026 Pool · 48 teams · 104 matches · Predict &amp; win
          </footer>
        </SessionProvider>
      </body>
    </html>
  )
}
