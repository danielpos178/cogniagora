import Layout from "@/components/layout"
import { Card, CardContent, CardHeader } from "@/components/ui/card"
import { Skeleton } from "@/components/ui/skeleton"

export default function ProgresLoading() {
  return (
    <Layout>
      <div className="container mx-auto px-4 py-8" aria-busy="true" aria-label="Se încarcă progresul">

        <div aria-hidden className="pointer-events-none fixed -z-10 top-40 left-20 w-40 h-40 bg-primary/10 rounded-full opacity-30 animate-pulse"></div>

        <div aria-hidden className="pointer-events-none fixed -z-10 bottom-20 right-40 w-60 h-60 bg-accent/10 rounded-full opacity-30 animate-pulse"></div>

        <div aria-hidden className="pointer-events-none fixed -z-10 top-1/3 right-1/4 w-20 h-20 bg-primary/10 rotate-45 opacity-30"></div>

        <div className="flex items-center gap-3 mb-2">
          <Skeleton className="h-6 w-6 rounded" />
          <Skeleton className="h-9 w-52" />
        </div>

        <Skeleton className="h-5 w-80 max-w-full mb-8" />

        <div className="space-y-8">

          <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
            <Card className="border border-border/60 shadow-sm">
              <CardHeader className="pb-3">
                <Skeleton className="h-6 w-40 mb-2" />
                <Skeleton className="h-4 w-56 max-w-full" />
              </CardHeader>

              <CardContent className="space-y-3">
                <div className="flex items-center justify-between">
                  <Skeleton className="h-4 w-28" />
                  <Skeleton className="h-4 w-24" />
                </div>

                <Skeleton className="h-2 w-full rounded-full" />
                <Skeleton className="h-3 w-36" />
              </CardContent>

            </Card>

            <Card className="border border-border/60 shadow-sm">
              <CardHeader className="pb-3">
                <Skeleton className="h-6 w-40 mb-2" />
                <Skeleton className="h-4 w-64 max-w-full" />
              </CardHeader>

              <CardContent className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <Skeleton className="h-28 rounded-lg" />
                  <Skeleton className="h-28 rounded-lg" />
                </div>

                <div>
                  <Skeleton className="h-3 w-28 mb-2" />
                  <div className="flex gap-1">
                    {Array.from({ length: 7 }).map((_, i) => (
                      <Skeleton key={i} className="h-2 flex-1 rounded-full" />
                    ))}
                  </div>

                </div>

              </CardContent>

            </Card>

          </div>

          <Card className="border border-border/60 shadow-sm">
            <CardHeader className="pb-3">
              <Skeleton className="h-6 w-48 mb-2" />
              <Skeleton className="h-4 w-72 max-w-full" />
            </CardHeader>

            <CardContent>
              <div className="flex h-[180px] items-end gap-2 sm:gap-3" aria-hidden>
                {[35, 60, 20, 80, 45, 70, 55].map((height, i) => (
                  <div key={i} className="flex flex-1 flex-col items-center justify-end gap-1.5 h-full">
                    <div className="flex w-full flex-1 items-end">
                      <Skeleton className="w-full rounded-t" style={{ height: `${height}%` }} />
                    </div>

                    <Skeleton className="h-4 w-8" />
                  </div>

                ))}
              </div>

            </CardContent>

          </Card>

          <Card className="border border-border/60 shadow-sm">
            <CardHeader className="pb-3">
              <div className="flex items-center justify-between">
                <div className="space-y-2">
                  <Skeleton className="h-6 w-52" />
                  <Skeleton className="h-4 w-64 max-w-full" />
                </div>

                <Skeleton className="h-5 w-12" />
              </div>

            </CardHeader>

            <CardContent className="space-y-6">
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <Skeleton className="h-4 w-32" />
                  <Skeleton className="h-4 w-10" />
                </div>

                <Skeleton className="h-2 w-full rounded-full" />
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
                {Array.from({ length: 4 }).map((_, i) => (
                  <Skeleton key={i} className="h-40 w-full rounded-xl" />
                ))}
              </div>

            </CardContent>

          </Card>

          <Card className="border border-border/60 shadow-sm">
            <CardHeader className="pb-3">
              <Skeleton className="h-6 w-48 mb-2" />
              <Skeleton className="h-4 w-72 max-w-full" />
            </CardHeader>

            <CardContent className="space-y-4">
              {Array.from({ length: 3 }).map((_, i) => (
                <div key={i} className="space-y-3 rounded-lg border border-border/60 p-4">
                  <div className="flex items-center justify-between gap-2">
                    <Skeleton className="h-5 w-56 max-w-full" />
                    <Skeleton className="h-4 w-36 shrink-0" />
                  </div>

                  <div className="flex flex-wrap gap-2">
                    <Skeleton className="h-5 w-24 rounded-full" />
                    <Skeleton className="h-5 w-20 rounded-full" />
                    <Skeleton className="h-5 w-24 rounded-full" />
                  </div>

                </div>

              ))}
            </CardContent>

          </Card>

        </div>

      </div>

    </Layout>

  )
}
