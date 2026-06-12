import { NextAuthOptions } from 'next-auth'
import GoogleProvider from 'next-auth/providers/google'
import { getDb } from './db'

export const authOptions: NextAuthOptions = {
  providers: [
    GoogleProvider({
      clientId: process.env.GOOGLE_CLIENT_ID!,
      clientSecret: process.env.GOOGLE_CLIENT_SECRET!,
    }),
  ],
  callbacks: {
    async jwt({ token, account, profile }) {
      if (account && profile) {
        const db = getDb()
        const email = token.email!
        const name = (profile as { name?: string }).name ?? email.split('@')[0]
        const image = token.picture ?? null

        let user = db.prepare('SELECT id FROM users WHERE email = ?').get(email) as { id: number } | undefined
        if (!user) {
          const res = db.prepare('INSERT INTO users (name, email, image) VALUES (?, ?, ?)').run(name, email, image)
          user = { id: res.lastInsertRowid as number }
        } else {
          db.prepare('UPDATE users SET name = ?, image = ? WHERE email = ?').run(name, image, email)
        }
        token.dbUserId = user.id
        token.dbUserName = name
      }
      return token
    },
    async session({ session, token }) {
      if (session.user) {
        (session.user as SessionUser).dbUserId = token.dbUserId as number
        ;(session.user as SessionUser).dbUserName = token.dbUserName as string
      }
      return session
    },
  },
}

export interface SessionUser {
  name?: string | null
  email?: string | null
  image?: string | null
  dbUserId: number
  dbUserName: string
}
