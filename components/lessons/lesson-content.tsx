"use client"

import { useCallback, useEffect, useRef, useState, useMemo } from "react"
import { Loader2, RefreshCw } from "lucide-react"
import ReactMarkdown from "react-markdown"
import remarkGfm from "remark-gfm"
import rehypeRaw from "rehype-raw"
import { rehypeSafeRaw } from "@/lib/rehype-safe-raw"
import { markdownTableComponents } from "@/lib/markdown-table-components"
import { createClient } from "@/lib/supabase/client"
import { Button } from "@/components/ui/button"

interface LessonContentProps {
  contentPath: string | null
  learningStyle: string
  lessonId: string
}

const LESSON_CONTENT_STRINGS = {
  loading: "Se încarcă conținutul lecției...",
  errorTitle: "Eroare la încărcare",
  errorMessage: "Nu s-a putut încărca conținutul lecției. Vă rugăm să încercați din nou mai târziu.",
  fallback: `
# Lecție

Conținutul acestei lecții nu este disponibil momentan. Vă rugăm să contactați administratorul pentru mai multe informații.

## Ce puteți face:

1. Verificați conexiunea la internet
2. Reîncărcați pagina
3. Contactați suportul tehnic

---

*Cod eroare: CONTENT_NOT_FOUND*
`,
  errorContent: (message: string) => `
# Eroare la încărcarea conținutului

Ne pare rău, dar conținutul acestei lecții nu poate fi încărcat momentan.

## Pași pentru rezolvare:

1. **Reîncărcați pagina** - Apăsați F5 sau butonul de refresh
2. **Verificați conexiunea** - Asigurați-vă că aveți conexiune la internet
3. **Încercați mai târziu** - Serverul poate fi temporar indisponibil

Dacă problema persistă, vă rugăm să contactați suportul tehnic.

---

*Eroare tehnică: ${message}*
`,
  retry: "Reîncarcă",
} as const

const RETRY_ATTEMPTS = 3
const RETRY_BASE_DELAY_MS = 1000

async function withRetry<T>(
  fn: () => Promise<T>,
  { attempts = RETRY_ATTEMPTS, baseDelayMs = RETRY_BASE_DELAY_MS }: { attempts?: number; baseDelayMs?: number } = {},
): Promise<T> {
  let lastError: unknown
  for (let attempt = 0; attempt < attempts; attempt++) {
    try {
      return await fn()
    } catch (err) {
      lastError = err
      if (attempt < attempts - 1) {
        await new Promise((resolve) => setTimeout(resolve, baseDelayMs * 2 ** attempt))
      }
    }
  }
  throw lastError
}

async function fetchDbContent(
  supabase: ReturnType<typeof createClient>,
  lessonId: string,
): Promise<{ content: string; title: string }> {
  const { data, error } = await supabase
    .from("lessons")
    .select("content, title")
    .eq("id", lessonId)
    .single()
  if (error) throw error
  return {
    content: typeof data?.content === "string" ? data.content : "",
    title: typeof data?.title === "string" ? data.title : "",
  }
}

async function fetchApiContent(contentPath: string, learningStyle: string): Promise<{
  content: string
  title: string
}> {
  const response = await fetch(`/api/lessons/${contentPath}?style=${learningStyle}`)
  if (!response.ok) {
    throw new Error(`API error: ${response.status} ${response.statusText}`)
  }
  const data: unknown = await response.json()
  const record =
    data && typeof data === "object" ? (data as Record<string, unknown>) : {}
  return {
    content: typeof record.content === "string" ? record.content : "",
    title: typeof record.title === "string" ? record.title : "",
  }
}

