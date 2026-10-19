"use client"

import type React from "react"

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { useToast } from "@/components/ui/use-toast"
import { useRouter } from "next/navigation"
import { Check, Copy, Users, Lock, Globe, UserMinus, Settings, Trash, Shield } from "lucide-react"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { useEffect, useId, useState } from "react"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Switch } from "@/components/ui/switch"
import { cn } from "@/lib/utils"
import { parseTopicsInput } from "@/lib/group-topics"
import JoinPublicGroupButton from "@/components/groups/join-public-group-button"

const NAME_MAX = 120
const DESCRIPTION_MAX = 1000

interface GroupDetailsGroup {
  id: string
  name: string
  description: string | null
  topics?: string[] | null
  is_private: boolean
  invite_code: string | null
  updated_at?: string
}

interface GroupDetailsProps {
  group: GroupDetailsGroup
  isMember: boolean
  userRole: string | null
  memberCount?: number
  currentUserId: string
}

async function readError(response: Response, fallback: string): Promise<string> {
  const data = (await response.json().catch(() => ({}))) as { error?: string }
  return data.error || fallback
}

export function GroupDetails({
  group,
  isMember,
  userRole,
  memberCount = 0,
  currentUserId,
}: GroupDetailsProps) {
  const { toast } = useToast()
  const router = useRouter()
  const uid = useId().replace(/:/g, "")

  const [isEditing, setIsEditing] = useState(false)
  const [isLeaving, setIsLeaving] = useState(false)
  const [isDeleting, setIsDeleting] = useState(false)

  const [name, setName] = useState(group.name)
  const [description, setDescription] = useState(group.description || "")
  const [topics, setTopics] = useState((group.topics ?? []).join(", "))
  const [isPrivate, setIsPrivate] = useState(group.is_private)

  const [isSaving, setIsSaving] = useState(false)
  const [isLeavingBusy, setIsLeavingBusy] = useState(false)
  const [isDeletingBusy, setIsDeletingBusy] = useState(false)
  const [inviteCopied, setInviteCopied] = useState(false)

  useEffect(() => {
    setName(group.name)
    setDescription(group.description || "")
    setTopics((group.topics ?? []).join(", "))
    setIsPrivate(group.is_private)
  }, [group.id, group.name, group.description, group.topics, group.is_private, group.updated_at])

  const isOwner = userRole === "owner"
  const isAdmin = userRole === "admin" || isOwner
  const canEdit = isMember && isAdmin

  const canDelete = isMember && isOwner

  const copyInviteCode = async () => {
    if (!group.invite_code) return
    try {
      await navigator.clipboard.writeText(group.invite_code)
      setInviteCopied(true)
      toast({
        title: "Cod copiat",
        description: "Codul de invitație a fost copiat în clipboard.",
      })
      setTimeout(() => setInviteCopied(false), 2000)
    } catch {
      toast({
        title: "Copiază manual codul",
        description: `Clipboard-ul nu este disponibil. Codul este: ${group.invite_code}`,
        variant: "destructive",
      })
    }
  }

  const handleLeaveGroup = async () => {
    if (isLeavingBusy) return
    setIsLeavingBusy(true)
    try {
      const response = await fetch(
        `/api/groups/members?groupId=${encodeURIComponent(group.id)}&userId=${encodeURIComponent(
          currentUserId,
        )}`,
        { method: "DELETE" },
      )

      if (!response.ok) {
        throw new Error(await readError(response, "A apărut o eroare la părăsirea grupului."))
      }

      toast({
        title: "Succes",
        description: "Ai părăsit grupul cu succes.",
      })

      setIsLeaving(false)
      router.push("/grupuri")
      router.refresh()
    } catch (error: unknown) {
      toast({
        title: "Eroare",
        description: error instanceof Error ? error.message : "A apărut o eroare la părăsirea grupului.",
        variant: "destructive",
      })
    } finally {
      setIsLeavingBusy(false)
    }
  }

  const handleUpdateGroup = async (e: React.FormEvent) => {
    e.preventDefault()
    if (isSaving) return

    const trimmedName = name.trim()
    if (!trimmedName) {
      toast({ title: "Eroare", description: "Numele grupului este obligatoriu.", variant: "destructive" })
      return
    }

    setIsSaving(true)
    try {
      const response = await fetch(`/api/groups/${group.id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: trimmedName,
          description: description.trim(),
          isPrivate,
          topics: parseTopicsInput(topics),
        }),
      })

      if (!response.ok) {
        throw new Error(await readError(response, "A apărut o eroare la actualizarea grupului."))
      }

      toast({
        title: "Succes",
        description: "Grupul a fost actualizat cu succes.",
      })

      setIsEditing(false)
      router.refresh()
    } catch (error: unknown) {
      toast({
        title: "Eroare",
        description: error instanceof Error ? error.message : "A apărut o eroare la actualizarea grupului.",
        variant: "destructive",
      })
    } finally {
      setIsSaving(false)
    }
  }

  const handleDeleteGroup = async () => {
    if (isDeletingBusy) return
    setIsDeletingBusy(true)
    try {
      const response = await fetch(`/api/groups/${group.id}`, {
        method: "DELETE",
      })

      if (!response.ok) {
        throw new Error(await readError(response, "A apărut o eroare la ștergerea grupului."))
      }

      toast({
        title: "Succes",
        description: "Grupul a fost șters cu succes.",
      })

      setIsDeleting(false)
      router.push("/grupuri")
      router.refresh()
    } catch (error: unknown) {
      toast({
        title: "Eroare",
        description: error instanceof Error ? error.message : "A apărut o eroare la ștergerea grupului.",
        variant: "destructive",
      })
    } finally {
      setIsDeletingBusy(false)
    }
  }

  return (
    <Card className="overflow-hidden border border-border shadow-sm">
      <CardHeader className="pb-4">
        <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-4">
          <div className="flex flex-col gap-3 min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <CardTitle className="text-2xl font-bold tracking-tight break-words">{group.name}</CardTitle>

              <Badge
                variant="outline"
                className={cn(
                  "flex items-center gap-1 px-2.5 py-1 text-xs border-transparent shrink-0",
                  group.is_private
                    ? "bg-royal-gold-50 text-royal-gold-800 dark:bg-royal-gold-950 dark:text-royal-gold-100 border-royal-gold-200/50"
                    : "bg-primary/10 text-primary dark:bg-primary/10 border-primary/20",
                )}
              >
                {group.is_private ? (
                  <>
                    <Lock className="h-3 w-3" /> Privat
                  </>

                ) : (
                  <>
                    <Globe className="h-3 w-3" /> Public
                  </>

                )}
              </Badge>

            </div>

            <CardDescription className="mt-1 text-muted-foreground text-sm line-clamp-2">
              {group.description || "Fără descriere"}
            </CardDescription>

            {(group.topics || []).length > 0 && (
              <div className="flex flex-wrap gap-1.5 mt-2">
                {(group.topics || []).slice(0, 5).map((topic: string) => (
                  <Badge
                    key={topic}
                    variant="outline"
                    className="text-xs border-transparent bg-muted/50 text-muted-foreground"
                  >
                    {topic}
                  </Badge>

                ))}
              </div>

            )}
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0 w-full lg:w-auto lg:justify-end">
            {!isMember && !group.is_private && (
              <JoinPublicGroupButton groupId={group.id} />
            )}

            {isMember && canEdit && (
              <Button variant="outline" size="sm" onClick={() => setIsEditing(true)}>
                <Settings className="h-4 w-4 mr-2" />
                Editează grupul
              </Button>

            )}

            {isMember && (
              <Button variant="outline" size="sm" onClick={() => setIsLeaving(true)}>
                <UserMinus className="h-4 w-4 mr-2" />
                Părăsește grupul
              </Button>

            )}

            {isMember && group.invite_code && (
              <div className="flex items-center gap-2 rounded-lg border border-border bg-muted/40 py-1.5 pl-3 pr-1.5">
                <span className="text-xs text-muted-foreground font-medium shrink-0">
                  Cod invitație
                </span>

                <span className="text-primary font-mono text-base tracking-wider">
                  {group.invite_code}
                </span>

                <Button
                  variant="ghost"
                  size="icon"
                  onClick={() => void copyInviteCode()}
                  aria-label="Copiază codul de invitație"
                  className={cn(
                    "h-7 w-7 shrink-0",
                    inviteCopied ? "text-primary" : "text-muted-foreground hover:text-primary",
                  )}
                >
                  {inviteCopied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
                </Button>

              </div>

            )}

            {canDelete && (
              <Button
                variant="outline"
                size="sm"
                onClick={() => setIsDeleting(true)}
                className="text-destructive border-destructive/40 hover:bg-destructive/10 hover:text-destructive"
              >
                <Trash className="h-4 w-4 mr-2" />
                Șterge grupul
              </Button>

            )}
          </div>

        </div>

      </CardHeader>

      <CardContent className="pt-0 pb-4">
        <div className="flex items-center gap-3">
          <Users className="h-5 w-5 text-muted-foreground shrink-0" />
          <div>
            <p className="text-sm font-medium text-foreground">
              {memberCount} {memberCount === 1 ? "membru" : "membri"}
            </p>

            <p className="text-xs text-muted-foreground">
              {isMember ? "Ești membru al acestui grup" : "Grupul are " + memberCount + " membri"}
            </p>

          </div>

          {isMember && userRole && (
            <Badge variant="outline" className="flex items-center gap-1 text-xs">
              <Shield className="h-3 w-3" />
              {isOwner ? "Proprietar" : userRole === "admin" ? "Administrator" : "Membru"}
            </Badge>

          )}
        </div>

      </CardContent>

      <Dialog
        open={isEditing}
        onOpenChange={(next) => {
          if (isSaving) return
          setIsEditing(next)
        }}
      >
        <DialogContent className="max-w-md p-6">
          <form onSubmit={(e) => void handleUpdateGroup(e)}>
            <DialogHeader>
              <DialogTitle>Editează grupul</DialogTitle>

              <DialogDescription>Modifică detaliile grupului tău.</DialogDescription>

            </DialogHeader>

            <div className="grid gap-4 py-4">
              <div className="grid gap-2">
                <Label htmlFor={`${uid}-edit-name`}>Nume grup</Label>

                <Input
                  id={`${uid}-edit-name`}
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Numele grupului"
                  required
                  maxLength={NAME_MAX}
                  disabled={isSaving}
                />
              </div>

              <div className="grid gap-2">
                <Label htmlFor={`${uid}-edit-description`}>Descriere</Label>

                <Textarea
                  id={`${uid}-edit-description`}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Descrierea grupului"
                  rows={3}
                  maxLength={DESCRIPTION_MAX}
                  disabled={isSaving}
                />
                <p className="text-right text-xs text-muted-foreground tabular-nums">
                  {description.length}/{DESCRIPTION_MAX}
                </p>

              </div>

              <div className="grid gap-2">
                <Label htmlFor={`${uid}-edit-topics`}>Subiecte</Label>

                <Input
                  id={`${uid}-edit-topics`}
                  value={topics}
                  onChange={(e) => setTopics(e.target.value)}
                  placeholder="matematică, fizică, olimpiade"
                  disabled={isSaving}
                />
                <p className="text-xs text-muted-foreground">
                  Separă subiectele prin virgulă (maximum 8).
                </p>

              </div>

              <div className="flex items-center justify-between gap-4">
                <Label htmlFor={`${uid}-edit-private`}>Grup privat</Label>

                <Switch
                  id={`${uid}-edit-private`}
                  checked={isPrivate}
                  onCheckedChange={setIsPrivate}
                  disabled={isSaving}
                />
              </div>

              {isPrivate && (
                <p className="text-sm text-muted-foreground">
                  Grupurile private sunt vizibile doar pentru membrii invitați.
                </p>

              )}
            </div>

            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => setIsEditing(false)}
                disabled={isSaving}
              >
                Anulează
              </Button>

              <Button type="submit" disabled={isSaving || !name.trim()}>
                {isSaving ? "Se salvează…" : "Salvează modificările"}
              </Button>

            </DialogFooter>

          </form>

        </DialogContent>

      </Dialog>

      <Dialog
        open={isLeaving}
        onOpenChange={(next) => {
          if (isLeavingBusy) return
          setIsLeaving(next)
        }}
      >
        <DialogContent className="max-w-md p-6">
          <DialogHeader>
            <DialogTitle>Părăsește grupul</DialogTitle>

            <DialogDescription>
              Ești sigur că vrei să părăsești grupul „{group.name}”? Vei pierde accesul la toate
              resursele grupului.
              {isOwner &&
                " Ca proprietar, proprietatea grupului va fi transferată automat următorului administrator (sau grupul va fi șters dacă ești singurul membru)."}
            </DialogDescription>

          </DialogHeader>

          <DialogFooter>
            <Button variant="outline" onClick={() => setIsLeaving(false)} disabled={isLeavingBusy}>
              Anulează
            </Button>

            <Button variant="destructive" onClick={() => void handleLeaveGroup()} disabled={isLeavingBusy}>
              {isLeavingBusy ? "Se procesează…" : "Părăsește grupul"}
            </Button>

          </DialogFooter>

        </DialogContent>

      </Dialog>

      <Dialog
        open={isDeleting}
        onOpenChange={(next) => {
          if (isDeletingBusy) return
          setIsDeleting(next)
        }}
      >
        <DialogContent className="max-w-md p-6">
          <DialogHeader>
            <DialogTitle>Șterge grupul</DialogTitle>

            <DialogDescription>
              Ești sigur că vrei să ștergi grupul „{group.name}”? Această acțiune nu poate fi
              anulată și toate postările și datele grupului vor fi pierdute.
            </DialogDescription>

          </DialogHeader>

          <DialogFooter>
            <Button variant="outline" onClick={() => setIsDeleting(false)} disabled={isDeletingBusy}>
              Anulează
            </Button>

            <Button variant="destructive" onClick={() => void handleDeleteGroup()} disabled={isDeletingBusy}>
              {isDeletingBusy ? "Se procesează…" : "Șterge grupul"}
            </Button>

          </DialogFooter>

        </DialogContent>

      </Dialog>

    </Card>

  )
}
