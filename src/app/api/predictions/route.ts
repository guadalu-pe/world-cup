import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions, SessionUser } from '@/lib/auth'
import { getDb } from '@/lib/db'

export async function POST(req: NextRequest) {
  const session = await getServerSession(authOptions)
  const userId = (session?.user as SessionUser | undefined)?.dbUserId
  if (!userId) return NextResponse.json({ error: 'Not signed in' }, { status: 401 })

  const { match_id, home, away } = await req.json()
  if (typeof home !== 'number' || typeof away !== 'number' || home < 0 || away < 0) {
    return NextResponse.json({ error: 'Invalid scores' }, { status: 400 })
  }

  const db = getDb()
  const match = db.prepare('SELECT * FROM matches WHERE id = ?').get(Number(match_id)) as
    | { status: string; kickoff: string }
    | undefined
  if (!match) return NextResponse.json({ error: 'Match not found' }, { status: 404 })

  if (match.status !== 'scheduled' || new Date(match.kickoff) <= new Date()) {
    return NextResponse.json({ error: 'Predictions locked for this match' }, { status: 403 })
  }

  db.prepare(`
    INSERT INTO predictions (user_id, match_id, predicted_home_score, predicted_away_score)
    VALUES (?, ?, ?, ?)
    ON CONFLICT(user_id, match_id) DO UPDATE SET
      predicted_home_score = excluded.predicted_home_score,
      predicted_away_score = excluded.predicted_away_score
  `).run(userId, Number(match_id), home, away)

  return NextResponse.json({ ok: true })
}
