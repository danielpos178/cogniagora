"use client"

import type React from "react"

import { useMemo, useRef, useState } from "react"
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Textarea } from "@/components/ui/textarea"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { Label } from "@/components/ui/label"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Send, Trash2, MessageCircle, PenSquare, Loader2, Pencil } from "lucide-react"
import { useToast } from "@/components/ui/use-toast"
import { createClient } from "@/lib/supabase/client"
import { useRouter } from "next/navigation"
import { formatDistanceToNow } from "date-fns"
import { ro } from "date-fns/locale"
import { LikeButton } from "@/components/groups/like-button"
import { CommentThread } from "@/components/groups/comment-thread"

const POST_MAX_LENGTH = 5000

interface GroupPost {
  id: string
  content: string
  created_at: string
  user_id: string
  likes: number

  comments: unknown
  user_liked?: boolean
  author: {
    id: string
    name: string
    avatar_url?: string | null
    learning_style?: string | null
  }
}

interface GroupPostsProps {
  posts: GroupPost[]
  groupId: string
  isMember: boolean
  currentUserId: string
  isGroupAdmin?: boolean
}

function commentCountOf(post: GroupPost): number {
  if (Array.isArray(post.comments)) return post.comments.length
  if (typeof post.comments === "number") return post.comments
  return 0
}

