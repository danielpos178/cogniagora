import Layout from "@/components/layout"
import { createClient } from "@/lib/supabase/server"
import { redirect } from "next/navigation"
import Link from "next/link"
import { Button } from "@/components/ui/button"
import { calculateUserLevel } from "@/lib/utils/level-calculator"
import type { Json } from "@/types/supabase"
import type { ActivityItem } from "@/components/dashboard/recent-activity"
import type { Badge } from "@/components/dashboard/badges-section"
import { DashboardHeader } from "@/components/dashboard/header"
import { StatsGrid } from "@/components/dashboard/stats-grid"
import { ContinueLearning } from "@/components/dashboard/continue-learning"
import { RecentActivity } from "@/components/dashboard/recent-activity"
import { UpcomingTasks } from "@/components/dashboard/upcoming-tasks"
import { BadgesSection } from "@/components/dashboard/badges-section"

interface Profile {
  id: string
  full_name: string | null
  first_name: string | null
  last_name: string | null
  xp: number | null
  streak: number | null
  learning_style: string | null
}

interface Task {
  id: string
  title: string
  due_date: string | null
  status: string
  task_priority: string
}

function parseDetails(details: Json | null): Record<string, unknown> {
  if (!details) return {}
  if (typeof details === "string") {
    try {
      const parsed: unknown = JSON.parse(details || "{}")
      return parsed && typeof parsed === "object" && !Array.isArray(parsed)
        ? (parsed as Record<string, unknown>)
        : {}
    } catch {
      return {}
    }
  }
  return typeof details === "object" && !Array.isArray(details)
    ? (details)
    : {}
}

function detailString(details: Record<string, unknown>, key: string): string | null {
  const value = details[key]
  return typeof value === "string" && value ? value : null
}

function detailNumber(details: Record<string, unknown>, key: string): number {
  const value = details[key]
  return typeof value === "number" && Number.isFinite(value) ? value : 0
}

