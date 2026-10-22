"use client"

import { useState } from "react"
import { Button } from "@/components/ui/button"
import { useRouter } from "next/navigation"
import { useToast } from "@/components/ui/use-toast"
import { AlertCircle, Loader2 } from "lucide-react"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"

interface JoinPublicGroupButtonProps {
  groupId: string

  onJoined?: (groupId: string) => void
}

export default function JoinPublicGroupButton({
  groupId,
  onJoined,
}: JoinPublicGroupButtonProps) {
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const router = useRouter()
  const { toast } = useToast()

  const handleJoinGroup = async () => {
    if (isLoading) return
    setIsLoading(true)
    setError(null)

    try {
      const response = await fetch("/api/groups/join-public", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ groupId }),
      })

      const data = (await response.json().catch(() => ({}))) as {
        success?: boolean
        alreadyMember?: boolean
        groupId?: string
        error?: string
      }

      if (!response.ok || !data.success) {
        throw new Error(data.error || "Nu s-a putut alătura grupului.")
      }

      toast({
        title: "Succes!",
        description: data.alreadyMember
          ? "Ești deja membru al acestui grup."
          : "Te-ai alăturat grupului cu succes.",
      })

      onJoined?.(data.groupId ?? groupId)

      router.refresh()
    } catch (error: unknown) {
      const message =
        error instanceof Error ? error.message : "A apărut o eroare la alăturarea în grup."
      setError(message)
      toast({ title: "Eroare", description: message, variant: "destructive" })
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <div className="space-y-2">
      {error && (
        <Alert variant="destructive" role="alert">
          <AlertCircle className="h-4 w-4" />
          <AlertTitle>Eroare</AlertTitle>

          <AlertDescription>{error}</AlertDescription>

        </Alert>

      )}

      <Button onClick={() => void handleJoinGroup()} className="w-full" size="sm" disabled={isLoading}>
        {isLoading ? (
          <>
            <Loader2 className="mr-2 h-4 w-4 animate-spin" />
            Se procesează…
          </>

        ) : (
          "Alătură-te grupului"
        )}
      </Button>

    </div>

  )
}
