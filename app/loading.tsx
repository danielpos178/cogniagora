import Layout from "@/components/layout"
import { Skeleton } from "@/components/ui/skeleton"
import { Card, CardContent, CardHeader } from "@/components/ui/card"

export default function RootLoading() {
  return (
    <Layout>
      <div className="container mx-auto px-4 py-8" aria-busy="true" aria-label="Se încarcă pagina">
        <div className="max-w-6xl mx-auto">
          <div className="flex items-center gap-3 mb-2">
            <Skeleton className="h-6 w-6 rounded" />
            <Skeleton className="h-9 w-64" />
          </div>

          <Skeleton className="h-5 w-96 max-w-full mb-8" />

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-6">
            {Array.from({ length: 6 }).map((_, i) => (
              <Card key={i} className="border border-border/60 shadow-sm">
                <CardHeader className="pb-3">
                  <Skeleton className="h-6 w-3/4 mb-2" />
                  <Skeleton className="h-4 w-full" />
                  <Skeleton className="h-4 w-2/3" />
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
