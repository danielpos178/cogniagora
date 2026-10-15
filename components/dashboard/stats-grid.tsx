import { Award, BookOpen, Flame, Zap, type LucideIcon } from "lucide-react"
import { Card, CardContent } from "@/components/ui/card"
import { Progress } from "@/components/ui/progress"
import { calculateUserLevel } from "@/lib/utils/level-calculator"

interface UserProfile {
  id?: string
  learning_style?: string | null
  xp?: number | null
  streak?: number | null
}

interface StatsGridProps {
  userProfile?: UserProfile | null
  xp?: number
  level?: number
  streak?: number
  completedLessons?: number
  totalLessons?: number
}

interface StatCardData {
  title: string
  value: string
  icon: LucideIcon
  chipClassName: string
  footer: React.ReactNode
}

export function StatsGrid({
  userProfile,
  xp: propXp,
  level: propLevel,
  streak: propStreak,
  completedLessons: propCompletedLessons,
  totalLessons,
}: StatsGridProps) {
  const xp = propXp ?? userProfile?.xp ?? 0
  const level = propLevel ?? (userProfile ? calculateUserLevel(userProfile.xp ?? 0).level : 0)
  const streak = propStreak ?? userProfile?.streak ?? 0
  const completedLessons = propCompletedLessons ?? 0

  const { currentLevelXP, nextLevelXP } = calculateUserLevel(xp)
  const progress = Math.min(100, Math.max(0, (currentLevelXP / nextLevelXP) * 100))
  const xpToNextLevel = Math.max(0, nextLevelXP - currentLevelXP)

  const levelLabel = level < 5 ? "Începător" : level < 10 ? "Intermediar" : "Avansat"

  const streakHint =
    streak === 0
      ? "Finalizează o lecție azi ca să începi seria"
      : streak < 7
        ? "Continuă seria , o lecție azi și ești bine!"
        : "Serie impresionantă. Continuă așa!"

  const lessonsHint =
    totalLessons !== undefined && totalLessons > 0
      ? `din ${totalLessons.toLocaleString("ro-RO")} lecții publicate`
      : "Continuă să înveți"

  const cards: StatCardData[] = [
    {
      title: "Total XP",
      value: xp.toLocaleString("ro-RO"),
      icon: Zap,
      chipClassName:
        "bg-regal-navy-100 dark:bg-regal-navy-900 text-regal-navy-600 dark:text-regal-navy-400",
      footer: (
        <div>
          <div className="flex items-center justify-between text-xs mb-1.5">
            <span className="text-muted-foreground">Progres nivel</span>

            <span className="font-medium tabular-nums">
              {currentLevelXP}/{nextLevelXP} XP
            </span>

          </div>

          <Progress value={progress} className="h-2" aria-label="Progres către nivelul următor" />
        </div>

      ),
    },
    {
      title: "Nivel curent",
      value: String(level),
      icon: Award,
      chipClassName:
        "bg-royal-gold-100 dark:bg-royal-gold-900 text-royal-gold-700 dark:text-royal-gold-400",
      footer: (
        <p className="text-xs text-muted-foreground">
          {levelLabel} · încă {xpToNextLevel} XP până la nivelul {level + 1}
        </p>

      ),
    },
    {
      title: "Serie de studiu",
      value: `${streak} ${streak === 1 ? "zi" : "zile"}`,
      icon: Flame,
      chipClassName: "bg-tomato-500/10 text-tomato-600 dark:text-tomato-400",
      footer: <p className="text-xs text-muted-foreground">{streakHint}</p>,

    },
    {
      title: "Lecții finalizate",
      value: completedLessons.toLocaleString("ro-RO"),
      icon: BookOpen,
      chipClassName:
        "bg-regal-navy-100 dark:bg-regal-navy-900 text-regal-navy-600 dark:text-regal-navy-400",
      footer: <p className="text-xs text-muted-foreground">{lessonsHint}</p>,

    },
  ]

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6">
      {cards.map((card) => (
        <Card
          key={card.title}
          className="border border-border/60 shadow-sm transition-shadow hover:shadow"
        >
          <CardContent className="p-5 flex h-full flex-col">
            <div className="flex items-start justify-between gap-2">
              <p className="text-sm font-medium text-muted-foreground">{card.title}</p>

              <div
                className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg ${card.chipClassName}`}
              >
                <card.icon className="h-5 w-5" aria-hidden />
              </div>

            </div>

            <p className="text-3xl font-bold tabular-nums mt-2">{card.value}</p>

            <div className="mt-auto pt-4">{card.footer}</div>

          </CardContent>

        </Card>

      ))}
    </div>

  )
}
