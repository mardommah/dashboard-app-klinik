import { useEffect, useId, useRef, useState } from "react"
import { Check, ChevronDown, Search } from "lucide-react"
import { cn } from "@/lib/utils"

/** Dropdown dengan kotak cari. value "" = pilihan kosong (allLabel). Daftar melayang (absolute), tidak menggeser layout. */
export function SearchSelect({
  value,
  options,
  onChange,
  allLabel,
  placeholder = "Cari...",
  ariaLabel,
}: {
  value: string
  options: string[]
  onChange: (v: string) => void
  allLabel: string
  placeholder?: string
  ariaLabel: string
}) {
  const [open, setOpen] = useState(false)
  const [q, setQ] = useState("")
  const [active, setActive] = useState(0)
  const rootRef = useRef<HTMLDivElement>(null)
  const listRef = useRef<HTMLUListElement>(null)
  const listId = useId()

  const needle = q.trim().toLowerCase()
  const items = [
    "",
    ...options.filter((o) => !needle || o.toLowerCase().includes(needle)),
  ]

  useEffect(() => {
    if (!open) return
    const onDown = (e: MouseEvent) => {
      if (!rootRef.current?.contains(e.target as Node)) setOpen(false)
    }
    document.addEventListener("mousedown", onDown)
    return () => document.removeEventListener("mousedown", onDown)
  }, [open])

  useEffect(() => {
    listRef.current?.children[active]?.scrollIntoView({ block: "nearest" })
  }, [active])

  function openList() {
    setQ("")
    setActive(Math.max(0, items.indexOf(value)))
    setOpen(true)
  }

  function choose(v: string) {
    onChange(v)
    setOpen(false)
  }

  function onKeyDown(e: React.KeyboardEvent) {
    if (e.key === "ArrowDown")
      setActive((i) => Math.min(i + 1, items.length - 1))
    else if (e.key === "ArrowUp") setActive((i) => Math.max(i - 1, 0))
    else if (e.key === "Enter") choose(items[active])
    else if (e.key === "Escape") setOpen(false)
    else return
    e.preventDefault()
  }

  return (
    <div ref={rootRef} className="relative">
      <button
        type="button"
        aria-label={ariaLabel}
        aria-haspopup="listbox"
        aria-expanded={open}
        onClick={() => (open ? setOpen(false) : openList())}
        className="flex h-9 w-full items-center justify-between gap-2 rounded-md border border-input bg-background px-2 text-left text-sm text-foreground"
      >
        <span className={cn("truncate", !value && "text-muted-foreground")}>
          {value || allLabel}
        </span>
        <ChevronDown className="size-4 shrink-0 text-muted-foreground" />
      </button>
      {open && (
        <div className="absolute z-30 mt-1 w-full min-w-64 overflow-hidden rounded-md border bg-popover text-popover-foreground shadow-lg">
          <div className="flex items-center gap-2 border-b px-2">
            <Search className="size-4 text-muted-foreground" />
            <input
              autoFocus
              role="combobox"
              aria-controls={listId}
              aria-expanded
              aria-activedescendant={`${listId}-${active}`}
              value={q}
              onChange={(e) => {
                setQ(e.target.value)
                setActive(0)
              }}
              onKeyDown={onKeyDown}
              placeholder={placeholder}
              className="h-9 w-full bg-transparent text-sm outline-none"
            />
          </div>
          <ul
            ref={listRef}
            id={listId}
            role="listbox"
            className="max-h-64 overflow-y-auto py-1"
          >
            {items.map((o, i) => (
              <li
                key={o || "__all"}
                id={`${listId}-${i}`}
                role="option"
                aria-selected={o === value}
                onMouseEnter={() => setActive(i)}
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => choose(o)}
                className={cn(
                  "flex cursor-pointer items-center gap-2 px-2 py-1.5 text-sm",
                  i === active && "bg-muted",
                  !o && "text-muted-foreground"
                )}
              >
                <Check
                  className={cn(
                    "size-3.5 shrink-0",
                    o !== value && "invisible"
                  )}
                />
                <span className="truncate">{o || allLabel}</span>
              </li>
            ))}
            {items.length === 1 && (
              <li className="px-2 py-3 text-center text-xs text-muted-foreground">
                Tidak ditemukan.
              </li>
            )}
          </ul>
        </div>
      )}
    </div>
  )
}
