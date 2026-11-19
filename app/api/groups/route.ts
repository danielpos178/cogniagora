import { createClient } from "@/lib/supabase/server"
import { NextResponse } from "next/server"
import { validateTopics } from "@/lib/group-topics"
import { parseJsonObject } from "@/lib/api-body"

export async function GET() {
  const supabase = await createClient()

  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) {
    return NextResponse.json({ error: "Neautentificat." }, { status: 401 })
  }

  const { data: userGroups, error: userGroupsError } = await supabase
    .from("group_members")
    .select("group_id")
    .eq("user_id", user.id)

  if (userGroupsError) {
    console.error("Error fetching user groups:", userGroupsError)
    return NextResponse.json({ error: "Nu s-au putut încărca grupurile." }, { status: 500 })
  }

  const groupIds = userGroups.map((group) => group.group_id)

  if (groupIds.length === 0) {
    return NextResponse.json({ groups: [] })
  }

  const { data: groups, error: groupsError } = await supabase
    .from("groups")
    .select(`
      id, name, description, topics, is_private, created_by, created_at, updated_at,
      members:group_members(
        user_id,
        role,
        profiles:user_id(
          full_name
        )
      )
    `)
    .in("id", groupIds)

  if (groupsError) {
    console.error("Error fetching groups:", groupsError)
    return NextResponse.json({ error: "Nu s-au putut încărca grupurile." }, { status: 500 })
  }

  return NextResponse.json({ groups })
}

export async function POST(request: Request) {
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

    let { data: group, error } = await supabase.rpc("create_group", {
      p_name: name,
      p_description: description || null,
      p_is_private: isPrivate,
      p_topics: topicsResult.topics,
    } as never)

    if (error && (error as { code?: string }).code === "PGRST202") {
      console.warn("create_group topics overload not deployed yet; creating without topics")
      ;({ data: group, error } = await supabase.rpc("create_group", {
        p_name: name,
        p_description: description || null,
        p_is_private: isPrivate,
      }))
    }

    if (error) {
      console.error("Error creating group:", error)
      return NextResponse.json({ error: "Nu s-a putut crea grupul." }, { status: 500 })
    }

    return NextResponse.json({ group }, { status: 201 })
  } catch (error) {
    console.error("Error processing request:", error)
    return NextResponse.json({ error: "Cerere invalidă." }, { status: 400 })
  }
}
