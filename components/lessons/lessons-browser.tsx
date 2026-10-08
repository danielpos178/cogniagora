"use client"

import { useEffect, useMemo, useRef, useState } from "react"
import { LessonCard } from "@/components/lessons/lesson-card"
import { Input } from "@/components/ui/input"
import { Button } from "@/components/ui/button"
import { Progress } from "@/components/ui/progress"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { Search, SearchX, X } from "lucide-react"
import { cn } from "@/lib/utils"

interface BrowserLesson {
  id: string
  title: string
  description: string | null
  estimated_duration: number | null
  difficulty: string | null
  learning_style: string | null
  xp_reward: number | null
  isCompleted: boolean
}

interface LessonsBrowserProps {
  lessons: BrowserLesson[]
  userLearningStyle: string
}

type StyleFilter = "all" | "recommended" | "universal" | "visual" | "auditory" | "kinesthetic"
type DifficultyFilter = "all" | "beginner" | "intermediate" | "advanced"

const STYLE_FILTERS: Array<{ value: StyleFilter; label: string }> = [
  { value: "all", label: "Toate" },
  { value: "recommended", label: "Recomandate pentru tine" },
  { value: "universal", label: "Universale" },
  { value: "visual", label: "Vizual" },
  { value: "auditory", label: "Auditiv" },
  { value: "kinesthetic", label: "Kinestezic" },
]

function normalizeText(value: string): string {
  return value
    .toLowerCase()
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
}

function isUniversal(lesson: BrowserLesson): boolean {
  const style = lesson.learning_style
  return !style || style === "all" || style === "universal"
}

function matchesStyleFilter(lesson: BrowserLesson, filter: StyleFilter, userStyle: string): boolean {
  switch (filter) {
    case "all":
      return true
    case "recommended":
      return lesson.learning_style === userStyle
    case "universal":
      return isUniversal(lesson)
    default:
      return lesson.learning_style === filter
  }
}

function sortRank(lesson: BrowserLesson, userStyle: string): number {
  if (lesson.learning_style === userStyle) return 0
  if (isUniversal(lesson)) return 1
  return 2
}

