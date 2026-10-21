"use client"

import { useState, useEffect, useMemo, useRef } from "react"
import { useRouter, useSearchParams } from "next/navigation"
import Link from "next/link"
import { motion } from "framer-motion"
import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from "@/components/ui/tabs"
import { Input } from "@/components/ui/input"
import { Button } from "@/components/ui/button"
import {
  Search,
  SearchX,
  Users,
  Globe,
  Clock,
  Compass,
  X,
} from "lucide-react"
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { ToastAction } from "@/components/ui/toast/toast"
import { cn } from "@/lib/utils"
import { useToast } from "@/components/ui/use-toast"
import { CreateGroupButton } from "@/components/groups/create-group-button"
import { JoinGroupButton } from "@/components/groups/join-group-button"
import { GroupCard } from "@/components/groups/group-card"
import { ActivityFeed } from "@/components/groups/activity-feed"
import { LiveSessions } from "@/components/groups/live-sessions"

const tabTriggerClass = cn(
  "flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium shrink-0",
  "text-muted-foreground transition-colors duration-200",
  "hover:bg-accent/15 hover:text-foreground",
  "data-[state=active]:bg-accent data-[state=active]:text-accent-foreground",
  "data-[state=active]:hover:bg-accent/90 data-[state=active]:hover:text-accent-foreground",
  "data-[state=active]:shadow-sm",
)

type Tab = "mele" | "publice" | "live"

type PublicFilter = "all" | "discover" | "member"

type SortKey = "activitate" | "membri" | "nume"

const SORT_OPTIONS: Array<{ value: SortKey; label: string }> = [
  { value: "activitate", label: "Activitate recentă" },
  { value: "membri", label: "Cei mai mulți membri" },
  { value: "nume", label: "Nume (A–Z)" },
]

interface GrupuriHubProps {
  currentUserId: string
  myGroups: Array<{
    id: string
    name: string
    description: string | null
    topics: string[] | null
    is_private: boolean
    invite_code: string
    member_count?: number
    members?: Array<{
      user_id: string
      role: string
      joined_at: string
      profiles: { full_name: string | null; avatar_url: string | null } | null
    }>
  }>
  publicGroups: Array<{
    id: string
    name: string
    description: string | null
    topics: string[] | null
    is_private: boolean
    member_count: number
    is_member: boolean
    created_at: string
  }>
  recentActivity: Array<{
    id: string
    content: string
    activity_type: string
    points: number
    created_at: string
    group_id: string
    user_id: string
    groups: { id: string; name: string } | null
    profiles: { id: string; full_name: string | null; avatar_url: string | null } | null
  }>
  liveSessions: Array<{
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
  }>
}

interface JoinPublicResponse {
  success: boolean
  alreadyMember?: boolean
  groupId?: string
  error?: string
}

