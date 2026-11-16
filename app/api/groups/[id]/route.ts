import { createClient } from "@/lib/supabase/server"
import { NextResponse } from "next/server"
import type { Tables } from "@/types/supabase"
import { validateTopics } from "@/lib/group-topics"
import { parseJsonObject } from "@/lib/api-body"

interface GroupMember {
  id: string
  user_id: string
  role: string
  joined_at: string
  profile?: {
    id: string
    full_name: string | null
    first_name: string | null
    last_name: string | null
    xp: number | null
    streak: number | null
    learning_style: string | null
  } | null
}

type GroupWithMembers = Tables<"groups">["Row"] & {
  members: GroupMember[]
}

const UUID_RE =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i
const POSTS_LIMIT = 50

function fallbackName(userId: string) {
  return `Utilizator ${userId.substring(0, 4)}`
}

export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  if (!UUID_RE.test(id)) {
    return NextResponse.json({ error: "Identificator de grup invalid." }, { status: 400 })
  }
  const supabase = await createClient()

  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) {
    return NextResponse.json({ error: "Neautentificat." }, { status: 401 })
  }

  const { data: groupData, error } = await supabase
    .from("groups")
    .select(`
      id, name, description, topics, is_private, created_by, created_at, updated_at,
      members:group_members(
        id, user_id, role, joined_at,
        profiles (
          id, full_name, first_name, last_name, xp, streak, learning_style
        )
      )
    `)
    .eq("id", id)
    .single()

  if (error || !groupData) {
    const code = (error as { code?: string } | null)?.code
    if (code === "PGRST116") {
      return NextResponse.json({ error: "Grupul nu a fost găsit." }, { status: 404 })
    }
    console.error("Error fetching group:", error)
    return NextResponse.json({ error: "Nu s-a putut încărca grupul." }, { status: 500 })
  }

  const group = groupData as unknown as GroupWithMembers & Record<string, unknown>

  const isMember = group.members?.some((member) => member.user_id === user.id) ?? false
  if (!isMember && group.is_private) {
    return NextResponse.json(
      { error: "Acest grup este privat și nu ești membru." },
      { status: 403 },
    )
  }

  const memberUserIds = group.members.map((member) => member.user_id)

  const { data: lessonsData, error: lessonsError } = await supabase
    .from("lesson_progress")
    .select("user_id")
    .in("user_id", memberUserIds)
    .eq("completed", true)

  if (lessonsError) {
    console.error("Error fetching lessons data:", lessonsError)
  }

  const lessonsCompletedMap: Record<string, number> = {}
  for (const item of lessonsData ?? []) {
    lessonsCompletedMap[item.user_id] = (lessonsCompletedMap[item.user_id] ?? 0) + 1
  }

  const { data: postsData, error: postsError } = await supabase
    .from("group_posts")
    .select("id, content, created_at, user_id, likes, comments")
    .eq("group_id", id)
    .order("created_at", { ascending: false })
    .limit(POSTS_LIMIT)

  if (postsError) {
    console.error("Error fetching group posts:", postsError)
  }

  const posts = postsData ?? []

  const likedPostIds = new Set<string>()
  if (posts.length > 0) {
    const { data: likesData, error: likesError } = await supabase
      .from("group_post_likes")
      .select("post_id")
      .eq("user_id", user.id)
      .in("post_id", posts.map((p) => p.id))
    if (likesError) {
      console.error("Error fetching post likes:", likesError)
    }
    likesData?.forEach((l) => likedPostIds.add(l.post_id))
  }

  const membersWithProfiles = group.members.map((member) => ({
    ...member,
    profile: {
      full_name: member.profile?.full_name || fallbackName(member.user_id),
      first_name: member.profile?.first_name,
      last_name: member.profile?.last_name,
      xp: member.profile?.xp || 0,
      streak: member.profile?.streak || 0,
      learning_style: member.profile?.learning_style,
    },
  }))

  const leaderboardData = group.members.map((member) => ({
    userId: member.user_id,
    name: member.profile?.full_name || fallbackName(member.user_id),
    full_name: member.profile?.full_name,
    xp: member.profile?.xp || 0,
    streak: member.profile?.streak || 0,
    lessonsCompleted: lessonsCompletedMap[member.user_id] || 0,
  }))

  const profilesMap = new Map<string, GroupMember["profile"]>()
  for (const member of group.members) {
    if (member.profile) profilesMap.set(member.user_id, member.profile)
  }

  const postsWithAuthors = posts.map((post) => {
    const profile = profilesMap.get(post.user_id)
    return {
      ...post,
      user_liked: likedPostIds.has(post.id),
      author: {
        id: post.user_id,
        name: profile?.full_name || fallbackName(post.user_id),
        learning_style: profile?.learning_style ?? null,
      },
    }
  })

  return NextResponse.json({
    group: {
      ...group,

      invite_code: isMember ? ((group as { invite_code?: string }).invite_code ?? null) : null,
      members: membersWithProfiles,
    },
    leaderboard: leaderboardData,
    posts: postsWithAuthors,
    isMember,
  })
}

