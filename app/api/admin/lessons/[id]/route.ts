import { createClient, createAdminClient } from "@/lib/supabase/server"
import { NextResponse } from "next/server"
import { parseJsonObject, getErrorMessage, isUuidString } from "@/lib/api-body"
import { parseLessonPayload } from "@/lib/lesson-payload"

export async function PUT(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params
    if (!isUuidString(id)) {
      return NextResponse.json({ error: "Identificator de lecție invalid." }, { status: 400 })
    }

    const supabase = await createClient()

    const {
      data: { user },
    } = await supabase.auth.getUser()

    if (!user) {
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
    const { data: lesson, error: lessonError } = await supabaseAdmin
      .from("lessons")
      .select("id, created_by")
      .eq("id", id)
      .single()

    if (lessonError || !lesson) {
      return NextResponse.json({ error: "Lecția nu a fost găsită." }, { status: 404 })
    }

    if (isTeacher && lesson.created_by !== user.id) {
      return NextResponse.json({ error: "Interzis: poți edita sau șterge doar lecțiile tale." }, { status: 403 })
    }

    const body = await parseJsonObject(request)
    if (!body) {
      return NextResponse.json({ error: "Corp de cerere invalid: se aștepta un obiect JSON." }, { status: 400 })
    }

    const parsed = parseLessonPayload(body, { partial: true, allowCreatedBy: isAdmin })
    if (!parsed.ok) {
      return NextResponse.json({ error: parsed.error }, { status: 400 })
    }
    if (Object.keys(parsed.data).length === 0) {
      return NextResponse.json({ error: "Niciun câmp valid de actualizat." }, { status: 400 })
    }

    const updateData = parsed.data
    const { data, error } = await supabaseAdmin.from("lessons").update(updateData).eq("id", id).select()

    if (error) {
      console.error("Error updating lesson:", error)
      return NextResponse.json({ error: "Nu s-a putut salva lecția." }, { status: 500 })
    }

    return NextResponse.json({ data })
  } catch (error: unknown) {
    console.error("Error in lessons PUT route:", error)
    return NextResponse.json({ error: getErrorMessage(error, "Nu s-a putut actualiza lecția.") }, { status: 500 })
  }
}

export async function DELETE(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params
    if (!isUuidString(id)) {
      return NextResponse.json({ error: "Identificator de lecție invalid." }, { status: 400 })
    }

    const supabase = await createClient()

    const {
      data: { user },
    } = await supabase.auth.getUser()

    if (!user) {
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
    const { data: lesson, error: lessonError } = await supabaseAdmin
      .from("lessons")
      .select("id, created_by")
      .eq("id", id)
      .single()

    if (lessonError || !lesson) {
      return NextResponse.json({ error: "Lecția nu a fost găsită." }, { status: 404 })
    }

    if (isTeacher && lesson.created_by !== user.id) {
      return NextResponse.json({ error: "Interzis: poți edita sau șterge doar lecțiile tale." }, { status: 403 })
    }

    const { error } = await supabaseAdmin.from("lessons").delete().eq("id", id)

    if (error) {
      console.error("Error deleting lesson:", error)
      return NextResponse.json({ error: "Nu s-a putut șterge lecția." }, { status: 500 })
    }

    return NextResponse.json({ success: true })
  } catch (error: unknown) {
    console.error("Error in lessons DELETE route:", error)
    return NextResponse.json({ error: getErrorMessage(error, "Nu s-a putut șterge lecția.") }, { status: 500 })
  }
}