export function GrupuriHub({
  myGroups,
  publicGroups,
  recentActivity,
  liveSessions,
  currentUserId,
}: GrupuriHubProps) {
  const router = useRouter()
  const searchParams = useSearchParams()
  const { toast } = useToast()

  const [tab, setTab] = useState<Tab>(() => {
    const t = searchParams.get("tab")

    if (t === "descopera" || t === "publice") return "publice"
    if (t === "live") return "live"

    if (myGroups.length === 0 && publicGroups.some((g) => !g.is_member)) {
      return "publice"
    }
    return "mele"
  })

  const [publicFilter, setPublicFilter] = useState<PublicFilter>(() => {
    const t = searchParams.get("tab")
    if (t === "descopera") return "discover"
    const legacy = searchParams.get("memberFilter")
    if (legacy === "member") return "member"
    if (legacy === "non-member") return "discover"
    const f = searchParams.get("publicFilter")
    if (f === "discover" || f === "member") return f

    if (
      t === null &&
      myGroups.length === 0 &&
      publicGroups.some((g) => !g.is_member)
    ) {
      return "discover"
    }
    return "all"
  })

  const [sort, setSort] = useState<SortKey>(() => {
    const s = searchParams.get("sort")
    return s === "membri" || s === "nume" ? s : "activitate"
  })

  const [search, setSearch] = useState(searchParams.get("search") || "")
  const [debouncedSearch, setDebouncedSearch] = useState(search)
  const [isJoining, setIsJoining] = useState<Set<string>>(new Set())

  const [joinedIds, setJoinedIds] = useState<Set<string>>(new Set())
  const searchRef = useRef<HTMLInputElement>(null)

  const clearSearch = () => {
    setSearch("")
    searchRef.current?.focus()
  }

  useEffect(() => {
    const timer = setTimeout(() => setDebouncedSearch(search), 300)
    return () => clearTimeout(timer)
  }, [search])

  useEffect(() => {
    const params = new URLSearchParams(searchParams.toString())
    params.set("tab", tab)
    if (debouncedSearch) {
      params.set("search", debouncedSearch)
    } else {
      params.delete("search")
    }
    if (sort !== "activitate") {
      params.set("sort", sort)
    } else {
      params.delete("sort")
    }
    if (tab === "publice" && publicFilter !== "all") {
      params.set("publicFilter", publicFilter)
    } else {
      params.delete("publicFilter")
    }
    params.delete("memberFilter")
    const nextQuery = params.toString()
    if (nextQuery === searchParams.toString()) return
    router.replace(`/grupuri?${nextQuery}`, { scroll: false })
  }, [tab, publicFilter, debouncedSearch, sort, searchParams, router])

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key !== "/") return
      const target = e.target as HTMLElement | null
      const tag = target?.tagName
      if (
        tag === "INPUT" ||
        tag === "TEXTAREA" ||
        tag === "SELECT" ||
        target?.isContentEditable
      ) {
        return
      }
      e.preventDefault()
      searchRef.current?.focus()
    }
    window.addEventListener("keydown", onKeyDown)
    return () => window.removeEventListener("keydown", onKeyDown)
  }, [])

  const handleJoinPublic = async (groupId: string) => {
    setIsJoining((prev) => new Set([...prev, groupId]))

    setJoinedIds((prev) => new Set([...prev, groupId]))
    try {
      const response = await fetch("/api/groups/join-public", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ groupId }),
      })

      if (!response.ok) {
        const errorData = (await response.json().catch(() => ({}))) as {
          error?: string
        }
        throw new Error(errorData.error || "Nu s-a putut alătura grupului.")
      }

      const data = (await response.json()) as JoinPublicResponse
      if (!data.success) {
        throw new Error(data.error || "Nu s-a putut alătura grupului.")
      }

      toast({
        title: "Succes!",
        description: data.alreadyMember
          ? "Ești deja membru al acestui grup."
          : "Te-ai alăturat grupului cu succes.",
        action: (
          <ToastAction altText="Deschide grupul" asChild>
            <Link href={`/grupuri/${data.groupId ?? groupId}`}>Deschide grupul</Link>

          </ToastAction>

        ),
      })

      router.refresh()
    } catch (error) {

      setJoinedIds((prev) => {
        const next = new Set(prev)
        next.delete(groupId)
        return next
      })
      const message = error instanceof Error ? error.message : String(error)
      toast({
        title: "Eroare",
        description: message || "Nu s-a putut alătura grupului.",
        variant: "destructive",
      })
    } finally {
      setIsJoining((prev) => {
        const next = new Set(prev)
        next.delete(groupId)
        return next
      })
    }
  }

  const normalizeText = (value: string) =>
    value
      .toLowerCase()
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")

  const searchLower = normalizeText(debouncedSearch.trim())
  const matchesSearch = (group: {
    name: string
    description: string | null
    topics: string[] | null
  }) =>
    !searchLower ||
    normalizeText(group.name).includes(searchLower) ||
    normalizeText(group.description ?? "").includes(searchLower) ||
    (group.topics || []).some((t) => normalizeText(t).includes(searchLower))

  const lastActivityByGroup = useMemo(() => {
    const map = new Map<string, number>()
    for (const item of recentActivity) {
      if (!item.group_id) continue
      const ts = new Date(item.created_at).getTime()
      const prev = map.get(item.group_id) ?? 0
      if (ts > prev) map.set(item.group_id, ts)
    }
    return map
  }, [recentActivity])

  const memberCountOf = (g: { member_count?: number; members?: unknown[] }) =>
    g.member_count ?? g.members?.length ?? 0

  const { myGroupsFiltered, publicGroupsFiltered, discoverFiltered } = useMemo(() => {
    const sortGroups = <T extends { id: string; name: string; member_count?: number; members?: unknown[] }>(
      list: T[],
    ): T[] => {
      const byName = (a: T, b: T) => a.name.localeCompare(b.name, "ro")
      const byMembers = (a: T, b: T) => memberCountOf(b) - memberCountOf(a)
      const byActivity = (a: T, b: T) =>
        (lastActivityByGroup.get(b.id) ?? 0) - (lastActivityByGroup.get(a.id) ?? 0)

      return [...list].sort((a, b) => {
        if (sort === "nume") return byName(a, b) || byMembers(a, b)
        if (sort === "membri") return byMembers(a, b) || byActivity(a, b) || byName(a, b)
        return byActivity(a, b) || byMembers(a, b) || byName(a, b)
      })
    }

    return {
      myGroupsFiltered: sortGroups(myGroups.filter(matchesSearch)),
      publicGroupsFiltered: sortGroups(publicGroups.filter(matchesSearch)),
      discoverFiltered: sortGroups(
        publicGroups
          .filter((g) => !g.is_member && !joinedIds.has(g.id))
          .filter(matchesSearch),
      ),
    }

    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [myGroups, publicGroups, joinedIds, sort, lastActivityByGroup, searchLower])

  const activeGroupIds = useMemo(() => {
    const oneDayAgo = Date.now() - 24 * 60 * 60 * 1000
    return new Set(
      recentActivity
        .filter((item) => new Date(item.created_at).getTime() > oneDayAgo)
        .map((item) => item.group_id)
        .filter(Boolean),
    )
  }, [recentActivity])

  const memberPublicFiltered = publicGroupsFiltered.filter(
    (g) => g.is_member || joinedIds.has(g.id),
  )

  const visiblePublicGroups =
    publicFilter === "discover"
      ? discoverFiltered
      : publicFilter === "member"
        ? memberPublicFiltered
        : publicGroupsFiltered

  const publicFilterOptions: Array<{
    value: PublicFilter
    label: string
    count: number
  }> = [
    { value: "all", label: "Toate", count: publicGroupsFiltered.length },
    { value: "discover", label: "Disponibile", count: discoverFiltered.length },
    { value: "member", label: "În care sunt membru", count: memberPublicFiltered.length },
  ]

  const publicEmptyCopy =
    publicFilter === "discover"
      ? {
          title: "Nu există grupuri noi de descoperit",
          description:
            "Toate grupurile publice disponibile îți aparțin deja sau nu există grupuri publice în prezent.",
        }
      : publicFilter === "member"
        ? {
            title: "Nu ești membru în niciun grup public",
            description:
              "Grupurile publice la care te alături vor apărea aici. Răsfoiește grupurile disponibile mai jos.",
          }
        : {
            title: "Nu există grupuri publice",
            description: "În prezent nu sunt listate grupuri de studiu publice.",
          }

  const handleTopicSelect = (topic: string) => {
    setSearch(topic)
  }

  const liveCount = liveSessions.filter(
    (s) => s.status === "scheduled" || s.status === "live",
  ).length

  const tabs: Array<{
    value: Tab
    label: string
    ariaLabel: string
    icon: React.ElementType
    count: number
  }> = [
    { value: "mele", label: "Grupurile mele", ariaLabel: "Grupurile mele", icon: Users, count: myGroupsFiltered.length },
    { value: "publice", label: "Publice", ariaLabel: "Grupuri publice", icon: Globe, count: publicGroupsFiltered.length },
    { value: "live", label: "Live", ariaLabel: "Evenimente de grup și sesiuni live", icon: Clock, count: liveCount },
  ]

  return (
    <div>

      <div aria-hidden className="pointer-events-none fixed -z-10 top-40 left-20 w-40 h-40 bg-primary/10 rounded-full opacity-30 animate-pulse" />
      <div aria-hidden className="pointer-events-none fixed -z-10 bottom-20 right-40 w-60 h-60 bg-accent/10 rounded-full opacity-30 animate-pulse" />
      <div aria-hidden className="pointer-events-none fixed -z-10 top-1/3 right-1/4 w-20 h-20 bg-primary/10 rotate-45 opacity-30" />

      <div className="flex items-center gap-3 mb-2">
        <Users className="h-6 w-6 text-foreground/50" />
        <h1 className="text-3xl font-bold tracking-tight">Grupuri de studiu</h1>

      </div>

      <p className="text-foreground/70 mb-6">
        Învață împreună, colaborează la proiecte și atinge obiectivele alături
        de comunitate.
      </p>

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center mb-6">
        {tab !== "live" && (
          <>
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                ref={searchRef}
                placeholder="Caută grupuri sau subiecte…"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Escape") setSearch("")
                }}
                className="pl-9 pr-9"
                aria-label="Caută grupuri"
              />
              {search ? (
                <button
                  onClick={clearSearch}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground transition-colors hover:text-foreground"
                  aria-label="Șterge căutarea"
                >
                  <X className="h-4 w-4" />
                </button>

              ) : (
                <kbd
                  aria-hidden
                  className="pointer-events-none absolute right-3 top-1/2 hidden -translate-y-1/2 items-center rounded border border-border bg-muted px-1.5 text-[11px] font-medium text-muted-foreground sm:inline-flex"
                >
                  /

                </kbd>

              )}
            </div>

            <Select
              value={sort}
              onValueChange={(value) => setSort(value as SortKey)}
            >
              <SelectTrigger className="w-full sm:w-48 shrink-0" aria-label="Sortează grupurile">
                <SelectValue />
              </SelectTrigger>

              <SelectContent>
                {SORT_OPTIONS.map((option) => (
                  <SelectItem key={option.value} value={option.value}>
                    {option.label}
                  </SelectItem>

                ))}
              </SelectContent>

            </Select>

          </>

        )}
        <div className={cn("flex gap-2 shrink-0", tab === "live" && "sm:ml-auto")}>
          <CreateGroupButton />
          <JoinGroupButton />
        </div>

      </div>

      <Tabs value={tab} onValueChange={(value) => setTab(value as Tab)}>
        <TabsList className="flex h-auto w-full items-center justify-start gap-2 rounded-xl border border-border/60 bg-muted/50 p-1 mb-8 overflow-x-auto">
          {tabs.map(({ value, label, ariaLabel, icon: Icon, count }) => {
            const isActive = tab === value
            return (
              <TabsTrigger
                key={value}
                value={value}
                aria-label={
                  count > 0 ? `${ariaLabel}, ${count} ${value === "live" ? (count === 1 ? "eveniment" : "evenimente") : count === 1 ? "grup" : "grupuri"}` : ariaLabel
                }
                className={tabTriggerClass}
              >
                <Icon className="w-5 h-5 shrink-0" />
                {label}
                {count > 0 && (
                  <span
                    className={cn(
                      "ml-1 inline-flex h-5 min-w-5 items-center justify-center rounded-full px-1 text-[11px] font-semibold tabular-nums",
                      isActive
                        ? "bg-accent-foreground/20 text-accent-foreground"
                        : "bg-accent/15 text-muted-foreground",
                    )}
                  >
                    {count}
                  </span>

                )}
              </TabsTrigger>

            )
          })}
        </TabsList>

        <TabsContent value="mele" className="mt-0">
          <TabPanel>
            <GroupListSection
              icon={Users}
              emptyTitle="Nu ești membru în niciun grup"
              emptyDescription="Creează un grup nou sau alătură-te unui grup existent cu un cod de invitație."
              groups={myGroupsFiltered}
              searchQuery={debouncedSearch}
              onClearSearch={clearSearch}
              renderGroup={(group) => (
                <GroupCard
                  key={group.id}
                  group={{
                    id: group.id,
                    name: group.name,
                    description: group.description,
                    topics: group.topics ?? null,
                    is_private: group.is_private,
                    member_count: group.member_count,
                    members: group.members,
                  }}
                  isMember
                  joining={isJoining.has(group.id)}
                  onTopicSelect={handleTopicSelect}
                  hasRecentActivity={activeGroupIds.has(group.id)}
                />
              )}
              emptyActions={
                <div className="flex flex-wrap gap-2 justify-center items-center">
                  <CreateGroupButton />
                  <JoinGroupButton />
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => {
                      setTab("publice")
                      setPublicFilter("discover")
                    }}
                  >
                    <Compass className="mr-2 h-4 w-4" />
                    Descoperă grupuri publice
                  </Button>

                </div>

              }
            />
          </TabPanel>

        </TabsContent>

        <TabsContent value="publice" className="mt-0">
          <TabPanel>
            <div
              className="flex flex-wrap gap-2 mb-4"
              role="group"
              aria-label="Filtrează grupurile publice după apartenență"
            >
              {publicFilterOptions.map((option) => (
                <Button
                  key={option.value}
                  type="button"
                  size="sm"
                  variant={publicFilter === option.value ? "default" : "outline"}
                  aria-pressed={publicFilter === option.value}
                  onClick={() => setPublicFilter(option.value)}
                >
                  {option.label}
                  {option.count > 0 && (
                    <span className="ml-1.5 tabular-nums text-xs opacity-80">
                      {option.count}
                    </span>

                  )}
                </Button>

              ))}
            </div>

            <GroupListSection
              icon={Globe}
              emptyTitle={publicEmptyCopy.title}
              emptyDescription={publicEmptyCopy.description}
              groups={visiblePublicGroups}
              searchQuery={debouncedSearch}
              onClearSearch={clearSearch}
              renderGroup={(group) => (
                <GroupCard
                  key={group.id}
                  group={{
                    id: group.id,
                    name: group.name,
                    description: group.description,
                    topics: group.topics ?? null,
                    is_private: group.is_private,
                    member_count: group.member_count,
                  }}
                  isMember={group.is_member}
                  joining={isJoining.has(group.id)}
                  onJoin={handleJoinPublic}
                  onTopicSelect={handleTopicSelect}
                  hasRecentActivity={activeGroupIds.has(group.id)}
                />
              )}
              emptyActions={
                <div className="flex flex-col sm:flex-row gap-2 justify-center items-center">
                  <CreateGroupButton />
                  {publicFilter !== "all" && (
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => setPublicFilter("all")}
                    >
                      <Globe className="mr-2 h-4 w-4" />
                      Vezi toate grupurile publice
                    </Button>

                  )}
                </div>

              }
            />
          </TabPanel>

        </TabsContent>

        <TabsContent value="live" className="mt-0">
          <TabPanel>
            <LiveSessions
              sessions={liveSessions}
              currentUserId={currentUserId}
              candidateGroups={myGroups.map((g) => ({
                id: g.id,
                name: g.name,
                is_private: g.is_private,
              }))}
            />
          </TabPanel>

        </TabsContent>

      </Tabs>

      {recentActivity.length > 0 && (
        <div className="mt-10">
          <ActivityFeed items={recentActivity} />
        </div>

      )}
    </div>

  )
}

