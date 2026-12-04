import { Router } from 'express';
import { handle, parse, publicOrigin } from '@/lib/http';
import { createClient } from '@/lib/supabase/server';
import * as auth from '@/modules/auth/actions';
import { getCurrentUser, signOut } from '@/modules/auth/user-actions';
import { googleSignInSchema, signInSchema, signUpSchema } from '@shared/schemas/auth';

export const authRouter = Router();

authRouter.post('/api/auth/sign-in', handle((req) => auth.login(parse(signInSchema, req.body))));
authRouter.post('/api/auth/sign-up', handle((req) => auth.signup(parse(signUpSchema, req.body))));
authRouter.post(
  '/api/auth/google',
  handle((req) => auth.signInWithGoogle(parse(googleSignInSchema, req.body), req.get('origin') ?? publicOrigin(req))),
);
authRouter.get('/api/auth/me', handle(async () => ({ success: true, data: await getCurrentUser() })));
authRouter.post(
  '/api/auth/sign-out',
  handle(async () => {
    await signOut();
    return { success: true };
  }),
);

// Supabase OAuth/PKCE return URL (registered with Supabase).
authRouter.get('/auth/callback', async (req, res) => {
  const origin = publicOrigin(req);
  const code = typeof req.query.code === 'string' ? req.query.code : null;
  // if "next" is in search params, use it as the redirection URL after successful sign in
  // Only same-site paths: `next=@evil.com` would otherwise send the user to evil.com.
  const next = auth.safeNext(req.query.next);

  if (code) {
    const supabase = await createClient();
    const { data, error } = await supabase.auth.exchangeCodeForSession(code);
    if (!error) {
      await auth.syncOAuthUser(data.user);
      return res.redirect(307, `${origin}${next}`);
    }
  }

  // Back to sign-in with a message (there is no separate error page).
  const message = 'Sign-in link is invalid or has expired. Please try again.';
  res.redirect(307, `${origin}/sign-in?error=${encodeURIComponent(message)}`);
});
