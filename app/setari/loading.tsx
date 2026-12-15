import Layout from "@/components/layout"
import { Skeleton } from "@/components/ui/skeleton"
import { Card, CardContent, CardHeader } from "@/components/ui/card"

export default function SetariLoading() {
  return (
    <Layout>
      <div
        className="container mx-auto px-4 py-8 max-w-4xl min-h-[calc(100vh-200px)] space-y-6"
        aria-busy="true"
        aria-label="Se încarcă setările"
      >
        <div className="space-y-2">
          <Skeleton className="h-9 w-48" />
          <Skeleton className="h-5 w-80 max-w-full" />
        </div>

        {Array.from({ length: 3 }).map((_, section) => (
          <Card key={section} className="border border-border/60 shadow-sm">
            <CardHeader className="pb-3">
              <Skeleton className="h-6 w-48 mb-2" />
              <Skeleton className="h-4 w-72 max-w-full" />
            </CardHeader>

            <CardContent className="space-y-5">
              {Array.from({ length: 3 }).map((__, field) => (
                <div key={field} className="space-y-2">
                  <Skeleton className="h-4 w-32" />
                  <Skeleton className="h-10 w-full" />
                </div>

              ))}
            </CardContent>

          </Card>

        ))}
      </div>

    </Layout>

  )
}
