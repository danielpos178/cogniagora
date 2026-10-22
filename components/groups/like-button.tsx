"use client"

import { useEffect, useMemo, useState } from "react"
import { Button } from "@/components/ui/button"
import { ThumbsUp } from "lucide-react"
import { useToast } from "@/components/ui/use-toast"
import { createClient } from "@/lib/supabase/client"

interface LikeButtonProps {
  postId: string
  isLiked: boolean
  likes: number
}

export function LikeButton({ postId, isLiked, likes }: LikeButtonProps) {
  const [localLiked, setLocalLiked] = useState(isLiked)
  const [localLikes, setLocalLikes] = useState(likes)
  const [isMutating, setIsMutating] = useState(false)
  const { toast } = useToast()
  const supabase = useMemo(() => createClient(), [])

  useEffect(() => {
    setLocalLiked(isLiked)
    setLocalLikes(likes)
  }, [isLiked, likes, postId])

  const handleToggleLike = async () => {
    if (isMutating) return

    setIsMutating(true)
    const prevLiked = localLiked
    const prevLikes = localLikes

    setLocalLiked(!prevLiked)
    setLocalLikes(Math.max(0, prevLiked ? prevLikes - 1 : prevLikes + 1))

    try {
      const { data, error } = await supabase.rpc("toggle_post_like", {
        p_post_id: postId,
      })

      if (error) throw error

      const result = data as { liked?: boolean; likes?: number } | null
      if (result && typeof result.liked === "boolean") {
        setLocalLiked(result.liked)
      }
      if (result && typeof result.likes === "number") {
        setLocalLikes(Math.max(0, result.likes))
      }
    } catch (error: unknown) {

      setLocalLiked(prevLiked)
      setLocalLikes(prevLikes)
      toast({
        title: "Eroare",
        description:
          error instanceof Error ? error.message : "A apărut o eroare la like.",
        variant: "destructive",
      })
    } finally {
      setIsMutating(false)
    }
  }

  return (
    <Button
      variant="ghost"
      size="sm"
      onClick={() => void handleToggleLike()}
      disabled={isMutating}
      aria-pressed={localLiked}
      aria-label={localLiked ? "Anulează aprecierea" : "Apreciază postarea"}
      className="flex items-center gap-1.5"
    >
      <ThumbsUp
        className={`h-4 w-4 ${localLiked ? "text-tomato-600 fill-current" : "text-muted-foreground"}`}
        fill={localLiked ? "currentColor" : "none"}
      />
      <span className="text-xs font-medium tabular-nums">{localLikes}</span>

    </Button>

  )
}
