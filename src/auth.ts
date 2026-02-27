import NextAuth from "next-auth";
import Credentials from "next-auth/providers/credentials";
import bcrypt from "bcryptjs";
import { prisma } from "@/lib/db";
import { logActivity } from "@/lib/activity";

export const { handlers, auth, signIn, signOut } = NextAuth({
  session: {
    strategy: "jwt",
    maxAge: 8 * 60 * 60, // 8 Stunden – Session läuft automatisch ab
  },
  pages: { signIn: "/" },
  callbacks: {
    jwt({ token, user }) {
      if (user) {
        token.id   = user.id;
        token.role = (user as any).role;
      }
      return token;
    },
    session({ session, token }) {
      if (token) {
        session.user.id   = token.id as string;
        session.user.role = token.role as "ADMIN" | "EMPLOYEE";
      }
      return session;
    },
  },
  events: {
    async signIn({ user }) {
      if (user?.id) {
        await logActivity(user.id, "LOGIN");
      }
    },
  },
  providers: [
    Credentials({
      credentials: {
        name:     { label: "Name",     type: "text"     },
        password: { label: "Password", type: "password" },
      },
      async authorize(credentials) {
        // Grundlegende Eingabevalidierung
        const name     = (credentials?.name     as string | undefined)?.trim();
        const password =  credentials?.password as string | undefined;

        if (!name || !password) return null;

        // Längen-Check: verhindert unnötig große Payloads
        if (name.length > 100 || password.length > 200) return null;

        // findFirst statt findUnique, da `name` kein @unique-Feld im Schema ist.
        // Eindeutigkeit wird durch API-Validierung (employees POST) sichergestellt.
        // Bei einem DB-Duplikat wird der erste Treffer verwendet (Login funktioniert).
        const user = await prisma.user.findFirst({
          where: { name },
        });
        if (!user) return null;

        const valid = await bcrypt.compare(password, user.passwordHash);
        if (!valid) return null;

        return {
          id:    user.id,
          name:  user.name,
          email: user.email,
          role:  user.role,
        };
      },
    }),
  ],
});
