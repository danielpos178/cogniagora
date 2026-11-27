import Layout from "@/components/layout"
import { Skeleton } from "@/components/ui/skeleton"
import { Card, CardContent, CardHeader } from "@/components/ui/card"

export default function GrupuriLoading() {
  return (
    <Layout>
      <div className="container mx-auto px-4 py-8" aria-busy="true" aria-label="Se încarcă grupurile">

        <div aria-hidden className="pointer-events-none fixed -z-10 top-40 left-20 w-40 h-40 bg-primary/10 rounded-full opacity-30 animate-pulse" />
        <div aria-hidden className="pointer-events-none fixed -z-10 bottom-20 right-40 w-60 h-60 bg-accent/10 rounded-full opacity-30 animate-pulse" />
        <div aria-hidden className="pointer-events-none fixed -z-10 top-1/3 right-1/4 w-20 h-20 bg-primary/10 rotate-45 opacity-30" />

        <div className="max-w-4xl mx-auto">
          <div className="flex items-center gap-3 mb-2">
            <Skeleton className="h-6 w-6 rounded" />
            <Skeleton className="h-9 w-64" />
          </div>

          <Skeleton className="h-5 w-96 max-w-full mb-6" />

          <div className="flex flex-col gap-3 sm:flex-row sm:items-center mb-6">
            <Skeleton className="h-10 flex-1" />
            <Skeleton className="h-10 w-full sm:w-48 shrink-0" />
            <div className="flex gap-2 shrink-0">
              <Skeleton className="h-9 w-32" />
              <Skeleton className="h-9 w-36" />
            </div>

          </div>

          <div className="flex h-auto w-full items-center justify-start gap-2 rounded-xl border border-border/60 bg-muted/50 p-1 mb-8 overflow-x-auto">
            {Array.from({ length: 3 }).map((_, i) => (
              <Skeleton key={i} className="h-9 w-36 rounded-lg shrink-0" />
            ))}
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            {Array.from({ length: 4 }).map((_, i) => (
              <Card key={i} className="border border-border/60 shadow-sm">
                <CardHeader className="pb-3">
                  <div className="flex items-start justify-between gap-2">
                    <Skeleton className="h-6 w-2/3" />
                    <Skeleton className="h-5 w-20 rounded-full shrink-0" />
                  </div>

                  <Skeleton className="h-4 w-full mt-2" />
                  <Skeleton className="h-4 w-1/2" />
                </CardHeader>

                <CardContent className="space-y-4">
                  <Skeleton className="h-4 w-28" />
                  <Skeleton className="h-9 w-full" />
                </CardContent>

              </Card>

            ))}
          </div>

        </div>

      </div>

    </Layout>

  )
}
