import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { cn } from "@/lib/utils"

export interface ActivityDay {

  date: string

  label: string
  count: number
}

interface ActivityChartProps {
  data: ActivityDay[]
}

export function ActivityChart({ data }: ActivityChartProps) {
  const maxCount = Math.max(1, ...data.map((d) => d.count))
  const total = data.reduce((sum, d) => sum + d.count, 0)

  return (
    <Card className="border border-border/60 shadow-sm">
      <CardHeader>
        <CardTitle>Activitate zilnică</CardTitle>

        <CardDescription>Numărul de lecții finalizate în ultimele 7 zile</CardDescription>

      </CardHeader>

      <CardContent>
        {total === 0 ? (
          <p className="py-8 text-center text-sm text-muted-foreground">
            Nicio lecție finalizată în ultimele 7 zile , finalizează una azi ca să-ți
            păstrezi seria.
          </p>

        ) : (
          <div
            className="flex h-[180px] items-end gap-2 sm:gap-3"
            role="img"
            aria-label={`Lecții finalizate în ultimele 7 zile: ${data
              .map((d) => `${d.label} ${d.count}`)
              .join(", ")}`}
          >
            {data.map((day, index) => {
              const isToday = index === data.length - 1
              const heightPercent = Math.max(3, Math.round((day.count / maxCount) * 100))
              return (
                <div
                  key={day.date}
                  className="flex h-full flex-1 flex-col items-center justify-end gap-1.5"
                  title={`${day.date}: ${day.count} ${day.count === 1 ? "lecție" : "lecții"}`}
                >
                  <span
                    className={cn(
                      "text-xs tabular-nums",
                      day.count > 0 ? "font-medium text-foreground" : "text-muted-foreground",
                    )}
                    aria-hidden
                  >
                    {day.count > 0 ? day.count : ""}
                  </span>

                  <div className="flex w-full flex-1 items-end">
                    <div
                      className={cn(
                        "w-full rounded-t",
                        isToday ? "bg-primary" : "bg-primary/40",
                        day.count === 0 && "bg-muted",
                      )}
                      style={{ height: `${heightPercent}%` }}
                    />
                  </div>

                  <span
                    className={cn(
                      "text-xs capitalize",
                      isToday ? "font-semibold text-foreground" : "text-muted-foreground",
                    )}
                  >
                    {day.label}
                  </span>

                </div>

              )
            })}
          </div>

        )}
      </CardContent>

    </Card>

  )
}
