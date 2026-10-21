"use client"

import { DialogFooter , Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import type React from "react"
import { useId, useState } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { useToast } from "@/components/ui/use-toast"
import { useRouter } from "next/navigation"
import { UserPlus, Globe, Loader2, AlertCircle } from "lucide-react"
import Link from "next/link"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"

function normalizeInviteCode(raw: string): string {
  return raw.trim().toUpperCase().replace(/[\s-]/g, "")
}

export function JoinGroupButton() {
  const [open, setOpen] = useState(false)
  const [inviteCode, setInviteCode] = useState("")
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const { toast } = useToast()
  const router = useRouter()
  const uid = useId().replace(/:/g, "")

  const handleJoinGroup = async (e: React.FormEvent) => {
    e.preventDefault()
    if (isLoading) return
    setError(null)

    const code = normalizeInviteCode(inviteCode)
    if (!code) {
      setError("Codul de invitație este obligatoriu.")
      return
    }

    setIsLoading(true)

    try {
      const response = await fetch("/api/groups/join", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ inviteCode: code }),
      })

      const data = (await response.json().catch(() => ({}))) as {
        success?: boolean
        groupId?: string
        alreadyMember?: boolean
        error?: string
      }

      if (!response.ok || !data.success) {
        throw new Error(
          data.error || `Nu s-a putut alătura grupului (eroare ${response.status}).`,
        )
      }

      toast({
        title: "Succes!",
        description: data.alreadyMember
          ? "Ești deja membru al acestui grup."
          : "Te-ai alăturat grupului cu succes.",
      })

      setOpen(false)
      setInviteCode("")
      if (data.groupId) {
        router.push(`/grupuri/${data.groupId}`)
      } else {
        router.refresh()
      }
    } catch (error: unknown) {
      const message =
        error instanceof Error ? error.message : "A apărut o eroare la alăturarea în grup."
      console.error("Error joining group:", error)
      setError(message)
    } finally {
      setIsLoading(false)
    }
  }

  const closeDialog = (next: boolean) => {
    if (isLoading) return
    setOpen(next)
    if (!next) {
      setError(null)
      setInviteCode("")
    }
  }

  return (
    <>
      <Button onClick={() => setOpen(true)} size="sm" variant="outline">
        <UserPlus className="mr-2 h-4 w-4" />
        Alătură-te cu cod
      </Button>

      <Dialog open={open} onOpenChange={closeDialog}>
        <DialogContent className="max-w-md p-6">
          <form onSubmit={(e) => void handleJoinGroup(e)}>
            <DialogHeader>
              <DialogTitle>Alătură-te cu cod</DialogTitle>

              <DialogDescription>Introdu codul de invitație pentru a te alătura unui grup existent.</DialogDescription>

            </DialogHeader>

            {error && (
              <Alert variant="destructive" className="my-4" role="alert">
                <AlertCircle className="h-4 w-4" />
                <AlertTitle>Eroare</AlertTitle>

                <AlertDescription>{error}</AlertDescription>

              </Alert>

            )}

            <div className="space-y-4 py-2">
              <div className="space-y-2">
                <Label htmlFor={`${uid}-invite-code`}>Cod de invitație</Label>

                <div className="relative">
                  <UserPlus className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                  <Input
                    id={`${uid}-invite-code`}
                    placeholder="EXEMPLU: A1B2C3D4"
                    className="pl-10 uppercase"
                    value={inviteCode}
                    onChange={(e) => setInviteCode(e.target.value)}
                    autoComplete="off"
                    autoCapitalize="characters"
                    spellCheck={false}
                    disabled={isLoading}
                  />
                </div>

              </div>

              <div className="text-center pt-2">
                <div className="text-sm text-muted-foreground mb-2">sau</div>

                <Button type="button" variant="outline" className="w-full" asChild>
                  <Link href="/grupuri?tab=publice&publicFilter=discover">
                    <Globe className="mr-2 h-4 w-4" />
                    Descoperă grupuri publice
                  </Link>

                </Button>

              </div>

            </div>

            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => closeDialog(false)}
                disabled={isLoading}
              >
                Anulează
              </Button>

              <Button
                type="submit"
                className="bg-accent hover:bg-accent/90 text-accent-foreground transition-all"
                disabled={isLoading || !inviteCode.trim()}
              >
                {isLoading ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Se procesează…
                  </>

                ) : (
                  "Alătură-te"
                )}
              </Button>

            </DialogFooter>

          </form>

        </DialogContent>

      </Dialog>

    </>

  )
}