export function LessonContent({ contentPath, learningStyle, lessonId }: LessonContentProps) {
  const supabase = useMemo(() => createClient(), [])
  const [content, setContent] = useState<string>("")
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const contentRef = useRef(content)
  useEffect(() => {
    contentRef.current = content
  }, [content])

  const fetchContentRef = useRef<(() => Promise<void>) | null>(null)

  useEffect(() => {
    if (!lessonId) return

    let cancelled = false

    async function fetchContent() {

      if (!contentRef.current) {
        setLoading(true)
        setError(null)
      }

      try {

        const [dbResult, apiResult] = await Promise.allSettled([
          withRetry(() => fetchDbContent(supabase, lessonId)),
          contentPath
            ? withRetry(() => fetchApiContent(contentPath, learningStyle))
            : Promise.reject(new Error("Lesson has no content path")),
        ])

        if (cancelled) return

        const dbOk = dbResult.status === "fulfilled"
        const apiOk = apiResult.status === "fulfilled"

        let resolved: { content: string; title: string } | null = null

        if (dbOk) {
          const { content: dbContent, title } = dbResult.value
          if (dbContent && dbContent.trim() !== "") {
            resolved = { content: dbContent, title }
          }
        }

        if (!resolved && apiOk) {
          const { content: apiContent, title } = apiResult.value
          if (apiContent && apiContent.trim() !== "") {
            resolved = { content: apiContent, title }
          }
        }

        if (cancelled) return

        if (resolved) {
          setContent(resolved.content)
        } else if (!dbOk && !apiOk) {

          throw new Error("Both database and API failed to return content")
        } else {

          setContent(LESSON_CONTENT_STRINGS.fallback)
        }
      } catch (err) {
        if (cancelled) return
        console.error("Error loading lesson content:", err)
        setError(LESSON_CONTENT_STRINGS.errorMessage)
        setContent(LESSON_CONTENT_STRINGS.errorContent(err instanceof Error ? err.message : "Eroare necunoscută"))
      } finally {
        if (!cancelled) {
          setLoading(false)
        }
      }
    }

    fetchContentRef.current = fetchContent
    void fetchContent()

    return () => {
      cancelled = true
    }
  }, [contentPath, learningStyle, lessonId, supabase])

  const handleRetry = useCallback(() => {
    setError(null)
    setLoading(true)
    void fetchContentRef.current?.()
  }, [])

  if (loading) {
    return (
      <div className="flex flex-col justify-center items-center py-12 space-y-4">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
        <p className="text-sm text-muted-foreground">{LESSON_CONTENT_STRINGS.loading}</p>

      </div>

    )
  }

  if (error) {
    return (
      <div className="text-center py-8">
        <div className="bg-destructive/10 border border-destructive/20 rounded-lg p-6">
          <p className="text-destructive font-medium mb-2">{LESSON_CONTENT_STRINGS.errorTitle}</p>

          <p className="text-destructive text-sm">{error}</p>

          <Button onClick={handleRetry} variant="outline" size="sm">
            <RefreshCw className="w-4 h-4 mr-2" />
            {LESSON_CONTENT_STRINGS.retry}
          </Button>

        </div>

      </div>

    )
  }

  return (
    <div className="prose prose-lg dark:prose-invert max-w-none">
      <ReactMarkdown
        remarkPlugins={[remarkGfm]}
        rehypePlugins={[rehypeRaw, rehypeSafeRaw]}
        components={{
          ...markdownTableComponents,

          h1: ({ children }) => (
            <h1 className="text-3xl font-bold text-foreground mb-6 border-b border-border pb-2">{children}</h1>

          ),
          h2: ({ children }) => <h2 className="text-2xl font-semibold text-foreground mt-8 mb-4">{children}</h2>,

          h3: ({ children }) => <h3 className="text-xl font-medium text-foreground mt-6 mb-3">{children}</h3>,

          p: ({ children }) => <p className="text-foreground leading-relaxed mb-4">{children}</p>,

          ul: ({ children }) => <ul className="list-disc list-inside space-y-2 mb-4 text-foreground">{children}</ul>,

          ol: ({ children }) => <ol className="list-decimal list-inside space-y-2 mb-4 text-foreground">{children}</ol>,

          blockquote: ({ children }) => (
            <blockquote className="border-l-4 border-primary pl-4 italic text-muted-foreground bg-muted/50 py-2 my-4 rounded-r">
              {children}
            </blockquote>

          ),
          code: ({ children, className }) => {
            const isInline = !className
            if (isInline) {
              return (
                <code className="bg-muted px-1.5 py-0.5 rounded text-sm font-mono text-foreground">{children}</code>

              )
            }
            return (
              <code className={`${className} block bg-muted p-4 rounded-lg overflow-x-auto text-sm font-mono`}>
                {children}
              </code>

            )
          },
        }}
      >
        {content}
      </ReactMarkdown>

    </div>

  )
}
