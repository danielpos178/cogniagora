"use client"

import { createContext, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react"
import { BadgeUnlockPopup } from "@/components/achievements/badge-unlock-popup"
import { createClient } from "@/lib/supabase/client"

type BadgeNotificationContextType = {
  showBadgeNotification: (badgeId: string) => void
}

const BadgeNotificationContext = createContext<BadgeNotificationContextType | undefined>(undefined)

export function useBadgeNotification() {
  const context = useContext(BadgeNotificationContext)
  if (!context) {
    throw new Error("useBadgeNotification must be used within a BadgeNotificationProvider")
  }
  return context
}

export function BadgeNotificationProvider({ children }: { children: ReactNode }) {
  const [badgeId, setBadgeId] = useState<string | null>(null)
  const [isOpen, setIsOpen] = useState(false)

  const supabase = useMemo(() => createClient(), [])

  const channelRef = useRef<ReturnType<typeof supabase.channel> | null>(null)

  const channelCounterRef = useRef(0)

  const cancelledRef = useRef(false)

  const showBadgeNotification = (id: string) => {
    setBadgeId(id)
    setIsOpen(true)
  }

  useEffect(() => {
    cancelledRef.current = false

    const setupRealtimeSubscription = async () => {
      try {
        const { data: user } = await supabase.auth.getUser()
        if (cancelledRef.current || !user.user) return

        if (channelRef.current) {
          void supabase.removeChannel(channelRef.current)
          channelRef.current = null
        }

        const channelName = `badge-unlocks-${++channelCounterRef.current}`
        const channel = supabase.channel(channelName)
        channelRef.current = channel

        channel.on(
          "postgres_changes",
          {
            event: "INSERT",
            schema: "public",
            table: "user_badges",
            filter: `user_id=eq.${user.user.id}`,
          },
          (payload) => {

            if (cancelledRef.current) return
            if (typeof payload.new?.badge_id === "string" && payload.new.badge_id) {
              showBadgeNotification(payload.new.badge_id)
            }
          },
        )
        channel.subscribe()
      } catch (error) {

        if (cancelledRef.current) return
        console.error("[BadgeNotificationProvider] Realtime subscription failed:", error)
      }
    }

    void setupRealtimeSubscription()

    return () => {
      cancelledRef.current = true
      if (channelRef.current) {
        void supabase.removeChannel(channelRef.current)
        channelRef.current = null
      }
    }
  }, [supabase])

  return (
    <BadgeNotificationContext.Provider value={{ showBadgeNotification }}>
      {children}
      {badgeId && <BadgeUnlockPopup badgeId={badgeId} open={isOpen} onOpenChange={setIsOpen} />}
    </BadgeNotificationContext.Provider>

  )
}
