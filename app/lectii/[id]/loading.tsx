import Layout from "@/components/layout"
import { Skeleton } from "@/components/ui/skeleton"
import { Card } from "@/components/ui/card"

export default function LessonLoading() {
  return (
    <Layout>
    <div className="container mx-auto px-4 py-8" aria-busy="true">

      <div aria-hidden className="pointer-events-none fixed -z-10 top-40 left-20 w-40 h-40 bg-primary/10 rounded-full opacity-30 animate-pulse" />
      <div aria-hidden className="pointer-events-none fixed -z-10 bottom-20 right-40 w-60 h-60 bg-accent/10 rounded-full opacity-30 animate-pulse" />
      <div aria-hidden className="pointer-events-none fixed -z-10 top-1/3 right-1/4 w-20 h-20 bg-primary/10 rotate-45 opacity-30" />
      <div className="max-w-4xl mx-auto">
        <Skeleton className="h-5 w-48 mb-6" />

        <div className="mb-8">
          <Skeleton className="h-9 w-2/3 mb-3" />
          <Skeleton className="h-5 w-full mb-4" />
          <div className="flex flex-wrap gap-2">
            <Skeleton className="h-6 w-24 rounded-full" />
            <Skeleton className="h-6 w-28 rounded-full" />
            <Skeleton className="h-6 w-24 rounded-full" />
          </div>

        </div>

        <Card className="p-6 mb-8 border border-border/60 bg-card shadow-sm">
          <div className="space-y-3">
            <Skeleton className="h-5 w-full" />
            <Skeleton className="h-5 w-5/6" />
            <Skeleton className="h-5 w-2/3" />
            <Skeleton className="h-5 w-3/4" />
            <Skeleton className="h-5 w-1/2" />
          </div>

        </Card>

        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <Skeleton className="h-5 w-56" />
          <Skeleton className="h-9 w-48" />
        </div>

      </div>

    </div>

    </Layout>

  )
}
