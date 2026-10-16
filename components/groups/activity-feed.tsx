"use client"

import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import Link from "next/link"
import { Activity, Award, BookOpen, CheckCircle, Users } from "lucide-react"
import { formatDistanceToNow } from "date-fns"
import { ro } from "date-fns/locale"

interface ActivityItem {
  id: string
  content: string
  activity_type: string
  points: number
  created_at: string
  group_id: string
  user_id: string
  groups: { id: string; name: string } | null
  profiles: {
    id: string
    full_name: string | null
    avatar_url: string | null
  } | null
}

const getActivityIcon = (activityType: string) => {
  switch (activityType) {
    case "post_created":
      return <BookOpen className="h-5 w-5" />
    case "member_joined":
      return <Users className="h-5 w-5" />
    case "session_completed":
      return <CheckCircle className="h-5 w-5" />
    case "resource_shared":
      return <Award className="h-5 w-5" />
    default:
      return <Activity className="h-5 w-5" />
  }
}

export function ActivityFeed({ items }: { items: ActivityItem[] }) {
  const list = (items || []).slice(0, 8)

  if (list.length === 0) {
    return (
      <Card className="border border-border">
        <CardHeader className="pb-3">
          <CardTitle className="flex items-center gap-2 text-sm font-semibold">
            <Activity className="h-4 w-4" />
            Activitate recentă în grupuri
          </CardTitle>

        </CardHeader>

        <CardContent className="p-6 text-center">
          <p className="text-sm text-muted-foreground">
            Nicio activitate recentă în grupurile tale.
          </p>

        </CardContent>

      </Card>

    )
  }

  return (
    <Card className="border border-border">
      <CardHeader className="pb-3">
        <CardTitle className="flex items-center gap-2 text-sm font-semibold">
          <Activity className="h-4 w-4" />
          Activitate recentă în grupuri
        </CardTitle>

      </CardHeader>

      <CardContent className="p-0">
        <div className="divide-y divide-border">
          {list.map((item) => {
            const author = item.profiles?.full_name || "Anonim"
            const groupName = item.groups?.name || "Grupul"
            const icon = getActivityIcon(item.activity_type)
            const iconBg =
              item.activity_type === "post_created"
                ? "bg-primary/10 text-primary"
                : item.activity_type === "member_joined"
                  ? "bg-accent/10 text-accent"
                  : item.activity_type === "session_completed"
                    ? "bg-success/10 text-success"
                    : "bg-muted dark:bg-muted/80"
            const preview = item.content
              ? item.content.length > 90
                ? `${item.content.slice(0, 90)}…`
                : item.content
              : ""

            return (
              <div key={item.id} className="p-3 last:pb-0">
                <div className="flex items-start gap-3">
                  <div className={`h-9 w-9 rounded-full flex items-center justify-center shrink-0 ${iconBg}`}>
                    {icon}
                  </div>

                  <div className="flex-1 min-w-0">
                    <Link
                      href={`/grupuri/${item.group_id}`}
                      className="text-sm font-medium text-foreground hover:text-accent"
                    >
                      {author}
                      <span className="text-muted-foreground font-medium"> în </span>

                      <span className="font-medium text-sm text-accent">{groupName}</span>

                    </Link>

                    {preview && (
                      <p className="text-xs text-muted-foreground mt-1 line-clamp-1">
                        {preview}
                      </p>

                    )}
                    <div className="flex items-center gap-1.5 mt-1 text-xs">
                      {item.points > 0 && (
                        <>
                          <span className="text-primary font-medium">+{item.points} XP</span>

                          <span className="text-muted-foreground">•</span>

                        </>

                      )}
                      <span className="text-muted-foreground">
                        {formatDistanceToNow(new Date(item.created_at), {
                          addSuffix: true,
                          locale: ro,
                        })}
                      </span>

                    </div>

                  </div>

                </div>

              </div>

            )
          })}
        </div>

      </CardContent>

    </Card>

  )
}
