"use client"

import type React from "react"

import { useId, useState } from "react"
import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Switch } from "@/components/ui/switch"
import { useToast } from "@/components/ui/use-toast"
import { parseTopicsInput } from "@/lib/group-topics"
import { useRouter } from "next/navigation"
import { Loader2, Plus } from "lucide-react"

const NAME_MAX = 120
const DESCRIPTION_MAX = 1000

export function CreateGroupButton() {
  const [open, setOpen] = useState(false)
  const [name, setName] = useState("")
  const [description, setDescription] = useState("")
  const [topics, setTopics] = useState("")
  const [isPrivate, setIsPrivate] = useState(true)
  const [isLoading, setIsLoading] = useState(false)
  const { toast } = useToast()
  const router = useRouter()

  const uid = useId().replace(/:/g, "")

  const resetForm = () => {
    setName("")
    setDescription("")
    setTopics("")
    setIsPrivate(true)
  }

  const handleCreateGroup = async (e: React.FormEvent) => {
    e.preventDefault()
    if (isLoading) return

    const trimmedName = name.trim()
    if (!trimmedName) {
      toast({
        title: "Eroare",
        description: "Numele grupului este obligatoriu.",
        variant: "destructive",
      })
      return
    }

    setIsLoading(true)

    try {

      const response = await fetch("/api/groups", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: trimmedName,
          description: description.trim() || null,
          isPrivate,
          topics: parseTopicsInput(topics),
        }),
      })

      const data = (await response.json().catch(() => ({}))) as {
        group?: { id?: string }
        error?: string
      }
      if (!response.ok) {
        throw new Error(data.error || "Nu s-a putut crea grupul.")
      }

      const groupId = data.group?.id

      toast({
        title: "Succes!",
        description: "Grupul a fost creat cu succes.",
      })

      resetForm()
      setOpen(false)
      if (groupId) {
        router.push(`/grupuri/${groupId}`)
      } else {
        router.refresh()
      }
    } catch (error: unknown) {
      console.error("Error creating group:", error)
      toast({
        title: "Eroare",
        description:
          error instanceof Error ? error.message : "A apărut o eroare la crearea grupului.",
        variant: "destructive",
      })
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <>
      <Button
        size="sm"
        onClick={() => setOpen(true)}
        className="bg-accent hover:bg-accent/90 text-accent-foreground transition-all"
      >
        <Plus className="mr-2 h-4 w-4" />
        Creează grup
      </Button>

      <Dialog
        open={open}
        onOpenChange={(next) => {
          if (isLoading) return
          setOpen(next)
          if (!next) resetForm()
        }}
      >
        <DialogContent className="max-w-md p-6">
          <form onSubmit={(e) => void handleCreateGroup(e)}>
            <DialogHeader>
              <DialogTitle>Creează un grup nou</DialogTitle>

              <DialogDescription>
                Creează un grup pentru a învăța împreună cu prietenii și a urmări progresul vostru.
              </DialogDescription>

            </DialogHeader>

            <div className="space-y-4 py-4">
              <div className="space-y-2">
                <Label htmlFor={`${uid}-name`} className="flex items-baseline gap-1">
                  Nume grup
                  <span className="text-destructive text-xs font-medium">*</span>

                </Label>

                <Input
                  id={`${uid}-name`}
                  placeholder="Ex: Grupa 12B Matematică"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  required
                  maxLength={NAME_MAX}
                  disabled={isLoading}
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor={`${uid}-topics`}>Subiecte (opțional)</Label>

                <Input
                  id={`${uid}-topics`}
                  placeholder="matematică, fizică, olimpiade"
                  value={topics}
                  onChange={(e) => setTopics(e.target.value)}
                  disabled={isLoading}
                />
                <p className="text-xs text-muted-foreground">
                  Separă subiectele prin virgulă (maximum 8). Ele îi ajută pe ceilalți să-ți găsească grupul prin căutare.
                </p>

              </div>

              <div className="space-y-2">
                <Label htmlFor={`${uid}-description`}>Descriere (opțional)</Label>

                <Textarea
                  id={`${uid}-description`}
                  rows={4}
                  placeholder="Descriere despre scopul grupului..."
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  maxLength={DESCRIPTION_MAX}
                  disabled={isLoading}
                />
                <p className="text-right text-xs text-muted-foreground tabular-nums">
                  {description.length}/{DESCRIPTION_MAX}
                </p>

              </div>

              <div className="flex items-start justify-between gap-4">
                <div>
                  <Label htmlFor={`${uid}-private`}>Grup privat</Label>

                  <p className="text-sm text-muted-foreground mt-1">
                    {isPrivate
                      ? "Grupurile private sunt accesibile doar prin cod de invitație."
                      : "Grupurile publice sunt vizibile pentru toți utilizatorii și oricine se poate alătura."}
                  </p>

                </div>

                <Switch
                  id={`${uid}-private`}
                  checked={isPrivate}
                  onCheckedChange={setIsPrivate}
                  disabled={isLoading}
                />
              </div>

            </div>

            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => setOpen(false)}
                disabled={isLoading}
              >
                Anulează
              </Button>

              <Button
                type="submit"
                disabled={isLoading || !name.trim()}
                className="bg-accent hover:bg-accent/90 text-accent-foreground transition-all"
              >
                {isLoading ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Se creează…
                  </>

                ) : (
                  "Creează"
                )}
              </Button>

            </DialogFooter>

          </form>

        </DialogContent>

      </Dialog>

    </>

  )
}
