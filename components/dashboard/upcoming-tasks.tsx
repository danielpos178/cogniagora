"use client"

import { useMemo, useState } from "react"
import Link from "next/link"
import { format, formatDistanceToNow } from "date-fns"
import { ro } from "date-fns/locale"
import { CalendarClock, Check, Loader2 } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { toast } from "@/components/ui/use-toast"
import { createClient } from "@/lib/supabase/client"

interface Task {
  id: string
  title: string
  due_date: string | null
  status: string
  task_priority: string
}

interface UpcomingTasksProps {
  tasks: Task[] | null
}

const PRIORITY_STYLES: Record<string, { label: string; className: string }> = {
  high: {
    label: "Ridicată",
    className: "bg-destructive/10 text-destructive border-destructive/20",
  },
  medium: {
    label: "Medie",
    className: "bg-royal-gold-500/15 text-royal-gold-700 dark:text-royal-gold-300 border-royal-gold-500/30",
  },
  low: {
    label: "Scăzută",
    className: "bg-muted text-muted-foreground border-border",
  },
}

function priorityStyle(priority: string) {
  return PRIORITY_STYLES[priority?.toLowerCase()] ?? { label: "Normală", className: PRIORITY_STYLES.low.className }
}

export function UpcomingTasks({ tasks: propTasks }: UpcomingTasksProps) {

  const [tasks, setTasks] = useState<Task[]>(propTasks ?? [])
  const [completingIds, setCompletingIds] = useState<Set<string>>(new Set())
  const supabase = useMemo(() => createClient(), [])

  const startOfToday = useMemo(() => {
    const d = new Date()
    d.setHours(0, 0, 0, 0)
    return d.getTime()
  }, [])

  const handleMarkComplete = async (taskId: string) => {
    if (completingIds.has(taskId)) return

    setCompletingIds((prev) => new Set([...prev, taskId]))

    const snapshot = tasks
    setTasks((prev) => prev.filter((task) => task.id !== taskId))

    try {
      const { data, error } = await supabase.rpc("set_task_status", {
        p_task_id: taskId,
        p_status: "done",
      })

      if (error) throw error

      const awarded =
        (data as { xp_awarded?: number } | null)?.xp_awarded ?? 0

      toast({
        title: "Task finalizat",
        description: awarded > 0 ? `Ai primit +${awarded} XP!` : "Task marcat ca finalizat.",
      })
    } catch (error: unknown) {

      setTasks(snapshot)
      console.error("Error marking task as complete:", error)
      toast({
        title: "Eroare",
        description:
          error instanceof Error && error.message
            ? "Nu s-a putut marca task-ul ca finalizat."
            : "A apărut o eroare la finalizarea task-ului.",
        variant: "destructive",
      })
    } finally {
      setCompletingIds((prev) => {
        const next = new Set(prev)
        next.delete(taskId)
        return next
      })
    }
  }

  return (
    <Card className="border border-border/60 shadow-sm overflow-hidden">
      <CardHeader className="pb-3">
        <CardTitle className="flex items-center gap-2">
          <CalendarClock className="h-5 w-5" aria-hidden />
          Taskuri apropiate
        </CardTitle>

      </CardHeader>

      <CardContent className="p-0">
        <div>
          {tasks.length > 0 ? (
            tasks.map((task) => {
              const dueDate = task.due_date ? new Date(task.due_date) : null
              const isOverdue = dueDate !== null && dueDate.getTime() < startOfToday
              const style = priorityStyle(task.task_priority)
              const isCompleting = completingIds.has(task.id)

              return (
                <div
                  key={task.id}
                  className="flex items-center justify-between gap-3 border-b border-border p-4 last:border-0 transition-colors hover:bg-muted/50"
                >
                  <div className="flex-1 min-w-0">
                    <h4 className="font-medium truncate">{task.title}</h4>

                    {dueDate ? (
                      <p
                        className={`text-sm ${isOverdue ? "text-destructive font-medium" : "text-muted-foreground"}`}
                      >
                        {isOverdue ? "Depășit · " : ""}
                        {format(dueDate, "d MMM yyyy", { locale: ro })}
                        {" · "}
                        {formatDistanceToNow(dueDate, { addSuffix: true, locale: ro })}
                      </p>

                    ) : (
                      <p className="text-sm text-muted-foreground">Fără dată</p>

                    )}
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <Badge variant="outline" className={style.className}>
                      {style.label}
                    </Badge>

                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-8 w-8 text-muted-foreground hover:text-primary"
                      onClick={() => void handleMarkComplete(task.id)}
                      disabled={isCompleting}
                      aria-label={`Marchează task-ul „${task.title}” ca finalizat`}
                    >
                      {isCompleting ? (
                        <Loader2 className="h-4 w-4 animate-spin" aria-hidden />
                      ) : (
                        <Check className="h-5 w-5" aria-hidden />
                      )}
                    </Button>

                  </div>

                </div>

              )
            })
          ) : (
            <div className="p-6 text-center">
              <p className="text-muted-foreground">Nu ai taskuri apropiate</p>

              <p className="text-sm text-muted-foreground mt-1">
                Adaugă taskuri cu termene limită din pagina{" "}
                <Link href="/todo" className="underline underline-offset-2 hover:text-foreground">
                  Todo
                </Link>

                .
              </p>

            </div>

          )}
        </div>

      </CardContent>

    </Card>

  )
}
