import Layout from "@/components/layout"
import { Skeleton } from "@/components/ui/skeleton"
import { Card, CardContent, CardHeader } from "@/components/ui/card"

export default function ResetPasswordLoading() {
  return (
    <Layout hideNavigation>
      <div
        className="container flex items-center justify-center min-h-[calc(100vh-4rem)] py-12"
        aria-busy="true"
        aria-label="Se încarcă pagina de resetare a parolei"
      >
        <Card className="w-full max-w-md border border-border/60 shadow-sm">
          <CardHeader className="space-y-2 pb-3">
            <Skeleton className="h-7 w-40" />
            <Skeleton className="h-4 w-72 max-w-full" />
          </CardHeader>

          <CardContent className="space-y-4">
            <div className="space-y-2">
              <Skeleton className="h-4 w-24" />
              <Skeleton className="h-10 w-full" />
            </div>

            <div className="space-y-2">
              <Skeleton className="h-4 w-28" />
              <Skeleton className="h-10 w-full" />
            </div>

            <Skeleton className="h-10 w-full mt-2" />
          </CardContent>

        </Card>

      </div>

    </Layout>

  )
}
