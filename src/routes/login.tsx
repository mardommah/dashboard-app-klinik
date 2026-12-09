import { useState } from "react"
import {
  Link,
  createFileRoute,
  redirect,
  useRouter,
} from "@tanstack/react-router"
import { AlertCircle, ArrowLeft, Eye, EyeOff } from "lucide-react"
import { getCurrentUser, login } from "@/lib/auth"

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
    "h-10 w-full rounded-md border border-input bg-card px-3 text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring"

  return (
    <div className="flex min-h-screen">
      <aside className="hidden w-[560px] shrink-0 flex-col bg-brand-dark p-12 text-white lg:flex">
        <div className="my-auto flex flex-col gap-8">
          <span className="flex size-28 items-center justify-center rounded-3xl bg-white p-4">
            <img src="/logo.png" alt="" className="size-full" />
          </span>
          <div className="flex flex-col gap-2">
            <h2 className="text-3xl leading-tight font-bold tracking-[-0.6px]">
              Klinik Syamsinar Maros
            </h2>
            <p className="text-sm text-[#A4B0CC]">
              Sistem rekap pasien. Khusus untuk staf klinik.
            </p>
          </div>
        </div>

        <p className="text-xs text-[#7D8AA8]">
          © {new Date().getFullYear()} Klinik Syamsinar Maros
        </p>
      </aside>

      <main className="flex flex-1 items-center justify-center p-6">
        <form
          onSubmit={onSubmit}
          className="flex w-full max-w-[380px] flex-col gap-4"
        >
          <div>
            <h1 className="text-2xl font-bold tracking-[-0.4px]">
              Login
            </h1>
          </div>
          {error && (
            <p
              role="alert"
              className="flex items-center gap-2 rounded-md bg-down/10 px-3 py-2 text-sm text-down"
            >
              <AlertCircle className="size-4 shrink-0" />
              {error}
            </p>
          )}
          <label className="flex flex-col gap-1.5 text-xs font-medium text-muted-foreground">
            Username
            <input
              name="username"
              autoComplete="username"
              required
              className={`${inputClass} text-foreground`}
            />
          </label>
          <label className="flex flex-col gap-1.5 text-xs font-medium text-muted-foreground">
            Password
            <div className="relative">
              <input
                name="password"
                type={showPassword ? "text" : "password"}
                autoComplete="current-password"
                required
                className={`${inputClass} pr-10 text-foreground`}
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
          <button
            type="submit"
            disabled={pending}
            className="h-10 rounded-md bg-primary font-semibold text-primary-foreground disabled:opacity-60"
          >
            {pending ? "Memproses..." : "Masuk"}
          </button>
          <Link
            to="/"
            className="flex h-10 items-center justify-center gap-2 rounded-md border bg-card text-sm font-semibold hover:bg-muted"
          >
            <ArrowLeft className="size-4" />
            Kembali ke dashboard publik
          </Link>
        </form>
      </main>
    </div>
  )
}
