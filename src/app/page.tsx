import { getServerSession } from 'next-auth'
import { authOptions, SessionUser } from '@/lib/auth'
import Link from 'next/link'
import LoginModal from '@/components/LoginModal'
import { LeaderboardEntry } from '@/lib/types'
import { sql } from '@vercel/postgres'
import { ensureSchema } from '@/lib/db'

async function getLeaderboard(): Promise<LeaderboardEntry[]> {
  try {
    await ensureSchema()
    const { rows } = await sql`
      SELECT
        u.id AS user_id,
        u.name,
        COALESCE(SUM(p.points), 0) AS total_points,
        COUNT(CASE WHEN p.points > 0 THEN 1 END) AS correct_results,
        COUNT(CASE WHEN p.points = 5 THEN 1 END) AS exact_scores,
        COUNT(p.id) AS predictions_made
      FROM users u
      LEFT JOIN predictions p ON p.user_id = u.id
      GROUP BY u.id, u.name
      ORDER BY total_points DESC, exact_scores DESC, correct_results DESC, u.name
    `
    return rows as LeaderboardEntry[]
  } catch {
    return []
  }
}

const MEDALS = ['🥇', '🥈', '🥉']

export default async function HomePage() {
  const session = await getServerSession(authOptions)
  const userId = (session?.user as SessionUser | undefined)?.dbUserId
  const leaderboard = await getLeaderboard()

  return (
    <div className="space-y-10">
      {/* Hero */}
      <div className="text-center py-8">
        <div className="text-6xl mb-4">🏆</div>
        <h1 className="text-4xl font-black text-white mb-2">
          <span className="text-[#d4af37]">World Cup 2026</span> Pool
        </h1>
        <p className="text-gray-400 text-lg">
          USA · Canada · Mexico &nbsp;|&nbsp; June 11 – August 2, 2026
        </p>
        <p className="text-gray-500 text-sm mt-2">
          Predict match scores, earn points, beat your friends.
        </p>
      </div>

      {/* Scoring rules */}
      <div className="grid grid-cols-3 gap-4 max-w-lg mx-auto text-center">
        <div className="bg-[#0d1f3c] border border-[#1e3a5f] rounded-xl p-4">
          <div className="text-2xl font-black text-[#d4af37]">+5</div>
          <div className="text-xs text-gray-400 mt-1">Exact score</div>
        </div>
        <div className="bg-[#0d1f3c] border border-[#1e3a5f] rounded-xl p-4">
          <div className="text-2xl font-black text-green-400">+2</div>
          <div className="text-xs text-gray-400 mt-1">Correct result</div>
        </div>
        <div className="bg-[#0d1f3c] border border-[#1e3a5f] rounded-xl p-4">
          <div className="text-2xl font-black text-red-500">+0</div>
          <div className="text-xs text-gray-400 mt-1">Wrong result</div>
        </div>
      </div>

      {/* Login or Leaderboard */}
      {!userId ? (
        <div className="max-w-sm mx-auto">
          <LoginModal />
        </div>
      ) : (
        <div>
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-xl font-bold text-white">Leaderboard</h2>
            <Link href="/matches" className="text-sm text-[#d4af37] hover:underline">
              Make predictions →
            </Link>
          </div>

          {leaderboard.length === 0 ? (
            <div className="text-center text-gray-500 py-12">
              No players yet. Share the link with your friends!
            </div>
          ) : (
            <div className="bg-[#0d1f3c] border border-[#1e3a5f] rounded-2xl overflow-hidden">
              <table className="w-full">
                <thead>
                  <tr className="border-b border-[#1e3a5f]">
                    <th className="text-left text-xs text-gray-500 uppercase tracking-wider px-5 py-3">#</th>
                    <th className="text-left text-xs text-gray-500 uppercase tracking-wider px-3 py-3">Player</th>
                    <th className="text-right text-xs text-gray-500 uppercase tracking-wider px-3 py-3">Pts</th>
                    <th className="text-right text-xs text-gray-500 uppercase tracking-wider px-3 py-3 hidden sm:table-cell">Exact</th>
                    <th className="text-right text-xs text-gray-500 uppercase tracking-wider px-3 py-3 hidden sm:table-cell">Correct</th>
                    <th className="text-right text-xs text-gray-500 uppercase tracking-wider px-5 py-3 hidden md:table-cell">Picks</th>
                  </tr>
                </thead>
                <tbody>
                  {leaderboard.map((entry, i) => {
                    const isMe = entry.user_id === userId
                    return (
                      <tr
                        key={entry.user_id}
                        className={`border-b border-[#1e3a5f] last:border-0 ${isMe ? 'bg-[#0f2a47]' : 'hover:bg-[#0f2240]'} transition-colors`}
                      >
                        <td className="px-5 py-4 text-sm font-medium text-gray-400">
                          {i < 3 ? MEDALS[i] : i + 1}
                        </td>
                        <td className="px-3 py-4">
                          <span className={`font-semibold ${isMe ? 'text-[#d4af37]' : 'text-white'}`}>
                            {entry.name}
                            {isMe && <span className="ml-2 text-xs text-gray-500">(you)</span>}
                          </span>
                        </td>
                        <td className="px-3 py-4 text-right font-black text-white text-lg">{entry.total_points}</td>
                        <td className="px-3 py-4 text-right text-yellow-400 hidden sm:table-cell">{entry.exact_scores}</td>
                        <td className="px-3 py-4 text-right text-green-400 hidden sm:table-cell">{entry.correct_results}</td>
                        <td className="px-5 py-4 text-right text-gray-500 hidden md:table-cell">{entry.predictions_made}</td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
          )}

          <div className="mt-6 text-center">
            <p className="text-gray-600 text-xs">
              Share this page with friends so they can join · Admin?{' '}
              <Link href="/admin" className="text-gray-500 hover:text-gray-400 underline">
                Enter results here
              </Link>
            </p>
          </div>
        </div>
      )}
    </div>
  )
}
