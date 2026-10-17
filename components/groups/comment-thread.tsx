"use client"

import { useCallback, useEffect, useMemo, useRef, useState } from "react"
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible"
import { MessageSquare, ChevronDown, ChevronUp } from "lucide-react"
import { CommentItem } from "@/components/groups/comment-item"
import { CommentInput } from "@/components/groups/comment-input"
import { Button } from "@/components/ui/button"
import { useToast } from "@/components/ui/use-toast"
import { createClient } from "@/lib/supabase/client"

interface CommentData {
  id: string
  post_id?: string
  parent_id: string | null
  user_id: string
  content: string
  created_at: string
  updated_at?: string
  author?: {
    id?: string
    name?: string
    avatar_url?: string | null
  } | null
  children?: CommentData[]
}

interface CommentThreadProps {
  postId: string
  comments: CommentData[]
  currentUserId: string
  isGroupAdmin: boolean

  initialCount?: number

  onCountChange?: (count: number) => void
}

function buildTree(comments: CommentData[]): CommentData[] {
  const byId = new Map<string, CommentData>()
  for (const c of comments) byId.set(c.id, { ...c, children: [] })

  const roots: CommentData[] = []
  for (const c of comments) {
    const item = byId.get(c.id)!
    if (c.parent_id && byId.has(c.parent_id)) {
      byId.get(c.parent_id)!.children!.push(item)
    } else if (!c.parent_id) {
      roots.push(item)
    }

  }
  return roots
}

function subtreeIds(comments: CommentData[], rootId: string): Set<string> {
  const ids = new Set<string>([rootId])
  let grew = true
  while (grew) {
    grew = false
    for (const c of comments) {
      if (c.parent_id && ids.has(c.parent_id) && !ids.has(c.id)) {
        ids.add(c.id)
        grew = true
      }
    }
  }
  return ids
}

function CommentNode({
  comment,
  depth,
  postId,
  currentUserId,
  isGroupAdmin,
  onDelete,
  onEdit,
  onReply,
  replyToId,
  onCancelReply,
  onReplyAdded,
}: {
  comment: CommentData
  depth: number
  postId: string
  currentUserId: string
  isGroupAdmin: boolean
  onDelete: (id: string) => void
  onEdit: (id: string, content: string) => void
  onReply: (id: string) => void
  replyToId: string | null
  onCancelReply: () => void
  onReplyAdded: () => void | Promise<void>
}) {
  const isReplying = replyToId === comment.id
  return (
    <div className="space-y-2">
      <CommentItem
        comment={comment}
        currentUserId={currentUserId}
        isGroupAdmin={isGroupAdmin}
        depth={depth}
        onDelete={onDelete}
        onEdit={onEdit}
        onReply={onReply}
      />
      {isReplying && (
        <div
          className="space-y-1"
          style={depth > 0 ? { marginLeft: Math.min(depth, 6) * 16 } : undefined}
        >
          <CommentInput
            postId={postId}
            parentId={comment.id}
            currentUserId={currentUserId}
            onCommentAdded={onReplyAdded}
          />
          <Button
            type="button"
            variant="ghost"
            size="sm"
            className="text-muted-foreground"
            onClick={onCancelReply}
          >
            Anulează răspunsul
          </Button>

        </div>

      )}
      {comment.children?.map((child) => (
        <CommentNode
          key={child.id}
          comment={child}
          depth={depth + 1}
          postId={postId}
          currentUserId={currentUserId}
          isGroupAdmin={isGroupAdmin}
          onDelete={onDelete}
          onEdit={onEdit}
          onReply={onReply}
          replyToId={replyToId}
          onCancelReply={onCancelReply}
          onReplyAdded={onReplyAdded}
        />
      ))}
    </div>

  )
}

export function CommentThread({
  postId,
  comments,
  currentUserId,
  isGroupAdmin,
  initialCount,
  onCountChange,
}: CommentThreadProps) {

  const [expanded, setExpanded] = useState(true)
  const [isLoading, setIsLoading] = useState(false)
  const [commentsState, setCommentsState] = useState<CommentData[]>(comments)
  const [replyToId, setReplyToId] = useState<string | null>(null)
  const { toast } = useToast()
  const supabase = useMemo(() => createClient(), [])

  useEffect(() => {
    if (comments.length > 0) {
      setCommentsState(comments)
    }
  }, [postId, comments])

  const commentTree = useMemo(() => buildTree(commentsState), [commentsState])
  const commentCount = commentsState.length

  const handleRefresh = useCallback(async () => {
    setIsLoading(true)
    try {
      const { data, error } = await supabase.rpc("get_post_comments", {
        p_post_id: postId,
      })

      if (error) throw error

      const commentsData = ((data as { comments?: CommentData[] } | null)?.comments ??
        [])
      setCommentsState(commentsData)
    } catch (error: unknown) {
      toast({
        title: "Eroare",
        description:
          error instanceof Error ? error.message : "A apărut o eroare la încărcarea comentariilor.",
        variant: "destructive",
      })
    } finally {
      setIsLoading(false)
    }
  }, [postId, supabase, toast])

  const handleCommentAdded = useCallback(async () => {
    setReplyToId(null)
    await handleRefresh()
  }, [handleRefresh])

  const initialCountRef = useRef(initialCount)
  useEffect(() => {
    if (comments.length === 0 && (initialCountRef.current ?? 0) > 0) {
      void handleRefresh()
    }

    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [handleRefresh])

  useEffect(() => {
    onCountChange?.(commentsState.length)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [commentsState.length])

  const handleDelete = useCallback(
    (commentId: string) => {
      setCommentsState((prev) => {
        const ids = subtreeIds(prev, commentId)
        return prev.filter((c) => !ids.has(c.id))
      })
    },
    [],
  )

  const handleEdit = useCallback((commentId: string, newContent: string) => {
    setCommentsState((prev) =>
      prev.map((c) => (c.id === commentId ? { ...c, content: newContent } : c)),
    )
  }, [])

  return (
    <div className="space-y-2">
      <Collapsible open={expanded} onOpenChange={setExpanded}>
        <CollapsibleTrigger asChild>
          <Button
            variant="outline"
            size="sm"
            className="w-full flex items-center justify-between gap-2"
            disabled={isLoading}
            aria-expanded={expanded}
          >
            <div className="flex items-center gap-1.5">
              <MessageSquare className="h-4 w-4" />
              <span>{commentCount === 0 ? "Comentarii" : `Comentarii (${commentCount})`}</span>

            </div>

            {expanded ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
          </Button>

        </CollapsibleTrigger>

        <CollapsibleContent className="space-y-3 mt-2">
          {isLoading && (
            <div className="flex items-center gap-2 text-sm text-muted-foreground" aria-live="polite">
              Se încarcă comentarii…
            </div>

          )}
          {commentTree.length === 0 && !isLoading && (
            <div className="text-center py-4 text-sm text-muted-foreground">
              Nu există comentarii încă. Fii primul care comentezi!
            </div>

          )}
          {commentTree.map((comment) => (
            <CommentNode
              key={comment.id}
              comment={comment}
              depth={0}
              postId={postId}
              currentUserId={currentUserId}
              isGroupAdmin={isGroupAdmin}
              onDelete={handleDelete}
              onEdit={handleEdit}
              onReply={setReplyToId}
              replyToId={replyToId}
              onCancelReply={() => setReplyToId(null)}
              onReplyAdded={handleCommentAdded}
            />
          ))}

          <CommentInput
            postId={postId}
            currentUserId={currentUserId}
            onCommentAdded={handleCommentAdded}
          />
        </CollapsibleContent>

      </Collapsible>

    </div>

  )
}
