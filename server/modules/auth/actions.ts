import { createClient } from '@/lib/supabase/server'
import { claimPendingInvitations, getUserById, upsertUser } from '@/core/db/queries'
import type { User as AuthUser } from '@supabase/supabase-js'
import type { ApiResponse } from '@/types'

/**
 * Auth flows. They return where the browser should go next and the client navigates.
 * Session cookies are set on the HTTP response by the Supabase server client.
 */
export type AuthResult = ApiResponse<{ redirectTo: string }>

export function safeNext(raw: unknown): string {
  const value = typeof raw === 'string' ? raw : ''
  if (value.startsWith('/') && !value.startsWith('//')) return value
  return '/dashboard'
}

function normalizeAuthErrorMessage(error: { message?: string; status?: number } | null | undefined, fallback: string): string {
  const message = error?.message?.toLowerCase() || ''

  if (message.includes('unsupported provider') || message.includes('provider is not enabled')) {
    return 'Google sign-in is not enabled in Supabase Auth. Enable the Google provider in your Supabase dashboard.'
  }

  if (message.includes('rate limit') || message.includes('email rate limit')) {
    return 'Email sign-up is temporarily rate-limited. Wait a few minutes and try again, or use a different email address.'
  }

  return fallback
}

function failure(error: string, redirectTo: string): AuthResult {
  return { success: false, error, data: { redirectTo } }
}

export async function login(input: { email: string; password: string; next?: string }): Promise<AuthResult> {
  const supabase = await createClient()
  const next = safeNext(input.next)

  const { error } = await supabase.auth.signInWithPassword({
    email: input.email,
    password: input.password,
  })

  if (error) {
    console.error("Supabase Login Error:", error)
    const message = error.message || 'Could not authenticate user'
    const qs = new URLSearchParams({ error: message })
    if (next !== '/dashboard') qs.set('next', next)
    return failure(message, `/sign-in?${qs.toString()}`)
  }

  return { success: true, data: { redirectTo: next } }
}

export async function signInWithGoogle(input: { next?: string }, origin: string): Promise<AuthResult> {
  const supabase = await createClient()
  const next = safeNext(input.next)

  // PKCE: the code verifier cookie is written to the response here and read by /auth/callback.
  const { data, error } = await supabase.auth.signInWithOAuth({
    provider: 'google',
    options: {
      redirectTo: `${origin}/auth/callback?next=${encodeURIComponent(next)}`,
    },
  })

  if (error) {
    console.error("Google Login Error:", error)
    const message = normalizeAuthErrorMessage(error, 'Could not authenticate with Google')
    return failure(message, `/sign-in?error=${encodeURIComponent(message)}`)
  }

  if (data.url) {
    return { success: true, data: { redirectTo: data.url } }
  }

  // Same as before: no URL and no error leaves the user where they are.
  return failure('Could not authenticate with Google', '/sign-in')
}

/**
 * OAuth (Google) sign-ins skip signup(), so create their `users` row (and claim invites)
 * on first sign-in, as signup() does. Projects and memberships reference `users`.
 */
export async function syncOAuthUser(user: AuthUser): Promise<void> {
  if (!user.email) return
  const meta = user.user_metadata ?? {}
  // A failed sync must not block the sign-in itself.
  try {
    if (await getUserById(user.id)) return
    await upsertUser({
      id: user.id,
      email: user.email,
      name: meta.full_name || meta.name || user.email.split('@')[0],
      avatarUrl: meta.avatar_url,
    })
    await claimPendingInvitations(user.id, user.email)
  } catch (error) {
    console.error('Failed to sync OAuth user to public table:', error)
  }
}

export async function signup(input: { name: string; email: string; password: string; next?: string }): Promise<AuthResult> {
  const supabase = await createClient()
  const next = safeNext(input.next)

  const data = {
    email: input.email,
    password: input.password,
    name: input.name,
  }

  const { data: authData, error } = await supabase.auth.signUp({
    email: data.email,
    password: data.password,
    options: {
      data: {
        full_name: data.name,
      }
    }
  })

  if (error) {
    console.error("Supabase Signup Error:", error)
    const message = normalizeAuthErrorMessage(error, 'Could not authenticate user')
    const qs = new URLSearchParams({ error: message })
    if (next !== '/dashboard') qs.set('next', next)
    return failure(message, `/sign-up?${qs.toString()}`)
  }

  // Insert the user into the public schema's `users` table since there
  // are no triggers enabled setup by default
  const user = authData?.user;
  if (user) {
    const { error: insertError } = await supabase.from('users').insert({
      id: user.id,
      email: data.email,
      name: data.name,
    });

    if (insertError) {
      console.error("Failed to sync user to public table:", insertError);
    }

    try {
      await claimPendingInvitations(user.id, data.email);
    } catch (claimError) {
      console.error("Failed to claim pending invitations:", claimError);
    }
  }

  return { success: true, data: { redirectTo: next } }
}
