import Layout from "@/components/layout"
import { Skeleton } from "@/components/ui/skeleton"
import { Card, CardContent, CardHeader } from "@/components/ui/card"

export default function AdminLoading() {
  return (
    <Layout>
      <div className="container mx-auto py-8 space-y-8" aria-busy="true" aria-label="Se încarcă panoul de administrare">
        <div className="space-y-2">
          <Skeleton className="h-9 w-64" />
          <Skeleton className="h-5 w-80 max-w-full" />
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

        {Array.from({ length: 2 }).map((_, section) => (
          <Card key={section} className="border border-border/60 shadow-sm">
            <CardHeader className="pb-3">
              <Skeleton className="h-6 w-52 mb-2" />
              <Skeleton className="h-4 w-72 max-w-full" />
            </CardHeader>

            <CardContent className="space-y-4">
              {Array.from({ length: 3 }).map((__, row) => (
                <div key={row} className="flex items-center justify-between gap-4 rounded-lg border border-border/60 p-4">
                  <div className="flex-1 space-y-2">
                    <Skeleton className="h-5 w-48 max-w-full" />
                    <Skeleton className="h-4 w-64 max-w-full" />
                  </div>

                  <Skeleton className="h-8 w-24 shrink-0" />
                </div>

              ))}
            </CardContent>

          </Card>

        ))}
      </div>

    </Layout>

  )
}