export function LessonsBrowser({ lessons, userLearningStyle }: LessonsBrowserProps) {
  const [query, setQuery] = useState("")
  const [styleFilter, setStyleFilter] = useState<StyleFilter>("all")
  const [difficultyFilter, setDifficultyFilter] = useState<DifficultyFilter>("all")
  const [onlyUnfinished, setOnlyUnfinished] = useState(false)
  const searchRef = useRef<HTMLInputElement>(null)

  const clearSearch = () => {
    setQuery("")
    searchRef.current?.focus()
  }

  const resetFilters = () => {
    setQuery("")
    setStyleFilter("all")
    setDifficultyFilter("all")
    setOnlyUnfinished(false)
  }

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key !== "/") return
      const target = e.target as HTMLElement | null
      const tag = target?.tagName
      if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT" || target?.isContentEditable) {
        return
      }
      e.preventDefault()
      searchRef.current?.focus()
    }
    window.addEventListener("keydown", onKeyDown)
    return () => window.removeEventListener("keydown", onKeyDown)
  }, [])

  const searchLower = normalizeText(query.trim())

  const baseFiltered = useMemo(
    () =>
      lessons.filter((lesson) => {
        if (onlyUnfinished && lesson.isCompleted) return false
        if (difficultyFilter !== "all" && (lesson.difficulty ?? "beginner") !== difficultyFilter) {
          return false
        }
        if (!searchLower) return true
        return (
          normalizeText(lesson.title).includes(searchLower) ||
          normalizeText(lesson.description ?? "").includes(searchLower)
        )
      }),
    [lessons, onlyUnfinished, difficultyFilter, searchLower],
  )

  const visibleLessons = useMemo(() => {
    const filtered = baseFiltered.filter((lesson) =>
      matchesStyleFilter(lesson, styleFilter, userLearningStyle),
    )
    return [...filtered].sort(
      (a, b) => sortRank(a, userLearningStyle) - sortRank(b, userLearningStyle),
    )
  }, [baseFiltered, styleFilter, userLearningStyle])

  const styleCounts = useMemo(() => {
    const counts = new Map<StyleFilter, number>(STYLE_FILTERS.map((f) => [f.value, 0]))
    counts.set("all", baseFiltered.length)
    for (const lesson of baseFiltered) {
      if (lesson.learning_style === userLearningStyle) {
        counts.set("recommended", (counts.get("recommended") ?? 0) + 1)
      }
      if (isUniversal(lesson)) {
        counts.set("universal", (counts.get("universal") ?? 0) + 1)
      } else if (
        lesson.learning_style === "visual" ||
        lesson.learning_style === "auditory" ||
        lesson.learning_style === "kinesthetic"
      ) {
        const key = lesson.learning_style as StyleFilter
        counts.set(key, (counts.get(key) ?? 0) + 1)
      }
    }
    return counts
  }, [baseFiltered, userLearningStyle])

  const completedCount = lessons.filter((l) => l.isCompleted).length
  const overallProgress = lessons.length > 0 ? Math.round((completedCount / lessons.length) * 100) : 0
  const hasActiveFilters =
    query.trim() !== "" || styleFilter !== "all" || difficultyFilter !== "all" || onlyUnfinished

  if (lessons.length === 0) {
    return (
      <div className="rounded-xl border border-border/60 bg-card shadow-sm p-10 text-center">
        <p className="text-muted-foreground">Nu există lecții publicate încă. Revino mai târziu!</p>

      </div>

    )
  }

  return (
    <div>

      <div className="mb-6">
        <div className="flex items-center justify-between text-sm mb-1.5">
          <span className="text-muted-foreground">
            <span className="font-medium text-foreground tabular-nums">{completedCount}</span> din{" "}

            <span className="tabular-nums">{lessons.length}</span> lecții finalizate

          </span>

          <span className="font-medium tabular-nums">{overallProgress}%</span>

        </div>

        <Progress value={overallProgress} className="h-2" aria-label="Progres total lecții" />
      </div>

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center mb-4">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" aria-hidden />
          <Input
            ref={searchRef}
            placeholder="Caută lecții după titlu sau descriere…"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Escape") setQuery("")
            }}
            className="pl-9 pr-9"
            aria-label="Caută lecții"
          />
          {query ? (
            <button
              type="button"
              onClick={clearSearch}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground transition-colors hover:text-foreground"
              aria-label="Șterge căutarea"
            >
              <X className="h-4 w-4" />
            </button>

          ) : (
            <kbd
              aria-hidden
              className="pointer-events-none absolute right-3 top-1/2 hidden -translate-y-1/2 items-center rounded border border-border bg-muted px-1.5 text-[11px] font-medium text-muted-foreground sm:inline-flex"
            >
              /

            </kbd>

          )}
        </div>

        <Select
          value={difficultyFilter}
          onValueChange={(value) => setDifficultyFilter(value as DifficultyFilter)}
        >
          <SelectTrigger className="w-full sm:w-48 shrink-0" aria-label="Filtrează după dificultate">
            <SelectValue />
          </SelectTrigger>

          <SelectContent>
            <SelectItem value="all">Toate dificultățile</SelectItem>

            <SelectItem value="beginner">Începător</SelectItem>

            <SelectItem value="intermediate">Intermediar</SelectItem>

            <SelectItem value="advanced">Avansat</SelectItem>

          </SelectContent>

        </Select>

        <Button
          type="button"
          variant={onlyUnfinished ? "default" : "outline"}
          size="sm"
          className="shrink-0"
          aria-pressed={onlyUnfinished}
          onClick={() => setOnlyUnfinished((v) => !v)}
        >
          Doar nefinalizate
        </Button>

      </div>

      <div className="flex flex-wrap gap-2 mb-6" role="group" aria-label="Filtrează după stilul de învățare">
        {STYLE_FILTERS.filter((f) => f.value === "all" || (styleCounts.get(f.value) ?? 0) > 0).map(
          (filter) => {
            const isActive = styleFilter === filter.value
            const count = styleCounts.get(filter.value) ?? 0
            return (
              <Button
                key={filter.value}
                type="button"
                size="sm"
                variant={isActive ? "default" : "outline"}
                aria-pressed={isActive}
                onClick={() => setStyleFilter(filter.value)}
              >
                {filter.label}
                {count > 0 && (
                  <span
                    className={cn(
                      "ml-1.5 inline-flex h-5 min-w-5 items-center justify-center rounded-full px-1 text-[11px] font-semibold tabular-nums",
                      isActive ? "bg-primary-foreground/20" : "bg-accent/15 text-muted-foreground",
                    )}
                  >
                    {count}
                  </span>

                )}
              </Button>

            )
          },
        )}
      </div>

      {hasActiveFilters && visibleLessons.length > 0 && (
        <div aria-live="polite" className="mb-4 flex items-center justify-between gap-3">
          <p className="text-sm text-muted-foreground">
            {visibleLessons.length} {visibleLessons.length === 1 ? "lecție găsită" : "lecții găsite"}
            {query.trim() ? <> pentru „{query.trim()}”</> : null}

          </p>

          <Button type="button" variant="ghost" size="sm" onClick={resetFilters} className="shrink-0">
            <X className="mr-1.5 h-4 w-4" aria-hidden />
            Resetează filtrele
          </Button>

        </div>

      )}

      {visibleLessons.length === 0 ? (
        <div className="rounded-xl border border-dashed border-border/70 bg-muted/30 px-6 py-14 text-center">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-muted mb-4">
            <SearchX className="h-6 w-6 text-muted-foreground" aria-hidden />
          </div>

          <p className="font-medium mb-1">
            {query.trim() ? `Niciun rezultat pentru „${query.trim()}”` : "Nicio lecție nu corespunde filtrelor"}
          </p>

          <p className="text-sm text-muted-foreground mb-5">
            Încearcă alt termen sau resetează filtrele pentru a vedea toate lecțiile.
          </p>

          <Button type="button" variant="outline" size="sm" onClick={resetFilters}>
            Resetează filtrele
          </Button>

        </div>

      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-6">
          {visibleLessons.map((lesson, index) => (
            <LessonCard key={lesson.id} lesson={lesson} isCompleted={lesson.isCompleted} index={index} />
          ))}
        </div>

      )}
    </div>

  )
}
