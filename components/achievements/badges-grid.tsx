"use client"

import React, { useCallback, useEffect, useMemo, useState } from "react"

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Skeleton } from "@/components/ui/skeleton"
import { motion } from "framer-motion"
import {
  Award,
  BookOpen,
  Calendar,
  Flame,
  Star,
  Zap,
  Brain,
  Timer,
  Music,
  Target,
  Trophy,
  Sparkles,
  CheckCircle,
} from "lucide-react"
import { createClient } from "@/lib/supabase/client"
import { BadgeUnlockPopup } from "./badge-unlock-popup"

interface BadgesGridProps {

  completedLessons?: number
  streak?: number
  highestStreak?: number
  level?: number
  totalXP?: number

  initialBadges?: BadgeRow[]
}

export interface BadgeRow {
  badge_id: string
  name: string
  description: string
  icon: string
  color: string
  category: string
  difficulty: "easy" | "medium" | "hard"
  xp_reward: number
  earned: boolean
  progress: number
  max_progress: number
  earned_at: string | null
}

interface AchievementBadge {
  id: string
  name: string
  description: string
  icon: React.ReactElement<{ className?: string }>
  unlocked: boolean
  progress?: number
  maxProgress?: number
  difficulty?: "easy" | "medium" | "hard"
}

const ICON_MAP: Record<string, React.ReactElement<{ className?: string }>> = {
  BookOpen: <BookOpen className="h-6 w-6" />,
  Flame: <Flame className="h-6 w-6" />,
  Calendar: <Calendar className="h-6 w-6" />,
  Star: <Star className="h-6 w-6" />,
  Zap: <Zap className="h-6 w-6" />,
  Timer: <Timer className="h-6 w-6" />,
  Music: <Music className="h-6 w-6" />,
  CheckCircle: <CheckCircle className="h-6 w-6" />,
  Brain: <Brain className="h-6 w-6" />,
  Target: <Target className="h-6 w-6" />,
  Trophy: <Trophy className="h-6 w-6" />,
  Sparkles: <Sparkles className="h-6 w-6" />,
  Award: <Award className="h-6 w-6" />,
}

function toAchievementBadge(row: BadgeRow): AchievementBadge {
  const difficulty: NonNullable<AchievementBadge["difficulty"]> =
    row.difficulty === "easy" || row.difficulty === "medium" || row.difficulty === "hard" ? row.difficulty : "medium"

  return {
    id: row.badge_id,
    name: row.name,
    description: row.description,
    icon: ICON_MAP[row.icon] ?? ICON_MAP.Award,
    unlocked: row.earned,
    progress: row.max_progress > 0 ? Math.min(row.progress, row.max_progress) : undefined,
    maxProgress: row.max_progress > 0 ? row.max_progress : undefined,
    difficulty,
  }
}

