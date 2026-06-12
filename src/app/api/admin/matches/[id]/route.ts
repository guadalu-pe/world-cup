import { NextRequest, NextResponse } from 'next/server'
import { getDb, recalcPredictions } from '@/lib/db'

const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD ?? 'golazo2026'

function checkAdmin(req: NextRequest): boolean {
  const auth = req.headers.get('x-admin-password')
  return auth === ADMIN_PASSWORD
}

export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  if (!checkAdmin(req)) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  const { id } = await params
  const body = await req.json()
  const { home_score, away_score, home_team, away_team, status, kickoff, venue } = body

  const db = getDb()
  const match = db.prepare('SELECT * FROM matches WHERE id = ?').get(Number(id))
  if (!match) return NextResponse.json({ error: 'Not found' }, { status: 404 })

  const updates: string[] = []
  const values: (string | number | null)[] = []

  if (home_score !== undefined) { updates.push('home_score = ?'); values.push(home_score) }
  if (away_score !== undefined) { updates.push('away_score = ?'); values.push(away_score) }
  if (home_team !== undefined) { updates.push('home_team = ?'); values.push(home_team) }
  if (away_team !== undefined) { updates.push('away_team = ?'); values.push(away_team) }
  if (status !== undefined) { updates.push('status = ?'); values.push(status) }
  if (kickoff !== undefined) { updates.push('kickoff = ?'); values.push(kickoff) }
  if (venue !== undefined) { updates.push('venue = ?'); values.push(venue) }

  if (updates.length === 0) return NextResponse.json({ error: 'Nothing to update' }, { status: 400 })

  values.push(Number(id))
  db.prepare(`UPDATE matches SET ${updates.join(', ')} WHERE id = ?`).run(...values)

  if (status === 'finished' || (home_score !== undefined && away_score !== undefined)) {
    recalcPredictions(db, Number(id))
  }

  return NextResponse.json({ ok: true })
}
