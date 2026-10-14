import Link from "next/link"
import { BookOpen, Clock, ChevronRight } from "lucide-react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Progress } from "@/components/ui/progress"

interface LessonProgress {
  id: string
  lesson_id: string
  completed: boolean
  progress_percentage: number | null
  updated_at: string
  lessons: {
    title: string
    estimated_duration: number
  }
}

interface ContinueLearningProps {
  recentLessons: LessonProgress[] | null
}

function displayPercent(lesson: LessonProgress): number {
  const raw = lesson.progress_percentage ?? (lesson.completed ? 100 : 0)
  return Math.min(100, Math.max(0, Math.round(raw)))
}

export function ContinueLearning({ recentLessons }: ContinueLearningProps) {
  const lessons = recentLessons || []

  if (lessons.length === 0) {
    return (
      <Card className="border border-border/60 shadow-sm">
        <CardHeader className="pb-3">
          <CardTitle className="flex items-center gap-2">
            <BookOpen className="h-5 w-5" aria-hidden />
            Continuă de unde ai rămas
          </CardTitle>

        </CardHeader>

        <CardContent className="p-8 text-center">
          <p className="text-muted-foreground">
            Nu ai lecții în progres. Explorează lecțiile disponibile!
          </p>

          <Button asChild className="mt-4">
            <Link href="/lectii">Vezi toate lecțiile</Link>

          </Button>

        </CardContent>

      </Card>

    )
  }

  return (
    <Card className="border border-border/60 shadow-sm overflow-hidden">
      <CardHeader className="pb-3">
        <CardTitle className="flex items-center gap-2">
          <BookOpen className="h-5 w-5" aria-hidden />
          Continuă de unde ai rămas
        </CardTitle>

      </CardHeader>

      <CardContent className="p-0">
        <div>
          {lessons.map((lesson) => {
            const percent = displayPercent(lesson)
            return (
              <div
                key={lesson.id}
                className="flex flex-col gap-3 border-b border-border p-4 last:border-0 sm:flex-row sm:items-center sm:justify-between sm:p-6"
              >
                <div className="flex-1 min-w-0">
                  <div className="flex flex-wrap items-center gap-2 mb-1">
                    <h3 className="font-medium truncate">{lesson.lessons.title}</h3>

                    {lesson.completed ? (
                      <span className="text-xs font-medium bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 px-2 py-0.5 rounded shrink-0">
                        Finalizată
                      </span>

                    ) : percent > 0 ? (
                      <span className="text-xs font-medium bg-primary/10 text-primary px-2 py-0.5 rounded shrink-0 tabular-nums">
                        {percent}% complet
                      </span>

                    ) : null}
                  </div>

                  {lesson.lessons.estimated_duration > 0 && (
                    <div className="flex items-center gap-2 text-xs text-muted-foreground">
                      <Clock className="h-3 w-3" aria-hidden />
                      <span className="tabular-nums">
                        {lesson.lessons.estimated_duration} min
                      </span>

                    </div>

                  )}
                </div>

                <div className="w-full sm:w-48 shrink-0">
                  <Progress value={percent} className="h-2" aria-label={`Progres lecție: ${percent}%`} />
                </div>

                <Button size="sm" variant="outline" asChild className="shrink-0 self-start sm:self-auto">
                  <Link href={`/lectii/${lesson.lesson_id}`}>
                    {lesson.completed ? "Revizuiește" : "Continuă"}
                    <ChevronRight className="h-4 w-4 ml-1" aria-hidden />
                  </Link>

                </Button>

              </div>

            )
          })}
        </div>

      </CardContent>

    </Card>

  )
}
