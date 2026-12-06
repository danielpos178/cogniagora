import { createClient } from "@/lib/supabase/server"
import { redirect } from "next/navigation"
import Link from "next/link"
import Layout from "@/components/layout"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Progress } from "@/components/ui/progress"
import { BadgesGrid, type BadgeRow } from "@/components/achievements/badges-grid"
import { calculateUserLevel } from "@/lib/utils/level-calculator"
import {
  computeActivityMap,
  computeCurrentStreak,
  computeHighestStreak,
} from "@/lib/utils/streak-calculator"
import { StreakDisplay } from "@/components/progress/streak-display"
import { ActivityChart, type ActivityDay } from "@/components/progress/activity-chart"
import { CompletedLessons, type CompletedLessonItem } from "@/components/progress/completed-lessons"
import { format, parseISO, subDays } from "date-fns"
import { ro } from "date-fns/locale"
import { TrendingUp, BookOpenCheck } from "lucide-react"

const COMPLETED_LIST_LIMIT = 10

interface StreakSummary {
  current_streak: number
  highest_streak: number
  activity: Array<{
    date: string
    lessons_completed: number
    tasks_completed: number
    goals_completed: number
    tools_used: number
    xp_earned: number
  }>
}

export default async function ProgresPage() {
  const supabase = await createClient()

  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) {
    redirect("/login")
  }

  const [
    profileResult,
    totalLessonsResult,
    completedCountResult,
    completedListResult,
    streakResult,
    badgesResult,
  ] = await Promise.all([
    supabase.from("profiles").select("xp").eq("id", user.id).maybeSingle(),
    supabase.from("lessons").select("id", { count: "exact", head: true }),
    supabase
      .from("lesson_progress")
      .select("id", { count: "exact", head: true })
      .eq("user_id", user.id)
      .eq("completed", true),
    supabase
      .from("lesson_progress")
      .select(
        "lesson_id, completed_at, lessons(title, estimated_duration, difficulty, learning_style)",
      )
      .eq("user_id", user.id)
      .eq("completed", true)
      .order("completed_at", { ascending: false })
      .limit(COMPLETED_LIST_LIMIT),
    supabase.rpc("get_streak_summary", { p_days: 7 }),
    supabase.rpc("get_my_badge_progress"),
  ])

  for (const [source, res] of [
    ["total_lessons", totalLessonsResult],
    ["completed_count", completedCountResult],
  ] as const) {
    if (res.error) console.error(`Progres query failed (${source}):`, res.error)
  }

  const profileErrorCode = (profileResult.error as { code?: string } | null)?.code
  const fatalError =
    (profileResult.error && profileErrorCode !== "PGRST116") || completedListResult.error

  if (fatalError) {
    console.error("Progres page failed to load:", {
      profile: profileResult.error,
      completedList: completedListResult.error,
    })
    return (
      <Layout>
        <div className="container mx-auto px-4 py-8">
          <div className="max-w-md mx-auto flex flex-col items-center gap-4 rounded-xl border border-border bg-card p-6 shadow-sm text-center">
            <h2 className="text-lg font-semibold text-foreground">
              Nu am putut încărca progresul
            </h2>

            <p className="text-sm text-muted-foreground">
              Verifică conexiunea la internet și încearcă din nou.
            </p>

            <Button asChild variant="default">
              <Link href="/progres">Reîncarcă</Link>

            </Button>

          </div>

        </div>

      </Layout>

    )
  }

  const totalLessons = totalLessonsResult.count ?? 0
  const completedLessons = completedCountResult.count ?? 0
  const totalProgress =
    totalLessons > 0
      ? Math.min(100, Math.round((completedLessons / totalLessons) * 100))
      : 0

  const totalXP = profileResult.data?.xp ?? 0
  const { level } = calculateUserLevel(totalXP)

  let currentStreak = 0
  let highestStreak = 0
  let chartData: ActivityDay[] = []
  let recentDays: boolean[] = Array(7).fill(false) as boolean[]

  const streakSummary = streakResult.data as StreakSummary | null
  if (!streakResult.error && streakSummary) {
    currentStreak = streakSummary.current_streak ?? 0
    highestStreak = streakSummary.highest_streak ?? 0
    chartData = streakSummary.activity.map((day) => ({
      date: day.date,
      label: format(parseISO(day.date), "EEE", { locale: ro }),
      count: day.lessons_completed ?? 0,
    }))
    recentDays = streakSummary.activity.map(
      (day) =>
        (day.lessons_completed ?? 0) +
          (day.tasks_completed ?? 0) +
          (day.goals_completed ?? 0) +
          (day.tools_used ?? 0) >
        0,
    )
  } else {
    if (streakResult.error) {
      console.error("Progres streak RPC failed, falling back to local computation:", streakResult.error)
    }
    const { data: dateRows } = await supabase
      .from("lesson_progress")
      .select("completed_at")
      .eq("user_id", user.id)
      .eq("completed", true)

    const completedDates = (dateRows ?? []).flatMap((row) => {
      if (!row.completed_at) return []
      const date = new Date(row.completed_at)
      return Number.isNaN(date.getTime()) ? [] : [date]
    })

    currentStreak = computeCurrentStreak(completedDates)
    highestStreak = computeHighestStreak(completedDates)
    const activityMap = computeActivityMap(completedDates, 7)

    chartData = Array.from({ length: 7 }, (_, i) => {
      const dateStr = subDays(new Date(), 6 - i).toISOString().slice(0, 10)
      return {
        date: dateStr,
        label: format(parseISO(dateStr), "EEE", { locale: ro }),
        count: activityMap[dateStr] ?? 0,
      }
    })
    recentDays = chartData.map((day) => day.count > 0)
  }

  const initialBadges: BadgeRow[] | undefined = badgesResult.error
    ? undefined
    : ((badgesResult.data ?? []) as unknown as BadgeRow[])
  if (badgesResult.error) {
    console.error("Progres badges RPC failed (client will retry):", badgesResult.error)
  }

  const completedLessonRows: CompletedLessonItem[] = (
    (completedListResult.data ?? []) as unknown as Array<{
      lesson_id: string
      completed_at: string | null
      lessons: {
        title: string
        estimated_duration: number | null
        difficulty: string | null
        learning_style: string | null
      } | null
    }>
  )
    .filter((row) => row.lessons !== null)
    .map((row) => ({
      id: row.lesson_id,
      title: row.lessons!.title,
      estimated_duration: row.lessons!.estimated_duration ?? 0,
      difficulty: row.lessons!.difficulty,
      learning_style: row.lessons!.learning_style,
      completed_at: row.completed_at,
    }))

  return (
    <Layout>
      <div className="container mx-auto px-4 py-8">

        <div aria-hidden className="pointer-events-none fixed -z-10 top-40 left-20 w-40 h-40 bg-primary/10 rounded-full opacity-30 animate-pulse" />
        <div aria-hidden className="pointer-events-none fixed -z-10 bottom-20 right-40 w-60 h-60 bg-accent/10 rounded-full opacity-30 animate-pulse" />
        <div aria-hidden className="pointer-events-none fixed -z-10 top-1/3 right-1/4 w-20 h-20 bg-primary/10 rotate-45 opacity-30" />

        <div className="flex items-center gap-3 mb-2">
          <TrendingUp className="h-6 w-6 text-foreground/50" aria-hidden />
          <h1 className="text-3xl font-bold tracking-tight">Progresul tău</h1>

        </div>

        <p className="text-foreground/70 mb-8">
          Urmărește-ți evoluția și vezi ce mai ai de învățat
        </p>

        <div className="space-y-6 sm:space-y-8">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">

            <Card className="border border-border/60 shadow-sm">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <BookOpenCheck className="h-5 w-5" aria-hidden />
                  Progres general
                </CardTitle>

                <CardDescription>Progresul tău în toate cursurile</CardDescription>

              </CardHeader>

              <CardContent>
                <div className="space-y-2">
                  <div className="flex justify-between gap-2">
                    <span className="text-sm font-medium tabular-nums">
                      Completat: {totalProgress}%
                    </span>

                    <span className="text-sm font-medium tabular-nums">
                      {completedLessons}/{totalLessons} lecții
                    </span>

                  </div>

                  <Progress value={totalProgress} className="h-2" aria-label="Progres general" />
                  <p className="text-xs text-muted-foreground tabular-nums pt-1">
                    Nivel {level} · {totalXP.toLocaleString("ro-RO")} XP
                  </p>

                </div>

              </CardContent>

            </Card>

            <StreakDisplay
              currentStreak={currentStreak}
              highestStreak={highestStreak}
              recentDays={recentDays}
            />
          </div>

          <ActivityChart data={chartData} />

          <BadgesGrid initialBadges={initialBadges} />

          <CompletedLessons lessons={completedLessonRows} totalCompleted={completedLessons} />
        </div>

      </div>

    </Layout>

  )
}
