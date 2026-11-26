import { createClient } from "@/lib/supabase/server"
import { redirect } from "next/navigation"
import Layout from "@/components/layout"
import { GroupDetails } from "@/components/groups/group-details"
import { GroupLeaderboard } from "@/components/groups/group-leaderboard"
import { GroupMembers } from "@/components/groups/group-members"
import { GroupPosts } from "@/components/groups/group-posts"
import { GroupTabs, type GroupTab } from "@/components/groups/group-tabs"
import Link from "next/link"
import { ArrowLeft, ChevronRight } from "lucide-react"

interface GroupMember {
  id: string
  user_id: string
  role: string
  joined_at: string
  profile: {
    full_name: string | null
    first_name: string | null
    last_name: string | null
    xp: number | null
    streak: number | null
    learning_style: string | null
    avatar_url: string | null
  }
}

interface GroupPageData {
  group: {
    id: string
    name: string
    description: string | null
    topics?: string[] | null
    is_private: boolean
    invite_code: string | null
    created_by: string
    created_at: string
    updated_at: string
    members: GroupMember[]
  }
  isMember: boolean
  leaderboard: Array<{
    userId: string
    name: string
    full_name: string | null
    xp: number | null
    streak: number | null
    lessonsCompleted: number
  }>
  posts: Array<{
    id: string
    content: string
    created_at: string
    user_id: string
    likes: number
    comments: unknown
    user_liked?: boolean
    author: {
      id: string
      name: string
      avatar_url?: string | null
      learning_style: string | null
    }
  }>
}

function parseGroupTab(value: string | string[] | undefined): GroupTab {
  if (value === "members" || value === "posts" || value === "leaderboard") {
    return value
  }
  return "leaderboard"
}

export default async function GroupPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>
  searchParams: Promise<{ tab?: string | string[] }>
}) {
  const { id } = await params
  const { tab: tabParam } = await searchParams
  const initialTab = parseGroupTab(tabParam)

  const supabase = await createClient()

  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) {
    redirect("/login")
  }

  const { data, error } = await supabase.rpc("get_group_page", { p_group_id: id })

  if (error || !data) {

    redirect("/grupuri")
  }

  const pageData = data as unknown as GroupPageData
  const group = pageData.group
  const isMember = pageData.isMember

  const memberRecord = group.members.find((member) => member.user_id === user.id)
  const userRole = memberRecord?.role || null

  return (
    <Layout>
      <div className="container mx-auto px-4 py-8">
        <div className="max-w-4xl mx-auto">

        <div aria-hidden className="pointer-events-none fixed -z-10 top-40 left-20 w-40 h-40 bg-primary/10 rounded-full opacity-30 animate-pulse" />
        <div aria-hidden className="pointer-events-none fixed -z-10 bottom-20 right-40 w-60 h-60 bg-accent/10 rounded-full opacity-30 animate-pulse" />
        <div aria-hidden className="pointer-events-none fixed -z-10 top-1/3 right-1/4 w-20 h-20 bg-primary/10 rotate-45 opacity-30" />

        <nav aria-label="breadcrumb" className="flex items-center gap-1.5 text-sm text-muted-foreground mb-6 min-w-0">
          <Link
            href="/grupuri"
            className="flex items-center shrink-0 hover:text-foreground transition-colors"
          >
            <ArrowLeft className="h-4 w-4 mr-1.5" />
            Grupuri
          </Link>

          <ChevronRight className="h-3.5 w-3.5 shrink-0" aria-hidden />
          <span className="truncate font-medium text-foreground" aria-current="page">
            {group.name}
          </span>

        </nav>

        <section className="mb-6">
          <GroupDetails
            group={group}
            isMember={isMember}
            userRole={userRole}
            memberCount={group.members.length}
            currentUserId={user.id}
          />
        </section>

        <GroupTabs
          key={initialTab}
          groupId={id}
          initialTab={initialTab}
          memberCount={group.members.length}
          postCount={pageData.posts.length || 0}
          leaderboard={
            <GroupLeaderboard
              leaderboard={pageData.leaderboard.map((entry) => ({
                ...entry,
                full_name: entry.full_name ?? undefined,
                xp: entry.xp ?? 0,
                streak: entry.streak ?? 0,
              }))}
              groupId={id}
              currentUserId={user.id}
            />
          }
          members={
            <GroupMembers
              members={group.members}
              groupId={id}
              userRole={userRole}
              currentUserId={user.id}
            />
          }
          posts={
            <GroupPosts
              posts={pageData.posts}
              groupId={id}
              isMember={isMember}
              currentUserId={user.id}
              isGroupAdmin={userRole === "owner" || userRole === "admin"}
            />
          }
        />
        </div>

      </div>

    </Layout>

  )
}
