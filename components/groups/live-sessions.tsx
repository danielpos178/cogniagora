"use client"

import { useEffect, useMemo, useState } from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Progress } from "@/components/ui/progress"
import { Clock, Users, ArrowRight, Loader2, Check, Lock, Globe } from "lucide-react"
import { format, formatDistanceToNowStrict } from "date-fns"
import { ro } from "date-fns/locale"
import { useToast } from "@/components/ui/use-toast"
import { CreateLiveSessionButton } from "@/components/groups/create-live-session-button"

interface LiveSession {
  id: string
  group_id: string
  title: string
  description: string | null
  starts_at: string
  ends_at: string | null
  status: string
  max_participants: number | null
  created_by: string
  created_at: string
  participant_count: number
  is_participant: boolean
  group: { id: string; name: string; is_private: boolean }
}

interface GroupOption {
  id: string
  name: string
  is_private: boolean
}

type EffectiveStatus = "live" | "scheduled" | "ended"

function effectiveStatus(session: LiveSession, nowMs: number): EffectiveStatus {
  const start = new Date(session.starts_at).getTime()
  const end = session.ends_at ? new Date(session.ends_at).getTime() : null

  if (session.status === "cancelled" || session.status === "ended") return "ended"
  if (end !== null && end < nowMs) return "ended"
  if (session.status === "live" || start <= nowMs) return "live"
  return "scheduled"
}

async function postSessionAction(
  sessionId: string,
  action: "join" | "leave" | "cancel",
) {
  const response = await fetch(`/api/live-sessions/${sessionId}/${action}`, {
    method: "POST",
  })
  const data = (await response.json().catch(() => ({}))) as {
    success?: boolean
    alreadyJoined?: boolean
    error?: string
  }
  if (!response.ok || !data.success) {
    throw new Error(data.error || "Acțiunea nu a putut fi efectuată.")
  }
  return data
}

