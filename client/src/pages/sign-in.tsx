import { Link, useSearchParams } from 'react-router-dom'
import { Sparkles } from 'lucide-react'
import { AnimatedPage } from '@/components/layout/animated-page'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { signIn, signInWithGoogle } from '@/modules/auth/api'
import { field, safeNextParam, useAuthSubmit } from '@/modules/auth/use-auth-submit'
import { GoogleIcon } from '@/modules/auth/google-icon'

export default function LoginPage() {
  const [searchParams] = useSearchParams();
  const submit = useAuthSubmit();
  const error = searchParams.get('error') ?? undefined;
  const next = safeNextParam(searchParams.get('next'));
  const signUpHref = next ? `/sign-up?next=${encodeURIComponent(next)}` : '/sign-up';

  return (
    <AnimatedPage className="min-h-screen">
      <div className="flex min-h-screen w-full items-center justify-center px-4 py-10">
        <div className="glass-card w-full max-w-md space-y-7 p-8 sm:p-10">
          <div className="space-y-3 text-center">
            <div className="mx-auto inline-flex h-11 w-11 items-center justify-center rounded-xl bg-primary/14 text-primary">
              <Sparkles className="h-5 w-5" />
            </div>
            <h1 className="text-3xl font-bold tracking-tight">
              Welcome back
            </h1>
            <p className="text-sm text-muted-foreground">
              Enter your credentials to access your workspace.
            </p>
          </div>

          {error && (
            <div className="rounded-xl border border-destructive/30 bg-destructive/10 p-3 text-center text-sm text-destructive">
              {error}
            </div>
          )}

          <form
            className="space-y-6"
            onSubmit={submit((form) =>
              signIn({ email: field(form, 'email'), password: field(form, 'password'), next: next || undefined }),
            )}
          >
            <div className="space-y-4">
              <div className="space-y-2">
                <label htmlFor="email" className="text-sm font-medium">
                  Email Address
                </label>
                <Input
                  id="email"
                  name="email"
                  type="email"
                  placeholder="you@example.com"
                  required
                  className="h-11"
                />
              </div>
              <div className="space-y-2">
                <label htmlFor="password" className="text-sm font-medium">
                  Password
                </label>
                <Input
                  id="password"
                  name="password"
                  type="password"
                  required
                  className="h-11"
                />
              </div>
            </div>

            <Button className="h-11 w-full" type="submit">
              Log in
            </Button>
          </form>

          <div className="relative">
            <div className="absolute inset-0 flex items-center">
              <span className="w-full border-t border-border" />
            </div>
            <div className="relative flex justify-center text-xs uppercase">
              <span className="bg-card px-2 text-muted-foreground">Or continue with</span>
            </div>
          </div>

          <form onSubmit={submit(() => signInWithGoogle({ next: next || undefined }))}>
            <Button
              type="submit"
              variant="outline"
              className="h-11 w-full gap-3"
            >
              <GoogleIcon />
              Google
            </Button>
          </form>

          <div className="text-center text-sm text-muted-foreground">
            Don&apos;t have an account?{' '}
            <Link to={signUpHref} className="font-semibold text-primary transition-colors hover:text-primary/80">
              Sign up
            </Link>
          </div>
        </div>
      </div>
    </AnimatedPage>
  )
}
