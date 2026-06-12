import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions, SessionUser } from '@/lib/auth'
import { sql } from '@vercel/postgres'
import { ensureSchema } from '@/lib/db'

export async function GET(req: NextRequest) {
  await ensureSchema()
  const session = await getServerSession(authOptions)
  const userId = (session?.user as SessionUser | undefined)?.dbUserId
  const stage = req.nextUrl.searchParams.get('stage')

  const { rows: matches } = stage
    ? await sql`SELECT * FROM matches WHERE stage = ${stage} ORDER BY match_number`
    : await sql`SELECT * FROM matches ORDER BY match_number`

  if (userId) {
    const { rows: preds } = await sql`SELECT * FROM predictions WHERE user_id = ${userId}`
    const predMap = new Map(preds.map((p) => [p.match_id, p]))
    return NextResponse.json({ matches: matches.map((m) => ({ ...m, user_prediction: predMap.get(m.id) ?? null })) })
  }

  return NextResponse.json({ matches })
}
