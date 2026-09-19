import type { SupabaseClient } from "@supabase/supabase-js"
import type { Database } from "@/types/supabase"

function toValidDates(rows: Array<{ completed_at: string | null }> | null): Date[] {
  if (!rows) return []
  const dates: Date[] = []
  for (const row of rows) {
    if (!row.completed_at) continue
    const date = new Date(row.completed_at)
    if (!Number.isNaN(date.getTime())) dates.push(date)
  }
  return dates
}

const utcDateString = (d: Date): string => {
  return `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, "0")}-${String(d.getUTCDate()).padStart(2, "0")}`
}

const subDaysUTC = (d: Date, n: number): Date => {
  const result = new Date(d)
  result.setUTCDate(result.getUTCDate() - n)
  return result
}

const parseUTCDate = (dateStr: string): Date => {
  const [y, m, d] = dateStr.split("-").map(Number)
  return new Date(Date.UTC(y, m - 1, d))
}

const daysDifferenceUTC = (a: Date, b: Date): number => {
  return Math.round((a.getTime() - b.getTime()) / (1000 * 60 * 60 * 24))
}

export function computeCurrentStreak(completedDates: Date[]): number {
  if (completedDates.length === 0) {
    return 0
  }

  const lessonsByDate = new Map<string, number>()
  completedDates.forEach((lessonDate) => {
    const date = utcDateString(lessonDate)
    lessonsByDate.set(date, (lessonsByDate.get(date) || 0) + 1)
  })

  let streak = 0
  let currentDate = new Date()

  const today = utcDateString(currentDate)
  const yesterday = utcDateString(subDaysUTC(currentDate, 1))

  if (lessonsByDate.has(today)) {
    streak = 1
    currentDate = subDaysUTC(currentDate, 1)
  } else if (lessonsByDate.has(yesterday)) {
    streak = 1
    currentDate = subDaysUTC(currentDate, 2)
  } else {

    return 0
  }

  while (true) {
    const dateStr = utcDateString(currentDate)
    if (lessonsByDate.has(dateStr)) {
      streak++
      currentDate = subDaysUTC(currentDate, 1)
    } else {
      break
    }
  }

  return streak
}

export function computeHighestStreak(completedDates: Date[]): number {
  if (completedDates.length === 0) {
    return 0
  }

  const lessonsByDate = new Set<string>()
  completedDates.forEach((lessonDate) => {
    lessonsByDate.add(utcDateString(lessonDate))
  })

  const sortedDates = Array.from(lessonsByDate).sort()

  let maxStreak = 1
  let currentStreak = 1

  for (let i = 1; i < sortedDates.length; i++) {
    const prevDate = parseUTCDate(sortedDates[i - 1])
    const currentDate = parseUTCDate(sortedDates[i])
    const daysDiff = daysDifferenceUTC(currentDate, prevDate)

    if (daysDiff === 1) {

      currentStreak++
      maxStreak = Math.max(maxStreak, currentStreak)
    } else {

      currentStreak = 1
    }
  }

  return maxStreak
}

export function computeActivityMap(completedDates: Date[], days: number): Record<string, number> {
  const activityMap: Record<string, number> = {}
  const windowStart = utcDateString(subDaysUTC(new Date(), days - 1))

  completedDates.forEach((lessonDate) => {
    const date = utcDateString(lessonDate)

    if (date < windowStart) {
      return
    }
    activityMap[date] = (activityMap[date] || 0) + 1
  })

  return activityMap
}

export async function getUserStreak(
  supabase: SupabaseClient<Database>,
  userId: string,
): Promise<number> {
  try {

    const { data: completedLessons, error } = await supabase
      .from("lesson_progress")
      .select("completed_at")
      .eq("user_id", userId)
      .eq("completed", true)
      .order("completed_at", { ascending: false })

    if (error) {
      console.error("Error fetching completed lessons for streak:", error)
      return 0
    }

    if (!completedLessons || completedLessons.length === 0) {
      return 0
    }

    // Group lessons by date
    const lessonsByDate = new Map<string, number>()
    completedLessons.forEach((lesson) => {
      const date = format(new Date(lesson.completed_at), "yyyy-MM-dd")
      lessonsByDate.set(date, (lessonsByDate.get(date) || 0) + 1)
    })

    // Calculate streak
    let streak = 0
    let currentDate = new Date()

    // Check if user completed any lesson today
    const today = format(currentDate, "yyyy-MM-dd")
    const yesterday = format(subDays(currentDate, 1), "yyyy-MM-dd")

    // Start counting from today or yesterday
    if (lessonsByDate.has(today)) {
      streak = 1
      currentDate = subDays(currentDate, 1)
    } else if (lessonsByDate.has(yesterday)) {
      streak = 1
      currentDate = subDays(currentDate, 2)
    } else {
      // No recent activity, streak is 0
      return 0
    }

    // Count consecutive days backwards
    while (true) {
      const dateStr = format(currentDate, "yyyy-MM-dd")
      if (lessonsByDate.has(dateStr)) {
        streak++
        currentDate = subDays(currentDate, 1)
      } else {
        break
      }
    }

    return streak
  } catch (error) {
    console.error("Error calculating user streak:", error)
    return 0
  }
}

/**
 * Get user's highest streak ever
 */
export async function getHighestStreak(supabase: SupabaseClient, userId: string): Promise<number> {
  try {
    // Get all completed lessons ordered by completion date
    const { data: completedLessons, error } = await supabase
      .from("lesson_progress")
      .select("completed_at")
      .eq("user_id", userId)
      .eq("completed", true)
      .order("completed_at", { ascending: true })

    if (error) {
      console.error("Error fetching completed lessons for highest streak:", error)
      return 0
    }

    if (!completedLessons || completedLessons.length === 0) {
      return 0
    }

    // Group lessons by date
    const lessonsByDate = new Set<string>()
    completedLessons.forEach((lesson) => {
      const date = format(new Date(lesson.completed_at), "yyyy-MM-dd")
      lessonsByDate.add(date)
    })

    // Convert to sorted array of dates
    const sortedDates = Array.from(lessonsByDate).sort()

    // Calculate highest streak
    let maxStreak = 1
    let currentStreak = 1

    for (let i = 1; i < sortedDates.length; i++) {
      const prevDate = new Date(sortedDates[i - 1])
      const currentDate = new Date(sortedDates[i])
      const daysDiff = differenceInDays(currentDate, prevDate)

      if (daysDiff === 1) {
        // Consecutive day
        currentStreak++
        maxStreak = Math.max(maxStreak, currentStreak)
      } else {
        // Break in streak
        currentStreak = 1
      }
    }

    return maxStreak
  } catch (error) {
    console.error("Error calculating highest streak:", error)
    return 0
  }
}

/**
 * Get activity data for a specific number of days
 */
export async function getActivityData(
  supabase: SupabaseClient,
  userId: string,
  days: number,
): Promise<Record<string, number>> {
  try {
    const startDate = subDays(new Date(), days - 1)
    const { data: activities, error } = await supabase
      .from("lesson_progress")
      .select("completed_at")
      .eq("user_id", userId)
      .eq("completed", true)
      .gte("completed_at", startDate.toISOString())

    if (error) {
      console.error("Error fetching activity data:", error)
      return {}
    }

    const activityMap: Record<string, number> = {}
    activities?.forEach((activity) => {
      const date = format(new Date(activity.completed_at), "yyyy-MM-dd")
      activityMap[date] = (activityMap[date] || 0) + 1
    })

    return activityMap
  } catch (error) {
    console.error("Error getting activity data:", error)
    return {}
  }
}