function TabPanel({ children }: { children: React.ReactNode }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.2, ease: "easeOut" }}
    >
      {children}
    </motion.div>

  )
}

interface GroupListSectionProps<T> {
  icon: React.ElementType
  emptyTitle: string
  emptyDescription: string
  groups: T[]
  searchQuery: string
  onClearSearch: () => void
  renderGroup: (group: T) => React.ReactNode
  emptyActions: React.ReactNode
}

function GroupListSection<T>({
  icon: Icon,
  emptyTitle,
  emptyDescription,
  groups,
  searchQuery,
  onClearSearch,
  renderGroup,
  emptyActions,
}: GroupListSectionProps<T>) {
  if (groups.length === 0 && searchQuery) {
    return (
      <Card className="border-2 border-dashed border-border/60 bg-muted/30 text-center py-16">
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-muted mb-4">
          <SearchX className="h-6 w-6 text-muted-foreground" />
        </div>

        <CardHeader>
          <CardTitle className="text-lg font-semibold">
            Niciun rezultat pentru „{searchQuery}”
          </CardTitle>

        </CardHeader>

        <CardContent className="p-6 pt-0">
          <p className="text-muted-foreground mb-6">
            Niciun grup nu corespunde căutării. Încearcă alt termen sau
            șterge căutarea pentru a vedea toate grupurile.
          </p>

          <Button variant="outline" size="sm" onClick={onClearSearch}>
            <X className="mr-2 h-4 w-4" />
            Șterge căutarea
          </Button>

        </CardContent>

      </Card>

    )
  }

  if (groups.length === 0) {
    return (
      <Card className="border-2 border-dashed border-border/60 bg-muted/30 text-center py-16">
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-muted mb-4">
          <Icon className="h-6 w-6 text-muted-foreground" />
        </div>

        <CardHeader>
          <CardTitle className="text-lg font-semibold">{emptyTitle}</CardTitle>

        </CardHeader>

        <CardContent className="p-6 pt-0">
          <p className="text-muted-foreground mb-6">{emptyDescription}</p>

          <div className="flex flex-col sm:flex-row gap-2 justify-center items-center">
            {emptyActions}
          </div>

        </CardContent>

      </Card>

    )
  }

  return (
    <div>
      {searchQuery && (
        <div aria-live="polite" className="mb-4 flex items-center justify-between gap-3">
          <p className="text-sm text-muted-foreground">
            {groups.length === 1
              ? "1 grup găsit"
              : `${groups.length} grupuri găsite`}{" "}
            pentru „{searchQuery}”
          </p>

          <Button variant="ghost" size="sm" onClick={onClearSearch} className="shrink-0">
            <X className="mr-1.5 h-4 w-4" />
            Șterge căutarea
          </Button>

        </div>

      )}
      <div className="grid gap-4 sm:grid-cols-2">
        {groups.map((group) => renderGroup(group))}
      </div>

    </div>

  )
}
