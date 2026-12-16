import Layout from "@/components/layout"
import { Skeleton } from "@/components/ui/skeleton"
import { Card, CardContent, CardHeader } from "@/components/ui/card"

export default function TodoLoading() {
  return (
    <Layout>
      <div
        className="container mx-auto px-4 py-8 min-h-[calc(100vh-200px)]"
        aria-busy="true"
        aria-label="Se încarcă lista de sarcini"
      >
        <div className="space-y-6">
          <div className="space-y-2">
            <Skeleton className="h-9 w-52" />
            <Skeleton className="h-5 w-80 max-w-full" />
          </div>

          <div className="flex flex-col gap-3 sm:flex-row">
            <Skeleton className="h-10 flex-1" />
            <Skeleton className="h-10 w-full sm:w-44" />
            <Skeleton className="h-10 w-full sm:w-36" />
          </div>

          <Card className="border border-border/60 shadow-sm">
            <CardHeader className="pb-3">
              <Skeleton className="h-6 w-44" />
            </CardHeader>

            <CardContent className="space-y-2">
              {Array.from({ length: 5 }).map((_, i) => (
                <div key={i} className="flex items-center gap-3 rounded-lg border border-border/60 p-4">
                  <Skeleton className="h-5 w-5 rounded shrink-0" />
                  <div className="flex-1 space-y-2">
                    <Skeleton className="h-4 w-64 max-w-full" />
                    <Skeleton className="h-3 w-32" />
                  </div>

                  <Skeleton className="h-6 w-20 rounded-full shrink-0" />
                </div>

              ))}
            </CardContent>

          </Card>

        </div>

      </div>

    </Layout>

  )
}
