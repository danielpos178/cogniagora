import Link from "next/link"
import { Activity, BookOpen, CheckCircle, Target, Award, Clock, PenLine } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { formatDistanceToNow } from "date-fns"
import { ro } from "date-fns/locale"

export interface ActivityItem {
  id: string
  activity_type: string
  created_at: string
  title: string
  subtitle: string
  xp: number
}

interface RecentActivityProps {
  activities: ActivityItem[] | null
}

const getActivityIcon = (activityType: string) => {
  switch (activityType) {
    case "lesson_completion":
      return <BookOpen className="h-4 w-4" aria-hidden />
    case "task_completion":
      return <CheckCircle className="h-4 w-4" aria-hidden />
    case "goal_completion":
      return <Target className="h-4 w-4" aria-hidden />
    case "badge_earned":
      return <Award className="h-4 w-4" aria-hidden />
    case "journal_entry":
      return <PenLine className="h-4 w-4" aria-hidden />
    default:
      return <Activity className="h-4 w-4" aria-hidden />
  }
}

const getIconChipClass = (activityType: string) => {
  switch (activityType) {
    case "lesson_completion":
      return "bg-regal-navy-100 dark:bg-regal-navy-900 text-regal-navy-600 dark:text-regal-navy-300"
    case "task_completion":
      return "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400"
    case "badge_earned":
      return "bg-royal-gold-100 dark:bg-royal-gold-900 text-royal-gold-700 dark:text-royal-gold-300"
    default:
      return "bg-muted text-muted-foreground"
  }
}

export function RecentActivity({ activities }: RecentActivityProps) {
  const items = activities || []

  if (items.length === 0) {
    return (
      <Card className="border border-border/60 shadow-sm">
        <CardHeader className="pb-3">
          <CardTitle className="flex items-center gap-2">
            <Activity className="h-5 w-5" aria-hidden />
            Activitate recentă
          </CardTitle>

        </CardHeader>

        <CardContent className="p-8 text-center">
          <p className="text-muted-foreground">
            Nu ai nicio activitate recentă. Începe să înveți!
          </p>

          <Button asChild className="mt-4">
            <Link href="/lectii">Începe o lecție</Link>

          </Button>

        </CardContent>

      </Card>

    )
  }

  return (
    <Card className="border border-border/60 shadow-sm overflow-hidden">
      <CardHeader className="pb-3">
        <CardTitle className="flex items-center gap-2">
          <Activity className="h-5 w-5" aria-hidden />
          Activitate recentă
        </CardTitle>

      </CardHeader>

      <CardContent className="p-0">
        <div>
          {items.map((activity) => (
            <div
              key={activity.id}
              className="flex items-center justify-between gap-3 border-b border-border p-4 last:border-0 sm:p-6"
            >
              <div className="flex items-center gap-4 min-w-0">
                <div
                  className={`h-9 w-9 shrink-0 rounded-full flex items-center justify-center ${getIconChipClass(activity.activity_type)}`}
                >
                  {getActivityIcon(activity.activity_type)}
                </div>

                <div className="min-w-0">
                  <p className="text-xs text-muted-foreground">{activity.subtitle}</p>

                  <p className="font-medium truncate">{activity.title}</p>

                  {activity.xp > 0 && (
                    <span className="text-xs font-medium text-primary tabular-nums">
                      +{activity.xp} XP
                    </span>

                  )}
                </div>

              </div>

              <div className="flex items-center gap-2 text-xs text-muted-foreground shrink-0">
                <Clock className="h-3 w-3" aria-hidden />
                <span>
                  {formatDistanceToNow(new Date(activity.created_at), {
                    addSuffix: true,
                    locale: ro,
                  })}
                </span>

              </div>

            </div>

          ))}
        </div>

      </CardContent>

    </Card>

  )
}
