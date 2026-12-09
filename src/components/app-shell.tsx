import { useEffect, useState } from "react"
import { Link, useRouter } from "@tanstack/react-router"
import {
  FileCheck,
  LayoutDashboard,
  LineChart,
  LogIn,
  LogOut,
  Menu,
  PanelLeftClose,
  PanelLeftOpen,
  Map as MapIcon,
  PieChart,
  Pill,
  Users,
  X,
} from "lucide-react"
import { logout } from "@/lib/auth"
import { ThemeToggle } from "@/components/theme-toggle"
import { cn } from "@/lib/utils"

const NAV = [
  { to: "/", label: "Dashboard", icon: LayoutDashboard },
  { to: "/analisis", label: "Analisis", icon: LineChart },
] as const

// Topik = ?topik= di /analisis; filter periode/poli tetap sama antar topik.
const TOPIK = [
  { topik: "kunjungan", label: "Kunjungan", icon: Users },
  { topik: "demografi", label: "Demografi", icon: PieChart },
  { topik: "wilayah", label: "Wilayah", icon: MapIcon },
  { topik: "bpjs", label: "BPJS & Rujukan", icon: FileCheck },
  { topik: "farmasi", label: "Farmasi", icon: Pill },
] as const

const COLLAPSE_KEY = "sidebar-collapsed"
const itemClass =
  "flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-medium transition-colors hover:bg-white/5"
const groupClass =
  "px-2 pb-1 text-[10px] font-semibold tracking-[0.6px] text-[#7D8AA8] uppercase"

/** Sidebar brand-dark + area konten (DESIGN.md §3).
 * Desktop: bisa diciutkan jadi ikon saja (diingat di localStorage). Mobile: menu buka/tutup. */
