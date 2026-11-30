import { createClient } from "@/lib/supabase/server"
import { redirect , notFound } from "next/navigation"
import Layout from "@/components/layout"
import { Card } from "@/components/ui/card"
import Link from "next/link"
import { Clock, BookOpen, CheckCircle, Brain, Zap, ArrowLeft, ChevronRight } from "lucide-react"
import type { Metadata } from "next"
import { MarkLessonComplete } from "@/components/lessons/mark-complete"
import { LessonContent } from "@/components/lessons/lesson-content"
import { Badge } from "@/components/ui/badge"

interface LessonPageProps {
  params: Promise<{
    id: string
  }>
}

export async function generateMetadata({ params }: LessonPageProps): Promise<Metadata> {
  const { id } = await params
  const supabase = await createClient()

  const { data: lesson } = await supabase.from("lessons").select("title, description").eq("id", id).single()

  if (!lesson) {
    return {
      title: "Lecție negăsită",
    }
  }

  return {
    title: `${lesson.title} | CogniSpace`,
    description: lesson.description,
  }
}

export default async function LessonPage({ params }: LessonPageProps) {
  const { id } = await params
  const supabase = await createClient()

  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) {
    redirect("/login")
  }

  const [
    { data: lesson, error: lessonError },
    { data: progress },
    { data: profile },
  ] = await Promise.all([
    supabase
      .from("lessons")
      .select("id, title, description, content_path, estimated_duration, difficulty, learning_style, xp_reward")
      .eq("id", id)
      .single(),
    supabase.from("lesson_progress").select("completed").eq("user_id", user.id).eq("lesson_id", id).maybeSingle(),
    supabase.from("profiles").select("learning_style").eq("id", user.id).maybeSingle(),
  ])

  if (lessonError) {
    if ((lessonError as { code?: string }).code === "PGRST116") {
      notFound()
    }
    console.error(
      "Database error fetching lesson:",
      JSON.stringify({
        code: (lessonError as { code?: string }).code ?? null,
        message: (lessonError as { message?: string }).message ?? null,
      }),
    )
    throw lessonError
  }

  if (!lesson) {
    notFound()
  }

  const isCompleted = progress?.completed || false

  const userLearningStyle = profile?.learning_style || "visual"
  const isMatchingStyle = lesson.learning_style === userLearningStyle || lesson.learning_style === "all"

  const getLearningStyleName = (style: string) => {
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

  const getDifficultyName = (difficulty: string | null) => {
    switch ((difficulty ?? "").toLowerCase()) {
      case "beginner":
        return "Începător"
      case "intermediate":
        return "Intermediar"
      case "advanced":
        return "Avansat"
      default:
        return difficulty ? difficulty.charAt(0).toUpperCase() + difficulty.slice(1) : "Începător"
    }
  }

  const duration = lesson.estimated_duration ?? 15

  return (
    <Layout>
      <div className="container mx-auto px-4 py-8">

        <div aria-hidden className="pointer-events-none fixed -z-10 top-40 left-20 w-40 h-40 bg-primary/10 rounded-full opacity-30 animate-pulse" />
        <div aria-hidden className="pointer-events-none fixed -z-10 bottom-20 right-40 w-60 h-60 bg-accent/10 rounded-full opacity-30 animate-pulse" />
        <div aria-hidden className="pointer-events-none fixed -z-10 top-1/3 right-1/4 w-20 h-20 bg-primary/10 rotate-45 opacity-30" />

        <div className="max-w-4xl mx-auto">

          <nav aria-label="breadcrumb" className="flex items-center gap-1.5 text-sm text-muted-foreground mb-6 min-w-0">
            <Link href="/lectii" className="flex items-center shrink-0 hover:text-foreground transition-colors">
              <ArrowLeft className="h-4 w-4 mr-1.5" aria-hidden />
              Lecții
            </Link>

            <ChevronRight className="h-3.5 w-3.5 shrink-0" aria-hidden />
            <span className="truncate font-medium text-foreground" aria-current="page">
              {lesson.title}
            </span>

          </nav>

          <div className="mb-8">
            <h1 className="text-3xl font-bold tracking-tight mb-3 text-foreground">{lesson.title}</h1>

            {lesson.description && (
              <p className="text-foreground/70 text-lg leading-relaxed mb-4">{lesson.description}</p>

            )}

            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-border/60 bg-muted/40 px-3 py-1 text-xs font-medium text-muted-foreground">
                <Clock className="h-3.5 w-3.5" aria-hidden />
                <span className="tabular-nums">
                  {duration} {duration === 1 ? "minut" : "minute"}
                </span>

              </span>

              <Badge variant="outline" className="text-xs">
                <BookOpen className="h-3 w-3 mr-1" aria-hidden />
                {getDifficultyName(lesson.difficulty)}
              </Badge>

              <Badge variant={isMatchingStyle ? "default" : "outline"} className="text-xs">
                <Brain className="h-3 w-3 mr-1" aria-hidden />
                {getLearningStyleName(lesson.learning_style ?? "all")}
              </Badge>

              {!!lesson.xp_reward && lesson.xp_reward > 0 && (
                <span className="inline-flex items-center gap-1 text-xs font-medium text-primary">
                  <Zap className="h-3.5 w-3.5" aria-hidden />
                  <span className="tabular-nums">{lesson.xp_reward} XP</span>

                </span>

              )}
              {isCompleted && (
                <Badge className="text-xs bg-royal-gold-100 text-royal-gold-800 dark:bg-royal-gold-900 dark:text-royal-gold-400 border-royal-gold-200 dark:border-royal-gold-800">
                  <CheckCircle className="h-3 w-3 mr-1" aria-hidden />
                  Finalizat
                </Badge>

              )}
            </div>

          </div>

          <Card className="p-6 mb-8 border border-border/60 bg-card shadow-sm">
            <LessonContent contentPath={lesson.content_path} learningStyle={userLearningStyle} lessonId={lesson.id} />
          </Card>

          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="text-sm text-muted-foreground">
              {isCompleted ? (
                <span className="flex items-center gap-2 text-royal-gold-800 dark:text-royal-gold-400">
                  <CheckCircle className="h-4 w-4" aria-hidden />
                  Lecție finalizată
                </span>

              ) : (
                <span>Marchează ca finalizată pentru a primi XP</span>

              )}
            </div>

            <MarkLessonComplete lessonId={id} isCompleted={isCompleted} />
          </div>

        </div>

      </div>

    </Layout>

  )
}
