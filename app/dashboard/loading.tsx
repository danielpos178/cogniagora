import Layout from "@/components/layout"
import { Skeleton } from "@/components/ui/skeleton"
import { Card, CardContent, CardHeader } from "@/components/ui/card"

export default function DashboardLoading() {
  return (
    <Layout>
    <div className="container mx-auto px-4 py-8 min-h-[calc(100vh-200px)]">

      <div aria-hidden className="pointer-events-none fixed -z-10 top-40 left-20 w-40 h-40 bg-primary/10 rounded-full opacity-30 animate-pulse" />
      <div aria-hidden className="pointer-events-none fixed -z-10 bottom-20 right-40 w-60 h-60 bg-accent/10 rounded-full opacity-30 animate-pulse" />
      <div aria-hidden className="pointer-events-none fixed -z-10 top-1/3 right-1/4 w-20 h-20 bg-primary/10 rotate-45 opacity-30" />
      <div className="max-w-6xl mx-auto">
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6" aria-busy="true">

        <div className="md:col-span-3">
          <Skeleton className="h-9 w-72 mb-2" />
          <Skeleton className="h-4 w-96 max-w-full" />
        </div>

        <div className="md:col-span-3 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6">
          {Array.from({ length: 4 }).map((_, i) => (
            <Card key={i} className="border border-border/60 shadow-sm">
              <CardContent className="p-5 flex h-full flex-col">
                <div className="flex items-start justify-between gap-2">
                  <Skeleton className="h-4 w-24" />
                  <Skeleton className="h-9 w-9 rounded-lg shrink-0" />
                </div>

                <Skeleton className="h-9 w-20 mt-2" />
                <Skeleton className="h-3 w-32 mt-auto pt-4" />
              </CardContent>

            </Card>

          ))}
        </div>

        <div className="md:col-span-3">
          <Card className="border border-border/60 shadow-sm">
            <CardHeader className="pb-3">
              <Skeleton className="h-6 w-64" />
            </CardHeader>

            <CardContent className="space-y-4 p-6">
              {Array.from({ length: 3 }).map((_, i) => (
                <div key={i} className="flex items-center gap-4">
                  <Skeleton className="h-5 flex-1" />
                  <Skeleton className="h-2 w-48 hidden sm:block" />
                  <Skeleton className="h-8 w-24" />
                </div>

              ))}
            </CardContent>

          </Card>

        </div>

        <div className="md:col-span-2">
          <Card className="border border-border/60 shadow-sm">
            <CardHeader className="pb-3">
              <Skeleton className="h-6 w-48" />
            </CardHeader>

            <CardContent className="space-y-4 p-6">
              {Array.from({ length: 3 }).map((_, i) => (
                <div key={i} className="flex items-center gap-4">
                  <Skeleton className="h-9 w-9 rounded-full shrink-0" />
                  <div className="flex-1 space-y-2">
                    <Skeleton className="h-3 w-24" />
                    <Skeleton className="h-4 w-56 max-w-full" />
                  </div>

                </div>

              ))}
            </CardContent>

          </Card>

        </div>

        <div className="md:col-span-1">
          <Card className="border border-border/60 shadow-sm">
            <CardHeader className="pb-3">
              <Skeleton className="h-6 w-40" />
            </CardHeader>

            <CardContent className="space-y-3 p-6">
              {Array.from({ length: 3 }).map((_, i) => (
                <div key={i} className="flex items-center justify-between gap-3">
                  <div className="flex-1 space-y-2">
                    <Skeleton className="h-4 w-full" />
                    <Skeleton className="h-3 w-24" />
                  </div>

                  <Skeleton className="h-6 w-16 shrink-0" />
                </div>

              ))}
            </CardContent>

          </Card>

        </div>

      </div>

      </div>

    </div>

    </Layout>

  )
}
