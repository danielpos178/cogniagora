"use client"

import { useMemo, useState } from "react"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Textarea } from "@/components/ui/textarea"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Edit, Loader2, Trash2 } from "lucide-react"
import { useToast } from "@/components/ui/use-toast"
import { createClient } from "@/lib/supabase/client"
import { formatDistanceToNow } from "date-fns"
import { ro } from "date-fns/locale"

const COMMENT_MAX_LENGTH = 2000

interface CommentAuthor {
  name?: string
  avatar_url?: string | null
}

interface CommentData {
  id: string
  content: string
  user_id: string
  created_at: string
  author?: CommentAuthor | null
}

interface CommentItemProps {
  comment: CommentData
  currentUserId: string
  isGroupAdmin: boolean
  onDelete?: (commentId: string) => void
  onEdit?: (commentId: string, newContent: string) => void
  onReply?: (commentId: string) => void
  depth?: number
}

export function CommentItem({
  comment,
  currentUserId,
  isGroupAdmin,
  onDelete,
  onEdit,
  onReply,
  depth = 0,
}: CommentItemProps) {
  const [isEditing, setIsEditing] = useState(false)
  const [editContent, setEditContent] = useState(comment.content)
  const [isSaving, setIsSaving] = useState(false)
  const [isDeleting, setIsDeleting] = useState(false)
  const [confirmingDelete, setConfirmingDelete] = useState(false)
  const { toast } = useToast()
  const supabase = useMemo(() => createClient(), [])

  const isAuthor = comment.user_id === currentUserId

  const canEdit = isAuthor
  const canDelete = isAuthor || isGroupAdmin

  const handleSaveEdit = async () => {
    const content = editContent.trim()
    if (!content || isSaving) return

    setIsSaving(true)
    try {
      const { error } = await supabase.rpc("update_comment", {
        p_comment_id: comment.id,
        p_content: content,
      })

      if (error) throw error

      setIsEditing(false)
      onEdit?.(comment.id, content)
      toast({
        title: "Succes",
        description: "Comentariul a fost actualizat.",
      })
    } catch (error: unknown) {
      toast({
        title: "Eroare",
        description:
          error instanceof Error ? error.message : "A apărut o eroare la actualizare.",
        variant: "destructive",
      })
    } finally {
      setIsSaving(false)
    }
  }

  const handleDelete = async () => {
    if (isDeleting) return
    setIsDeleting(true)
    try {
      const { error } = await supabase.rpc("delete_comment", {
        p_comment_id: comment.id,
      })

      if (error) throw error

      toast({
        title: "Succes",
        description: "Comentariul a fost șters.",
      })
      setConfirmingDelete(false)
      onDelete?.(comment.id)
    } catch (error: unknown) {
      toast({
        title: "Eroare",
        description:
          error instanceof Error ? error.message : "A apărut o eroare la ștergere.",
        variant: "destructive",
      })
    } finally {
      setIsDeleting(false)
    }
  }

  const authorName = comment.author?.name || "Utilizator"

  const indentStyle = depth > 0 ? { marginLeft: Math.min(depth, 6) * 16 } : undefined

  return (
    <div className="flex gap-3" style={indentStyle}>
      <Avatar className="h-8 w-8 shrink-0">
        {comment.author?.avatar_url ? (
          <AvatarImage src={comment.author.avatar_url} alt={authorName} />
        ) : null}
        <AvatarFallback>{authorName.charAt(0) || "U"}</AvatarFallback>

      </Avatar>

      <div className="flex flex-col min-w-0 flex-1">
        <div className="flex items-start gap-2">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-sm font-medium">{authorName}</span>

              {isAuthor && (
                <Badge variant="secondary" className="text-xs">Tu</Badge>

              )}
              {isGroupAdmin && !isAuthor && (
                <Badge variant="outline" className="text-xs">Admin</Badge>

              )}
            </div>

            <div className="text-xs text-muted-foreground">
              {formatDistanceToNow(new Date(comment.created_at), {
                addSuffix: true,
                locale: ro,
              })}
            </div>

          </div>

          {canDelete && (
            <Button
              variant="ghost"
              size="icon"
              className="ml-auto shrink-0"
              aria-label="Șterge comentariul"
              onClick={() => setConfirmingDelete(true)}
              disabled={isDeleting}
            >
              <Trash2 className="h-3.5 w-3.5" />
            </Button>

          )}
        </div>

        {isEditing ? (
          <div className="mt-2">
            <Textarea
              value={editContent}
              onChange={(e) => setEditContent(e.target.value)}
              rows={3}
              maxLength={COMMENT_MAX_LENGTH}
              className="resize-none"
              aria-label="Editează comentariul"
            />
            <div className="flex items-center justify-between gap-2 mt-1">
              <span className="text-xs text-muted-foreground tabular-nums">
                {editContent.length}/{COMMENT_MAX_LENGTH}
              </span>

              <div className="flex gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => {
                    setIsEditing(false)
                    setEditContent(comment.content)
                  }}
                  disabled={isSaving}
                >
                  Anulează
                </Button>

                <Button
                  variant="default"
                  size="sm"
                  onClick={() => void handleSaveEdit()}
                  disabled={!editContent.trim() || isSaving}
                >
                  {isSaving ? (
                    <>
                      <Loader2 className="mr-1 h-3 w-3 animate-spin" />
                      Se salvează…
                    </>

                  ) : (
                    "Salvează"
                  )}
                </Button>

              </div>

            </div>

          </div>

        ) : (
          <>
            <p className="mt-1 text-sm whitespace-pre-wrap break-words">{comment.content}</p>

            {(canEdit || onReply) && (
              <div className="flex items-center gap-1">
                {canEdit && (
                  <Button
                    variant="ghost"
                    size="sm"
                    className="-ml-2 px-2 text-muted-foreground"
                    onClick={() => {
                      setEditContent(comment.content)
                      setIsEditing(true)
                    }}
                  >
                    <Edit className="h-3 w-3 mr-1" />
                    Editează
                  </Button>

                )}
                {onReply && (
                  <Button
                    variant="ghost"
                    size="sm"
                    className="px-2 text-muted-foreground"
                    onClick={() => onReply(comment.id)}
                    aria-label="Răspunde la comentariu"
                  >
                    Răspunde
                  </Button>

                )}
              </div>

            )}
          </>

        )}
      </div>

      <Dialog
        open={confirmingDelete}
        onOpenChange={(next) => {
          if (isDeleting) return
          setConfirmingDelete(next)
        }}
      >
        <DialogContent className="max-w-sm p-6">
          <DialogHeader>
            <DialogTitle>Șterge comentariul</DialogTitle>

            <DialogDescription>
              Ești sigur că vrei să ștergi acest comentariu? Acțiunea nu poate fi anulată.
              {isGroupAdmin && !isAuthor ? " Ca administrator poți elimina comentariile altor membri." : ""}
            </DialogDescription>

          </DialogHeader>

          <DialogFooter>
            <Button variant="outline" onClick={() => setConfirmingDelete(false)} disabled={isDeleting}>
              Anulează
            </Button>

            <Button variant="destructive" onClick={() => void handleDelete()} disabled={isDeleting}>
              {isDeleting ? "Se șterge…" : "Șterge"}
            </Button>

          </DialogFooter>

        </DialogContent>

      </Dialog>

    </div>

  )
}
