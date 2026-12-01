import Layout from "@/components/layout"
import { Skeleton } from "@/components/ui/skeleton"
import { Card, CardContent, CardHeader } from "@/components/ui/card"

export default function LectiiLoading() {
  return (
    <Layout>
    <div className="container mx-auto px-4 py-8 relative z-10" aria-busy="true">

      <div aria-hidden className="pointer-events-none fixed -z-10 top-40 left-20 w-40 h-40 bg-primary/10 rounded-full opacity-30 animate-pulse" />
      <div aria-hidden className="pointer-events-none fixed -z-10 bottom-20 right-40 w-60 h-60 bg-accent/10 rounded-full opacity-30 animate-pulse" />
      <div aria-hidden className="pointer-events-none fixed -z-10 top-1/3 right-1/4 w-20 h-20 bg-primary/10 rotate-45 opacity-30" />
      <div className="max-w-6xl mx-auto">
        <div className="flex items-center gap-3 mb-2">
          <Skeleton className="h-6 w-6 rounded" />
          <Skeleton className="h-9 w-56" />
        </div>

        <Skeleton className="h-5 w-96 max-w-full mb-8" />

        <Skeleton className="h-2 w-full mb-6" />

        <div className="flex flex-col gap-3 sm:flex-row mb-4">
          <Skeleton className="h-10 flex-1" />
          <Skeleton className="h-10 w-full sm:w-48" />
          <Skeleton className="h-9 w-40" />
        </div>

        <div className="flex flex-wrap gap-2 mb-6">
          {Array.from({ length: 4 }).map((_, i) => (
            <Skeleton key={i} className="h-8 w-28 rounded-full" />
          ))}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-6">
          {Array.from({ length: 6 }).map((_, i) => (
            <Card key={i} className="border border-border/60 shadow-sm">
              <CardHeader className="pb-3">
                <Skeleton className="h-6 w-3/4 mb-2" />
                <Skeleton className="h-4 w-full" />
                <Skeleton className="h-4 w-2/3" />
                <div className="flex gap-2 pt-3">
                  <Skeleton className="h-6 w-20 rounded-full" />
                  <Skeleton className="h-5 w-16 rounded-full" />
                  <Skeleton className="h-5 w-20 rounded-full" />
                </div>

              </CardHeader>

              <CardContent>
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
