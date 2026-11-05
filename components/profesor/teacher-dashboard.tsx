"use client"

import type React from "react"
import { useCallback, useMemo, useRef, useState } from "react"
import { createClient } from "@/lib/supabase/client"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Switch } from "@/components/ui/switch"
import { Label } from "@/components/ui/label"
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog"
import {
  AlertCircle,
  BookOpen,
  CheckCircle,
  Clock,
  Edit,
  FileText,
  Loader2,
  RefreshCw,
  Save,
  Search,
  Trash2,
  X,
  Zap,
} from "lucide-react"
import { useToast } from "@/components/ui/use-toast"
import { MarkdownEditor } from "@/components/profesor/markdown-editor"
import type { Tables } from "@/types/supabase"

type TeacherLesson = Tables<"lessons">["Row"]

interface TeacherDashboardProps {
  initialLessons: TeacherLesson[]
  userId: string
  isAdmin: boolean
  loadError: string | null

  title?: string
}

type StatusFilter = "all" | "published" | "draft"

const ALL_STYLES = "all"

const DEFAULT_FORM = {
  title: "",
  description: "",
  content: "",
  content_path: "",
  xp_reward: "10",
  difficulty: "beginner",
  estimated_duration: "15",
  learning_style: ALL_STYLES,
  tags: "",
  is_published: false,
}

function getDifficultyDisplayName(difficulty: string | null): string {
  switch (difficulty) {
    case "beginner":
      return "Începător"
    case "intermediate":
      return "Intermediar"
    case "advanced":
      return "Avansat"
    default:
      return "Necunoscut"
  }
}

function getStyleDisplayName(style: string | null): string {
  switch (style) {
    case "visual":
      return "Vizual"
    case "auditory":
      return "Auditiv"
    case "kinesthetic":
      return "Kinestezic"
    default:
      return "Universal"
  }
}

function getDifficultyColor(difficulty: string | null): string {
  switch (difficulty) {
    case "beginner":
      return "bg-royal-gold-100 text-royal-gold-800 border-royal-gold-200 dark:bg-royal-gold-900 dark:text-royal-gold-100 dark:border-royal-gold-700"
    case "intermediate":
      return "bg-lemon-chiffon-100 text-lemon-chiffon-800 border-lemon-chiffon-200 dark:bg-lemon-chiffon-900 dark:text-lemon-chiffon-100 dark:border-lemon-chiffon-700"
    case "advanced":
      return "bg-tomato-100 text-tomato-800 border-tomato-200 dark:bg-tomato-900 dark:text-tomato-100 dark:border-tomato-700"
    default:
      return "bg-muted text-muted-foreground border-border"
  }
}

function getStyleColor(style: string | null): string {
  switch (style) {
    case "visual":
      return "bg-regal-navy-100 text-regal-navy-800 border-regal-navy-200 dark:bg-regal-navy-900 dark:text-regal-navy-100 dark:border-regal-navy-700"
    case "auditory":
      return "bg-royal-gold-100 text-royal-gold-800 border-royal-gold-200 dark:bg-royal-gold-900 dark:text-royal-gold-100 dark:border-royal-gold-700"
    case "kinesthetic":
      return "bg-sandy-brown-100 text-sandy-brown-800 border-sandy-brown-200 dark:bg-sandy-brown-900 dark:text-sandy-brown-100 dark:border-sandy-brown-700"
    default:
      return "bg-lemon-chiffon-100 text-lemon-chiffon-800 border-lemon-chiffon-200 dark:bg-lemon-chiffon-900 dark:text-lemon-chiffon-100 dark:border-lemon-chiffon-700"
  }
}

function parseBoundedInt(value: string, fallback: number, min: number, max: number): number {
  const parsed = Number.parseInt(value, 10)
  if (Number.isNaN(parsed)) return fallback
  return Math.min(max, Math.max(min, parsed))
}

