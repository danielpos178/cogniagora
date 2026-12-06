import Layout from "@/components/layout"
import { Skeleton } from "@/components/ui/skeleton"
import { Card, CardContent, CardHeader } from "@/components/ui/card"

export default function QuizLoading() {
  return (
    <Layout hideNavigation>
      <div className="w-full max-w-3xl mx-auto p-4 py-12" aria-busy="true" aria-label="Se încarcă quiz-ul">
        <div className="space-y-6">
          <div className="space-y-2">
            <Skeleton className="h-9 w-56" />
            <Skeleton className="h-5 w-80 max-w-full" />
          </div>

          <Card className="border border-border/60 shadow-sm">
            <CardHeader className="pb-3">
              <Skeleton className="h-6 w-24 mb-2" />
              <Skeleton className="h-6 w-3/4" />
            </CardHeader>

            <CardContent className="space-y-3">
              {Array.from({ length: 4 }).map((_, i) => (
                <Skeleton key={i} className="h-12 w-full rounded-lg" />
              ))}
              <Skeleton className="h-10 w-40 mt-2" />
            </CardContent>

          </Card>

        </div>

      </div>

    </Layout>

  )
}
