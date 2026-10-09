"use client"

import { useState, useMemo } from "react"
import { Button } from "@/components/ui/button"
import { CheckCircle, Loader2 } from "lucide-react"
import { createClient } from "@/lib/supabase/client"
import { useToast } from "@/components/ui/use-toast"
import { motion } from "framer-motion"
import { useRouter } from "next/navigation"

interface MarkLessonCompleteProps {
  lessonId: string
  isCompleted: boolean
  onComplete?: () => void
}

export function MarkLessonComplete({ lessonId, isCompleted, onComplete }: MarkLessonCompleteProps) {
  const [loading, setLoading] = useState(false)
  const [completed, setCompleted] = useState(isCompleted)
  const supabase = useMemo(() => createClient(), [])
  const { toast } = useToast()
  const router = useRouter()

  const handleMarkComplete = async () => {
    if (completed) return

    setLoading(true)
    try {
      const { data, error } = await supabase.rpc("complete_lesson", {
        p_lesson_id: lessonId,
      })

      if (error) {
        console.error("Error completing lesson:", error)
        toast({
          title: "Eroare",
          description: "Nu am putut marca lecția ca finalizată.",
          variant: "destructive",
        })
        return
      }

      setCompleted(true)

      const rpcData = (data ?? {}) as { already_completed?: boolean; xp_awarded?: number }
      toast({
        title: rpcData.already_completed ? "Lecția era deja finalizată" : "Felicitări!",
        description: rpcData.already_completed
          ? "Progresul tău a fost păstrat."
          : `Ai câștigat ${rpcData.xp_awarded} XP!`,
      })

      if (onComplete) {
        onComplete()
      }

      router.refresh()
    } catch (error) {
      console.error("Error completing lesson:", error)
      toast({
        title: "Eroare",
        description: "A apărut o eroare neașteptată.",
        variant: "destructive",
      })
    } finally {
      setLoading(false)
    }
  }

  if (completed) {
    return (
      <motion.div
        initial={{ scale: 0.8, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        transition={{
          type: "spring",
          stiffness: 260,
          damping: 20,
        }}
        className="flex items-center gap-2 text-royal-gold-800 dark:text-royal-gold-300 text-sm font-medium bg-royal-gold-50 dark:bg-royal-gold-950 px-4 py-2 rounded-lg border border-royal-gold-200 dark:border-royal-gold-800"
      >
        <CheckCircle className="h-4 w-4" />
        Lecție finalizată
      </motion.div>

    )
  }

  return (
    <Button
      onClick={() => void handleMarkComplete()}
      disabled={loading}
      size="sm"
      className="bg-primary hover:bg-primary/90 text-primary-foreground"
    >
      {loading ? (
        <>
          <Loader2 className="h-4 w-4 mr-2 animate-spin" />
          Se salvează...
        </>

      ) : (
        <>
          <CheckCircle className="h-4 w-4 mr-2" />
          Marchează ca finalizat
        </>

      )}
    </Button>

  )
}
