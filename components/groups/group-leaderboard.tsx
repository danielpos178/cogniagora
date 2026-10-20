"use client"

import { Progress } from "@/components/ui/progress"
import { Trophy, Medal, Star, Flame, BookOpen, Crown, User } from "lucide-react"
import { useMemo, useState } from "react"
import { calculateUserLevel } from "@/lib/utils/level-calculator"
import { cn } from "@/lib/utils"
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectLabel,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { Badge } from "@/components/ui/badge"

interface LeaderboardEntry {
  userId: string
  name: string
  full_name?: string
  xp: number
  streak: number
  lessonsCompleted: number
}

interface GroupLeaderboardProps {
  leaderboard: LeaderboardEntry[]
  groupId?: string
  currentUserId?: string
}

type SortBy = "xp" | "level" | "streak" | "lessons" | "name"

const sortOptions: Array<{ value: SortBy; label: string; icon: typeof Star }> = [
  { value: "xp", label: "XP", icon: Star },
  { value: "level", label: "Nivel", icon: Crown },
  { value: "streak", label: "Streak", icon: Flame },
  { value: "lessons", label: "Lecții", icon: BookOpen },
  { value: "name", label: "Nume", icon: User },
]

export function GroupLeaderboard({ leaderboard, currentUserId }: GroupLeaderboardProps) {
  const [sortBy, setSortBy] = useState<SortBy>("xp")

  const sortedData = useMemo(() => {
    const withLevels = leaderboard.map((entry) => ({
      ...entry,
      calculatedLevel: calculateUserLevel(entry.xp || 0).level,
    }))

    const comparators: Record<SortBy, (a: typeof withLevels[number], b: typeof withLevels[number]) => number> = {
      name: (a, b) =>
        (a.full_name || a.name || "").localeCompare(b.full_name || b.name || "", "ro"),
      xp: (a, b) => (b.xp || 0) - (a.xp || 0) || (b.streak || 0) - (a.streak || 0),
      streak: (a, b) => (b.streak || 0) - (a.streak || 0) || (b.xp || 0) - (a.xp || 0),
      lessons: (a, b) =>
        (b.lessonsCompleted || 0) - (a.lessonsCompleted || 0) || (b.xp || 0) - (a.xp || 0),
      level: (a, b) =>
        (b.calculatedLevel || 0) - (a.calculatedLevel || 0) || (b.xp || 0) - (a.xp || 0),
    }

    return [...withLevels].sort(comparators[sortBy])
  }, [leaderboard, sortBy])

  const maxValues = useMemo(() => {
    if (!sortedData.length) return { xp: 1, streak: 1, lessons: 1 }
    return {
      xp: Math.max(1, ...sortedData.map((e) => e.xp || 0)),
      streak: Math.max(1, ...sortedData.map((e) => e.streak || 0)),
      lessons: Math.max(1, ...sortedData.map((e) => e.lessonsCompleted || 0)),
    }
  }, [sortedData])

  const showMedals = sortBy === "xp" || sortBy === "level"

  const getMedalIcon = (rank: number) => {
    if (!showMedals) return null
    switch (rank) {
      case 1:
        return <Trophy className="h-4 w-4 text-royal-gold-500" aria-label="Locul 1" />
      case 2:
        return <Medal className="h-4 w-4 text-regal-navy-400" aria-label="Locul 2" />
      case 3:
        return <Medal className="h-4 w-4 text-sandy-brown-500" aria-label="Locul 3" />
      default:
        return null
    }
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap justify-between items-center gap-3">
        <div className="flex items-center gap-2">
          <Trophy className="h-5 w-5 text-royal-gold-500" />
          <h3 className="text-lg font-semibold">Clasament grup</h3>

        </div>

        <Select value={sortBy} onValueChange={(value) => setSortBy(value as SortBy)}>
          <SelectTrigger className="w-44" aria-label="Sortează clasamentul">
            <SelectValue placeholder="Sortează după…" />
          </SelectTrigger>

          <SelectContent>
            <SelectGroup>
              <SelectLabel>Sortare</SelectLabel>

              {sortOptions.map((opt) => (
                <SelectItem key={opt.value} value={opt.value}>
                  <span className="flex items-center">
                    <opt.icon className="mr-2 h-4 w-4" />
                    {opt.label}
                  </span>

                </SelectItem>

              ))}
            </SelectGroup>

          </SelectContent>

        </Select>

      </div>

      {sortedData.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-12 text-muted-foreground">
          <Trophy className="h-10 w-10 mb-3 opacity-50" />
          <p>Nu există date pentru clasament încă.</p>

        </div>

      ) : (
        <div className="space-y-3">
          {sortedData.map((entry, index) => {
            const rank = index + 1
            const medalIcon = getMedalIcon(rank)
            const displayName = entry.full_name || entry.name || "Utilizator"
            const isTop3 = showMedals && rank <= 3
            const isCurrentUser = currentUserId !== undefined && entry.userId === currentUserId

            const xpPercentage = Math.min(100, Math.round(((entry.xp || 0) / maxValues.xp) * 100))
            const streakPercentage = Math.min(
              100,
              Math.round(((entry.streak || 0) / maxValues.streak) * 100),
            )
            const lessonsPercentage = Math.min(
              100,
              Math.round(((entry.lessonsCompleted || 0) / maxValues.lessons) * 100),
            )

            return (
              <div
                key={entry.userId}
                className={cn(
                  "border rounded-xl p-4 bg-card hover:bg-accent/50 transition-all",
                  isTop3 ? "border-primary/50 shadow-sm" : "",
                  isCurrentUser ? "ring-1 ring-primary/40" : "",
                )}
              >
                <div className="flex items-center justify-between mb-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <div
                      className={cn(
                        "flex items-center justify-center w-10 h-10 rounded-full shrink-0",
                        isTop3 ? "bg-royal-gold-50 border border-royal-gold-200/50" : "bg-muted",
                      )}
                    >
                      {medalIcon || (
                        <span
                          className={cn(
                            "font-semibold text-sm",
                            rank <= 5 ? "text-primary" : "text-muted-foreground",
                          )}
                        >
                          #{rank}
                        </span>

                      )}
                    </div>

                    <div className="min-w-0">
                      <div className="font-medium text-foreground flex flex-wrap items-center gap-2">
                        <span className="truncate">{displayName}</span>

                        {isCurrentUser && (
                          <Badge
                            variant="outline"
                            className="text-xs border-transparent bg-primary/10 text-primary shrink-0"
                          >
                            Tu
                          </Badge>

                        )}
                      </div>

                      <Badge variant="secondary" className="text-xs px-2 py-0.5">
                        Nivel {entry.calculatedLevel || 0}
                      </Badge>

                    </div>

                  </div>

                  {isTop3 && (
                    <span className="text-xs font-medium text-muted-foreground shrink-0">Locul #{rank}</span>

                  )}
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <StatRow
                    label="XP"
                    value={entry.xp || 0}
                    percentage={xpPercentage}
                    icon={Star}
                    iconColor="text-royal-gold-500"
                  />
                  <StatRow
                    label="Streak"
                    value={`${entry.streak || 0} zile`}
                    percentage={streakPercentage}
                    icon={Flame}
                    iconColor="text-tomato-500"
                  />
                  <StatRow
                    label="Lecții"
                    value={entry.lessonsCompleted || 0}
                    percentage={lessonsPercentage}
                    icon={BookOpen}
                    iconColor="text-regal-navy-500"
                  />
                </div>

              </div>

            )
          })}
        </div>

      )}
    </div>

  )
}

interface StatRowProps {
  label: string
  value: number | string
  percentage: number
  icon: React.ElementType
  iconColor: string
}

function StatRow({ label, value, percentage, icon: Icon, iconColor }: StatRowProps) {
  return (
    <div className="space-y-2">
      <div className="flex justify-between text-sm">
        <span className="flex items-center gap-1.5">
          <Icon className={`h-3 w-3 ${iconColor}`} aria-hidden />
          {label}
        </span>

        <span className="font-medium tabular-nums">{value}</span>

      </div>

      <Progress value={percentage} className="h-2" />
    </div>

  )
}
