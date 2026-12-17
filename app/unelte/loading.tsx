import Layout from "@/components/layout"
import { Skeleton } from "@/components/ui/skeleton"
import { Card, CardContent } from "@/components/ui/card"

export default function UnelteLoading() {
  return (
    <Layout>
      <div className="container mx-auto px-4 py-8" aria-busy="true" aria-label="Se încarcă uneltele de studiu">

        <div aria-hidden className="pointer-events-none fixed -z-10 top-40 left-20 w-40 h-40 bg-primary/10 rounded-full opacity-30 animate-pulse" />
        <div aria-hidden className="pointer-events-none fixed -z-10 bottom-20 right-40 w-60 h-60 bg-accent/10 rounded-full opacity-30 animate-pulse" />
        <div aria-hidden className="pointer-events-none fixed -z-10 top-1/3 right-1/4 w-20 h-20 bg-primary/10 rotate-45 opacity-30" />

        <div className="max-w-4xl mx-auto">
          <div className="flex items-center gap-3 mb-2">
            <Skeleton className="h-6 w-6 rounded" />
            <Skeleton className="h-9 w-52" />
          </div>

          <Skeleton className="h-5 w-96 max-w-full mb-8" />

          <div className="flex h-auto w-full items-center justify-start gap-2 rounded-xl border border-border/60 bg-muted/50 p-1 mb-8 overflow-x-auto">
            {Array.from({ length: 4 }).map((_, i) => (
              <Skeleton key={i} className="h-9 w-28 rounded-lg shrink-0" />
            ))}
          </div>

          <Card className="border border-border/60 shadow-sm">
            <CardContent className="flex min-h-[560px] flex-col items-center justify-center gap-4 p-6">
              <Skeleton className="h-10 w-10 rounded-full" />
              <Skeleton className="h-8 w-56" />
              <Skeleton className="h-4 w-80 max-w-full" />
              <Skeleton className="h-4 w-64 max-w-full" />
              <Skeleton className="h-10 w-40 mt-2" />
            </CardContent>

          </Card>

        </div>

      </div>

    </Layout>

  )
}