export default function TeacherDashboard({
  initialLessons,
  userId,
  isAdmin,
  loadError: initialLoadError,
  title = "Panoul Profesorului",
}: TeacherDashboardProps) {
  const [lessons, setLessons] = useState<TeacherLesson[]>(initialLessons)
  const [loadError, setLoadError] = useState<string | null>(initialLoadError)
  const [isRefreshing, setIsRefreshing] = useState(false)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [deletingId, setDeletingId] = useState<string | null>(null)
  const [editingLesson, setEditingLesson] = useState<TeacherLesson | null>(null)
  const [formData, setFormData] = useState(DEFAULT_FORM)
  const [searchQuery, setSearchQuery] = useState("")
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("all")

  const { toast } = useToast()
  const supabase = useMemo(() => createClient(), [])
  const formRef = useRef<HTMLDivElement>(null)
  const titleInputRef = useRef<HTMLInputElement>(null)

  const refreshLessons = useCallback(async () => {
    setIsRefreshing(true)
    try {
      let query = supabase
        .from("lessons")
        .select(
          "id, title, description, content, content_path, difficulty, learning_style, xp_reward, estimated_duration, tags, is_published, created_by, created_at, updated_at",
        )
        .order("created_at", { ascending: false })
      if (!isAdmin) {
        query = query.eq("created_by", userId)
      }

      const { data, error } = await query
      if (error) throw error

      setLessons(data ?? [])
      setLoadError(null)
    } catch (error) {
      console.error("Error fetching lessons:", error)
      const message = error instanceof Error ? error.message : "Nu s-au putut încărca lecțiile"
      setLoadError(message)
      toast({ title: "Eroare", description: message, variant: "destructive" })
    } finally {
      setIsRefreshing(false)
    }
  }, [supabase, userId, isAdmin, toast])

  const scrollToForm = useCallback((focusTitle = false) => {
    formRef.current?.scrollIntoView({ behavior: "smooth", block: "start" })
    if (focusTitle) {
      requestAnimationFrame(() => titleInputRef.current?.focus())
    }
  }, [])

  const resetForm = useCallback(() => {
    setEditingLesson(null)
    setFormData(DEFAULT_FORM)
  }, [])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setIsSubmitting(true)

    const tagsArray = formData.tags
      .split(",")
      .map((tag) => tag.trim())
      .filter((tag) => tag.length > 0)

    const lessonData = {
      title: formData.title.trim(),
      description: formData.description.trim() || null,
      content: formData.content || null,
      content_path: formData.content_path.trim() || null,
      xp_reward: parseBoundedInt(formData.xp_reward, 10, 0, 1000),
      difficulty: formData.difficulty,
      learning_style: formData.learning_style === ALL_STYLES ? null : formData.learning_style,
      estimated_duration: parseBoundedInt(formData.estimated_duration, 15, 1, 600),
      tags: tagsArray,
      is_published: formData.is_published,
    }

    try {
      if (editingLesson) {
        const { data, error } = await supabase
          .from("lessons")
          .update(lessonData)
          .eq("id", editingLesson.id)
          .select()
          .single()

        if (error) throw error

        if (data) {
          const updated = data
          setLessons((prev) => prev.map((lesson) => (lesson.id === updated.id ? updated : lesson)))
        } else {
          await refreshLessons()
        }

        toast({ title: "Succes", description: "Lecția a fost actualizată cu succes" })
      } else {
        const { data, error } = await supabase
          .from("lessons")
          .insert([{ ...lessonData, created_by: userId }])
          .select()
          .single()

        if (error) throw error

        if (data) {
          const created = data
          setLessons((prev) => [created, ...prev])
        } else {
          await refreshLessons()
        }

        toast({ title: "Succes", description: "Lecția a fost creată cu succes" })
      }

      resetForm()
    } catch (error) {
      console.error("Error saving lesson:", error)
      toast({
        title: "Eroare",
        description: error instanceof Error ? error.message : "Nu s-a putut salva lecția",
        variant: "destructive",
      })
    } finally {
      setIsSubmitting(false)
    }
  }

  const handleEdit = (lesson: TeacherLesson) => {
    setEditingLesson(lesson)
    setFormData({
      title: lesson.title,
      description: lesson.description || "",
      content: lesson.content || "",
      content_path: lesson.content_path || "",
      xp_reward: String(lesson.xp_reward),
      difficulty: lesson.difficulty || "beginner",
      estimated_duration: String(lesson.estimated_duration),
      learning_style: lesson.learning_style || ALL_STYLES,
      tags: lesson.tags.join(", "),
      is_published: lesson.is_published,
    })
    scrollToForm(true)
  }

  const handleDelete = async (lessonId: string) => {
    setDeletingId(lessonId)
    try {
      const { error } = await supabase.from("lessons").delete().eq("id", lessonId)
      if (error) throw error

      setLessons((prev) => prev.filter((lesson) => lesson.id !== lessonId))
      if (editingLesson?.id === lessonId) {
        resetForm()
      }
      toast({ title: "Succes", description: "Lecția a fost ștearsă cu succes" })
    } catch (error) {
      console.error("Error deleting lesson:", error)
      toast({
        title: "Eroare",
        description: error instanceof Error ? error.message : "Nu s-a putut șterge lecția",
        variant: "destructive",
      })
    } finally {
      setDeletingId(null)
    }
  }

  const stats = useMemo(() => {
    const published = lessons.filter((lesson) => lesson.is_published)
    return {
      total: lessons.length,
      published: published.length,
      drafts: lessons.length - published.length,
      totalXp: published.reduce((sum, lesson) => sum + (lesson.xp_reward || 0), 0),
    }
  }, [lessons])

  const filteredLessons = useMemo(() => {
    const query = searchQuery.trim().toLowerCase()
    return lessons.filter((lesson) => {
      if (statusFilter === "published" && !lesson.is_published) return false
      if (statusFilter === "draft" && lesson.is_published) return false
      if (!query) return true

      const haystack = [lesson.title, lesson.description ?? "", ...lesson.tags]
        .join(" ")
        .toLowerCase()
      return haystack.includes(query)
    })
  }, [lessons, searchQuery, statusFilter])

  const hasActiveFilters = searchQuery.trim() !== "" || statusFilter !== "all"

  return (
    <>
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold">{title}</h1>

          <p className="text-muted-foreground">
            {isAdmin ? "Gestionează toate lecțiile" : "Gestionează lecțiile tale proprii"}
          </p>

        </div>

        <div className="flex items-center gap-2">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => void refreshLessons()}
            disabled={isRefreshing}
            className="flex items-center gap-2"
          >
            <RefreshCw className={`h-4 w-4 ${isRefreshing ? "animate-spin" : ""}`} />
            Reîmprospătează
          </Button>

        </div>

      </div>

      {loadError && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-destructive/40 bg-destructive/10 p-4">
          <div className="flex items-start gap-2 text-sm">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-destructive" />
            <div>
              <p className="font-medium">Nu s-au putut încărca lecțiile</p>

              <p className="text-muted-foreground">{loadError}</p>

            </div>

          </div>

          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => void refreshLessons()}
            disabled={isRefreshing}
            className="flex items-center gap-2"
          >
            {isRefreshing && <Loader2 className="h-4 w-4 animate-spin" />}
            Încearcă din nou
          </Button>

        </div>

      )}

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <Card>
          <CardContent className="flex items-center gap-3 p-4">
            <BookOpen className="h-8 w-8 text-muted-foreground" />
            <div>
              <p className="text-2xl font-bold">{stats.total}</p>

              <p className="text-xs text-muted-foreground">Total lecții</p>

            </div>

          </CardContent>

        </Card>

        <Card>
          <CardContent className="flex items-center gap-3 p-4">
            <CheckCircle className="h-8 w-8 text-green-600" />
            <div>
              <p className="text-2xl font-bold">{stats.published}</p>

              <p className="text-xs text-muted-foreground">Publicate</p>

            </div>

          </CardContent>

        </Card>

        <Card>
          <CardContent className="flex items-center gap-3 p-4">
            <FileText className="h-8 w-8 text-muted-foreground" />
            <div>
              <p className="text-2xl font-bold">{stats.drafts}</p>

              <p className="text-xs text-muted-foreground">Drafturi</p>

            </div>

          </CardContent>

        </Card>

        <Card>
          <CardContent className="flex items-center gap-3 p-4">
            <Zap className="h-8 w-8 text-royal-gold-600" />
            <div>
              <p className="text-2xl font-bold">{stats.totalXp}</p>

              <p className="text-xs text-muted-foreground">XP în lecții publicate</p>

            </div>

          </CardContent>

        </Card>

      </div>

      <Card ref={formRef} className="scroll-mt-24">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <FileText className="h-5 w-5" />
            {editingLesson ? "Editează Lecția" : "Adaugă Lecție Nouă"}
          </CardTitle>

          <CardDescription>
            {editingLesson
              ? "Modifică detaliile lecției existente"
              : "Completează toate câmpurile pentru a crea o lecție nouă"}
          </CardDescription>

        </CardHeader>

        <CardContent>

          <form onSubmit={(e) => void handleSubmit(e)} className="space-y-6">

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="title">Titlu *</Label>

                <Input
                  id="title"
                  ref={titleInputRef}
                  placeholder="Titlul lecției..."
                  value={formData.title}
                  onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                  required
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="content_path">Calea către conținut</Label>

                <Input
                  id="content_path"
                  placeholder="ex: numele-primei-lectii"
                  value={formData.content_path}
                  onChange={(e) => setFormData({ ...formData, content_path: e.target.value })}
                />
                <p className="text-xs text-muted-foreground">
                  Opțional — doar dacă lecția e găzduită într-un fișier. De obicei, îl lași gol și scrii conținutul mai jos.
                </p>

              </div>

            </div>

            <div className="space-y-2">
              <Label htmlFor="description">Descriere</Label>

              <Textarea
                id="description"
                placeholder="Descrierea lecției..."
                rows={3}
                value={formData.description}
                onChange={(e) => setFormData({ ...formData, description: e.target.value })}
              />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
              <div className="space-y-2">
                <Label htmlFor="difficulty">Dificultate</Label>

                <Select
                  value={formData.difficulty}
                  onValueChange={(value) => setFormData({ ...formData, difficulty: value })}
                >
                  <SelectTrigger id="difficulty">
                    <SelectValue />
                  </SelectTrigger>

                  <SelectContent>
                    <SelectItem value="beginner">Începător</SelectItem>

                    <SelectItem value="intermediate">Intermediar</SelectItem>

                    <SelectItem value="advanced">Avansat</SelectItem>

                  </SelectContent>

                </Select>

              </div>

              <div className="space-y-2">
                <Label htmlFor="learning_style">Stil de învățare</Label>

                <Select
                  value={formData.learning_style}
                  onValueChange={(value) => setFormData({ ...formData, learning_style: value })}
                >
                  <SelectTrigger id="learning_style">
                    <SelectValue />
                  </SelectTrigger>

                  <SelectContent>
                    <SelectItem value={ALL_STYLES}>Universal (toate stilurile)</SelectItem>

                    <SelectItem value="visual">Vizual</SelectItem>

                    <SelectItem value="auditory">Auditiv</SelectItem>

                    <SelectItem value="kinesthetic">Kinestezic</SelectItem>

                  </SelectContent>

                </Select>

              </div>

              <div className="space-y-2">
                <Label htmlFor="xp_reward">Recompensă XP</Label>

                <Input
                  id="xp_reward"
                  type="number"
                  min="0"
                  max="1000"
                  value={formData.xp_reward}
                  onChange={(e) => setFormData({ ...formData, xp_reward: e.target.value })}
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="estimated_duration">Durată (minute)</Label>

                <Input
                  id="estimated_duration"
                  type="number"
                  min="1"
                  max="600"
                  value={formData.estimated_duration}
                  onChange={(e) => setFormData({ ...formData, estimated_duration: e.target.value })}
                />
              </div>

            </div>

            <div className="space-y-2">
              <Label htmlFor="tags">Tag-uri (separate prin virgulă)</Label>

              <Input
                id="tags"
                placeholder="concentrare, memorie, tehnici de studiu"
                value={formData.tags}
                onChange={(e) => setFormData({ ...formData, tags: e.target.value })}
              />
              <p className="text-xs text-muted-foreground">
                Introduceți tag-urile separate prin virgulă. Exemplu: concentrare, memorie, tehnici de studiu
              </p>

            </div>

            <div className="space-y-2">
              <Label htmlFor="content">Conținutul lecției</Label>

              <MarkdownEditor
                id="content"
                placeholder="Scrie conținutul lecției aici, ca într-un document. Folosește butoanele de mai sus pentru formatare — nu ai nevoie de Markdown!"
                value={formData.content}
                onChange={(content) => setFormData((prev) => ({ ...prev, content }))}
                disabled={isSubmitting}
              />
              <p className="text-xs text-muted-foreground">
                Selectează textul și apasă un buton pentru bold, titluri, liste, linkuri, aliniere etc.
                Verifică rezultatul cu „Previzualizare”. Dacă ai specificat o cale către conținut, aceasta va avea
                prioritate.
              </p>

            </div>

            <div className="flex items-center space-x-2">
              <Switch
                id="is_published"
                checked={formData.is_published}
                onCheckedChange={(checked) => setFormData({ ...formData, is_published: checked })}
              />
              <Label htmlFor="is_published">Publică lecția</Label>

            </div>

            <div className="flex gap-4">
              <Button type="submit" disabled={isSubmitting} className="flex items-center gap-2">
                {isSubmitting ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    {editingLesson ? "Se actualizează..." : "Se salvează..."}
                  </>

                ) : (
                  <>
                    <Save className="h-4 w-4" />
                    {editingLesson ? "Actualizează Lecția" : "Creează Lecția"}
                  </>

                )}
              </Button>

              {editingLesson && (
                <Button
                  type="button"
                  variant="outline"
                  onClick={resetForm}
                  className="flex items-center gap-2 bg-transparent"
                >
                  <X className="h-4 w-4" />
                  Anulează
                </Button>

              )}
            </div>

          </form>

        </CardContent>

      </Card>

      <Card>
        <CardHeader>
          <CardTitle>{isAdmin ? "Toate Lecțiile" : "Lecțiile Mele"}</CardTitle>

          <CardDescription>
            Vizualizează și gestionează lecțiile ({filteredLessons.length} din {lessons.length} lecții)
          </CardDescription>

          <div className="flex flex-col gap-3 pt-2 sm:flex-row sm:items-center">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                type="search"
                aria-label="Caută lecții"
                placeholder="Caută după titlu, descriere sau tag-uri..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-9"
              />
            </div>

            <Select
              value={statusFilter}
              onValueChange={(value) => setStatusFilter(value as StatusFilter)}
            >
              <SelectTrigger aria-label="Filtrează după stare" className="w-full sm:w-44">
                <SelectValue />
              </SelectTrigger>

              <SelectContent>
                <SelectItem value="all">Toate stările</SelectItem>

                <SelectItem value="published">Publicate</SelectItem>

                <SelectItem value="draft">Drafturi</SelectItem>

              </SelectContent>

            </Select>

          </div>

        </CardHeader>

        <CardContent>
          {filteredLessons.length > 0 ? (
            <div className="space-y-4">
              {filteredLessons.map((lesson) => (
                <div
                  key={lesson.id}
                  className="flex items-start justify-between gap-4 p-4 border rounded-lg hover:bg-muted/50 transition-colors"
                >
                  <div className="flex-1 space-y-2 min-w-0">
                    <div className="flex flex-wrap items-center gap-3">
                      <h4 className="font-semibold">{lesson.title}</h4>

                      <div className="flex flex-wrap gap-2">
                        <Badge variant="outline" className={getDifficultyColor(lesson.difficulty)}>
                          {getDifficultyDisplayName(lesson.difficulty)}
                        </Badge>

                        <Badge variant="outline" className={getStyleColor(lesson.learning_style)}>
                          {getStyleDisplayName(lesson.learning_style)}
                        </Badge>

                        <Badge variant={lesson.is_published ? "default" : "secondary"}>
                          {lesson.is_published ? "Publicată" : "Draft"}
                        </Badge>

                      </div>

                    </div>

                    {lesson.description && <p className="text-sm text-muted-foreground">{lesson.description}</p>}

                    <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted-foreground">
                      <span className="flex items-center gap-1">
                        <Zap className="h-3 w-3" /> {lesson.xp_reward} XP
                      </span>

                      <span className="flex items-center gap-1">
                        <Clock className="h-3 w-3" /> {lesson.estimated_duration} min
                      </span>

                      {lesson.content_path && <span>Cale: {lesson.content_path}</span>}

                    </div>

                    {lesson.tags.length > 0 && (
                      <div className="flex flex-wrap gap-1">
                        {lesson.tags.map((tag) => (
                          <Badge key={tag} variant="secondary" className="text-[11px]">
                            #{tag}
                          </Badge>

                        ))}
                      </div>

                    )}

                    <p className="text-xs text-muted-foreground">
                      Creată: {new Date(lesson.created_at).toLocaleDateString("ro-RO")}
                      {lesson.updated_at !== lesson.created_at && (
                        <span> • Actualizată: {new Date(lesson.updated_at).toLocaleDateString("ro-RO")}</span>

                      )}
                    </p>

                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      aria-label={`Editează lecția „${lesson.title}"`}
                      title="Editează"
                      onClick={() => handleEdit(lesson)}
                    >
                      <Edit className="h-4 w-4" />
                    </Button>

                    <AlertDialog>
                      <AlertDialogTrigger asChild>
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          aria-label={`Șterge lecția „${lesson.title}"`}
                          title="Șterge"
                          className="text-destructive hover:text-destructive/80 bg-transparent"
                          disabled={deletingId === lesson.id}
                        >
                          {deletingId === lesson.id ? (
                            <Loader2 className="h-4 w-4 animate-spin" />
                          ) : (
                            <Trash2 className="h-4 w-4" />
                          )}
                        </Button>

                      </AlertDialogTrigger>

                      <AlertDialogContent>
                        <AlertDialogHeader>
                          <AlertDialogTitle>Ștergi această lecție?</AlertDialogTitle>

                          <AlertDialogDescription>
                            Lecția „{lesson.title}” va fi ștearsă definitiv. Această acțiune nu poate fi anulată.
                          </AlertDialogDescription>

                        </AlertDialogHeader>

                        <AlertDialogFooter>
                          <AlertDialogCancel>Anulează</AlertDialogCancel>

                          <AlertDialogAction
                            className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                            onClick={() => void handleDelete(lesson.id)}
                          >
                            Șterge lecția
                          </AlertDialogAction>

                        </AlertDialogFooter>

                      </AlertDialogContent>

                    </AlertDialog>

                  </div>

                </div>

              ))}
            </div>

          ) : lessons.length > 0 ? (
            <div className="text-center py-12 text-muted-foreground">
              <Search className="h-12 w-12 mx-auto mb-4 opacity-50" />
              <p className="text-lg font-medium mb-2">Nicio lecție nu corespunde filtrului</p>

              <p className="text-sm mb-4">Încearcă un alt termen de căutare sau schimbă filtrul de stare.</p>

              {hasActiveFilters && (
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => {
                    setSearchQuery("")
                    setStatusFilter("all")
                  }}
                >
                  Resetează filtrele
                </Button>

              )}
            </div>

          ) : (
            <div className="text-center py-12 text-muted-foreground">
              <FileText className="h-12 w-12 mx-auto mb-4 opacity-50" />
              <p className="text-lg font-medium mb-2">Nu ai creat nicio lecție încă</p>

              <p className="text-sm mb-4">Creează prima lecție folosind formularul de mai sus.</p>

              <Button type="button" onClick={() => scrollToForm(true)}>
                Creează prima lecție
              </Button>

            </div>

          )}
        </CardContent>

      </Card>

    </>

  )
}
