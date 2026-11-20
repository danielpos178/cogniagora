import { type NextRequest, NextResponse } from "next/server"
import { createClient } from "@/lib/supabase/server"
import { parseJsonObject } from "@/lib/api-body"

export async function GET(request: NextRequest) {
  const supabase = await createClient()

  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser()

  if (authError || !user) {
    return NextResponse.json({ error: "Neautentificat." }, { status: 401 })
  }

  const contentPath = request.nextUrl.searchParams.get("path")
  if (!contentPath) {
    return NextResponse.json({ error: "Calea către conținut este obligatorie." }, { status: 400 })
  }

  try {
    const { data: lesson, error } = await supabase
      .from("lessons")
      .select("content")
      .eq("content_path", contentPath)
      .single()

    if (error || !lesson) {
      return NextResponse.json({ content: "" })
    }

    return NextResponse.json({ content: lesson.content })
  } catch (error) {
    console.error("Error reading lesson content:", error)
    return NextResponse.json({ error: "Nu s-a putut citi conținutul lecției." }, { status: 500 })
  }
}

export async function POST(request: NextRequest) {
  const supabase = await createClient()

  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser()

  if (authError || !user) {
    return NextResponse.json({ error: "Neautentificat." }, { status: 401 })
  }

  const { data: profile, error: profileError } = await supabase
    .from("profiles")
    .select("role")
    .eq("id", user.id)
    .single()

  if (profileError || !profile || profile.role !== "admin") {
    return NextResponse.json({ error: "Acces interzis: sunt necesare drepturi de administrator." }, { status: 403 })
  }

  try {

    const body = await parseJsonObject(request)
    const contentPath = typeof body?.path === "string" ? body.path : ""
    const content = typeof body?.content === "string" ? body.content : null

    if (!contentPath || content === null) {
      return NextResponse.json({ error: "Calea către conținut și conținutul sunt obligatorii." }, { status: 400 })
    }

    const { data: lesson, error: findError } = await supabase
      .from("lessons")
      .select("id")
      .eq("content_path", contentPath)
      .single()

    if (findError || !lesson) {
      return NextResponse.json({ error: "Lecția nu a fost găsită." }, { status: 404 })
    }

    const { error: updateError } = await supabase
      .from("lessons")
      .update({ content })
      .eq("id", lesson.id)

    if (updateError) throw updateError

    return NextResponse.json({ success: true })
  } catch (error) {
    console.error("Error saving lesson content:", error)
    return NextResponse.json({ error: "Nu s-a putut salva conținutul lecției." }, { status: 500 })
  }
}

export async function DELETE(request: NextRequest) {
  const supabase = await createClient()

  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser()

  if (authError || !user) {
    return NextResponse.json({ error: "Neautentificat." }, { status: 401 })
  }

  const { data: profile, error: profileError } = await supabase
    .from("profiles")
    .select("role")
    .eq("id", user.id)
    .single()

  if (profileError || !profile || profile.role !== "admin") {
    return NextResponse.json({ error: "Acces interzis: sunt necesare drepturi de administrator." }, { status: 403 })
  }

  const contentPath = request.nextUrl.searchParams.get("path")
  if (!contentPath) {
    return NextResponse.json({ error: "Calea către conținut este obligatorie." }, { status: 400 })
  }

  try {
    const { data: lesson, error: findError } = await supabase
      .from("lessons")
      .select("id")
      .eq("content_path", contentPath)
      .single()

    if (findError || !lesson) {
      return NextResponse.json({ success: true })
    }

    const { error: updateError } = await supabase
      .from("lessons")
      .update({ content: "" })
      .eq("id", lesson.id)

    if (updateError) throw updateError

    return NextResponse.json({ success: true })
  } catch (error) {
    console.error("Error deleting lesson content:", error)
    return NextResponse.json({ error: "Nu s-a putut șterge conținutul lecției." }, { status: 500 })
  }
}
