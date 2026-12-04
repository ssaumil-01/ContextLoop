import { createServerClient, serializeCookieHeader } from '@supabase/ssr'
import { getRequestContext } from '../request-context'

/**
 * Supabase server client bound to the current Express request/response.
 * Cookie changes (session refresh, sign-in, PKCE verifier) are written to the
 * response AND to the request's cookie map, so a second client created later in
 * the same request sees the refreshed session instead of reusing an old token.
 */
export async function createClient() {
  const ctx = getRequestContext()
  // Only Express requests carry the cookies a user session needs.
  if (!ctx) throw new Error('createClient() must run inside an Express request (requestContext middleware).')

  return createServerClient(
    process.env.VITE_SUPABASE_URL!,
    process.env.VITE_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return [...ctx.cookies].map(([name, value]) => ({ name, value }))
        },
        setAll(cookiesToSet) {
          cookiesToSet.forEach(({ name, value, options }) => {
            if (value && options?.maxAge !== 0) ctx.cookies.set(name, value)
            else ctx.cookies.delete(name)
            if (!ctx.res.headersSent) {
              ctx.res.appendHeader('Set-Cookie', serializeCookieHeader(name, value, options))
            }
          })
        },
      },
    }
  )
}