export function GroupPosts({
  posts = [],
  groupId,
  isMember,
  currentUserId,
  isGroupAdmin = false,
}: GroupPostsProps) {
  const [newPostContent, setNewPostContent] = useState("")
  const textareaRef = useRef<HTMLTextAreaElement>(null)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [expandedPostId, setExpandedPostId] = useState<string | null>(null)
  const [postToDelete, setPostToDelete] = useState<GroupPost | null>(null)
  const [isDeleting, setIsDeleting] = useState(false)
  const [editingPostId, setEditingPostId] = useState<string | null>(null)
  const [editContent, setEditContent] = useState("")
  const [isSavingEdit, setIsSavingEdit] = useState(false)

  const [commentCountOverrides, setCommentCountOverrides] = useState<Record<string, number>>({})
  const { toast } = useToast()
  const router = useRouter()
  const supabase = useMemo(() => createClient(), [])

  const handleSubmitPost = async (e: React.FormEvent) => {
    e.preventDefault()
    const content = newPostContent.trim()
    if (!content || isSubmitting) return

    setIsSubmitting(true)
    try {
      const { error } = await supabase.from("group_posts").insert({
        group_id: groupId,
        user_id: currentUserId,
        content,
      })

      if (error) throw error

      toast({
        title: "Succes",
        description: "Postarea a fost adăugată cu succes.",
      })

      setNewPostContent("")
      textareaRef.current?.focus()
      router.refresh()
    } catch (error: unknown) {
      toast({
        title: "Eroare",
        description:
          error instanceof Error ? error.message : "A apărut o eroare la adăugarea postării.",
        variant: "destructive",
      })
    } finally {
      setIsSubmitting(false)
    }
  }

  const handleDeletePost = async () => {
    if (!postToDelete || isDeleting) return
    const postId = postToDelete.id

    setIsDeleting(true)
    try {

      const { error } = await supabase.from("group_posts").delete().eq("id", postId)

      if (error) throw error

      toast({
        title: "Succes",
        description: "Postarea a fost ștearsă cu succes.",
      })

      setPostToDelete(null)
      if (expandedPostId === postId) setExpandedPostId(null)
      router.refresh()
    } catch (error: unknown) {
      toast({
        title: "Eroare",
        description:
          error instanceof Error ? error.message : "A apărut o eroare la ștergerea postării.",
        variant: "destructive",
      })
    } finally {
      setIsDeleting(false)
    }
  }

  const handleSaveEdit = async (postId: string) => {
    const content = editContent.trim()
    if (!content || isSavingEdit) return

    setIsSavingEdit(true)
    try {
      const { error } = await supabase
        .from("group_posts")
        .update({ content })
        .eq("id", postId)

      if (error) throw error

      toast({ title: "Succes", description: "Postarea a fost actualizată." })
      setEditingPostId(null)
      router.refresh()
    } catch (error: unknown) {
      toast({
        title: "Eroare",
        description:
          error instanceof Error ? error.message : "A apărut o eroare la actualizarea postării.",
        variant: "destructive",
      })
    } finally {
      setIsSavingEdit(false)
    }
  }

  const handleComposerKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if ((e.metaKey || e.ctrlKey) && e.key === "Enter") {
      e.preventDefault()
      e.currentTarget.form?.requestSubmit()
    }
  }

  return (
    <div className="space-y-6">
      {isMember && (
        <Card className="overflow-hidden border border-border shadow-sm">
          <CardHeader className="pb-3">
            <CardTitle className="text-lg font-semibold flex items-center gap-2">
              <PenSquare className="h-4 w-4" />
              Scrie o postare
            </CardTitle>

          </CardHeader>

          <form onSubmit={(e) => void handleSubmitPost(e)} className="px-6 pb-4">
            <Label htmlFor="group-post-content" className="sr-only">
              Conținutul postării
            </Label>

            <Textarea
              id="group-post-content"
              ref={textareaRef}
              placeholder="Ce ai vrea să împărtășești cu grupul?"
              value={newPostContent}
              onChange={(e) => setNewPostContent(e.target.value)}
              onKeyDown={handleComposerKeyDown}
              rows={3}
              maxLength={POST_MAX_LENGTH}
              disabled={isSubmitting}
              className="resize-none min-h-[100px]"
            />
            <div className="flex items-center justify-between gap-2 pt-3">
              <p className="text-xs text-muted-foreground">
                <span className="tabular-nums">
                  {newPostContent.length}/{POST_MAX_LENGTH}
                </span>

                <span className="hidden sm:inline"> · Ctrl/⌘ + Enter pentru a posta</span>

              </p>

              <Button
                type="submit"
                variant="default"
                size="sm"
                disabled={isSubmitting || !newPostContent.trim()}
              >
                {isSubmitting ? (
                  <>
                    <Loader2 className="mr-2 h-3 w-3 animate-spin" />
                    Se postează…
                  </>

                ) : (
                  <>
                    <Send className="mr-2 h-3 w-3" />
                    Postează
                  </>

                )}
              </Button>

            </div>

          </form>

        </Card>

      )}

      {posts.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-16 text-muted-foreground">
          <MessageCircle className="h-12 w-12 mb-4 opacity-50" />
          <h3 className="text-lg font-medium mb-2">Grupul este gol pentru moment</h3>

          {isMember ? (
            <>
              <p className="text-sm mb-6 max-w-sm text-center">
                Fiecare discuție mare începe cu o singură postare. Creează prima ta
                postare de mai sus.
              </p>

              <Button
                variant="outline"
                size="sm"
                onClick={() => textareaRef.current?.focus()}
              >
                Creează prima postare
              </Button>

            </>

          ) : (
            <p className="text-sm">Alătură-te grupului pentru a vedea postările.</p>

          )}
        </div>

      ) : (
        <div className="space-y-4">
          {posts.map((post) => {
            const isExpanded = expandedPostId === post.id
            const authorName = post.author?.name || "Utilizator"
            const canDelete = post.user_id === currentUserId || isGroupAdmin

            return (
              <Card
                key={post.id}
                className="overflow-hidden border border-border hover:border-accent/50 transition-all group"
              >
                <CardHeader className="pb-3">
                  <div className="flex justify-between items-start gap-2">
                    <div className="flex items-center gap-3 min-w-0">
                      <Avatar className="h-9 w-9 shrink-0">
                        {post.author?.avatar_url ? (
                          <AvatarImage src={post.author.avatar_url} alt={authorName} />
                        ) : null}
                        <AvatarFallback>{authorName.charAt(0) || "U"}</AvatarFallback>

                      </Avatar>

                      <div className="min-w-0">
                        <div className="font-medium text-sm truncate">{authorName}</div>

                        <div className="text-xs text-muted-foreground">
                          {formatDistanceToNow(new Date(post.created_at), {
                            addSuffix: true,
                            locale: ro,
                          })}
                        </div>

                      </div>

                    </div>

                    {post.author?.learning_style && (
                      <span className="text-xs px-2 py-1 rounded-full bg-muted text-muted-foreground shrink-0">
                        {post.author.learning_style}
                      </span>

                    )}
                  </div>

                </CardHeader>

                <CardContent className="pb-3">
                  {editingPostId === post.id ? (
                    <div className="space-y-2">
                      <Label htmlFor={`edit-post-${post.id}`} className="sr-only">
                        Editează postarea
                      </Label>

                      <Textarea
                        id={`edit-post-${post.id}`}
                        value={editContent}
                        onChange={(e) => setEditContent(e.target.value)}
                        rows={4}
                        maxLength={POST_MAX_LENGTH}
                        disabled={isSavingEdit}
                      />
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs text-muted-foreground tabular-nums">
                          {editContent.length}/{POST_MAX_LENGTH}
                        </span>

                        <div className="flex gap-2">
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => setEditingPostId(null)}
                            disabled={isSavingEdit}
                          >
                            Anulează
                          </Button>

                          <Button
                            size="sm"
                            onClick={() => void handleSaveEdit(post.id)}
                            disabled={isSavingEdit || !editContent.trim()}
                          >
                            {isSavingEdit ? "Se salvează…" : "Salvează"}
                          </Button>

                        </div>

                      </div>

                    </div>

                  ) : (
                    <p className="whitespace-pre-wrap break-words text-sm leading-relaxed">{post.content}</p>

                  )}
                </CardContent>

                <CardFooter className="border-t pt-3 pb-3">
                  {isMember ? (
                    <div className="flex items-center gap-4">
                      <LikeButton
                        postId={post.id}
                        isLiked={post.user_liked === true}
                        likes={post.likes || 0}
                      />
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => setExpandedPostId(isExpanded ? null : post.id)}
                        aria-expanded={isExpanded}
                        className="flex items-center gap-1.5"
                      >
                        <MessageCircle className="h-4 w-4" />
                        <span className="text-xs font-medium tabular-nums">
                          {commentCountOverrides[post.id] ?? commentCountOf(post)}
                        </span>

                        <span className="sr-only">comentarii</span>

                      </Button>

                    </div>

                  ) : (
                    <p className="text-xs text-muted-foreground">
                      Alătură-te grupului pentru a aprecia și comenta.
                    </p>

                  )}
                  {(canDelete || post.user_id === currentUserId) && (
                    <div className="ml-auto flex items-center gap-1">
                      {post.user_id === currentUserId && editingPostId !== post.id && (
                        <Button
                          variant="ghost"
                          size="icon"
                          aria-label="Editează postarea"
                          className="text-muted-foreground hover:text-foreground"
                          onClick={() => {
                            setEditingPostId(post.id)
                            setEditContent(post.content)
                          }}
                        >
                          <Pencil className="h-4 w-4" />
                        </Button>

                      )}
                      {canDelete && (
                        <Button
                          variant="ghost"
                          size="icon"
                          aria-label="Șterge postarea"
                          className="text-destructive hover:text-destructive"
                          onClick={() => setPostToDelete(post)}
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>

                      )}
                    </div>

                  )}
                </CardFooter>

                {isExpanded && isMember && (
                  <div className="border-t bg-muted/30 pt-3 pb-3 px-4">
                    <CommentThread
                      postId={post.id}
                      comments={Array.isArray(post.comments) ? (post.comments as never[]) : []}
                      currentUserId={currentUserId}
                      isGroupAdmin={isGroupAdmin}
                      initialCount={commentCountOf(post)}
                      onCountChange={(count) =>
                        setCommentCountOverrides((prev) =>
                          prev[post.id] === count ? prev : { ...prev, [post.id]: count },
                        )
                      }
                    />
                  </div>

                )}
              </Card>

            )
          })}
        </div>

      )}

      <Dialog
        open={postToDelete !== null}
        onOpenChange={(next) => {
          if (isDeleting) return
          if (!next) setPostToDelete(null)
        }}
      >
        <DialogContent className="max-w-md p-6">
          <DialogHeader>
            <DialogTitle>Șterge postarea</DialogTitle>

            <DialogDescription>
              Ești sigur că vrei să ștergi această postare? Acțiunea nu poate fi anulată,
              iar comentariile ei vor fi eliminate împreună cu postarea.
            </DialogDescription>

          </DialogHeader>

          <DialogFooter>
            <Button variant="outline" onClick={() => setPostToDelete(null)} disabled={isDeleting}>
              Anulează
            </Button>

            <Button variant="destructive" onClick={() => void handleDeletePost()} disabled={isDeleting}>
              {isDeleting ? "Se șterge…" : "Șterge postarea"}
            </Button>

          </DialogFooter>

        </DialogContent>

      </Dialog>

    </div>

  )
}
