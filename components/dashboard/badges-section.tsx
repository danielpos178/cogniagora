import {
  Award,
  BookOpen,
  Flame,
  Music,
  Calendar,
  Star,
  Zap,
  Timer,
  CheckCircle,
  Brain,
  Trophy,
  Target,
  Sparkles,
  type LucideIcon,
} from "lucide-react"
import { format } from "date-fns"
import { ro } from "date-fns/locale"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"

export interface Badge {
  badge_id?: string
  earned_at: string
  badges: {
    name: string
    description: string | null
    icon: string | null
    category: string
    difficulty: string
  }
}

interface BadgesSectionProps {
  badges: Badge[] | null
}

const ICON_MAP: Record<string, LucideIcon> = {
  BookOpen,
  Flame,
  Music,
  Calendar,
  Star,
  Zap,
  Timer,
  CheckCircle,
  Brain,
  Trophy,
  Target,
  Sparkles,
}

const CATEGORY_STYLES: Record<string, string> = {
  learning:
    "bg-regal-navy-100 dark:bg-regal-navy-900 text-regal-navy-600 dark:text-regal-navy-300 border-regal-navy-200/60 dark:border-regal-navy-800",
  streak:
    "bg-tomato-500/10 text-tomato-600 dark:text-tomato-400 border-tomato-500/30",
  tools:
    "bg-sandy-brown-500/10 text-sandy-brown-700 dark:text-sandy-brown-300 border-sandy-brown-500/30",
  level:
    "bg-royal-gold-100 dark:bg-royal-gold-900 text-royal-gold-700 dark:text-royal-gold-400 border-royal-gold-200/60 dark:border-royal-gold-800",
}

const FALLBACK_STYLE =
  "bg-muted text-muted-foreground border-border"

export function BadgesSection({ badges }: BadgesSectionProps) {
  const items = badges || []

  if (items.length === 0) {
    return null
  }

  return (
    <Card className="border border-border/60 shadow-sm overflow-hidden">
      <CardHeader className="pb-3">
        <CardTitle className="flex items-center gap-2">
          <Award className="h-5 w-5" aria-hidden />
          Insigne recente
        </CardTitle>

      </CardHeader>

      <CardContent className="p-0">
        <div className="overflow-x-auto pb-4">
          <div className="flex gap-4 px-4">
            {items.map((badge, index) => {
              const Icon = ICON_MAP[badge.badges.icon ?? ""] ?? Award
              const chipClass =
                CATEGORY_STYLES[badge.badges.category] ?? FALLBACK_STYLE

              return (
                <div
                  key={badge.badge_id ?? `${badge.badges.name}-${index}`}
                  className="flex flex-col items-center gap-2 min-w-[150px] px-2"
                >
                  <div
                    className={`h-12 w-12 rounded-xl flex items-center justify-center border ${chipClass}`}
                  >
                    <Icon className="h-6 w-6" aria-hidden />
                  </div>

                  <div className="text-center">
                    <h3 className="font-medium text-sm">{badge.badges.name}</h3>

                    {badge.badges.description && (
                      <p className="text-xs text-muted-foreground">
                        {badge.badges.description}
                      </p>

                    )}
                    <p className="text-[11px] text-muted-foreground mt-1">
                      Obținut{" "}
                      {format(new Date(badge.earned_at), "d MMM yyyy", { locale: ro })}
                    </p>

                  </div>

                </div>

              )
            })}
          </div>

        </div>

      </CardContent>

    </Card>

  )
}
