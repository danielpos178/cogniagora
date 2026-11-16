import { createClient, createAdminClient } from "@/lib/supabase/server"
import { NextResponse } from "next/server"
import { parseJsonObject, getErrorMessage } from "@/lib/api-body"
import { parseLessonPayload } from "@/lib/lesson-payload"

export async function GET() {
  try {

    const supabase = await createClient()

    const {
      data: { user },
    } = await supabase.auth.getUser()

    if (!user) {
      console.error("No user found in GET request")
      return NextResponse.json({ error: "Neautentificat." }, { status: 401 })
    }

    const { data: profile, error: profileError } = await supabase
      .from("profiles")
      .select("role")
      .eq("id", user.id)
      .single()

    if (profileError) {
      console.error("Error fetching profile:", profileError)
      return NextResponse.json({ error: "Nu s-a putut încărca profilul utilizatorului." }, { status: 500 })
    }

    const isAdmin = profile.role === "admin"
    const isTeacher = profile.role === "teacher"
    if (!isAdmin && !isTeacher) {
      console.error("User is not admin or teacher:", profile)
      return NextResponse.json({ error: "Acces interzis: sunt necesare drepturi de administrator sau profesor." }, { status: 403 })
    }

    const supabaseAdmin = createAdminClient()

    let query = supabaseAdmin
      .from("lessons")
      .select(
        "id, title, description, content, content_path, difficulty, learning_style, xp_reward, estimated_duration, tags, is_published, created_by, created_at, updated_at",
      )
      .order("created_at", { ascending: false })
    if (isTeacher) {
      query = query.eq("created_by", user.id)
    }
    const { data, error } = await query

    if (error) {
      console.error("Error fetching lessons:", error)
      return NextResponse.json({ error: "Nu s-au putut încărca lecțiile." }, { status: 500 })
    }

    return NextResponse.json({ data })
  } catch (error: unknown) {
    console.error("Error in lessons route:", error)
    return NextResponse.json({ error: getErrorMessage(error, "Nu s-au putut încărca lecțiile.") }, { status: 500 })
  }
}

export async function POST(request: Request) {
  try {
    const supabase = await createClient()

    const {
      data: { user },
    } = await supabase.auth.getUser()

    if (!user) {
      console.error("No user found in POST request")
      return NextResponse.json({ error: "Neautentificat." }, { status: 401 })
    }

    const { data: profile, error: profileError } = await supabase
      .from("profiles")
      .select("role")
      .eq("id", user.id)
      .single()

    if (profileError) {
      console.error("Error fetching profile:", profileError)
      return NextResponse.json({ error: "Nu s-a putut încărca profilul utilizatorului." }, { status: 500 })
    }

    const isAdmin = profile.role === "admin"
    const isTeacher = profile.role === "teacher"
    if (!isAdmin && !isTeacher) {
      console.error("User is not admin or teacher:", profile)
      return NextResponse.json({ error: "Acces interzis: sunt necesare drepturi de administrator sau profesor." }, { status: 403 })
    }

    const body = await parseJsonObject(request)
    if (!body) {
      return NextResponse.json({ error: "Corp de cerere invalid: se aștepta un obiect JSON." }, { status: 400 })
    }

    const parsed = parseLessonPayload(body, { partial: false, allowCreatedBy: isAdmin })
    if (!parsed.ok) {
      return NextResponse.json({ error: parsed.error }, { status: 400 })
    }

    if (!parsed.data.title) {
      return NextResponse.json({ error: "title is required" }, { status: 400 })
    }

    const lessonData = {
      ...parsed.data,
      title: parsed.data.title,
      created_by: isTeacher ? user.id : (parsed.data.created_by ?? user.id),
    }

    const supabaseAdmin = createAdminClient()
    const { data, error } = await supabaseAdmin.from("lessons").insert(lessonData).select()

    if (error) {
      console.error("Error inserting lesson:", error)
      return NextResponse.json({ error: "Nu s-au putut încărca lecțiile." }, { status: 500 })
    }

    return NextResponse.json({ data }, { status: 201 })
  } catch (error: unknown) {
    console.error("Error in lessons POST route:", error)
    return NextResponse.json({ error: getErrorMessage(error, "Nu s-a putut crea lecția.") }, { status: 500 })
  }
}