export function LiveSessions({
  sessions,
  currentUserId,
  candidateGroups = [],
}: {
  sessions: LiveSession[]
  currentUserId?: string
  candidateGroups?: GroupOption[]
}) {
  const router = useRouter()
  const { toast } = useToast()
  const [busy, setBusy] = useState<Set<string>>(new Set())
  const [sessionToCancel, setSessionToCancel] = useState<LiveSession | null>(null)
  const [isCancelling, setIsCancelling] = useState(false)

  const [cancelledIds, setCancelledIds] = useState<Set<string>>(new Set())

  const [nowMs, setNowMs] = useState(() => Date.now())

  useEffect(() => {
    const timer = setInterval(() => setNowMs(Date.now()), 60_000)
    return () => clearInterval(timer)
  }, [])

  const [joinedIds, setJoinedIds] = useState<Set<string>>(
    () => new Set((sessions ?? []).filter((s) => s.is_participant).map((s) => s.id)),
  )

  useEffect(() => {
    setJoinedIds(new Set(sessions.filter((s) => s.is_participant).map((s) => s.id)))
  }, [sessions])

  const list = useMemo(() => {
    return (sessions || [])
      .filter((s) => !cancelledIds.has(s.id))
      .map((session) => ({ session, status: effectiveStatus(session, nowMs) }))
      .filter(({ status }) => status !== "ended")
      .sort((a, b) => {
        if (a.status !== b.status) return a.status === "live" ? -1 : 1
        return (
          new Date(a.session.starts_at).getTime() - new Date(b.session.starts_at).getTime()
        )
      })
  }, [sessions, cancelledIds, nowMs])

  const setBusyState = (sessionId: string, value: boolean) =>
    setBusy((prev) => {
      const next = new Set(prev)
      if (value) next.add(sessionId)
      else next.delete(sessionId)
      return next
    })

  const handleJoin = async (session: LiveSession) => {
    if (busy.has(session.id)) return
    setBusyState(session.id, true)
    setJoinedIds((prev) => new Set([...prev, session.id]))
    try {
      const data = await postSessionAction(session.id, "join")
      toast({
        title: "Succes!",
        description: data.alreadyJoined
          ? "Ești deja înscris la această sesiune."
          : "Te-ai înscris la sesiunea live.",
      })
      router.refresh()
    } catch (error: unknown) {
      setJoinedIds((prev) => {
        const next = new Set(prev)
        next.delete(session.id)
        return next
      })
      toast({
        title: "Eroare",
        description:
          error instanceof Error ? error.message : "Nu s-a putut alătura sesiunii.",
        variant: "destructive",
      })
    } finally {
      setBusyState(session.id, false)
    }
  }

  const handleLeave = async (session: LiveSession) => {
    if (busy.has(session.id)) return
    setBusyState(session.id, true)
    setJoinedIds((prev) => {
      const next = new Set(prev)
      next.delete(session.id)
      return next
    })
    try {
      await postSessionAction(session.id, "leave")
      toast({
        title: "Succes!",
        description: "Ai părăsit sesiunea live.",
      })
      router.refresh()
    } catch (error: unknown) {
      setJoinedIds((prev) => new Set([...prev, session.id]))
      toast({
        title: "Eroare",
        description:
          error instanceof Error ? error.message : "Nu ai putut părăsi sesiunea.",
        variant: "destructive",
      })
    } finally {
      setBusyState(session.id, false)
    }
  }

  const handleCancel = async () => {
    if (!sessionToCancel || isCancelling) return
    const session = sessionToCancel

    setIsCancelling(true)
    try {
      await postSessionAction(session.id, "cancel")
      setCancelledIds((prev) => new Set([...prev, session.id]))
      toast({
        title: "Succes!",
        description: "Sesiunea a fost anulată.",
      })
      setSessionToCancel(null)
      router.refresh()
    } catch (error: unknown) {
      toast({
        title: "Eroare",
        description:
          error instanceof Error ? error.message : "Sesiunea nu a putut fi anulată.",
        variant: "destructive",
      })
    } finally {
      setIsCancelling(false)
    }
  }

  return (
    <>
      <Card className="border border-border">
        <CardHeader className="pb-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <CardTitle className="flex items-center gap-2 text-sm font-medium">
              <Clock className="h-4 w-4" />
              Sesiuni Live &amp; Săli de Studiu
            </CardTitle>

            <CreateLiveSessionButton groups={candidateGroups} />
          </div>

        </CardHeader>

        {list.length === 0 ? (
          <CardContent className="p-6 text-center">
            <p className="text-sm text-muted-foreground">
              Nu există sesiuni live sau săli de studiu programate în prezent.
            </p>

            {candidateGroups.length > 0 ? (
              <p className="text-sm text-muted-foreground mt-1">
                Programează prima sesiune folosind butonul de mai sus.
              </p>

            ) : (
              <p className="text-sm text-muted-foreground mt-1">
                Alătură-te unui grup pentru a putea programa sesiuni.
              </p>

            )}
          </CardContent>

        ) : (
          <CardContent className="p-0">
            <div className="divide-y divide-border">
              {list.map(({ session, status }) => {
                const isLive = status === "live"
                const alreadyJoined = joinedIds.has(session.id)
                const startsAt = new Date(session.starts_at)
                const endsAt = session.ends_at ? new Date(session.ends_at) : null
                const full = session.max_participants
                  ? session.participant_count >= session.max_participants
                  : false
                const participantCount =
                  session.participant_count + (alreadyJoined && !session.is_participant ? 1 : 0)
                const capacityPercent = session.max_participants
                  ? Math.min(100, Math.round((participantCount / session.max_participants) * 100))
                  : null
                const isBusy = busy.has(session.id)
                const isCreator =
                  currentUserId !== undefined && session.created_by === currentUserId

                return (
                  <div key={session.id} className="p-4">
                    <div className="flex items-start gap-3">
                      <div className="flex-1 min-w-0">
                        <div className="flex flex-wrap items-center gap-2 mb-1">
                          {isLive && (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-xs font-medium bg-destructive/10 text-destructive border border-destructive/20">
                              <span className="relative flex h-1.5 w-1.5 rounded-full bg-destructive after:absolute after:inset-0 after:rounded-full after:bg-destructive after:animate-pulse" />
                              Live acum
                            </span>

                          )}
                          <span className="text-xs text-muted-foreground">
                            {format(startsAt, "d MMM, HH:mm", { locale: ro })}
                            {" · "}
                            {formatDistanceToNowStrict(startsAt, {
                              addSuffix: true,
                              locale: ro,
                            })}
                            {isLive && endsAt
                              ? ` · până la ${format(endsAt, "HH:mm", { locale: ro })}`
                              : ""}
                          </span>

                          {session.group?.name && (
                            <Link
                              href={`/grupuri/${session.group.id}`}
                              className="inline-flex items-center gap-1 text-xs font-medium text-accent hover:underline hover:underline-offset-2"
                            >
                              {session.group.is_private ? (
                                <Lock className="h-3 w-3 shrink-0" aria-label="Grup privat" />
                              ) : (
                                <Globe className="h-3 w-3 shrink-0" aria-label="Grup public" />
                              )}
                              <span className="truncate">{session.group.name}</span>

                            </Link>

                          )}
                        </div>

                        <h3 className="text-sm font-medium text-foreground line-clamp-1">
                          {session.title}
                        </h3>

                        {session.description && (
                          <p className="text-xs text-muted-foreground mt-1 line-clamp-2">
                            {session.description}
                          </p>

                        )}
                        <div className="flex items-center gap-2 mt-1.5 text-xs text-muted-foreground">
                          <Users className="h-3 w-3 shrink-0" />
                          <span className="tabular-nums">
                            {participantCount}{" "}
                            {participantCount === 1 ? "participant" : "participanți"}
                            {session.max_participants
                              ? ` / ${session.max_participants}`
                              : ""}
                          </span>

                          {full && !alreadyJoined && (
                            <span className="text-destructive">· Plin</span>

                          )}
                        </div>

                        {capacityPercent !== null && (
                          <Progress
                            value={capacityPercent}
                            className="h-1.5 mt-2 max-w-56"
                            aria-hidden
                          />
                        )}
                      </div>

                      <div className="flex flex-col items-end gap-1 shrink-0">
                        <div className="flex items-center gap-1">
                          {alreadyJoined ? (
                            <>
                              <Button
                                size="sm"
                                className="text-xs bg-secondary text-secondary-foreground"
                                disabled
                              >
                                <Check className="mr-1 h-3 w-3" />
                                Înscris
                              </Button>

                              <Button
                                size="sm"
                                variant="ghost"
                                className="text-xs text-muted-foreground"
                                onClick={() => void handleLeave(session)}
                                disabled={isBusy}
                                aria-label={`Părăsește sesiunea ${session.title}`}
                              >
                                {isBusy ? (
                                  <Loader2 className="h-3 w-3 animate-spin" />
                                ) : (
                                  "Părăsește"
                                )}
                              </Button>

                            </>

                          ) : full ? (
                            <Button size="sm" className="text-xs" disabled variant="outline">
                              Plin
                            </Button>

                          ) : (
                            <Button
                              onClick={() => void handleJoin(session)}
                              size="sm"
                              className="text-xs"
                              disabled={isBusy}
                            >
                              {isBusy ? (
                                <span className="flex items-center gap-1">
                                  <Loader2 className="h-3 w-3 animate-spin" />
                                  Alătură-te…
                                </span>

                              ) : (
                                <>
                                  Alătură-te <ArrowRight className="ml-1 h-3 w-3" />
                                </>

                              )}
                            </Button>

                          )}
                        </div>

                        {isCreator && (
                          <Button
                            size="sm"
                            variant="ghost"
                            className="text-xs text-destructive hover:text-destructive"
                            onClick={() => setSessionToCancel(session)}
                            aria-label={`Anulează sesiunea ${session.title}`}
                          >
                            Anulează sesiunea
                          </Button>

                        )}
                      </div>

                    </div>

                  </div>

                )
              })}
            </div>

          </CardContent>

        )}
      </Card>

      <Dialog
        open={sessionToCancel !== null}
        onOpenChange={(next) => {
          if (isCancelling) return
          if (!next) setSessionToCancel(null)
        }}
      >
        <DialogContent className="max-w-md p-6">
          <DialogHeader>
            <DialogTitle>Anulează sesiunea</DialogTitle>

            <DialogDescription>
              Ești sigur că vrei să anulezi sesiunea „{sessionToCancel?.title}”? Participanții
              înscriși nu vor mai putea accesa sala de studiu.
            </DialogDescription>

          </DialogHeader>

          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setSessionToCancel(null)}
              disabled={isCancelling}
            >
              Anulează
            </Button>

            <Button variant="destructive" onClick={() => void handleCancel()} disabled={isCancelling}>
              {isCancelling ? "Se anulează…" : "Anulează sesiunea"}
            </Button>

          </DialogFooter>

        </DialogContent>

      </Dialog>

    </>

  )
}
