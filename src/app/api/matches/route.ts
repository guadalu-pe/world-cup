import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions, SessionUser } from '@/lib/auth'
import { getDb } from '@/lib/db'

export async function GET(req: NextRequest) {
  const db = getDb()
  const session = await getServerSession(authOptions)
  const userId = (session?.user as SessionUser | undefined)?.dbUserId
  const stage = req.nextUrl.searchParams.get('stage')

  let matches
  if (stage) {
    matches = db.prepare('SELECT * FROM matches WHERE stage = ? ORDER BY match_number').all(stage)
  } else {
    matches = db.prepare('SELECT * FROM matches ORDER BY match_number').all()
  }

  if (userId) {
    const preds = db
      .prepare('SELECT * FROM predictions WHERE user_id = ?')
      .all(userId) as { match_id: number }[]
    const predMap = new Map(preds.map((p) => [p.match_id, p]))
    matches = matches.map((m: any) => ({ ...m, user_prediction: predMap.get(m.id) ?? null }))
  }

  return NextResponse.json({ matches })
}
