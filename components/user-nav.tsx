"use client"

import { Avatar, AvatarFallback } from "@/components/ui/avatar"
import { Button } from "@/components/ui/button"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { createClient } from "@/lib/supabase/client"
import { useRouter } from "next/navigation"
import { useLoading } from "@/components/loading-provider"
import { Settings, LogOut, Shield, BookOpen } from "lucide-react"
import Link from "next/link"
import { useEffect, useState, useMemo } from "react"
import type { User } from "@supabase/supabase-js"
import type { Tables } from "@/types/supabase"

type UserProfile = Pick<
  Tables<"profiles">["Row"],
  "full_name" | "first_name" | "last_name" | "role"
>

export function UserNav({ user }: { user: User | null }) {
  const router = useRouter()
  const supabase = useMemo(() => createClient(), [])
  const { setIsLoading } = useLoading()
  const [isAdmin, setIsAdmin] = useState(false)
  const [isTeacher, setIsTeacher] = useState(false)
  const [userProfile, setUserProfile] = useState<UserProfile | null>(null)

  const metaFirstName =
    typeof user?.user_metadata?.first_name === "string" ? user.user_metadata.first_name : ""
  const metaLastName =
    typeof user?.user_metadata?.last_name === "string" ? user.user_metadata.last_name : ""

  useEffect(() => {

    const fetchUserProfile = async () => {
      if (!user) return

      const { data, error } = await supabase
        .from("profiles")
        .select("full_name, first_name, last_name, role")
        .eq("id", user.id)
        .single()

      if (!error && data) {
        setUserProfile(data)
        if (data.role === "admin") {
          setIsAdmin(true)
        }
        if (data.role === "teacher") { setIsTeacher(true) }
      }
    }

    void fetchUserProfile()
  }, [user, supabase])

  const handleSignOut = async () => {
    setIsLoading(true)
    await supabase.auth.signOut()
    router.push("/")
    router.refresh()
    setIsLoading(false)
  }

  const getInitials = () => {

    if (userProfile?.first_name) {
      return userProfile.first_name.charAt(0).toUpperCase()
    }

    if (metaFirstName) {
      return metaFirstName.charAt(0).toUpperCase()
    }

    if (user?.email) {
      return user.email.charAt(0).toUpperCase()
    }

    return "U"
  }

  const initials = getInitials()

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="ghost" className="relative h-8 w-8 rounded-full">
          <Avatar className="h-8 w-8">
            <AvatarFallback>{initials}</AvatarFallback>

          </Avatar>

        </Button>

      </DropdownMenuTrigger>

      <DropdownMenuContent className="w-56" align="end" forceMount>
        <DropdownMenuLabel className="font-normal">
          <div className="flex flex-col space-y-1">
            <p className="text-sm font-medium leading-none">
              {userProfile?.first_name || metaFirstName}{" "}
              {userProfile?.last_name || metaLastName}
            </p>

            <p className="text-xs leading-none text-muted-foreground">{user?.email}</p>

          </div>

        </DropdownMenuLabel>

        <DropdownMenuSeparator />
        <DropdownMenuGroup>
          <DropdownMenuItem onClick={() => router.push("/setari")}>
            <Settings className="mr-2 h-4 w-4" />
            <span>Setări</span>

          </DropdownMenuItem>

          {isAdmin && (
            <DropdownMenuItem asChild>
              <Link href="/admin" className="cursor-pointer">
                <Shield className="mr-2 h-4 w-4" />
                <span>Admin</span>

              </Link>

            </DropdownMenuItem>

          )}
          {(isAdmin || isTeacher) && (
            <DropdownMenuItem asChild>
              <Link href="/profesor" className="cursor-pointer">
                <BookOpen className="mr-2 h-4 w-4" />
                <span>Profesor</span>

              </Link>

            </DropdownMenuItem>

          )}
        </DropdownMenuGroup>

        <DropdownMenuSeparator />
        <DropdownMenuItem onClick={() => void handleSignOut()}>
          <LogOut className="mr-2 h-4 w-4" />
          <span>Deconectare</span>

        </DropdownMenuItem>

      </DropdownMenuContent>

    </DropdownMenu>

  )
}
