import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Flame, Trophy } from "lucide-react"
import { cn } from "@/lib/utils"

interface StreakDisplayProps {
  currentStreak: number
  highestStreak: number

  recentDays?: boolean[]
}

function pluralDays(days: number): string {
  return days === 1 ? "1 zi" : `${days} zile`
}

export function StreakDisplay({ currentStreak, highestStreak, recentDays }: StreakDisplayProps) {
  const days = recentDays && recentDays.length === 7 ? recentDays : Array(7).fill(false)

  return (
    <Card className="border border-border/60 shadow-sm">
      <CardHeader>
        <CardTitle>Serie de studiu</CardTitle>

        <CardDescription>Numărul de zile consecutive în care ai învățat</CardDescription>

      </CardHeader>

      <CardContent>
        <div className="grid grid-cols-2 gap-4">
          <div className="flex flex-col items-center justify-center p-4 bg-tomato-100 dark:bg-tomato-900 rounded-lg">
            <Flame className="h-8 w-8 text-tomato-500 dark:text-tomato-400 mb-2" aria-hidden />
            <span className="text-sm text-muted-foreground">Serie curentă</span>

            <span className="text-3xl font-bold tabular-nums">{pluralDays(currentStreak)}</span>

          </div>

          <div className="flex flex-col items-center justify-center p-4 bg-royal-gold-100 dark:bg-royal-gold-900 rounded-lg">
            <Trophy className="h-8 w-8 text-royal-gold-700 dark:text-royal-gold-400 mb-2" aria-hidden />
            <span className="text-sm text-muted-foreground">Record personal</span>

            <span className="text-3xl font-bold tabular-nums">{pluralDays(highestStreak)}</span>

          </div>

        </div>

        <div className="mt-4">
          <div className="text-xs text-muted-foreground mb-1">Ultimele 7 zile</div>

          <div className="flex gap-1" role="img" aria-label={days.some(Boolean) ? "Ai învățat în unele dintre ultimele 7 zile" : "Nicio activitate în ultimele 7 zile"}>
            {days.map((active, i) => (
              <div
                key={i}
                className={cn(
                  "h-2 flex-1 rounded-full",
                  active ? "bg-tomato-500" : "bg-muted",
                )}
              />
            ))}
          </div>

        </div>

      </CardContent>

    </Card>

  )
}
