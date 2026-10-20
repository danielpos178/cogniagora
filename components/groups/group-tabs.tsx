"use client"

import type React from "react"
import { useState } from "react"
import { useRouter } from "next/navigation"
import { motion } from "framer-motion"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Trophy, Users, MessageSquare } from "lucide-react"
import { cn } from "@/lib/utils"

export type GroupTab = "leaderboard" | "members" | "posts"

const TAB_TRIGGER_CLASS = cn(
  "flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium shrink-0",
  "text-muted-foreground transition-colors duration-200",
  "hover:bg-accent/15 hover:text-foreground",
  "data-[state=active]:bg-accent data-[state=active]:text-accent-foreground",
  "data-[state=active]:hover:bg-accent/90 data-[state=active]:hover:text-accent-foreground",
  "data-[state=active]:shadow-sm",
)

interface GroupTabsProps {
  groupId: string
  initialTab: GroupTab
  memberCount: number
  postCount: number
  leaderboard: React.ReactNode
  members: React.ReactNode
  posts: React.ReactNode
}

export function GroupTabs({
  groupId,
  initialTab,
  memberCount,
  postCount,
  leaderboard,
  members,
  posts,
}: GroupTabsProps) {
  const router = useRouter()
  const [tab, setTab] = useState<GroupTab>(initialTab)

  const handleChange = (value: string) => {
    const next = value as GroupTab
    setTab(next)
    router.replace(`/grupuri/${groupId}?tab=${next}`, { scroll: false })
  }

  const tabDefs: Array<{
    value: GroupTab
    label: string
    ariaLabel: string
    icon: React.ElementType
    count: number
  }> = [
    { value: "leaderboard", label: "Clasament", ariaLabel: "Clasament", icon: Trophy, count: 0 },
    { value: "members", label: "Membri", ariaLabel: "Membri", icon: Users, count: memberCount },
    { value: "posts", label: "Postări", ariaLabel: "Postări", icon: MessageSquare, count: postCount },
  ]

  return (
    <Tabs value={tab} onValueChange={handleChange}>
      <TabsList className="flex h-auto w-full items-center justify-start gap-2 rounded-xl border border-border/60 bg-muted/50 p-1 mb-8 overflow-x-auto">
        {tabDefs.map(({ value, label, ariaLabel, icon: Icon, count }) => {
          const isActive = tab === value
          return (
            <TabsTrigger
              key={value}
              value={value}
              aria-label={
                count > 0
                  ? `${ariaLabel}, ${count} ${count === 1 ? "element" : "elemente"}`
                  : ariaLabel
              }
              className={TAB_TRIGGER_CLASS}
            >
              <Icon className="w-5 h-5 shrink-0" />
              {label}
              {count > 0 && (
                <span
                  className={cn(
                    "ml-1 inline-flex h-5 min-w-5 items-center justify-center rounded-full px-1 text-[11px] font-semibold tabular-nums",
                    isActive
                      ? "bg-accent-foreground/20 text-accent-foreground"
                      : "bg-accent/15 text-muted-foreground",
                  )}
                >
                  {count}
                </span>

              )}
            </TabsTrigger>

          )
        })}
      </TabsList>

      <TabsContent value="leaderboard" className="mt-0">
        <TabPanel>{leaderboard}</TabPanel>

      </TabsContent>

      <TabsContent value="members" className="mt-0">
        <TabPanel>{members}</TabPanel>

      </TabsContent>

      <TabsContent value="posts" className="mt-0">
        <TabPanel>{posts}</TabPanel>

      </TabsContent>

    </Tabs>

  )
}

function TabPanel({ children }: { children: React.ReactNode }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.2, ease: "easeOut" }}
    >
      {children}
    </motion.div>

  )
}
