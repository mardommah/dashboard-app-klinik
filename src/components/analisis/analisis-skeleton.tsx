import { cn } from "@/lib/utils"

function Skeleton({
  className,
  style,
}: {
  className?: string
  style?: React.CSSProperties
}) {
  return (
    <div
      className={cn("skeleton-shimmer rounded-md", className)}
      style={style}
    />
  )
}

function SkeletonCard({
  children,
  className,
}: {
  children: React.ReactNode
  className?: string
}) {
  return (
    <div
      className={cn(
        "flex flex-col gap-4 rounded-xl p-4 ring-1 ring-foreground/10",
        className
      )}
    >
      {children}
    </div>
  )
}

const BAR_HEIGHTS = [70, 55, 48, 62, 58, 85, 80, 56, 64, 68, 63, 30]

/** Kerangka halaman (bentuk mengikuti kartu asli) selama data pertama dimuat. */
export function AnalisisSkeleton({ error }: { error: boolean }) {
  return (
    <div
      className="relative flex flex-col gap-4"
      aria-busy={!error}
      aria-live="polite"
    >
      {error && (
        <p
          role="alert"
          className="absolute inset-x-0 top-10 z-10 mx-auto w-fit rounded-full bg-card px-3 py-1.5 text-sm text-destructive shadow-md ring-1 ring-foreground/10"
        >
          Gagal memuat data. Ubah filter untuk mencoba lagi.
        </p>
      )}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        {[0, 1, 2, 3].map((i) => (
          <SkeletonCard key={i} className="gap-2">
            <Skeleton className="h-3 w-24" />
            <Skeleton className="h-7 w-20" />
            <Skeleton className="h-3 w-32" />
          </SkeletonCard>
        ))}
      </div>
      <div className="grid grid-cols-1 gap-4 xl:grid-cols-5">
        <div className="flex flex-col gap-4 xl:col-span-3">
          <SkeletonCard>
            <Skeleton className="h-4 w-56" />
            <div className="flex h-64 items-end gap-3">
              {BAR_HEIGHTS.map((h, i) => (
                <Skeleton
                  key={i}
                  className="flex-1 rounded-b-none"
                  style={{ height: `${h}%` }}
                />
              ))}
            </div>
          </SkeletonCard>
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            {[0, 1].map((i) => (
              <SkeletonCard key={i}>
                <Skeleton className="h-4 w-40" />
                <Skeleton className="h-40 w-full" />
              </SkeletonCard>
            ))}
          </div>
        </div>
        <SkeletonCard className="xl:col-span-2">
          <Skeleton className="h-4 w-36" />
          {Array.from({ length: 12 }, (_, i) => (
            <div
              key={i}
              className="grid grid-cols-[minmax(0,2fr)_minmax(0,3fr)_4rem] items-center gap-3"
            >
              <Skeleton className="h-3.5" />
              <Skeleton
                className="h-2 rounded-full"
                style={{ width: `${95 - i * 7}%` }}
              />
              <Skeleton className="h-3.5" />
            </div>
          ))}
        </SkeletonCard>
      </div>
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        {[0, 1, 2].map((i) => (
          <SkeletonCard key={i}>
            <Skeleton className="h-4 w-48" />
            {Array.from({ length: 6 }, (_, j) => (
              <div key={j} className="flex flex-col gap-1.5">
                <Skeleton className="h-3.5 w-3/4" />
                <Skeleton
                  className="h-1.5 rounded-full"
                  style={{ width: `${90 - j * 12}%` }}
                />
              </div>
            ))}
          </SkeletonCard>
        ))}
      </div>
    </div>
  )
}
