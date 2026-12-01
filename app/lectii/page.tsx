import { createClient } from "@/lib/supabase/server"
import { redirect } from "next/navigation"
import type { Tables } from "@/types/supabase"
import Layout from "@/components/layout"
import { LessonsBrowser } from "@/components/lessons/lessons-browser"
import { BookOpen } from "lucide-react"

type LessonRow = Tables<"lessons">["Row"]

type Lesson = Omit<LessonRow, "category">

export type LessonWithProgress = Lesson & { isCompleted: boolean }

const STYLE_LABELS: Record<string, string> = {
  visual: "Vizual",
  auditory: "Auditiv",
  kinesthetic: "Kinestezic",
  all: "Universal",
  universal: "Universal",
}

const getStyleDisplayName = (style: string | undefined): string => {
  return STYLE_LABELS[style ?? ""] ?? "Necunoscut"
}

export default async function LectiiPage() {
  const supabase = await createClient()

  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) {
    redirect("/login")
  }

  const LESSON_COLUMNS =
    "id, title, description, estimated_duration, difficulty, learning_style, xp_reward"
  const [profileResult, lessonsResult, progressResult] = await Promise.all([
    supabase.from("profiles").select("learning_style").eq("id", user.id).maybeSingle(),
    supabase.from("lessons").select(LESSON_COLUMNS).eq("is_published", true).order("created_at", { ascending: true }),
    supabase.from("lesson_progress").select("lesson_id, completed").eq("user_id", user.id),
  ])

  const logQueryError = (source: string, error: unknown) => {
    const e = error as { code?: string; message?: string; details?: string; hint?: string }
    console.error(
      `Lectii query failed (${source}):`,
      JSON.stringify({
        code: e?.code ?? null,
        message: e?.message ?? null,
        details: e?.details ?? null,
        hint: e?.hint ?? null,
      }),
    )
  }

  if (profileResult.error) logQueryError("profiles", profileResult.error)
  if (progressResult.error) logQueryError("lesson_progress", progressResult.error)

  const profile = profileResult.data ?? null
  const userLearningStyle = profile?.learning_style || "visual"

  let lessons: Lesson[] = []
  if (lessonsResult.error) {
    const message = String(lessonsResult.error?.message ?? "")
    if (/is_published/i.test(message)) {

      const fallbackResult = await supabase
        .from("lessons")
        .select(LESSON_COLUMNS)
        .order("created_at", { ascending: true })
      lessons = (fallbackResult.data ?? []) as unknown as Lesson[]
      if (fallbackResult.error) {
        logQueryError("lessons (fallback)", fallbackResult.error)
      }
    } else {
      logQueryError("lessons", lessonsResult.error)
    }
  } else {
    lessons = (lessonsResult.data ?? []) as unknown as Lesson[]
  }
  const progress = (progressResult.data as { lesson_id: string; completed: boolean }[] ?? [])

  const progressMap = new Map<string, boolean>()
  progress.forEach((item) => {
    progressMap.set(item.lesson_id, item.completed)
  })

  const lessonsWithProgress: LessonWithProgress[] = lessons.map((lesson) => ({
    ...lesson,
    isCompleted: progressMap.get(lesson.id) ?? false,
  }))

  return (
    <Layout>
      <div className="relative z-10 container mx-auto px-4 py-8">

        <div aria-hidden className="pointer-events-none fixed -z-10 top-40 left-20 w-40 h-40 bg-primary/10 rounded-full opacity-30 animate-pulse" />
        <div aria-hidden className="pointer-events-none fixed -z-10 bottom-20 right-40 w-60 h-60 bg-accent/10 rounded-full opacity-30 animate-pulse" />
        <div aria-hidden className="pointer-events-none fixed -z-10 top-1/3 right-1/4 w-20 h-20 bg-primary/10 rotate-45 opacity-30" />

        <div className="max-w-6xl mx-auto">
          <div className="flex items-center gap-3 mb-2">
            <BookOpen className="h-6 w-6 text-foreground/50" aria-hidden />
            <h1 className="text-3xl font-bold tracking-tight">Lecții disponibile</h1>

          </div>

          <p className="text-foreground/70 mb-8">
            Explorează lecțiile adaptate stilului tău de învățare:{" "}
            <span className="font-medium text-foreground">{getStyleDisplayName(userLearningStyle)}</span>

          </p>

          <LessonsBrowser lessons={lessonsWithProgress} userLearningStyle={userLearningStyle} />
        </div>

      </div>

    </Layout>

  )
}
