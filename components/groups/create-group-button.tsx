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

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Creează un grup nou</DialogTitle>
            <DialogDescription>
              Creează un grup pentru a învăța împreună cu prietenii și a urmări progresul vostru.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4 py-2">
            <div className="space-y-2">
              <Label htmlFor="name">Nume grup</Label>
              <Input
                id="name"
                placeholder="Ex: Grupa 12B Matematică"
                value={name}
                onChange={(e) => setName(e.target.value)}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="description">Descriere (opțional)</Label>
              <Textarea
                id="description"
                placeholder="Descriere despre scopul grupului..."
                value={description}
                onChange={(e) => setDescription(e.target.value)}
              />
            </div>

            <div className="flex items-center space-x-2">
              <Label htmlFor="is-private">Grup privat</Label>
              <Switch id="is-private" checked={isPrivate} onCheckedChange={setIsPrivate} />
            </div>
            <p className="text-sm text-muted-foreground">
              {isPrivate
                ? "Grupurile private sunt accesibile doar prin cod de invitație."
                : "Grupurile publice sunt vizibile pentru toți utilizatorii și oricine se poate alătura."}
            </p>
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={() => setOpen(false)}>
              Anulează
            </Button>
            <Button
              onClick={handleCreateGroup}
              className="bg-accent hover:bg-accent/90 text-accent-foreground transition-all"
            >
              Creează
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  )
}
