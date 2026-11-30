import { zodResolver } from '@hookform/resolvers/zod'
import { Eye, EyeOff, Lock, NotebookPen, Sparkles } from 'lucide-react'
import { motion } from 'motion/react'
import { useState } from 'react'
import { useForm, type Resolver } from 'react-hook-form'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { Button } from '../components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../components/ui/card'
import { Input } from '../components/ui/input'
import { Label } from '../components/ui/label'
import { errorMessage } from '../lib/api'
import { useAuth } from '../lib/auth'
import { TRANSITION_STANDARD } from '../lib/motion'
import { getTagTone } from '../lib/tags'
import { cn } from '../lib/utils'
import {
  loginSchema,
  registerSchema,
  type LoginValues,
  type RegisterValues,
} from '../lib/validation'

export function AuthPage({ mode }: { mode: 'login' | 'register' }) {
  const isRegister = mode === 'register'
  const { login, register } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const [serverError, setServerError] = useState<string | null>(null)
  const [showPassword, setShowPassword] = useState(false)

  type FormValues = {
    name: string
    email: string
    password: string
    password_confirmation: string
  }

  const {
    register: field,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<FormValues>({
    resolver: zodResolver(isRegister ? registerSchema : loginSchema) as unknown as Resolver<FormValues>,
    defaultValues: { name: '', email: '', password: '', password_confirmation: '' },
  })

  const from = (location.state as { from?: string } | null)?.from ?? '/'
  const fieldErrors = errors as Record<string, { message?: string } | undefined>

  async function onSubmit(values: FormValues) {
    setServerError(null)
    try {
      if (isRegister) {
        const data = values as RegisterValues
        await register(data.name, data.email, data.password)
      } else {
        const data = values as LoginValues
        await login(data.email, data.password)
      }
      navigate(from, { replace: true })
    } catch (error) {
      setServerError(errorMessage(error))
    }
  }

  return (
    <div className="ambient-canvas min-h-screen bg-background lg:grid lg:grid-cols-12">
      {/* Desktop Aurora Dark Showcase Panel */}
      <aside className="aurora-sidebar relative hidden flex-col justify-between overflow-hidden border-r border-[var(--sidebar-border)] p-10 lg:col-span-6 lg:flex xl:col-span-7 xl:p-14">
        <div className="flex items-center gap-3">
          <span className="flex size-10 items-center justify-center rounded-xl bg-gradient-to-br from-[#397A5B] to-[#2D654A] text-white ring-1 ring-[#8BC9A5]/30 shadow-[0_6px_18px_-4px_rgba(0,0,0,0.45)]">
            <NotebookPen className="size-5" />
          </span>
          <div className="flex flex-col leading-none">
            <span className="font-[family-name:var(--font-display)] text-lg font-semibold tracking-[-0.025em] text-white">
              Noted
            </span>
            <span className="mt-0.5 text-[11px] font-medium text-[#8BC9A5]/85">
              Aurora Workspace
            </span>
          </div>
        </div>

        <div className="my-auto max-w-lg space-y-8 py-8">
          <div className="space-y-3">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-[#8BC9A5]/25 bg-[#8BC9A5]/12 px-3 py-1 text-xs font-medium text-[#B6E3C8]">
              <Sparkles className="size-3.5" />
              Focused writing & private sharing
            </span>
            <h2 className="font-[family-name:var(--font-display)] text-3xl font-semibold leading-[1.15] tracking-[-0.03em] text-white xl:text-[2.5rem]">
              A calm studio for your clearest thinking.
            </h2>
            <p className="text-base leading-relaxed text-[#B8C6BD]">
              Capture long-form drafts, organize ideas with lightweight tags, and share read-only
              links that stay under your control.
            </p>
          </div>

          {/* Subtle Editorial Stationery Preview */}
          <div className="relative pt-2" aria-hidden="true">
            <div className="rounded-2xl border border-white/12 bg-white/[0.06] p-6 backdrop-blur-md shadow-[0_24px_48px_-12px_rgba(0,0,0,0.4)]">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] font-medium tracking-[0.06em] text-[#98A89E]">
                  Editorial draft
                </span>
                <span className="inline-flex items-center gap-1 rounded-full border border-[#8BC9A5]/25 bg-[#8BC9A5]/15 px-2.5 py-0.5 text-[11px] font-medium text-[#E7F3EC]">
                  <Lock className="size-3 text-[#8BC9A5]" />
                  Read-only share
                </span>
              </div>
              <p className="mt-3 font-[family-name:var(--font-display)] text-lg font-semibold tracking-[-0.02em] text-white">
                Q4 Architecture & Design Principles
              </p>
              <p className="mt-2 text-sm leading-relaxed text-[#B8C6BD]">
                Keep interfaces calm, legible, and purposeful. Let typography carry the hierarchy
                before adding borders or containers.
              </p>
              <div className="mt-4 flex flex-wrap gap-1.5">
                {['architecture', 'design', 'principles'].map((sampleTag) => (
                  <span
                    key={sampleTag}
                    className={cn(
                      'inline-flex items-center rounded-full border px-2.5 py-0.5 text-[11px] font-medium',
                      getTagTone(sampleTag).badge,
                    )}
                  >
                    #{sampleTag}
                  </span>
                ))}
              </div>
            </div>
          </div>
        </div>

        <p className="text-xs text-[#98A89E]">
          Private by default · Expiring & revocable share links
        </p>
      </aside>

      {/* Flat, High-Clarity Auth Column */}
      <main className="flex min-h-screen flex-col items-center justify-center px-4 py-10 lg:col-span-6 xl:col-span-5">
        <motion.div
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={TRANSITION_STANDARD}
          className="w-full max-w-[400px] space-y-6"
        >
          <div className="flex flex-col items-center gap-2 text-center lg:hidden">
            <span className="flex size-11 items-center justify-center rounded-xl bg-primary text-primary-foreground shadow-sm">
              <NotebookPen className="size-5" />
            </span>
            <span className="text-lg font-semibold tracking-[-0.02em] text-foreground">Noted</span>
          </div>

          <Card className="rounded-2xl border-border bg-card shadow-xs">
            <CardHeader className="space-y-3 pb-5">
              <div className="neu-inset grid grid-cols-2 gap-1 rounded-xl p-1">
                <Link
                  to="/login"
                  className={cn(
                    'rounded-lg py-1.5 text-center text-xs font-semibold transition-all',
                    !isRegister
                      ? 'bg-card text-foreground shadow-xs'
                      : 'text-muted-foreground hover:text-foreground',
                  )}
                >
                  Sign in
                </Link>
                <Link
                  to="/register"
                  className={cn(
                    'rounded-lg py-1.5 text-center text-xs font-semibold transition-all',
                    isRegister
                      ? 'bg-card text-foreground shadow-xs'
                      : 'text-muted-foreground hover:text-foreground',
                  )}
                >
                  Create account
                </Link>
              </div>

              <div className="space-y-1">
                <CardTitle className="text-xl tracking-[-0.02em]">
                  {isRegister ? 'Create your account' : 'Welcome back'}
                </CardTitle>
                <CardDescription>
                  {isRegister
                    ? 'Start a private, distraction-free notebook.'
                    : 'Sign in to access your notes.'}
                </CardDescription>
              </div>
            </CardHeader>

            <CardContent>
              <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
                {isRegister && (
                  <div className="space-y-1.5">
                    <Label htmlFor="name">Name</Label>
                    <Input
                      id="name"
                      autoComplete="name"
                      placeholder="Your name"
                      {...field('name')}
                      aria-invalid={Boolean(fieldErrors.name)}
                    />
                    {fieldErrors.name && (
                      <p className="text-xs font-medium text-destructive">{fieldErrors.name.message}</p>
                    )}
                  </div>
                )}

                <div className="space-y-1.5">
                  <Label htmlFor="email">Email</Label>
                  <Input
                    id="email"
                    type="email"
                    autoComplete="email"
                    placeholder="you@example.com"
                    {...field('email')}
                    aria-invalid={Boolean(errors.email)}
                  />
                  {errors.email && (
                    <p className="text-xs font-medium text-destructive">{errors.email.message}</p>
                  )}
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="password">Password</Label>
                  <div className="relative">
                    <Input
                      id="password"
                      type={showPassword ? 'text' : 'password'}
                      autoComplete={isRegister ? 'new-password' : 'current-password'}
                      className="pr-10"
                      {...field('password')}
                      aria-invalid={Boolean(errors.password)}
                    />
                    <button
                      type="button"
                      aria-label={showPassword ? 'Hide password' : 'Show password'}
                      onClick={() => setShowPassword((prev) => !prev)}
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-md p-1 text-muted-foreground transition-colors hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                    >
                      {showPassword ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
                    </button>
                  </div>
                  {errors.password && (
                    <p className="text-xs font-medium text-destructive">{errors.password.message}</p>
                  )}
                </div>

                {isRegister && (
                  <div className="space-y-1.5">
                    <Label htmlFor="password_confirmation">Confirm password</Label>
                    <Input
                      id="password_confirmation"
                      type={showPassword ? 'text' : 'password'}
                      autoComplete="new-password"
                      {...field('password_confirmation')}
                      aria-invalid={Boolean(fieldErrors.password_confirmation)}
                    />
                    {fieldErrors.password_confirmation && (
                      <p className="text-xs font-medium text-destructive">
                        {fieldErrors.password_confirmation.message}
                      </p>
                    )}
                  </div>
                )}

                {serverError && (
                  <p
                    role="alert"
                    className="rounded-lg border border-destructive/20 bg-destructive/8 px-3 py-2 text-xs font-medium text-destructive"
                  >
                    {serverError}
                  </p>
                )}

                <Button type="submit" className="h-10 w-full shadow-xs" disabled={isSubmitting}>
                  {isSubmitting
                    ? 'Please wait…'
                    : isRegister
                      ? 'Create account'
                      : 'Sign in'}
                </Button>
              </form>
            </CardContent>
          </Card>
        </motion.div>
      </main>
    </div>
  )
}