export async function PUT(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  if (!UUID_RE.test(id)) {
    return NextResponse.json({ error: "Identificator de grup invalid." }, { status: 400 })
  }
  const supabase = await createClient()

  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) {
    return NextResponse.json({ error: "Neautentificat." }, { status: 401 })
  }

  try {
    const body = (await parseJsonObject(request)) ?? {}
    const name = typeof body.name === "string" ? body.name.trim() : ""
    const description =
      typeof body.description === "string" ? body.description.trim() : ""
    const isPrivate = body.isPrivate === false ? false : true

    if (!name) {
      return NextResponse.json({ error: "Numele grupului este obligatoriu." }, { status: 400 })
    }
    if (name.length > 120) {
      return NextResponse.json(
        { error: "Numele grupului poate avea cel mult 120 de caractere." },
        { status: 400 },
      )
    }
    if (description.length > 1000) {
      return NextResponse.json(
        { error: "Descrierea poate avea cel mult 1000 de caractere." },
        { status: 400 },
      )
    }

    const topicsResult = validateTopics(body.topics)
    if (!topicsResult.ok) {
      return NextResponse.json({ error: topicsResult.error }, { status: 400 })
    }

    let { data: group, error } = await supabase.rpc("update_group", {
      p_group_id: id,
      p_name: name,
      p_description: description || null,
      p_is_private: isPrivate,
      p_topics: topicsResult.topics,
    } as never)

    if (error && (error as { code?: string }).code === "PGRST202") {
      console.warn("update_group topics overload not deployed yet; updating without topics")
      ;({ data: group, error } = await supabase.rpc("update_group", {
        p_group_id: id,
        p_name: name,
        p_description: description || null,
        p_is_private: isPrivate,
      }))
    }

    if (error) {
      const code = (error as { code?: string }).code
      if (code === "42501") {
        return NextResponse.json(
          { error: "Doar proprietarul sau administratorii grupului pot face această modificare." },
          { status: 403 },
        )
      }
      console.error("Error updating group:", error)
      return NextResponse.json({ error: "Grupul nu a putut fi actualizat." }, { status: 500 })
    }

    return NextResponse.json({ group })
  } catch (error) {
    console.error("Error processing request:", error)
    return NextResponse.json({ error: "Cerere invalidă." }, { status: 400 })
  }
}

export async function DELETE(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  if (!UUID_RE.test(id)) {
    return NextResponse.json({ error: "Identificator de grup invalid." }, { status: 400 })
  }
  const supabase = await createClient()

  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) {
    return NextResponse.json({ error: "Neautentificat." }, { status: 401 })
  }

  const { error } = await supabase.rpc("delete_group", {
    p_group_id: id,
  })

  if (error) {
    const code = (error as { code?: string }).code
    if (code === "42501") {
      return NextResponse.json(
        { error: "Doar proprietarul grupului poate șterge grupul." },
        { status: 403 },
      )
    }
    console.error("Error deleting group:", error)
    return NextResponse.json({ error: "Grupul nu a putut fi șters." }, { status: 500 })
  }

  return NextResponse.json({ success: true })
}
