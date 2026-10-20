"use client"

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { useToast } from "@/components/ui/use-toast"
import { useRouter } from "next/navigation"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { MoreHorizontal, Crown, Shield, User, UserMinus, Search as SearchIcon, X } from "lucide-react"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { useMemo, useState } from "react"
import { Input } from "@/components/ui/input"
import { calculateUserLevel } from "@/lib/utils/level-calculator"

interface GroupMemberProfile {
  full_name: string | null
  xp: number | null
  avatar_url: string | null
}

interface GroupMember {
  id: string
  user_id: string
  role: string
  joined_at?: string
  profile: GroupMemberProfile | null
}

interface GroupMembersProps {
  members: GroupMember[]
  groupId: string
  userRole: string | null
  currentUserId: string
}

const ROLE_LABELS: Record<string, string> = {
  owner: "Proprietar",
  admin: "Administrator",
  member: "Membru",
}

async function readError(response: Response, fallback: string): Promise<string> {
  const data = (await response.json().catch(() => ({}))) as { error?: string }
  return data.error || fallback
}

export function GroupMembers({ members, groupId, userRole, currentUserId }: GroupMembersProps) {
  const { toast } = useToast()
  const router = useRouter()
  const [memberToRemove, setMemberToRemove] = useState<GroupMember | null>(null)
  const [isRemoving, setIsRemoving] = useState(false)
  const [busyUserId, setBusyUserId] = useState<string | null>(null)
  const [search, setSearch] = useState("")

  const isOwner = userRole === "owner"
  const isElevated = isOwner || userRole === "admin"

  const handleRemoveMember = async () => {
    if (!memberToRemove || isRemoving) return

    setIsRemoving(true)
    try {
      const response = await fetch(
        `/api/groups/members?groupId=${encodeURIComponent(groupId)}&userId=${encodeURIComponent(
          memberToRemove.user_id,
        )}`,
        { method: "DELETE" },
      )

      if (!response.ok) {
        throw new Error(await readError(response, "A apărut o eroare la eliminarea membrului."))
      }

      toast({
        title: "Succes",
        description: "Membrul a fost eliminat din grup.",
      })

      setMemberToRemove(null)
      router.refresh()
    } catch (error: unknown) {
      toast({
        title: "Eroare",
        description:
          error instanceof Error ? error.message : "A apărut o eroare la eliminarea membrului.",
        variant: "destructive",
      })
    } finally {
      setIsRemoving(false)
    }
  }

  const handleChangeRole = async (targetUserId: string, newRole: string) => {
    if (busyUserId) return
    setBusyUserId(targetUserId)
    try {
      const response = await fetch("/api/groups/members", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ groupId, userId: targetUserId, role: newRole }),
      })

      if (!response.ok) {
        throw new Error(await readError(response, "A apărut o eroare la schimbarea rolului."))
      }

      toast({
        title: "Succes",
        description: `Rolul membrului a fost schimbat în ${ROLE_LABELS[newRole] ?? newRole}.`,
      })

      router.refresh()
    } catch (error: unknown) {
      toast({
        title: "Eroare",
        description:
          error instanceof Error ? error.message : "A apărut o eroare la schimbarea rolului.",
        variant: "destructive",
      })
    } finally {
      setBusyUserId(null)
    }
  }

  const searchLower = search.trim().toLowerCase()
  const filteredMembers = useMemo(
    () =>
      members.filter((member) =>
        (member.profile?.full_name || "").toLowerCase().includes(searchLower),
      ),
    [members, searchLower],
  )

  const removeTargetName = memberToRemove
    ? memberToRemove.profile?.full_name || "acest utilizator"
    : ""

  return (
    <Card className="overflow-hidden border border-border shadow-sm">
      <CardHeader className="pb-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div>
            <CardTitle className="text-lg font-semibold">
              Membri{" "}
              <span className="text-muted-foreground font-normal">
                ({filteredMembers.length}
                {searchLower ? ` din ${members.length}` : ""})
              </span>

            </CardTitle>

          </div>

          <div className="relative w-full lg:w-64">
            <SearchIcon className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Caută membri…"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="pl-9 pr-8"
              aria-label="Caută membri"
            />
            {search && (
              <button
                type="button"
                onClick={() => setSearch("")}
                aria-label="Șterge căutarea"
                className="absolute right-2 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
              >
                <X className="h-4 w-4" />
              </button>

            )}
          </div>

        </div>

      </CardHeader>

      <CardContent>
        {filteredMembers.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-12 text-muted-foreground">
            <SearchIcon className="h-8 w-8 mb-3 opacity-50" />
            <p>{search ? "Nu s-au găsit membri potriviți." : "Nu există membri în acest grup."}</p>

            {search && (
              <Button variant="ghost" size="sm" className="mt-2" onClick={() => setSearch("")}>
                Șterge căutarea
              </Button>

            )}
          </div>

        ) : (
          <div className="space-y-2">
            {filteredMembers.map((member) => {
              const { level } = calculateUserLevel(member.profile?.xp || 0)
              const displayName = member.profile?.full_name || "Utilizator necunoscut"
              const initials = displayName.charAt(0) || "U"
              const isCurrentUser = member.user_id === currentUserId
              const isBusy = busyUserId === member.user_id

              const canManageRole =
                isOwner && !isCurrentUser && member.role !== "owner"
              const canRemove =
                !isCurrentUser &&
                member.role !== "owner" &&
                (isOwner || (isElevated && member.role === "member"))
              const showMenu = canManageRole || canRemove

              return (
                <div
                  key={member.id}
                  className="flex items-center justify-between gap-3 p-3 rounded-lg hover:bg-muted transition-colors"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <Avatar className="h-9 w-9 shrink-0">
                      {member.profile?.avatar_url ? (
                        <AvatarImage src={member.profile.avatar_url} alt={displayName} />
                      ) : null}
                      <AvatarFallback>{initials}</AvatarFallback>

                    </Avatar>

                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <p className="font-medium text-foreground truncate">{displayName}</p>

                        {member.role === "owner" && (
                          <Badge variant="destructive" className="flex items-center gap-1 text-xs shrink-0">
                            <Crown className="h-3 w-3" />
                            Proprietar
                          </Badge>

                        )}
                        {member.role === "admin" && (
                          <Badge variant="secondary" className="flex items-center gap-1 text-xs shrink-0">
                            <Shield className="h-3 w-3" />
                            Admin
                          </Badge>

                        )}
                        {isCurrentUser && (
                          <Badge variant="outline" className="text-xs border-transparent bg-primary/10 text-primary shrink-0">
                            <User className="h-3 w-3" />
                            Tu
                          </Badge>

                        )}
                      </div>

                      <p className="text-xs text-muted-foreground">
                        Nivel {level} • {ROLE_LABELS[member.role] || member.role}
                      </p>

                    </div>

                  </div>

                  {showMenu && (
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-8 w-8 shrink-0"
                          aria-label={`Acțiuni pentru ${displayName}`}
                          disabled={isBusy}
                        >
                          <MoreHorizontal className="h-4 w-4" />
                        </Button>

                      </DropdownMenuTrigger>

                      <DropdownMenuContent align="end">
                        {canManageRole && member.role !== "admin" && (
                          <DropdownMenuItem
                            onClick={() => void handleChangeRole(member.user_id, "admin")}
                            disabled={isBusy}
                          >
                            <Shield className="h-4 w-4 mr-2" />
                            Promovează la admin
                          </DropdownMenuItem>

                        )}
                        {canManageRole && member.role === "admin" && (
                          <DropdownMenuItem
                            onClick={() => void handleChangeRole(member.user_id, "member")}
                            disabled={isBusy}
                          >
                            <User className="h-4 w-4 mr-2" />
                            Retrogradează la membru
                          </DropdownMenuItem>

                        )}
                        {canManageRole && <DropdownMenuSeparator />}
                        {canRemove && (
                          <DropdownMenuItem
                            onClick={() => setMemberToRemove(member)}
                            className="text-destructive"
                            disabled={isBusy}
                          >
                            <UserMinus className="h-4 w-4 mr-2" />
                            Elimină din grup
                          </DropdownMenuItem>

                        )}
                      </DropdownMenuContent>

                    </DropdownMenu>

                  )}
                </div>

              )
            })}
          </div>

        )}
      </CardContent>

      <Dialog
        open={memberToRemove !== null}
        onOpenChange={(next) => {
          if (isRemoving) return
          if (!next) setMemberToRemove(null)
        }}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Elimină membrul</DialogTitle>

            <DialogDescription>
              Ești sigur că vrei să elimini utilizatorul „{removeTargetName}” din grup?
              Acesta va pierde accesul imediat. Această acțiune nu poate fi anulată.
            </DialogDescription>

          </DialogHeader>

          <DialogFooter>
            <Button variant="outline" onClick={() => setMemberToRemove(null)} disabled={isRemoving}>
              Anulează
            </Button>

            <Button variant="destructive" onClick={() => void handleRemoveMember()} disabled={isRemoving}>
              {isRemoving ? "Se procesează…" : "Elimină membrul"}
            </Button>

          </DialogFooter>

        </DialogContent>

      </Dialog>

    </Card>

  )
}
