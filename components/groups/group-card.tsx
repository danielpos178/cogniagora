"use client"

import Link from "next/link"
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Avatar, AvatarImage, AvatarFallback } from "@/components/ui/avatar"
import { Button } from "@/components/ui/button"
import {
  ArrowRight,
  Globe,
  Lock,
  Loader2,
  Users,
} from "lucide-react"

interface GroupMember {
  user_id: string
  role: string
  joined_at: string
  profiles: {
    full_name: string | null
    avatar_url: string | null
  } | null
}

interface GroupCardProps {
  group: {
    id: string
    name: string
    description: string | null
    topics: string[] | null
    is_private: boolean
    member_count?: number
    members?: GroupMember[]
    created_at?: string
  }

  isMember?: boolean

  joining?: boolean

  onJoin?: (groupId: string) => void | Promise<void>

  onTopicSelect?: (topic: string) => void

  hasRecentActivity?: boolean
}

export function GroupCard({
  group,
  isMember = false,
  joining = false,
  onJoin,
  onTopicSelect,
  hasRecentActivity = false,
}: GroupCardProps) {
  const memberCount = group.member_count ?? group.members?.length ?? 0
  const displayMembers = (group.members || []).slice(0, 3)
  const isPublic = !group.is_private
  const canJoin = isPublic && !isMember && !!onJoin

  const handleJoin = () => {
    if (canJoin) {
      void onJoin?.(group.id)
    }
  }

  const isLoadingJoin = joining && canJoin

  return (
    <Card className="h-full flex flex-col overflow-hidden rounded-xl border-border/60 transition-colors duration-200 hover:border-accent/40 hover:shadow-sm group">
      <CardHeader className="pb-3">
        <div className="flex justify-between items-start gap-2">
          <CardTitle className="text-base font-semibold">
            {isMember ? (
              <Link
                href={`/grupuri/${group.id}`}
                aria-label={`Deschide grupul ${group.name}`}
                className="transition-colors hover:text-accent hover:underline hover:underline-offset-4"
              >
                {group.name}
              </Link>

            ) : (
              group.name
            )}
          </CardTitle>

          <Badge
            variant="outline"
            className="flex items-center gap-1 text-xs border-transparent bg-muted/60 text-muted-foreground px-2 py-0.5 shrink-0"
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

        {group.description && (
          <CardDescription className="line-clamp-2 mt-1.5">
            {group.description}
          </CardDescription>

        )}
        {(group.topics || []).length > 0 && (
          <div className="flex flex-wrap gap-1.5 mt-3">
            {(group.topics || []).slice(0, 4).map((topic) =>
              onTopicSelect ? (
                <button
                  key={topic}
                  type="button"
                  onClick={() => onTopicSelect(topic)}
                  aria-label={`Filtrează după subiectul ${topic}`}
                  className="inline-flex items-center rounded-full border border-transparent bg-muted/50 px-2.5 py-0.5 text-xs font-semibold text-muted-foreground transition-colors hover:bg-accent hover:text-accent-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                  {topic}
                </button>

              ) : (
                <Badge
                  key={topic}
                  variant="outline"
                  className="text-xs border-transparent bg-muted/50 text-muted-foreground"
                >
                  {topic}
                </Badge>

              ),
            )}
          </div>

        )}
        {hasRecentActivity && (
          <div className="flex items-center gap-1.5 mt-3 text-xs font-medium text-primary">
            <span
              className="relative flex h-1.5 w-1.5 rounded-full bg-primary after:absolute after:inset-0 after:rounded-full after:bg-primary after:animate-pulse"
              aria-label="Activ recent"
            />
            Activ recent
          </div>

        )}
      </CardHeader>

      <CardContent className="flex-grow">
        <div className="flex items-center gap-2 text-sm text-muted-foreground mb-4">
          <Users className="h-4 w-4 shrink-0" />
          <span className="font-medium">{memberCount}</span> <span>membru{memberCount !== 1 ? "i" : ""}</span>
        </div>

        {displayMembers.length > 0 && (
          <div className="flex items-center gap-1 mb-4">
            {displayMembers.map((m) => (
              <Avatar
                key={m.user_id}
                className="h-8 w-8 -ml-1 border border-background first:ml-0 shadow-sm"
              >
                {m.profiles?.avatar_url ? (
                  <AvatarImage
                    src={m.profiles.avatar_url}
                    alt={m.profiles.full_name || "Membru"}
                  />
                ) : (
                  <AvatarFallback>
                    {(m.profiles?.full_name || "Utilizator").charAt(0)}
                  </AvatarFallback>

                )}
              </Avatar>

            ))}
            {memberCount > displayMembers.length && (
              <div className="h-8 w-8 rounded-full bg-muted flex items-center justify-center text-xs font-medium border border-background shadow-sm">
                +{memberCount - displayMembers.length}
              </div>

            )}
          </div>

        )}
      </CardContent>

      <CardFooter className="mt-auto border-t border-border/60 pt-4">
        {isMember ? (
          <Button asChild className="w-full" size="sm" variant="default">
            <Link href={`/grupuri/${group.id}`} aria-label={`Intră în grupul ${group.name}`}>
              Intră în grup <ArrowRight className="ml-2 h-4 w-4" />
            </Link>

          </Button>

        ) : canJoin ? (
          <Button
            onClick={handleJoin}
            className="w-full"
            size="sm"
            disabled={isLoadingJoin}
            aria-label={`Alătură-te grupului ${group.name}`}
          >
            {isLoadingJoin ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                Se alătură…
              </>

            ) : (
              <>
                <ArrowRight className="mr-2 h-4 w-4" />
                Alătură-te
              </>

            )}
          </Button>

        ) : (
          <Button className="w-full" size="sm" variant="outline" disabled>
            <Lock className="mr-2 h-3.5 w-3.5" />
            Cod de invitație necesar
          </Button>

        )}
      </CardFooter>

    </Card>

  )
}