export function BadgesGrid({ initialBadges }: BadgesGridProps) {
  const [badges, setBadges] = useState<BadgeRow[] | null>(initialBadges ?? null)
  const [error, setError] = useState<string | null>(null)
  const [showBadgePopup, setShowBadgePopup] = useState(false)
  const [selectedBadge, setSelectedBadge] = useState<BadgeRow | null>(null)
  const supabase = useMemo(() => createClient(), [])

  const fetchBadges = useCallback(async () => {
    setBadges(null)
    setError(null)

    const { data, error: rpcError } = await supabase.rpc("get_my_badge_progress")

    if (rpcError) {
      console.error("Error fetching badge progress:", rpcError)
      setError("Nu am putut încărca realizările.")
      return
    }

    setBadges((data as BadgeRow[] | null) ?? [])
  }, [supabase])

  useEffect(() => {

    if (initialBadges === undefined) {
      void fetchBadges()
    }
  }, [fetchBadges, initialBadges])

  const achievements = (badges ?? []).map(toAchievementBadge)

  const unlockedCount = badges ? badges.filter((badge) => badge.earned).length : 0
  const totalCount = badges ? badges.length : 0
  const achievementProgress = totalCount > 0 ? Math.round((unlockedCount / totalCount) * 100) : 0

  const easyBadges = achievements.filter((badge) => badge.difficulty === "easy")
  const mediumBadges = achievements.filter((badge) => badge.difficulty === "medium")
  const hardBadges = achievements.filter((badge) => badge.difficulty === "hard")

  const handleBadgeClick = (badge: AchievementBadge) => {
    if (!badge.unlocked) return

    const row = badges?.find((item) => item.badge_id === badge.id) ?? null
    setSelectedBadge(row)
    if (row) setShowBadgePopup(true)
  }

  return (
    <>
      <Card className="border border-border/60 shadow-sm">
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle>Realizări și Insigne</CardTitle>

              <CardDescription>Colecționează insigne pe măsură ce progresezi</CardDescription>

            </div>

            <div className="flex items-center gap-2">
              <Award className="h-5 w-5 text-royal-gold-700 dark:text-royal-gold-400" />
              {badges ? (
                <span className="font-medium">
                  {unlockedCount}/{totalCount}
                </span>

              ) : (
                <Skeleton className="h-5 w-10" />
              )}
            </div>

          </div>

        </CardHeader>

        <CardContent>
          {error ? (
            <div className="flex flex-col items-center justify-center gap-3 py-8">
              <p className="text-sm text-muted-foreground">{error}</p>

              <Button variant="outline" onClick={() => void fetchBadges()}>
                Încearcă din nou
              </Button>

            </div>

          ) : !badges ? (
            <div className="space-y-4">
              <Skeleton className="h-2 w-full rounded-full" />
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                {Array.from({ length: 8 }).map((_, index) => (
                  <Skeleton key={index} className="h-44 w-full" />
                ))}
              </div>

            </div>

          ) : (
            <>
              <div className="mb-4">
                <div className="flex justify-between text-sm mb-1">
                  <span>Progres realizări</span>

                  <span>{achievementProgress}%</span>

                </div>

                <div className="h-2 w-full bg-muted rounded-full overflow-hidden">
                  <div
                    className="h-full bg-gradient-to-r from-royal-gold-400 to-royal-gold-600 transition-all duration-500"
                    style={{ width: `${achievementProgress}%` }}
                  />
                </div>

              </div>

              <div className="mb-6">
                <h3 className="text-lg font-medium mb-3 flex items-center">
                  <Badge variant="outline" className="mr-2">
                    Începător
                  </Badge>

                  Insigne de bază
                </h3>

                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                  {easyBadges.map((badge, index) => (
                    <BadgeCard key={badge.id} badge={badge} index={index} onClick={() => handleBadgeClick(badge)} />
                  ))}
                </div>

              </div>

              <div className="mb-6">
                <h3 className="text-lg font-medium mb-3 flex items-center">
                  <Badge variant="outline" className="mr-2">
                    Intermediar
                  </Badge>

                  Insigne avansate
                </h3>

                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                  {mediumBadges.map((badge, index) => (
                    <BadgeCard key={badge.id} badge={badge} index={index} onClick={() => handleBadgeClick(badge)} />
                  ))}
                </div>

              </div>

              <div>
                <h3 className="text-lg font-medium mb-3 flex items-center">
                  <Badge variant="outline" className="mr-2">
                    Expert
                  </Badge>

                  Insigne de expert
                </h3>

                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                  {hardBadges.map((badge, index) => (
                    <BadgeCard key={badge.id} badge={badge} index={index} onClick={() => handleBadgeClick(badge)} />
                  ))}
                </div>

              </div>

            </>

          )}
        </CardContent>

      </Card>

      <BadgeUnlockPopup
        badge={
          selectedBadge
            ? {
                id: selectedBadge.badge_id,
                name: selectedBadge.name,
                description: selectedBadge.description,
                color: selectedBadge.color,
                icon: selectedBadge.icon,
                xp_reward: selectedBadge.xp_reward,
              }
            : null
        }
        open={showBadgePopup}
        onOpenChange={setShowBadgePopup}
      />
    </>

  )
}

function BadgeCard({
  badge,
  index,
  onClick,
}: {
  badge: AchievementBadge
  index: number
  onClick: () => void
}) {
  return (
    <motion.div
      key={badge.id}
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3, delay: index * 0.1 }}
      onClick={onClick}
      className={badge.unlocked ? "cursor-pointer" : ""}
    >
      <Card
        className={
          badge.unlocked
            ? "border border-royal-gold-400 h-full transition-all"
            : "border border-muted opacity-70 h-full transition-all"
        }
      >
        <CardContent className="p-4 flex flex-col items-center text-center">

          <div
            className={`w-12 h-12 rounded-full ${
              badge.unlocked
                ? "bg-royal-gold-100 dark:bg-royal-gold-900 border border-royal-gold-300/60 dark:border-royal-gold-700"
                : "bg-muted"
            } flex items-center justify-center mb-3 mt-2`}
          >
            {React.cloneElement(badge.icon, {
              className: `h-6 w-6 ${badge.unlocked ? "text-royal-gold-700 dark:text-royal-gold-300" : "text-muted-foreground"}`,
            })}
          </div>

          <h3 className="font-medium mb-1">{badge.name}</h3>

          <p className="text-xs text-muted-foreground mb-2">{badge.description}</p>

          {badge.progress !== undefined && badge.maxProgress !== undefined && (
            <div className="w-full mt-2">
              <div className="h-1.5 w-full bg-muted rounded-full overflow-hidden">
                <div
                  className={`h-full ${badge.unlocked ? "bg-primary" : "bg-muted-foreground/30"} transition-all duration-500`}
                  style={{ width: `${(badge.progress / badge.maxProgress) * 100}%` }}
                />
              </div>

              <div className="text-xs text-muted-foreground mt-1">
                {badge.progress}/{badge.maxProgress}
              </div>

            </div>

          )}

          <Badge variant={badge.unlocked ? "success" : "outline"} className="mt-auto">
            {badge.unlocked ? "Deblocat" : "Blocat"}
          </Badge>

        </CardContent>

      </Card>

    </motion.div>

  )
}
