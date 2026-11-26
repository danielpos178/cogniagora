import Layout from "@/components/layout"
import { Skeleton } from "@/components/ui/skeleton"
import { Card, CardContent, CardHeader } from "@/components/ui/card"

export default function GroupLoading() {
  return (
    <Layout>
      <div className="container mx-auto px-4 py-8" aria-busy="true" aria-label="Se încarcă grupul">

        <div aria-hidden className="pointer-events-none fixed -z-10 top-40 left-20 w-40 h-40 bg-primary/10 rounded-full opacity-30 animate-pulse" />
        <div aria-hidden className="pointer-events-none fixed -z-10 bottom-20 right-40 w-60 h-60 bg-accent/10 rounded-full opacity-30 animate-pulse" />
        <div aria-hidden className="pointer-events-none fixed -z-10 top-1/3 right-1/4 w-20 h-20 bg-primary/10 rotate-45 opacity-30" />

        <div className="max-w-4xl mx-auto">

          <Skeleton className="h-5 w-52 mb-6" />

          <Card className="mb-6 border border-border/60 shadow-sm">
            <CardHeader className="pb-4">
              <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-start">
                <div className="min-w-0 flex-1 space-y-3">
                  <div className="flex flex-wrap items-center gap-2">
                    <Skeleton className="h-8 w-48" />
                    <Skeleton className="h-6 w-20 rounded-full" />
                  </div>

                  <Skeleton className="h-4 w-2/3" />
                  <Skeleton className="h-4 w-1/2" />
                </div>

                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  <Skeleton className="h-8 w-32" />
                  <Skeleton className="h-8 w-36" />
                  <Skeleton className="h-8 w-44 rounded-lg" />
                </div>

              </div>

            </CardHeader>

            <CardContent className="pb-4">
              <div className="flex items-center gap-3">
                <Skeleton className="h-5 w-5 rounded" />
                <div className="space-y-1.5">
                  <Skeleton className="h-4 w-24" />
                  <Skeleton className="h-3 w-40" />
                </div>

                <Skeleton className="h-6 w-24 rounded-full" />
              </div>

            </CardContent>

          </Card>

          <div className="flex h-auto w-full items-center justify-start gap-2 rounded-xl border border-border/60 bg-muted/50 p-1 mb-8 overflow-x-auto">
            {Array.from({ length: 3 }).map((_, i) => (
              <Skeleton key={i} className="h-9 w-36 rounded-lg shrink-0" />
            ))}
          </div>

          <Card className="border border-border/60 shadow-sm">
            <CardHeader className="pb-3">
              <Skeleton className="h-6 w-44" />
            </CardHeader>

            <CardContent className="space-y-2">
              {Array.from({ length: 4 }).map((_, i) => (
                <div key={i} className="flex items-center gap-3 rounded-lg p-3">
                  <Skeleton className="h-10 w-10 rounded-full shrink-0" />
                  <div className="flex-1 space-y-2">
                    <Skeleton className="h-4 w-40" />
                    <Skeleton className="h-3 w-24" />
                  </div>

                  <Skeleton className="h-8 w-8 rounded-full shrink-0" />
                </div>

              ))}
            </CardContent>

          </Card>

        </div>

      </div>

    </Layout>

  )
}