export function AppShell({
  user,
  children,
}: {
  user: string | null
  children: React.ReactNode
}) {
  const router = useRouter()
  const [collapsed, setCollapsed] = useState(false)
  const [mobileOpen, setMobileOpen] = useState(false)

  useEffect(() => {
    setCollapsed(localStorage.getItem(COLLAPSE_KEY) === "1")
  }, [])

  function toggleCollapsed() {
    const next = !collapsed
    localStorage.setItem(COLLAPSE_KEY, next ? "1" : "0")
    setCollapsed(next)
  }

  async function onLogout() {
    await logout()
    await router.invalidate()
    await router.navigate({ to: "/" })
  }

  // Label teks disembunyikan di desktop saat diciutkan; ikon tetap + tooltip lewat title.
  const label = cn(collapsed && "lg:hidden")
  const ToggleIcon = collapsed ? PanelLeftOpen : PanelLeftClose

  return (
    <div className="flex min-h-screen w-full flex-col lg:flex-row">
      <aside
        className={cn(
          "flex shrink-0 flex-col gap-4 bg-brand-dark px-4 py-4 text-[#CBD3E6] transition-[width] lg:sticky lg:top-0 lg:h-screen lg:py-6 dark:border-r dark:border-border",
          collapsed ? "lg:w-[72px] lg:px-3" : "lg:w-60"
        )}
      >
        <div className="flex items-center justify-between gap-2">
          <Link
            to="/"
            className="flex min-w-0 items-center gap-2.5 px-1"
            title="Klinik Syamsinar"
          >
            <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-white p-1">
              <img
                src="/logo.png"
                alt="Logo Klinik Syamsinar"
                className="size-full"
              />
            </span>
            <span className={cn("leading-tight", label)}>
              <span className="block text-sm font-bold text-white">
                Klinik Syamsinar
              </span>
              <span className="block text-[11px] text-[#A4B0CC]">
                Maros · Rekap Pasien
              </span>
            </span>
          </Link>
          <button
            type="button"
            onClick={() => setMobileOpen((v) => !v)}
            aria-label={mobileOpen ? "Tutup menu" : "Buka menu"}
            aria-expanded={mobileOpen}
            className="rounded-md p-1.5 hover:bg-white/10 lg:hidden"
          >
            {mobileOpen ? (
              <X className="size-5" />
            ) : (
              <Menu className="size-5" />
            )}
          </button>
        </div>

        <div
          className={cn(
            "flex-1 flex-col gap-4 lg:flex",
            mobileOpen ? "flex" : "hidden"
          )}
        >
          {/* Tamu: menu disembunyikan, hanya tombol Masuk. Menu tampil setelah login. */}
          {!user && (
            <Link
              to="/login"
              title="Masuk"
              className="flex items-center gap-2.5 rounded-lg bg-primary px-3 py-2 text-sm font-semibold text-white hover:bg-primary/90"
            >
              <LogIn className="size-4 shrink-0" />
              <span className={label}>Masuk</span>
            </Link>
          )}

          {user && (
            <nav className="flex flex-col gap-1">
              <span className={cn(groupClass, label)}>Ringkasan</span>
              {NAV.map(({ to, label: text, icon: Icon }) => (
                <Link
                  key={to}
                  to={to}
                  title={text}
                  activeOptions={{ exact: true }}
                  className={itemClass}
                  activeProps={{ className: "bg-white/10 text-white" }}
                >
                  <Icon className="size-4 shrink-0" />
                  <span className={label}>{text}</span>
                </Link>
              ))}
              <span className={cn(groupClass, "pt-4", label)}>Analisis</span>
              {TOPIK.map(({ topik, label: text, icon: Icon }) => (
                <Link
                  key={topik}
                  to="/analisis"
                  search={{ topik }}
                  title={text}
                  activeOptions={{ includeSearch: true }}
                  activeProps={{ className: "bg-white/10 text-white" }}
                  className={itemClass}
                >
                  <Icon className="size-4 shrink-0" />
                  <span className={label}>{text}</span>
                </Link>
              ))}
            </nav>
          )}

          <div className="mt-auto flex flex-col gap-2 border-t border-white/10 pt-3">
            {user && (
              <div
                className={cn(
                  "flex items-center gap-2.5 rounded-lg bg-white/5 p-2",
                  collapsed && "lg:justify-center lg:bg-transparent lg:p-0"
                )}
              >
                <span
                  title={user}
                  className="flex size-8 shrink-0 items-center justify-center rounded-full bg-[#A4B0CC] text-xs font-bold text-brand-dark uppercase"
                >
                  {user.slice(0, 2)}
                </span>
                <div className={cn("min-w-0 flex-1 leading-tight", label)}>
                  <div className="truncate text-sm font-semibold text-white">
                    {user}
                  </div>
                  <div className="text-[11px] text-[#A4B0CC]">Admin</div>
                </div>
                <button
                  onClick={onLogout}
                  aria-label="Keluar"
                  title="Keluar"
                  className={cn(
                    "rounded-md p-1.5 text-[#A4B0CC] hover:bg-white/10 hover:text-white",
                    label
                  )}
                >
                  <LogOut className="size-4" />
                </button>
              </div>
            )}
            {user && collapsed && (
              <button
                onClick={onLogout}
                aria-label="Keluar"
                title="Keluar"
                className="hidden justify-center rounded-md p-1.5 text-[#A4B0CC] hover:bg-white/10 hover:text-white lg:flex"
              >
                <LogOut className="size-4" />
              </button>
            )}
            <div
              className={cn(
                "flex items-center justify-between",
                collapsed && "lg:flex-col lg:gap-1"
              )}
            >
              <ThemeToggle className="text-[#A4B0CC] hover:bg-white/10 hover:text-white" />
              <button
                type="button"
                onClick={toggleCollapsed}
                aria-label={collapsed ? "Lebarkan sidebar" : "Ciutkan sidebar"}
                title={collapsed ? "Lebarkan sidebar" : "Ciutkan sidebar"}
                className="hidden rounded-md p-1.5 text-[#A4B0CC] hover:bg-white/10 hover:text-white lg:block"
              >
                <ToggleIcon className="size-4" />
              </button>
            </div>
          </div>
        </div>
      </aside>

      <main className="flex min-w-0 flex-1 flex-col gap-5 px-4 py-6 lg:px-8 lg:py-7">
        {children}
      </main>
    </div>
  )
}

export function PageHeader({
  title,
  subtitle,
  actions,
  className,
}: {
  title: string
  subtitle?: React.ReactNode
  actions?: React.ReactNode
  className?: string
}) {
  return (
    <div
      className={cn(
        "flex flex-wrap items-end justify-between gap-3",
        className
      )}
    >
      <div>
        <h1 className="text-2xl font-bold tracking-[-0.4px]">{title}</h1>
        {subtitle && (
          <p className="mt-0.5 text-[13px] text-muted-foreground">{subtitle}</p>
        )}
      </div>
      {actions && (
        <div className="flex flex-wrap items-center gap-2">{actions}</div>
      )}
    </div>
  )
}
