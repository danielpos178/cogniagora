"use client"

import type React from "react"

import { useMemo, useState } from "react"
import { Button } from "@/components/ui/button"
import { Textarea } from "@/components/ui/textarea"
import { Label } from "@/components/ui/label"
import { Send, Loader2 } from "lucide-react"
import { useToast } from "@/components/ui/use-toast"
import { createClient } from "@/lib/supabase/client"

const COMMENT_MAX_LENGTH = 2000

interface CommentInputProps {
  postId: string
  parentId?: string | null
  currentUserId: string
  onCommentAdded?: () => void | Promise<void>
}

export function CommentInput({
  postId,
  parentId,
  currentUserId: _currentUserId,
  onCommentAdded,
}: CommentInputProps) {
  void _currentUserId
  const [content, setContent] = useState("")
  const [isSubmitting, setIsSubmitting] = useState(false)
  const { toast } = useToast()
  const supabase = useMemo(() => createClient(), [])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    const trimmed = content.trim()
    if (!trimmed || isSubmitting) return

    setIsSubmitting(true)

    try {
      const { error } = await supabase.rpc("add_comment", {
        p_post_id: postId,
        p_parent_id: parentId ?? null,
        p_content: trimmed,
      })

      if (error) throw error

      setContent("")
      toast({
        title: "Succes",
        description: "Comentariul a fost adăugat.",
      })
      await onCommentAdded?.()
    } catch (error: unknown) {
      toast({
        title: "Eroare",
        description:
          error instanceof Error ? error.message : "A apărut o eroare la adăugarea comentariului.",
        variant: "destructive",
      })
    } finally {
      setIsSubmitting(false)
    }
  }

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if ((e.metaKey || e.ctrlKey) && e.key === "Enter") {
      e.preventDefault()
      e.currentTarget.form?.requestSubmit()
    }
  }

  return (
    <form onSubmit={(e) => void handleSubmit(e)} className="space-y-1.5">
      <Label htmlFor={`comment-input-${postId}`} className="sr-only">
        Scrie un comentariu
      </Label>

      <div className="flex items-start gap-2">
        <Textarea
          id={`comment-input-${postId}`}
          value={content}
          onChange={(e) => setContent(e.target.value)}
          onKeyDown={handleKeyDown}
          placeholder="Scrie un comentariu..."
          rows={2}
          maxLength={COMMENT_MAX_LENGTH}
          disabled={isSubmitting}
          className="flex-1 resize-none"
        />
        <Button
          type="submit"
          size="icon"
          aria-label="Trimite comentariul"
          disabled={isSubmitting || !content.trim()}
        >
          {isSubmitting ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <Send className="h-4 w-4" />
          )}
        </Button>

      </div>

      <div className="flex items-center justify-between text-xs text-muted-foreground">
        <span className="hidden sm:inline">Ctrl/⌘ + Enter pentru a trimite</span>

        <span className="tabular-nums sm:ml-auto">
          {content.length}/{COMMENT_MAX_LENGTH}
        </span>

      </div>

    </form>

  )
}
