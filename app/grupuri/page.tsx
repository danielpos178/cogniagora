import Layout from "@/components/layout"
import { createClient } from "@/lib/supabase/server"
import { redirect } from "next/navigation"
import { GrupuriHub } from "@/components/groups/grupuri-hub"
import { Button } from "@/components/ui/button"
import Link from "next/link"

interface MyGroup {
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
}

interface PublicGroup {
  id: string
  name: string
  description: string | null
  topics: string[] | null
  is_private: boolean
  member_count: number
  is_member: boolean
  created_at: string
}

interface ActivityItem {
  id: string
  content: string
  activity_type: string
  points: number
  created_at: string
  group_id: string
  user_id: string
  groups: { id: string; name: string } | null
  profiles: {
    id: string
    full_name: string | null
    avatar_url: string | null
  } | null
}

interface LiveSession {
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
}

interface GrupuriData {
  myGroups: MyGroup[]
  publicGroups: PublicGroup[]
  recentActivity: ActivityItem[]
  liveSessions: LiveSession[]
}

async function fetchGrupuriData(): Promise<GrupuriData> {
  const supabase = await createClient()

  const [myGroupsResult, publicGroupsResult, activityResult, liveSessionsResult] =
    await Promise.all([
      supabase.rpc("get_my_groups"),
      supabase.rpc("get_public_groups"),
      supabase
        .from("group_activity")
        .select(`
          id,
          activity_type,
          points,
          created_at,
          group_id,
          user_id,
          metadata,
          groups (id, name),
          profiles (id, full_name, avatar_url)
        `)
        .order("created_at", { ascending: false })
        .limit(50),
      supabase.rpc("get_live_sessions"),
    ])

  const groupErrors = [myGroupsResult.error, publicGroupsResult.error].filter(Boolean)
  const optionalErrors = [
    { source: "group_activity", error: activityResult.error },
    { source: "get_live_sessions", error: liveSessionsResult.error },
  ].filter(
    (result): result is {
      source: string
      error: NonNullable<typeof result.error>
    } => result.error !== null,
  )

  const unexpectedOptionalErrors = optionalErrors.filter(
    ({ error }) => error.code !== "PGRST205" && error.code !== "PGRST202",
  )
  if (unexpectedOptionalErrors.length > 0) {
    console.error(
      "Error fetching optional grupuri data:",
      JSON.stringify(
        unexpectedOptionalErrors.map(({ source, error }) => ({
          source,
          code: error.code ?? null,
          message: error.message ?? null,
          details: error.details ?? null,
          hint: error.hint ?? null,
        })),
      ),
    )
  }
  if (groupErrors.length > 0) {
    console.error("Error fetching grupuri data:", groupErrors)
    throw new Error("Nu s-au putut încărca datele grupurilor.")
  }

  const recentActivity = ((activityResult.data || []) as unknown as Array<
    Omit<ActivityItem, "content"> & { metadata?: { content?: unknown } | null }
  >).map((item) => ({
    ...item,
    content:
      typeof item.metadata?.content === "string" ? item.metadata.content : "",
  }))

  return {
    myGroups: (myGroupsResult.data || []) as MyGroup[],
    publicGroups: (publicGroupsResult.data || []) as PublicGroup[],
    recentActivity,
    liveSessions: (liveSessionsResult.data || []) as unknown as LiveSession[],
  }
}

export const metadata = {
  title: "Grupuri de studiu | CogniSpace",
  description:
    "Învață împreună, colaborează la proiecte și atinge obiectivele alături de comunitate.",
}

export default async function GrupuriPage() {
  const supabase = await createClient()

  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) {
    redirect("/login")
  }

  let data: GrupuriData
  try {
    data = await fetchGrupuriData()
  } catch (err) {
    console.error("Failed to load grupuri page:", err)
    return (
      <Layout>
        <div className="container mx-auto px-4 py-8">
          <div className="max-w-4xl mx-auto">
            <div className="flex justify-center pt-10">
              <CardError
                title="Nu am putut încărca grupurile"
                description={
                  err instanceof Error ? err.message : "Verifică conexiunea la internet."
                }
              />
            </div>

          </div>

        </div>

      </Layout>

    )
  }

  return (
    <Layout>
      <div className="container mx-auto px-4 py-8">
        <div className="max-w-4xl mx-auto">
          <GrupuriHub
            myGroups={data.myGroups}
            publicGroups={data.publicGroups}
            recentActivity={data.recentActivity}
            liveSessions={data.liveSessions}
            currentUserId={user.id}
          />
        </div>

      </div>

    </Layout>

  )
}

function CardError({ title, description }: { title: string; description: string }) {
  return (
    <div className="mx-auto w-full max-w-md">
      <div className="flex flex-col items-center gap-4 rounded-xl border border-border bg-card p-6 shadow-sm text-center">
        <h2 className="text-lg font-semibold text-foreground">{title}</h2>

        <p className="text-sm text-muted-foreground">{description}</p>

        <Button asChild variant="default">
          <Link href="/grupuri">Reîncarcă</Link>

        </Button>

      </div>

    </div>

  )
}
