import { NextAuthOptions } from 'next-auth'
import GoogleProvider from 'next-auth/providers/google'
import { sql } from '@vercel/postgres'
import { ensureSchema } from './db'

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
        await ensureSchema()
        const email = token.email!
        const name = (profile as { name?: string }).name ?? email.split('@')[0]
        const image = token.picture ?? null

        const { rows } = await sql`SELECT id FROM users WHERE email = ${email}`
        let userId: number
        if (rows[0]) {
          await sql`UPDATE users SET name = ${name}, image = ${image} WHERE email = ${email}`
          userId = rows[0].id
        } else {
          const { rows: ins } = await sql`
            INSERT INTO users (name, email, image) VALUES (${name}, ${email}, ${image})
            RETURNING id
          `
          userId = ins[0].id
        }
        token.dbUserId = userId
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
