import Layout from "@/components/layout"
import { Skeleton } from "@/components/ui/skeleton"
import { Card, CardContent, CardHeader } from "@/components/ui/card"

export default function ProfesorLoading() {
  return (
    <Layout>
      <div className="container mx-auto py-8 space-y-8" aria-busy="true" aria-label="Se încarcă panoul profesorului">

        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="space-y-2">
            <Skeleton className="h-9 w-64" />
            <Skeleton className="h-5 w-80 max-w-full" />
          </div>

          <Skeleton className="h-9 w-36" />
        </div>

        <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <Card key={i} className="border border-border/60 shadow-sm">
              <CardContent className="flex items-center gap-3 p-4">
                <Skeleton className="h-8 w-8 shrink-0" />
                <div className="space-y-1.5">
                  <Skeleton className="h-7 w-12" />
                  <Skeleton className="h-3 w-20" />
                </div>

              </CardContent>

            </Card>

          ))}
        </div>

        <Card className="border border-border/60 shadow-sm">
          <CardHeader className="pb-3">
            <Skeleton className="h-6 w-48 mb-2" />
            <Skeleton className="h-4 w-80 max-w-full" />
          </CardHeader>

          <CardContent className="space-y-6">
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              <div className="space-y-2">
                <Skeleton className="h-4 w-24" />
                <Skeleton className="h-10 w-full" />
              </div>

              <div className="space-y-2">
                <Skeleton className="h-4 w-32" />
                <Skeleton className="h-10 w-full" />
              </div>

            </div>

            <div className="space-y-2">
              <Skeleton className="h-4 w-24" />
              <Skeleton className="h-[300px] w-full" />
            </div>

            <div className="flex items-center gap-3">
              <Skeleton className="h-10 w-44" />
              <Skeleton className="h-10 w-28" />
            </div>

          </CardContent>

        </Card>

        <Card className="border border-border/60 shadow-sm">
          <CardHeader className="pb-3">
            <Skeleton className="h-6 w-40 mb-2" />
            <Skeleton className="h-4 w-64 max-w-full" />
            <div className="flex flex-col gap-3 pt-4 sm:flex-row">
              <Skeleton className="h-10 flex-1" />
              <Skeleton className="h-10 w-full sm:w-44" />
            </div>

          </CardHeader>

          <CardContent className="space-y-4">
            {Array.from({ length: 3 }).map((_, i) => (
              <div key={i} className="flex items-start justify-between gap-4 rounded-lg border border-border/60 p-4">
                <div className="flex-1 space-y-2">
                  <Skeleton className="h-5 w-56 max-w-full" />
                  <Skeleton className="h-4 w-2/3" />
                  <Skeleton className="h-3 w-40" />
                </div>

                <div className="flex gap-2 shrink-0">
                  <Skeleton className="h-8 w-8" />
                  <Skeleton className="h-8 w-8" />
                </div>

              </div>

            ))}
          </CardContent>

        </Card>

      </div>

    </Layout>

  )
}
