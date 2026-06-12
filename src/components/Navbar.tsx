'use client'

import Link from 'next/link'
import Image from 'next/image'
import { useSession, signIn, signOut } from 'next-auth/react'

export default function Navbar() {
  const { data: session, status } = useSession()
  const user = session?.user

  return (
    <nav className="bg-[#0a1628] border-b border-[#1e3a5f] sticky top-0 z-50">
      <div className="max-w-6xl mx-auto px-4 py-3 flex items-center justify-between">
        <Link href="/" className="flex items-center gap-2 font-bold text-white text-lg">
          <span className="text-2xl">⚽</span>
          <span>
            <span className="text-[#d4af37]">World Cup</span>
            <span className="text-white ml-2">2026 Pool</span>
          </span>
        </Link>

        <div className="flex items-center gap-4">
          <Link href="/matches" className="text-gray-300 hover:text-white text-sm transition-colors">
            Matches
          </Link>

          {status === 'loading' ? (
            <div className="w-8 h-8 rounded-full bg-[#1e3a5f] animate-pulse" />
          ) : user ? (
            <div className="flex items-center gap-3">
              {user.image && (
                <Image
                  src={user.image}
                  alt={user.name ?? ''}
                  width={32}
                  height={32}
                  className="rounded-full ring-2 ring-[#d4af37]"
                />
              )}
              <span className="text-[#d4af37] font-semibold text-sm hidden sm:block">
                {user.name}
              </span>
              <button
                onClick={() => signOut({ callbackUrl: '/' })}
                className="text-xs text-gray-500 hover:text-gray-300 transition-colors"
              >
                Sign out
              </button>
            </div>
          ) : (
            <button
              onClick={() => signIn('google', { callbackUrl: '/' })}
              className="bg-[#d4af37] text-[#0a1628] px-4 py-1.5 rounded-full text-sm font-bold hover:bg-yellow-400 transition-colors"
            >
              Join Pool
            </button>
          )}
        </div>
      </div>
    </nav>
  )
}