export default async function DashboardPage() {
  const supabase = await createClient()

  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) {
    redirect("/login")
  }

  const [
    profileRes,
    badgesRes,
    activityRes,
    tasksRes,
    lessonProgressRes,
    completedCountRes,
    totalLessonsRes,
  ] = await Promise.all([
    supabase
      .from("profiles")
      .select("id, full_name, first_name, last_name, xp, streak, learning_style")
      .eq("id", user.id)
      .single(),

    supabase
      .from("user_badges")
      .select("badge_id, earned_at, badges(name, description, icon, category, difficulty)")
      .eq("user_id", user.id)
      .order("earned_at", { ascending: false })
      .limit(6),
    supabase
      .from("activity_log")
      .select("id, activity_type, details, created_at")
      .eq("user_id", user.id)
      .order("created_at", { ascending: false })
      .limit(5),
    supabase
      .from("tasks")
      .select("id, title, due_date, status, task_priority")
      .eq("user_id", user.id)
      .neq("status", "done")
      .not("due_date", "is", null)
      .order("due_date", { ascending: true })
      .limit(5),
    supabase
      .from("lesson_progress")
      .select("id, lesson_id, completed, progress_percentage, updated_at, lessons(title, estimated_duration)")
      .eq("user_id", user.id)
      .order("updated_at", { ascending: false })
      .limit(4),

    supabase
      .from("lesson_progress")
      .select("id", { count: "exact", head: true })
      .eq("user_id", user.id)
      .eq("completed", true),

    supabase.from("lessons").select("id", { count: "exact", head: true }),
  ])

  const logQueryError = (source: string, error: unknown) => {
    const e = error as { code?: string; message?: string; details?: string; hint?: string }
    console.error(
      `Dashboard query failed (${source}):`,
      JSON.stringify({
        code: e?.code ?? null,
        message: e?.message ?? null,
        details: e?.details ?? null,
        hint: e?.hint ?? null,
      }),
    )
  }

  for (const [source, res] of [
    ["badges", badgesRes],
    ["activity_log", activityRes],
    ["tasks", tasksRes],
    ["lesson_progress", lessonProgressRes],
    ["completed_count", completedCountRes],
    ["total_lessons", totalLessonsRes],
  ] as const) {
    if (res.error) {
      logQueryError(source, res.error)
    }
  }

  if (profileRes.error && (profileRes.error as { code?: string }).code !== "PGRST116") {
    logQueryError("profiles", profileRes.error)
    return (
      <Layout>
        <div className="container mx-auto px-4 py-8">
          <div className="max-w-md mx-auto flex flex-col items-center gap-4 rounded-xl border border-border bg-card p-6 shadow-sm text-center">
            <h2 className="text-lg font-semibold text-foreground">
              Nu am putut încărca dashboard-ul
            </h2>

            <p className="text-sm text-muted-foreground">
              Verifică conexiunea la internet și încearcă din nou.
            </p>

            <Button asChild variant="default">
              <Link href="/dashboard">Reîncarcă</Link>

            </Button>

          </div>

        </div>

      </Layout>

    )
  }

  const profile: Profile | null = profileRes.data ?? null
  const xp = profile?.xp ?? 0
  const streak = profile?.streak ?? 0
  const { level } = calculateUserLevel(xp)

  const firstName = profile?.first_name?.trim()
  const lastName = profile?.last_name?.trim()
  const fullName = `${firstName || ""} ${lastName || ""}`.trim()
  const userName = profile?.full_name?.trim() || fullName

  const recentBadges = (badgesRes.data ?? []) as unknown as Badge[]
  const tasks: Task[] = (tasksRes.data ?? [])
  const completedLessonsCount = completedCountRes.count ?? 0
  const totalLessonsCount = totalLessonsRes.count ?? undefined

  interface RawLessonProgress {
    id: string
    lesson_id: string
    completed: boolean
    progress_percentage: number | null
    updated_at: string
    lessons: { title: string; estimated_duration: number | null } | null
  }
  const lessonProgress = (lessonProgressRes.data ?? []) as unknown as RawLessonProgress[]

  const logData = activityRes.data ?? []

  const parsedActivities = logData.map((activity) => ({
    activity,
    details: parseDetails(activity.details),
  }))

  const lessonIds = [
    ...new Set(
      parsedActivities
        .map(({ details }) => details.lesson_id)
        .filter((value): value is string => typeof value === "string" && Boolean(value)),
    ),
  ]

  let lessonTitleMap = new Map<string, string>()
  if (lessonIds.length > 0) {
    const { data: lessonsData, error: lessonsError } = await supabase
      .from("lessons")
      .select("id, title")
      .in("id", lessonIds)

    if (lessonsError) {
      console.error("Dashboard lesson titles query failed:", lessonsError)
    } else if (lessonsData) {
      lessonTitleMap = new Map(lessonsData.map((l) => [l.id, l.title]))
    }
  }

  const activityLog: ActivityItem[] = parsedActivities.map(({ activity, details }) => {
    let title = "Activitate necunoscută"
    let subtitle = "Activitate:"
    const activityXp = detailNumber(details, "xp_earned") || detailNumber(details, "xp_reward")

    switch (activity.activity_type) {
      case "lesson_completion": {
        const lessonId = detailString(details, "lesson_id")
        title =
          (lessonId ? lessonTitleMap.get(lessonId) : null) ||
          detailString(details, "lesson_title") ||
          "Lecție necunoscută"
        subtitle = "Lecție finalizată:"
        break
      }
      case "task_completion":
        title = detailString(details, "task_title") || "Sarcină necunoscută"
        subtitle = "Sarcină finalizată:"
        break
      case "goal_completion":
        title = detailString(details, "goal_title") || "Obiectiv necunoscut"
        subtitle = "Obiectiv finalizat:"
        break
      case "badge_earned":
        title = detailString(details, "badge_name") || "Insignă necunoscută"
        subtitle = "Insignă obținută:"
        break
      case "journal_entry":
        title = detailString(details, "journal_title") || "Intrare în jurnal"
        subtitle = "Jurnal:"
        break
    }

    return {
      id: activity.id,
      activity_type: activity.activity_type,
      created_at: activity.created_at,
      title,
      subtitle,
      xp: activityXp,
    }
  })

  const continueLessons = lessonProgress.map((lp) => ({
    id: lp.id,
    lesson_id: lp.lesson_id,
    completed: lp.completed,
    progress_percentage: lp.progress_percentage,
    updated_at: lp.updated_at,
    lessons: {
      title: lp.lessons?.title || "Lecție necunoscută",
      estimated_duration: lp.lessons?.estimated_duration ?? 0,
    },
  }))

  return (
    <Layout>
      <div className="container mx-auto px-4 py-8 min-h-[calc(100vh-200px)]">

        <div aria-hidden className="pointer-events-none fixed -z-10 top-40 left-20 w-40 h-40 bg-primary/10 rounded-full opacity-30 animate-pulse" />
        <div aria-hidden className="pointer-events-none fixed -z-10 bottom-20 right-40 w-60 h-60 bg-accent/10 rounded-full opacity-30 animate-pulse" />
        <div aria-hidden className="pointer-events-none fixed -z-10 top-1/3 right-1/4 w-20 h-20 bg-primary/10 rotate-45 opacity-30" />

        <div className="max-w-6xl mx-auto">
          <DashboardHeader userName={userName} learningStyle={profile?.learning_style} />

          <div className="space-y-6 sm:space-y-8">

            <StatsGrid
              userProfile={profile}
              xp={xp}
              level={level}
              streak={streak}
              completedLessons={completedLessonsCount}
              totalLessons={totalLessonsCount}
            />

            <ContinueLearning recentLessons={continueLessons} />

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <div className="md:col-span-2">
                <RecentActivity activities={activityLog} />
              </div>

              <div className="md:col-span-1">
                <UpcomingTasks tasks={tasks} />
              </div>

            </div>

            <BadgesSection badges={recentBadges} />
          </div>

        </div>

      </div>

    </Layout>

  )
}
