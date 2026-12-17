"use client"
import { useState, type ReactNode } from "react"
import { motion } from "framer-motion"
import { Timer, Volume2, Calendar, CheckCircle2, Settings } from "lucide-react"
import { cn } from "@/lib/utils"
import Layout from "@/components/layout"
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { PomodoroTimer } from "@/components/tools/pomodoro-timer"
import { SoundGenerator } from "@/components/tools/sound-generator"
import AgendaTab from "@/components/tools/agenda-tab"
import TodoTab from "@/components/tools/todo-tab"
import { StudyCompletionPopup } from "@/components/ui/study-completion-popup"

const tabTriggerClass = cn(
  "flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium shrink-0",
  "text-muted-foreground transition-colors duration-200",
  "hover:bg-accent/15 hover:text-foreground",
  "data-[state=active]:bg-accent data-[state=active]:text-accent-foreground",
  "data-[state=active]:hover:bg-accent/90 data-[state=active]:hover:text-accent-foreground",
  "data-[state=active]:shadow-sm"
)

export default function UneltePage() {
  const [showCompletionPopup, setShowCompletionPopup] = useState(false)
  const [completedMethod, setCompletedMethod] = useState("")
  const [activeTab, setActiveTab] = useState("pomodoro")

  const handleMethodComplete = (methodName: string) => {
    setCompletedMethod(methodName)
    setShowCompletionPopup(true)
  }

  return (
    <Layout>
      <div className="container mx-auto px-4 py-8">
        <div className="max-w-4xl mx-auto">
          <div className="flex items-center gap-3 mb-2">
            <Settings className="h-6 w-6 text-foreground/50" />
            <h1 className="text-3xl font-bold tracking-tight">Unelte de studiu</h1>

          </div>

          <p className="text-foreground/70 mb-8">
            Folosește aceste instrumente pentru a-ți îmbunătăți experiența de învățare
          </p>

          <div className="fixed -z-10 top-40 left-20 w-40 h-40 bg-primary/10 rounded-full opacity-30 animate-pulse"></div>

          <div className="fixed -z-10 bottom-20 right-40 w-60 h-60 bg-accent/10 rounded-full opacity-30 animate-pulse"></div>

          <div className="fixed -z-10 top-1/3 right-1/4 w-20 h-20 bg-primary/10 rotate-45 opacity-30"></div>

          <Tabs value={activeTab} onValueChange={setActiveTab}>
            <TabsList className="flex h-auto w-full items-center justify-start gap-2 rounded-xl border border-border/60 bg-muted/50 p-1 mb-8">
              <TabsTrigger value="pomodoro" className={tabTriggerClass}>
                <Timer className="w-5 h-5 shrink-0" />
                Pomodoro
              </TabsTrigger>

              <TabsTrigger value="sounds" className={tabTriggerClass}>
                <Volume2 className="w-5 h-5 shrink-0" />
                Sunete
              </TabsTrigger>

              <TabsTrigger value="agenda" className={tabTriggerClass}>
                <Calendar className="w-5 h-5 shrink-0" />
                Agenda
              </TabsTrigger>

              <TabsTrigger value="todo" className={tabTriggerClass}>
                <CheckCircle2 className="w-5 h-5 shrink-0" />
                To Do
              </TabsTrigger>

            </TabsList>

            <div className="relative min-h-[560px]">
              <ToolTabPanel active={activeTab === "pomodoro"}>
                <PomodoroTimer
                  onComplete={() => handleMethodComplete("Temporizator Pomodoro")}
                />
              </ToolTabPanel>

              <ToolTabPanel active={activeTab === "sounds"}>
                <SoundGenerator />
              </ToolTabPanel>

              <ToolTabPanel active={activeTab === "agenda"}>
                <AgendaTab embedded />
              </ToolTabPanel>

              <ToolTabPanel active={activeTab === "todo"}>
                <TodoTab embedded />
              </ToolTabPanel>

            </div>

          </Tabs>

        </div>

        <StudyCompletionPopup
          open={showCompletionPopup}
          onOpenChange={setShowCompletionPopup}
          methodName={completedMethod}
        />
      </div>

    </Layout>

  )
}

function ToolTabPanel({
  active,
  children,
}: {
  active: boolean
  children: ReactNode
}) {
  return (
    <motion.div
      animate={{ opacity: active ? 1 : 0 }}
      style={{ pointerEvents: active ? "auto" : "none" }}
      transition={{ duration: 0.2, ease: "easeOut" }}
      className={active ? "relative" : "absolute inset-0 invisible"}
      aria-hidden={!active}
    >
      {children}
    </motion.div>

  )
}
