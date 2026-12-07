import { useState } from "react"
import { createFileRoute, redirect, useRouter } from "@tanstack/react-router"
import { Eye, EyeOff, LogIn } from "lucide-react"
import { getCurrentUser, login } from "@/lib/auth"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"

export const Route = createFileRoute("/login")({
  beforeLoad: async () => {
    if (await getCurrentUser()) throw redirect({ to: "/analisis" })
  },
  component: LoginPage,
})

function LoginPage() {
  const router = useRouter()
  const [error, setError] = useState<string | null>(null)
  const [pending, setPending] = useState(false)
  const [showPassword, setShowPassword] = useState(false)

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const form = new FormData(e.currentTarget)
    setPending(true)
    setError(null)
    try {
      const res = await login({
        data: {
          username: String(form.get("username")),
          password: String(form.get("password")),
        },
      })
      if (!res.ok) return setError(res.error)
      await router.invalidate()
      await router.navigate({ to: "/analisis" })
    } catch {
      setError("Login gagal. Coba lagi.")
    } finally {
      setPending(false)
    }
  }

  const inputClass =
    "w-full rounded-md border border-input bg-background px-3 py-2 text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring"

  return (
    <div className="flex min-h-screen items-center justify-center p-4">
      <Card className="w-full max-w-sm">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <LogIn className="size-4" />
            Login Analisis
          </CardTitle>
        </CardHeader>
        <CardContent>
          <form onSubmit={onSubmit} className="flex flex-col gap-3">
            <label className="flex flex-col gap-1">
              <span>Username</span>
              <input
                name="username"
                autoComplete="username"
                required
                className={inputClass}
              />
            </label>
            <label className="flex flex-col gap-1">
              <span>Password</span>
              <div className="relative">
                <input
                  name="password"
                  type={showPassword ? "text" : "password"}
                  autoComplete="current-password"
                  required
                  className={`${inputClass} pr-10`}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  aria-label={
                    showPassword ? "Sembunyikan password" : "Tampilkan password"
                  }
                  aria-pressed={showPassword}
                  className="absolute inset-y-0 right-0 flex items-center px-3 text-muted-foreground hover:text-foreground"
                >
                  {showPassword ? (
                    <EyeOff className="size-4" />
                  ) : (
                    <Eye className="size-4" />
                  )}
                </button>
              </div>
            </label>
            {error && (
              <p role="alert" className="text-sm text-destructive">
                {error}
              </p>
            )}
            <button
              type="submit"
              disabled={pending}
              className="rounded-md bg-primary px-3 py-2 font-medium text-primary-foreground disabled:opacity-60"
            >
              {pending ? "Memproses..." : "Masuk"}
            </button>
          </form>
        </CardContent>
      </Card>
    </div>
  )
}
