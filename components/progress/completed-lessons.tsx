import Link from "next/link"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { format, parseISO } from "date-fns"
import { ro } from "date-fns/locale"
import { BookOpen, Clock } from "lucide-react"

export interface CompletedLessonItem {
  id: string
  title: string
  estimated_duration: number
  difficulty: string | null
  learning_style: string | null
  completed_at: string | null
}

interface CompletedLessonsProps {
  lessons: CompletedLessonItem[]

  totalCompleted?: number
}

const DIFFICULTY_LABELS: Record<string, string> = {
  easy: "Ușor",
  beginner: "Începător",
  medium: "Mediu",
  intermediate: "Intermediar",
  hard: "Dificil",
  advanced: "Avansat",
}

const LEARNING_STYLE_LABELS: Record<string, string> = {
  visual: "Vizual",
  vizual: "Vizual",
  auditory: "Auditiv",
  auditiv: "Auditiv",
  kinesthetic: "Kinestezic",
  kinestezic: "Kinestezic",
  "citire/scriere": "Citire/Scriere",
}

function formatCompletedDate(value: string | null): string {
  if (!value) return "Data necunoscută"
  const date = parseISO(value)
  return Number.isNaN(date.getTime())
    ? "Data necunoscută"
    : format(date, "PPP", { locale: ro })
}

export function CompletedLessons({ lessons, totalCompleted }: CompletedLessonsProps) {
  const hiddenCount =
    totalCompleted !== undefined ? Math.max(0, totalCompleted - lessons.length) : 0

  return (
    <Card className="border border-border/60 shadow-sm">
      <CardHeader>
        <CardTitle>Lecții finalizate</CardTitle>

        <CardDescription>Cele mai recente lecții pe care le-ai finalizat</CardDescription>

      </CardHeader>

      <CardContent>
        {lessons.length === 0 ? (
          <div className="text-center py-8">
            <p className="text-muted-foreground">
              Nu ai finalizat nicio lecție încă. Începe să înveți!
            </p>

            <Button asChild className="mt-4">
              <Link href="/lectii">Vezi lecțiile</Link>

            </Button>

          </div>

        ) : (
          <>
            <div className="space-y-4">
              {lessons.map((item) => {
                const difficultyLabel = item.difficulty
                  ? (DIFFICULTY_LABELS[item.difficulty.toLowerCase()] ?? item.difficulty)
                  : null
                const styleLabel = item.learning_style
                  ? (LEARNING_STYLE_LABELS[item.learning_style.toLowerCase()] ??
                    item.learning_style)
                  : null

                return (
                  <div key={item.id} className="border border-border/60 rounded-lg p-4">
                    <div className="flex flex-col md:flex-row md:items-center justify-between gap-2 mb-2">
                      <h3 className="font-medium">
                        <Link
                          href={`/lectii/${item.id}`}
                          className="hover:text-accent hover:underline hover:underline-offset-4"
                        >
                          {item.title}
                        </Link>

                      </h3>

                      <div className="text-sm text-muted-foreground shrink-0">
                        Finalizat pe {formatCompletedDate(item.completed_at)}
                      </div>

                    </div>

                    <div className="flex flex-wrap gap-x-4 gap-y-2 items-center">
                      {item.estimated_duration > 0 && (
                        <div className="flex items-center gap-1 text-xs text-muted-foreground">
                          <Clock className="h-3 w-3" aria-hidden />
                          <span className="tabular-nums">
                            {item.estimated_duration}{" "}
                            {item.estimated_duration === 1 ? "minut" : "minute"}
                          </span>

                        </div>

                      )}
                      {difficultyLabel && (
                        <div className="flex items-center gap-1 text-xs text-muted-foreground">
                          <BookOpen className="h-3 w-3" aria-hidden />
                          <span>{difficultyLabel}</span>

                        </div>

                      )}
                      {styleLabel && (
                        <Badge variant="outline" className="text-xs">
                          {styleLabel}
                        </Badge>

                      )}
                    </div>

                  </div>

                )
              })}
            </div>

            {hiddenCount > 0 && (
              <p className="mt-4 text-center text-sm text-muted-foreground">
                + încă {hiddenCount}{" "}
                {hiddenCount === 1 ? "lecție finalizată anterior" : "lecții finalizate anterior"}
              </p>

            )}
          </>

        )}
      </CardContent>

    </Card>

  )
}
