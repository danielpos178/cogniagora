"use client"

import type React from "react"

import { useEffect, useId, useState } from "react"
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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { useToast } from "@/components/ui/use-toast"
import { useRouter } from "next/navigation"
import { CalendarPlus, Loader2 } from "lucide-react"

const TITLE_MAX = 200
const DESCRIPTION_MAX = 1000

interface GroupOption {
  id: string
  name: string
  is_private: boolean
}

function toInputValue(date: Date): string {
  const pad = (n: number) => String(n).padStart(2, "0")
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(
    date.getHours(),
  )}:${pad(date.getMinutes())}`
}

function nextHourInputValue(): string {
  const d = new Date()
  d.setMinutes(0, 0, 0)
  d.setHours(d.getHours() + 1)
  return toInputValue(d)
}

export function CreateLiveSessionButton({ groups }: { groups: GroupOption[] }) {
  const [open, setOpen] = useState(false)
  const [groupId, setGroupId] = useState(groups[0]?.id ?? "")
  const [title, setTitle] = useState("")
  const [description, setDescription] = useState("")
  const [startsAt, setStartsAt] = useState(nextHourInputValue)
  const [endsAt, setEndsAt] = useState("")
  const [maxParticipants, setMaxParticipants] = useState("")
  const [isLoading, setIsLoading] = useState(false)
  const { toast } = useToast()
  const router = useRouter()
  const uid = useId().replace(/:/g, "")

  useEffect(() => {
    if (!groupId && groups[0]?.id) setGroupId(groups[0].id)
  }, [groups, groupId])

  const resetForm = () => {
    setTitle("")
    setDescription("")
    setEndsAt("")
    setMaxParticipants("")
    setStartsAt(nextHourInputValue())
  }

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault()
    if (isLoading) return

    const trimmedTitle = title.trim()
    if (!trimmedTitle) {
      toast({ title: "Eroare", description: "Titlul sesiunii este obligatoriu.", variant: "destructive" })
      return
    }
    if (!groupId) {
      toast({ title: "Eroare", description: "Selectează un grup pentru sesiune.", variant: "destructive" })
      return
    }

    const starts = new Date(startsAt)
    if (!startsAt || Number.isNaN(starts.getTime())) {
      toast({ title: "Eroare", description: "Selectează o dată și o oră de începere valide.", variant: "destructive" })
      return
    }
    if (starts.getTime() < Date.now() - 60_000) {
      toast({ title: "Eroare", description: "Data de începere trebuie să fie în viitor.", variant: "destructive" })
      return
    }

    let ends: Date | null = null
    if (endsAt) {
      ends = new Date(endsAt)
      if (Number.isNaN(ends.getTime()) || ends.getTime() <= starts.getTime()) {
        toast({ title: "Eroare", description: "Data de încheiere trebuie să fie după cea de începere.", variant: "destructive" })
        return
      }
    }

    let maxValue: number | null = null
    if (maxParticipants.trim()) {
      const parsed = Number(maxParticipants)
      if (!Number.isInteger(parsed) || parsed < 2 || parsed > 200) {
        toast({ title: "Eroare", description: "Numărul maxim de participanți trebuie să fie între 2 și 200.", variant: "destructive" })
        return
      }
      maxValue = parsed
    }

    setIsLoading(true)
    try {
      const response = await fetch("/api/live-sessions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          groupId,
          title: trimmedTitle,
          description: description.trim() || null,
          startsAt: starts.toISOString(),
          endsAt: ends ? ends.toISOString() : null,
          maxParticipants: maxValue,
        }),
      })

      const data = (await response.json().catch(() => ({}))) as { error?: string }
      if (!response.ok) {
        throw new Error(data.error || "Nu s-a putut crea sesiunea live.")
      }

      toast({
        title: "Succes!",
        description: "Sesiunea live a fost programată.",
      })

      resetForm()
      setOpen(false)
      router.refresh()
    } catch (error: unknown) {
      toast({
        title: "Eroare",
        description:
          error instanceof Error ? error.message : "Nu s-a putut crea sesiunea live.",
        variant: "destructive",
      })
    } finally {
      setIsLoading(false)
    }
  }

  if (groups.length === 0) return null

  return (
    <>
      <Button size="sm" onClick={() => setOpen(true)}>
        <CalendarPlus className="mr-2 h-4 w-4" />
        Programează sesiune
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
          <form onSubmit={(e) => void handleCreate(e)}>
            <DialogHeader>
              <DialogTitle>Programează o sesiune live</DialogTitle>

              <DialogDescription>
                Creează o sală de studiu pentru grupul tău. Membrii grupului se pot înscrie din tab-ul Live.
              </DialogDescription>

            </DialogHeader>

            <div className="space-y-4 py-4">
              <div className="space-y-2">
                <Label htmlFor={`${uid}-group`}>Grup</Label>

                <Select value={groupId} onValueChange={setGroupId} disabled={isLoading}>
                  <SelectTrigger id={`${uid}-group`}>
                    <SelectValue placeholder="Selectează grupul" />
                  </SelectTrigger>

                  <SelectContent>
                    {groups.map((group) => (
                      <SelectItem key={group.id} value={group.id}>
                        {group.name}
                        {group.is_private ? " (privat)" : ""}
                      </SelectItem>

                    ))}
                  </SelectContent>

                </Select>

              </div>

              <div className="space-y-2">
                <Label htmlFor={`${uid}-title`} className="flex items-baseline gap-1">
                  Titlu
                  <span className="text-destructive text-xs font-medium">*</span>

                </Label>

                <Input
                  id={`${uid}-title`}
                  placeholder="Ex: Pregătire examen , capitolul 4"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  required
                  maxLength={TITLE_MAX}
                  disabled={isLoading}
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor={`${uid}-description`}>Descriere (opțional)</Label>

                <Textarea
                  id={`${uid}-description`}
                  rows={3}
                  placeholder="Ce vom studia împreună în această sesiune?"
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  maxLength={DESCRIPTION_MAX}
                  disabled={isLoading}
                />
                <p className="text-right text-xs text-muted-foreground tabular-nums">
                  {description.length}/{DESCRIPTION_MAX}
                </p>

              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor={`${uid}-starts`}>Începe la *</Label>

                  <Input
                    id={`${uid}-starts`}
                    type="datetime-local"
                    value={startsAt}
                    onChange={(e) => setStartsAt(e.target.value)}
                    required
                    disabled={isLoading}
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor={`${uid}-ends`}>Se încheie la (opțional)</Label>

                  <Input
                    id={`${uid}-ends`}
                    type="datetime-local"
                    value={endsAt}
                    onChange={(e) => setEndsAt(e.target.value)}
                    disabled={isLoading}
                  />
                </div>

              </div>

              <div className="space-y-2">
                <Label htmlFor={`${uid}-max`}>Participanți maximi (opțional)</Label>

                <Input
                  id={`${uid}-max`}
                  type="number"
                  inputMode="numeric"
                  min={2}
                  max={200}
                  placeholder="Nelimitat"
                  value={maxParticipants}
                  onChange={(e) => setMaxParticipants(e.target.value)}
                  disabled={isLoading}
                />
                <p className="text-xs text-muted-foreground">Lasă gol pentru locuri nelimitate.</p>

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

              <Button type="submit" disabled={isLoading || !title.trim() || !groupId}>
                {isLoading ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Se programează…
                  </>

                ) : (
                  "Programează sesiunea"
                )}
              </Button>

            </DialogFooter>

          </form>

        </DialogContent>

      </Dialog>

    </>

  )
}
