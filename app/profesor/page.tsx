import { createClient } from "@/lib/supabase/server"
import { redirect } from "next/navigation"
import TeacherDashboard from "@/components/profesor/teacher-dashboard"
import Layout from "@/components/layout"

export default async function ProfesorPage() {
  const supabase = await createClient()

  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) {
    redirect("/login")
  }

  const { data: profile } = await supabase
    .from("profiles")
    .select("role")
    .eq("id", user.id)
    .maybeSingle()

  if (!profile || (profile.role !== "teacher" && profile.role !== "admin")) {
    redirect("/dashboard")
  }

  const isAdmin = profile.role === "admin"

  let lessonsQuery = supabase
    .from("lessons")
    .select(
      "id, title, description, content, content_path, difficulty, learning_style, xp_reward, estimated_duration, tags, is_published, created_by, created_at, updated_at",
    )
    .order("created_at", { ascending: false })

  if (!isAdmin) {
    lessonsQuery = lessonsQuery.eq("created_by", user.id)
  }

  const { data: lessonsData, error: lessonsError } = await lessonsQuery

  if (lessonsError) {
    console.error("Error fetching lessons for profesor page:", lessonsError)
  }

  return (
    <Layout>
      <div className="container mx-auto py-8 space-y-8">
        <TeacherDashboard
          initialLessons={lessonsData ?? []}
          userId={user.id}
          isAdmin={isAdmin}
          loadError={lessonsError ? lessonsError.message : null}
        />
      </div>

    </Layout>

  )
}
