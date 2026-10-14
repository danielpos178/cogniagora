import { LayoutDashboard } from "lucide-react"
import { Badge } from "@/components/ui/badge"

const LEARNING_STYLE_LABELS: Record<string, string> = {
  visual: "Vizual",
  auditiv: "Auditiv",
  kinestezic: "Kinestezic",
  "citire/scriere": "Citire/Scriere",
}

interface DashboardHeaderProps {
  userName?: string
  learningStyle?: string | null
}

export function DashboardHeader({ userName, learningStyle }: DashboardHeaderProps) {
  const styleLabel = learningStyle ? LEARNING_STYLE_LABELS[learningStyle] : null

  return (
    <header className="mb-8">
      <div className="flex flex-wrap items-center gap-3 mb-2">
        <LayoutDashboard className="h-6 w-6 shrink-0 text-foreground/50" aria-hidden />
        <h1 className="text-3xl font-bold tracking-tight">
          Bine ai venit, <span className="text-primary">{userName || "Utilizator"}</span>!

        </h1>

        {styleLabel && (
          <Badge
            variant="outline"
            className="text-xs border-transparent bg-muted/60 text-muted-foreground"
          >
            Stil de învățare: {styleLabel}
          </Badge>

        )}
      </div>

      <p className="text-foreground/70">
        Evoluează în stilul tău de învățare. Iată progresul tău de astăzi.
      </p>

    </header>

  )
}
