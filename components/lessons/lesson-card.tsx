import Link from "next/link"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Clock, BookOpen, CheckCircle, Brain, Zap } from "lucide-react"
import { cn } from "@/lib/utils"

interface LessonCardProps {
  lesson: {
    id: string
    title: string
    description?: string | null
    duration?: number
    estimated_duration?: number | null
    level?: string
    difficulty?: string | null
    learning_style?: string | null
    category?: string
    xp_reward?: number | null
  }
  isCompleted: boolean
  index: number
}

const DIFFICULTY_LABELS: Record<string, string> = {
  beginner: "Începător",
  "începător": "Începător",
  intermediate: "Intermediar",
  intermediar: "Intermediar",
  advanced: "Avansat",
  avansat: "Avansat",
}

function difficultyLabel(difficulty: string): string {
  return DIFFICULTY_LABELS[difficulty.toLowerCase()] ?? difficulty
}

function getLearningStyleName(style: string | null | undefined): string {
  switch (style) {
    case "visual":
      return "Vizual"
    case "auditory":
      return "Auditiv"
    case "kinesthetic":
      return "Kinestezic"
    default:
      return "Universal"
  }
}

function getDifficultyColor(lvl?: string) {
  if (!lvl) {
    return "bg-muted text-muted-foreground"
  }

  switch (lvl.toLowerCase()) {
    case "începător":
    case "beginner":
      return "bg-royal-gold-100 text-royal-gold-800 dark:bg-royal-gold-900 dark:text-royal-gold-400"
    case "intermediar":
    case "intermediate":
      return "bg-sandy-brown-100 text-sandy-brown-800 dark:bg-sandy-brown-900 dark:text-sandy-brown-400"
    case "avansat":
    case "advanced":
      return "bg-destructive/10 text-destructive"
    default:
      return "bg-muted text-muted-foreground"
  }
}

export function LessonCard({ lesson, isCompleted }: LessonCardProps) {
  const isUniversal = !lesson.learning_style || lesson.learning_style === "all" || lesson.learning_style === "universal"

  const difficulty = lesson.difficulty || lesson.level || "beginner"
  const duration = lesson.estimated_duration ?? lesson.duration ?? 0

  return (
    <Card
      className={cn(
        "group flex h-full flex-col border border-border/60 bg-card shadow-sm transition-all hover:border-accent/40 hover:shadow",
        isCompleted && "border-royal-gold-400",
      )}
    >
      <CardHeader className="pb-3">
        <CardTitle className="text-lg font-semibold text-foreground group-hover:text-primary transition-colors flex items-start gap-2">
          <Link
            href={`/lectii/${lesson.id}`}
            className="hover:underline hover:underline-offset-4"
            aria-label={lesson.title}
          >
            {lesson.title}
          </Link>

          {isCompleted && (
            <CheckCircle className="h-4 w-4 mt-1 shrink-0 text-royal-gold-800 dark:text-royal-gold-400" aria-label="Finalizată" />
          )}
        </CardTitle>

        {lesson.description && (
          <CardDescription className="text-muted-foreground mt-1 line-clamp-2">
            {lesson.description}
          </CardDescription>

        )}

        <div className="flex flex-wrap items-center gap-2 mt-3">
          {duration > 0 && (
            <span className="inline-flex items-center gap-1.5 rounded-full border border-border/60 bg-muted/40 px-2.5 py-1 text-xs font-medium text-muted-foreground">
              <Clock className="h-3.5 w-3.5" aria-hidden />
              <span className="tabular-nums">
                {duration} {duration === 1 ? "minut" : "minute"}
              </span>

            </span>

          )}

          <Badge variant="outline" className={cn("text-xs border-0", getDifficultyColor(difficulty))}>
            <BookOpen className="h-3 w-3 mr-1" aria-hidden />
            {difficultyLabel(difficulty)}
          </Badge>

          <Badge variant={isUniversal ? "default" : "outline"} className="text-xs">
            <Brain className="h-3 w-3 mr-1" aria-hidden />
            {getLearningStyleName(lesson.learning_style)}
          </Badge>

          {!!lesson.xp_reward && lesson.xp_reward > 0 && (
            <span className="flex items-center gap-1 text-xs font-medium text-primary">
              <Zap className="h-3 w-3" aria-hidden />
              <span className="tabular-nums">{lesson.xp_reward} XP</span>

            </span>

          )}

          {isCompleted && (
            <Badge className="text-xs bg-royal-gold-100 text-royal-gold-800 dark:bg-royal-gold-900 dark:text-royal-gold-400 border-royal-gold-200 dark:border-royal-gold-800">
              Finalizat
            </Badge>

          )}
        </div>

      </CardHeader>

      <CardContent className="pt-0 mt-auto">
        <Button
          asChild
          className={cn(
            "w-full",
            isCompleted
              ? "bg-royal-gold-500 hover:bg-royal-gold-600 text-regal-navy-950"
              : "bg-primary hover:bg-primary/90",
          )}
        >
          <Link href={`/lectii/${lesson.id}`} aria-label={`${isCompleted ? "Revizuiește" : "Începe"} lecția ${lesson.title}`}>
            {isCompleted ? "Revizuiește lecția" : "Începe lecția"}
          </Link>

        </Button>

      </CardContent>

    </Card>

  )
}
