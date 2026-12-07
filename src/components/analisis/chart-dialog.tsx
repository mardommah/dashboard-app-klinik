import { useRef, useState } from "react"
import { Maximize2, X } from "lucide-react"

/** Tombol perbesar + popup berisi diagram ukuran besar. `render` menerima class tinggi diagram. */
export function ChartDialog({
  title,
  render,
  footer,
  controls,
}: {
  title: string
  render: (className: string) => React.ReactNode
  footer?: React.ReactNode
  controls?: React.ReactNode // toggle jenis diagram/tren, tampil juga di popup
}) {
  const ref = useRef<HTMLDialogElement>(null)
  // Diagram baru dirender saat popup terbuka supaya ukurannya terbaca benar.
  const [open, setOpen] = useState(false)
  return (
    <>
      <button
        type="button"
        onClick={() => {
          setOpen(true)
          ref.current?.showModal()
        }}
        aria-label="Perbesar diagram"
        title="Perbesar diagram"
        className="rounded-md border p-1 text-muted-foreground hover:text-foreground"
      >
        <Maximize2 className="size-3.5" />
      </button>
      <dialog
        ref={ref}
        onClose={() => setOpen(false)}
        onClick={(e) => e.target === ref.current && ref.current.close()}
        className="m-auto w-[min(90rem,96vw)] rounded-xl bg-card p-0 text-card-foreground shadow-xl backdrop:bg-black/50"
      >
        <div className="flex items-center justify-between gap-3 border-b px-4 py-3">
          <h2 className="font-semibold">{title}</h2>
          <div className="ml-auto flex items-center gap-1.5">{controls}</div>
          <button
            type="button"
            onClick={() => ref.current?.close()}
            aria-label="Tutup"
            className="rounded-md p-1 hover:bg-muted"
          >
            <X className="size-4" />
          </button>
        </div>
        <div className="flex flex-col gap-3 p-4">
          {open && render("aspect-auto h-[70vh] w-full")}
          {open && footer}
        </div>
      </dialog>
    </>
  )
}
