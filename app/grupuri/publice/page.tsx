import { redirect } from "next/navigation"

export default function PublicGroupsPage() {
  redirect("/grupuri?tab=publice")
}
