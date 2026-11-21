import { createClient } from "@/lib/supabase/server"
import { NextResponse } from "next/server"
import { parseJsonObject } from "@/lib/api-body"

const UUID_RE =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i
const TITLE_MAX = 200
const DESCRIPTION_MAX = 1000
const MAX_PARTICIPANTS_LIMIT = 200
const MAX_DURATION_MS = 24 * 60 * 60 * 1000

export async function GET() {
  const supabase = await createClient()

  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) {
    return NextResponse.json({ error: "Neautentificat." }, { status: 401 })
  }

  const { data, error } = await supabase.rpc("get_live_sessions")

  if (error) {
    console.error("Error fetching live sessions:", error)
    return NextResponse.json(
      { error: "Nu s-au putut încărca sesiunile live." },
      { status: 500 }
    )
  }

  return NextResponse.json({ liveSessions: data || [] })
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

    const groupId = typeof body.groupId === "string" ? body.groupId : ""
    const title = typeof body.title === "string" ? body.title.trim() : ""
    const description =
      typeof body.description === "string" ? body.description.trim() : ""
    const startsAtRaw = typeof body.startsAt === "string" ? body.startsAt : ""
    const endsAtRaw =
      typeof body.endsAt === "string" && body.endsAt ? body.endsAt : null

    if (!UUID_RE.test(groupId)) {
      return NextResponse.json(
        { error: "Grupul selectat este invalid." },
        { status: 400 },
      )
    }
    if (!title) {
      return NextResponse.json({ error: "Titlul sesiunii este obligatoriu." }, { status: 400 })
    }
    if (title.length > TITLE_MAX) {
      return NextResponse.json(
        { error: `Titlul poate avea cel mult ${TITLE_MAX} de caractere.` },
        { status: 400 },
      )
    }
    if (description.length > DESCRIPTION_MAX) {
      return NextResponse.json(
        { error: `Descrierea poate avea cel mult ${DESCRIPTION_MAX} de caractere.` },
        { status: 400 },
      )
    }

    const startsAt = new Date(startsAtRaw)
    if (!startsAtRaw || Number.isNaN(startsAt.getTime())) {
      return NextResponse.json(
        { error: "Data și ora de începere sunt obligatorii și trebuie să fie valide." },
        { status: 400 },
      )
    }

    if (startsAt.getTime() < Date.now() - 60_000) {
      return NextResponse.json(
        { error: "Data de începere trebuie să fie în viitor." },
        { status: 400 },
      )
    }

    let endsAt: Date | null = null
    if (endsAtRaw) {
      endsAt = new Date(endsAtRaw)
      if (Number.isNaN(endsAt.getTime())) {
        return NextResponse.json(
          { error: "Data de încheiere este invalidă." },
          { status: 400 },
        )
      }
      if (endsAt.getTime() <= startsAt.getTime()) {
        return NextResponse.json(
          { error: "Data de încheiere trebuie să fie după data de începere." },
          { status: 400 },
        )
      }
      if (endsAt.getTime() - startsAt.getTime() > MAX_DURATION_MS) {
        return NextResponse.json(
          { error: "O sesiune poate dura cel mult 24 de ore." },
          { status: 400 },
        )
      }
    }

    let maxParticipants: number | null = null
    if (body.maxParticipants !== null && body.maxParticipants !== undefined && body.maxParticipants !== "") {
      const parsed =
        typeof body.maxParticipants === "number"
          ? body.maxParticipants
          : Number(body.maxParticipants)
      if (!Number.isInteger(parsed) || parsed < 2 || parsed > MAX_PARTICIPANTS_LIMIT) {
        return NextResponse.json(
          {
            error: `Numărul maxim de participanți trebuie să fie un întreg între 2 și ${MAX_PARTICIPANTS_LIMIT}.`,
          },
          { status: 400 },
        )
      }
      maxParticipants = parsed
    }

    const { data: membership, error: memberError } = await supabase
      .from("group_members")
      .select("role")
      .eq("group_id", groupId)
      .eq("user_id", user.id)
      .maybeSingle()

    if (memberError || !membership) {
      return NextResponse.json(
        { error: "Poți programa o sesiune doar într-un grup al cărui membru ești." },
        { status: 403 }
      )
    }

    const { data: session, error } = await supabase
      .from("live_sessions")
      .insert({
        group_id: groupId,
        title,
        description: description || null,
        starts_at: startsAt.toISOString(),
        ends_at: endsAt ? endsAt.toISOString() : null,
        max_participants: maxParticipants,
        created_by: user.id,
        status: "scheduled",
      })
      .select()
      .single()

    if (error) {
      console.error("Error creating live session:", error)
      return NextResponse.json(
        { error: "Nu s-a putut crea sesiunea live." },
        { status: 500 }
      )
    }

    return NextResponse.json({ liveSession: session }, { status: 201 })
  } catch (error) {
    console.error("Error processing live session creation:", error)
    return NextResponse.json({ error: "Cerere invalidă." }, { status: 400 })
  }
}
