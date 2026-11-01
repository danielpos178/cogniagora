"use client"

import type React from "react"

import { useState, useEffect, useCallback, useRef, useMemo } from "react"
import { useRouter } from "next/navigation"
import { Card, CardContent, CardHeader, CardTitle, CardFooter } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog"
import { Label } from "@/components/ui/label"
import { createClient } from "@/lib/supabase/client"
import { toast } from "@/components/ui/use-toast"
import { format, addDays, startOfWeek, endOfWeek, eachDayOfInterval, isToday, isSameDay } from "date-fns"
import { ro } from "date-fns/locale"
import {
  Plus,
  CalendarIcon,
  CheckCircle,
  Clock,
  Trash2,
  Edit,
  LayoutGrid,
  ArrowRight,
  ArrowLeft,
  MoreHorizontal,
  Flag,
  CheckCircle2,
} from "lucide-react"
import { useLoading } from "@/components/loading-provider"
import { motion, AnimatePresence } from "framer-motion"
import { Badge } from "@/components/ui/badge"
import { cn } from "@/lib/utils"
import {
  Drawer,
  DrawerContent,
  DrawerDescription,
  DrawerHeader,
  DrawerTitle,
  DrawerFooter,
  DrawerClose,
} from "@/components/ui/drawer"
import { useMediaQuery } from "@/hooks/use-media-query"
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group"
import { HoverCard, HoverCardContent, HoverCardTrigger } from "@/components/ui/hover-card"
import { useBadgeNotification } from "@/components/badge-notification-provider"
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog"
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu"

interface Task {
  id: string
  user_id: string
  title: string
  description: string | null
  status: "todo" | "in-progress" | "done"
  task_priority: "low" | "medium" | "high"
  due_date: string | null
  created_at: string
}

const statusOptions = [
  { value: "todo", label: "De făcut", color: "bg-regal-navy-500" },
  { value: "in-progress", label: "În progres", color: "bg-sandy-brown-500" },
  { value: "done", label: "Finalizat", color: "bg-royal-gold-500 text-regal-navy-950 dark:text-white" },
]

const priorityOptions = [
  {
    value: "low",
    label: "Scăzută",
    color: "bg-regal-navy-100 text-regal-navy-800",
    borderColor: "border-regal-navy-500",
    bgColor: "bg-regal-navy-50 dark:bg-regal-navy-950",
  },
  {
    value: "medium",
    label: "Medie",
    color: "bg-royal-gold-100 text-royal-gold-800",
    borderColor: "border-royal-gold-500",
    bgColor: "bg-royal-gold-50 dark:bg-royal-gold-950",
  },
  {
    value: "high",
    label: "Ridicată",
    color: "bg-tomato-100 text-tomato-800",
    borderColor: "border-tomato-500",
    bgColor: "bg-tomato-50 dark:bg-tomato-950",
  },
]

type TaskFormState = {
  title: string
  description: string
  status: Task["status"]
  priority: Task["task_priority"]
  dueDate: Date | undefined
}

interface TaskFormProps {
  formState: TaskFormState
  setFormState: React.Dispatch<React.SetStateAction<TaskFormState>>
  handleStatusChange: (value: string) => void
  handlePriorityChange: (value: string) => void
  handleDateButtonClick: (e: React.MouseEvent) => void
  showDatePicker: boolean
  setShowDatePicker: React.Dispatch<React.SetStateAction<boolean>>
  dateButtonRef: React.RefObject<HTMLButtonElement | null>
  datePickerRef: React.RefObject<HTMLDivElement | null>
  formContainerRef: React.RefObject<HTMLDivElement | null>
  selectedMonth: Date
  setSelectedMonth: React.Dispatch<React.SetStateAction<Date>>
  changeMonth: (increment: number) => void
  handleSelectDate: (date: Date, e: React.MouseEvent) => void
  isSelectedDate: (date: Date) => boolean
}

const getDaysInMonth = (date: Date) => {
  const year = date.getFullYear()
  const month = date.getMonth()
  const firstDay = new Date(year, month, 1)
  const lastDay = new Date(year, month + 1, 0)

  let firstDayOfWeek = firstDay.getDay()

  firstDayOfWeek = firstDayOfWeek === 0 ? 6 : firstDayOfWeek - 1

  const daysBeforeMonth = Array.from({ length: firstDayOfWeek }, (_, i) => {
    const d = new Date(year, month, -firstDayOfWeek + i + 1)
    return { date: d, isCurrentMonth: false }
  })

  const daysInMonth = Array.from({ length: lastDay.getDate() }, (_, i) => {
    const d = new Date(year, month, i + 1)
    return { date: d, isCurrentMonth: true }
  })

  const totalCells = Math.ceil((firstDayOfWeek + lastDay.getDate()) / 7) * 7
  const daysAfterMonth = Array.from(
    { length: totalCells - (daysBeforeMonth.length + daysInMonth.length) },
    (_, i) => {
      const d = new Date(year, month + 1, i + 1)
      return { date: d, isCurrentMonth: false }
    },
  )

  return [...daysBeforeMonth, ...daysInMonth, ...daysAfterMonth]
}

const TaskForm = ({
  formState,
  setFormState,
  handleStatusChange,
  handlePriorityChange,
  handleDateButtonClick,
  showDatePicker,
  setShowDatePicker,
  dateButtonRef,
  datePickerRef,
  formContainerRef,
  selectedMonth,
  changeMonth,
  handleSelectDate,
  isSelectedDate,
}: TaskFormProps) => (
  <div className="space-y-4" ref={formContainerRef}>
    <div className="space-y-2">
      <Label htmlFor="taskTitle">Titlu</Label>

      <Input
        id="taskTitle"
        value={formState.title}
        onChange={(e) =>
          setFormState((prev) => ({ ...prev, title: e.target.value }))
        }
        placeholder="Ex: Finalizează proiectul de matematică"
        className="transition-all focus:ring-accent"
        onClick={(e) => e.stopPropagation()}
        onKeyDown={(e) => e.stopPropagation()}
      />
    </div>

    <div className="space-y-2">
      <Label htmlFor="taskDescription">Descriere (opțional)</Label>

      <Textarea
        id="taskDescription"
        value={formState.description}
        onChange={(e) =>
          setFormState((prev) => ({ ...prev, description: e.target.value }))
        }
        placeholder="Descrie sarcina ta în detaliu..."
        className="transition-all focus:ring-accent"
        onClick={(e) => e.stopPropagation()}
        onKeyDown={(e) => e.stopPropagation()}
      />
    </div>

    <div className="space-y-2">
      <Label htmlFor="taskStatus">Status</Label>

      <RadioGroup value={formState.status} onValueChange={handleStatusChange} className="flex space-x-2">
        {statusOptions.map((option) => (
          <div key={option.value} className="flex items-center space-x-2">
            <RadioGroupItem value={option.value} id={`status-${option.value}`} />
            <Label htmlFor={`status-${option.value}`} className="flex items-center">
              <div className={`w-2 h-2 rounded-full ${option.color} mr-1`}></div>

              {option.label}
            </Label>

          </div>

        ))}
      </RadioGroup>

    </div>

    <div className="space-y-2">
      <Label htmlFor="taskPriority">Prioritate</Label>

      <RadioGroup value={formState.priority} onValueChange={handlePriorityChange} className="flex space-x-2">
        {priorityOptions.map((option) => (
          <div key={option.value} className="flex items-center space-x-2">
            <RadioGroupItem value={option.value} id={`priority-${option.value}`} />
            <Label htmlFor={`priority-${option.value}`} className="flex items-center">
              <div className={`w-2 h-2 rounded-full ${option.color} mr-1`}></div>

              {option.label}
            </Label>

          </div>

        ))}
      </RadioGroup>

    </div>

    <div className="space-y-2">
      <Label htmlFor="taskDueDate">Termen limită (opțional)</Label>

      <div className="relative">
        <Button
          type="button"
          ref={dateButtonRef}
          variant="outline"
          className={cn("w-full justify-start text-left font-normal", !formState.dueDate && "text-foreground/60")}
          onClick={handleDateButtonClick}
        >
          <CalendarIcon className="mr-2 h-4 w-4" />
          {formState.dueDate ? format(formState.dueDate, "PPP", { locale: ro }) : "Selectează data"}
        </Button>

        {showDatePicker && (
          <div
            ref={datePickerRef}
            className="absolute z-50 bottom-full mb-1 bg-background border rounded-md shadow-md p-3 w-[300px]"
          >
            <div className="flex justify-between items-center mb-4">
              <Button
                variant="ghost"
                size="icon"
                onClick={(e) => {
                  e.stopPropagation()
                  changeMonth(-1)
                }}
              >
                <ArrowLeft className="h-4 w-4" />
              </Button>

              <div className="font-medium">{format(selectedMonth, "MMMM yyyy", { locale: ro })}</div>

              <Button
                variant="ghost"
                size="icon"
                onClick={(e) => {
                  e.stopPropagation()
                  changeMonth(1)
                }}
              >
                <ArrowRight className="h-4 w-4" />
              </Button>

            </div>

            <div className="grid grid-cols-7 gap-1 text-center mb-2">
              {["L", "M", "M", "J", "V", "S", "D"].map((day, i) => (
                <div key={i} className="text-xs text-foreground/60">
                  {day}
                </div>

              ))}
            </div>

            <div className="grid grid-cols-7 gap-1">
              {getDaysInMonth(selectedMonth).map((day, i) => (
                <Button
                  key={i}
                  variant="ghost"
                  size="icon"
                  className={cn(
                    "h-8 w-8 p-0 text-sm",
                    !day.isCurrentMonth && "text-foreground/40",
                    isSelectedDate(day.date) && "bg-accent text-accent-foreground",
                    isToday(day.date) && !isSelectedDate(day.date) && "border border-accent",
                  )}
                  onClick={(e) => handleSelectDate(day.date, e)}
                >
                  {format(day.date, "d")}
                </Button>

              ))}
            </div>

            <div className="mt-4 flex justify-between">
              <Button
                variant="outline"
                size="sm"
                onClick={(e) => {
                  e.stopPropagation()
                  handleSelectDate(new Date(), e)
                }}
              >
                Astăzi
              </Button>

              <Button
                variant="outline"
                size="sm"
                onClick={(e) => {
                  e.stopPropagation()
                  setFormState((prev) => ({ ...prev, dueDate: undefined }))
                  setShowDatePicker(false)
                }}
              >
                Șterge
              </Button>

            </div>

          </div>

        )}
      </div>

    </div>

  </div>

)

const getPriorityOption = (priority: Task["task_priority"]) =>
  priorityOptions.find((option) => option.value === priority)

const PriorityBadge = ({ priority }: { priority: Task["task_priority"] }) => {
  const option = getPriorityOption(priority)
  return <Badge className={`${option?.color} text-xs`}>{option?.label}</Badge>

}

interface TaskCardProps {
  task: Task
  onEdit: (task: Task) => void
  onDelete: (id: string) => void
  onStatusChange: (id: string, status: Task["status"]) => void
}

const TaskCard = ({ task, onEdit, onDelete, onStatusChange }: TaskCardProps) => {
  const priorityColor = getPriorityOption(task.task_priority)

  return (
    <Card className={`border-2 ${priorityColor?.borderColor} ${priorityColor?.bgColor} transition-colors`}>
      <CardHeader className="p-3 pb-0">
        <div className="flex justify-between items-start">
          <CardTitle className="text-base">{task.title}</CardTitle>

          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" size="icon" className="h-8 w-8">
                <MoreHorizontal className="h-4 w-4" />
              </Button>

            </DropdownMenuTrigger>

            <DropdownMenuContent align="end">
              <DropdownMenuItem onClick={() => onEdit(task)}>
                <Edit className="mr-2 h-4 w-4" />
                Editează
              </DropdownMenuItem>

              <DropdownMenuItem onClick={() => onDelete(task.id)} className="text-destructive">
                <Trash2 className="mr-2 h-4 w-4" />
                Șterge
              </DropdownMenuItem>

            </DropdownMenuContent>

          </DropdownMenu>

        </div>

      </CardHeader>

      <CardContent className="p-3 pt-2">
        {task.description && <p className="text-sm text-foreground/70 mb-2">{task.description}</p>}

        <div className="flex flex-wrap items-center gap-2">
          <HoverCard>
            <HoverCardTrigger asChild>
              <div className="cursor-help">
                <PriorityBadge priority={task.task_priority} />
              </div>

            </HoverCardTrigger>

            <HoverCardContent className="w-auto">
              <div className="flex items-center gap-2">
                <Flag className="h-4 w-4" />
                <span>
                  Prioritate {priorityOptions.find((p) => p.value === task.task_priority)?.label.toLowerCase()}
                </span>

              </div>

            </HoverCardContent>

          </HoverCard>

          {task.due_date && (
            <div className="flex items-center text-xs text-foreground/60">
              <Clock className="h-3 w-3 mr-1" />
              {format(new Date(task.due_date), "PPP", { locale: ro })}
            </div>

          )}
        </div>

      </CardContent>

      <CardFooter className="p-2 pt-0 flex justify-end gap-1">
        {task.status !== "done" && (
          <Button
            size="sm"
            variant="ghost"
            className="h-7 w-7 bg-royal-gold-100 hover:bg-royal-gold-200 text-royal-gold-800 dark:bg-royal-gold-900 dark:hover:bg-royal-gold-800 dark:text-royal-gold-300 rounded-full p-0"
            onClick={() => onStatusChange(task.id, "done")}
            title="Marchează ca finalizat"
          >
            <CheckCircle2 className="h-4 w-4" />
          </Button>

        )}

        {task.status !== "todo" && (
          <Button
            size="sm"
            variant="ghost"
            className="h-7 w-7 bg-regal-navy-100 hover:bg-regal-navy-200 text-regal-navy-700 dark:bg-regal-navy-900 dark:hover:bg-regal-navy-800 dark:text-regal-navy-300 rounded-full p-0"
            onClick={() => onStatusChange(task.id, "todo")}
            title="Mută la De făcut"
          >
            <ArrowLeft className="h-4 w-4" />
          </Button>

        )}

        {task.status !== "in-progress" && (
          <Button
            size="sm"
            variant="ghost"
            className="h-7 w-7 bg-sandy-brown-100 hover:bg-sandy-brown-200 text-sandy-brown-700 dark:bg-sandy-brown-900 dark:hover:bg-sandy-brown-800 dark:text-sandy-brown-300 rounded-full p-0"
            onClick={() => onStatusChange(task.id, "in-progress")}
            title="Mută la În progres"
          >
            <Clock className="h-4 w-4" />
          </Button>

        )}
      </CardFooter>

    </Card>

  )
}

interface CalendarTaskCardProps {
  task: Task
  onEdit: (task: Task) => void
  onDelete: (id: string) => void
}

const CalendarTaskCard = ({ task, onEdit, onDelete }: CalendarTaskCardProps) => {
  const priorityColor = getPriorityOption(task.task_priority)

  return (
    <motion.div
      layout
      initial={{ opacity: 0, y: 5 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, scale: 0.95 }}
      transition={{ duration: 0.2, ease: "easeOut" }}
      className="min-w-0"
    >
      <Card
        className={`border-l-4 ${priorityColor?.borderColor} ${priorityColor?.bgColor} dark:border-primary/20 transition-colors`}
      >
        <CardContent className="p-2">
          <div className="flex items-start gap-1">
            <div className="min-w-0 flex-1">
              <div className="font-medium text-sm line-clamp-2 break-words" title={task.title}>
                {task.title}
              </div>

              <div className="flex items-center gap-1 mt-1">
                <PriorityBadge priority={task.task_priority} />
              </div>

            </div>

            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="ghost" size="icon" className="h-6 w-6 shrink-0" aria-label={`Acțiuni pentru sarcina „${task.title}”`}>
                  <MoreHorizontal className="h-3 w-3" />
                </Button>

              </DropdownMenuTrigger>

              <DropdownMenuContent align="end">
                <DropdownMenuItem onClick={() => onEdit(task)}>
                  <Edit className="mr-2 h-4 w-4" />
                  Editează
                </DropdownMenuItem>

                <DropdownMenuItem onClick={() => onDelete(task.id)} className="text-destructive">
                  <Trash2 className="mr-2 h-4 w-4" />
                  Șterge
                </DropdownMenuItem>

              </DropdownMenuContent>

            </DropdownMenu>

          </div>

        </CardContent>

      </Card>

    </motion.div>

  )
}

interface TodoTabProps {
  embedded?: boolean
}

export default function TodoTab({ embedded = false }: TodoTabProps) {
  const [tasks, setTasks] = useState<Task[]>([])
  const [loading, setLoading] = useState(true)
  const [activeTab, setActiveTab] = useState("kanban")
  const [currentWeek, setCurrentWeek] = useState(new Date())
  const router = useRouter()
  const supabase = useMemo(() => createClient(), [])
  const { setIsLoading } = useLoading()
  const isDesktop = useMediaQuery("(min-width: 768px)")
  useBadgeNotification()
  const [taskToDeleteId, setTaskToDeleteId] = useState<string | null>(null)

  const [formState, setFormState] = useState<TaskFormState>({
    title: "",
    description: "",
    status: "todo" as Task["status"],
    priority: "medium" as Task["task_priority"],
    dueDate: undefined as Date | undefined,
  })

  const [taskDialogOpen, setTaskDialogOpen] = useState(false)
  const [taskDrawerOpen, setTaskDrawerOpen] = useState(false)
  const [editingTaskId, setEditingTaskId] = useState<string | null>(null)
  const [showDatePicker, setShowDatePicker] = useState(false)
  const [selectedMonth, setSelectedMonth] = useState(new Date())

  const datePickerRef = useRef<HTMLDivElement>(null)
  const dateButtonRef = useRef<HTMLButtonElement>(null)
  const formContainerRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    void fetchTasks()
  }, [])

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (
        datePickerRef.current &&
        !datePickerRef.current.contains(e.target as Node) &&
        dateButtonRef.current &&
        !dateButtonRef.current.contains(e.target as Node)
      ) {
        setShowDatePicker(false)
      }
    }

    document.addEventListener("mousedown", handleClickOutside)
    return () => {
      document.removeEventListener("mousedown", handleClickOutside)
    }
  }, [])

  const fetchTasks = async () => {
    setLoading(true)
    try {
      const { data: user } = await supabase.auth.getUser()
      if (!user.user) {
        router.push("/login")
        return
      }

      const { data, error } = await supabase
        .from("tasks")
        .select("id, user_id, title, description, status, task_priority, due_date, created_at")
        .eq("user_id", user.user.id)
        .order("created_at", { ascending: false })

      if (error) throw error

      setTasks(data || [])
    } catch (error) {
      console.error("Error fetching tasks:", error)
      toast({
        title: "Eroare",
        description: "Nu s-au putut încărca sarcinile.",
        variant: "destructive",
      })
    } finally {
      setLoading(false)
    }
  }

  const resetFormState = useCallback(() => {
    setFormState({
      title: "",
      description: "",
      status: "todo",
      priority: "medium",
      dueDate: undefined,
    })

    setEditingTaskId(null)
    setShowDatePicker(false)
  }, [])

  const handleOpenAddTask = useCallback(() => {
    resetFormState()
    if (isDesktop) {
      setTaskDialogOpen(true)
    } else {
      setTaskDrawerOpen(true)
    }
  }, [isDesktop, resetFormState])

  const handleOpenEditTask = useCallback(
    (task: Task) => {

      setFormState({
        title: task.title,
        description: task.description || "",
        status: task.status,
        priority: task.task_priority,
        dueDate: task.due_date ? new Date(task.due_date) : undefined,
      })

      setEditingTaskId(task.id)

      if (isDesktop) {
        setTaskDialogOpen(true)
      } else {
        setTaskDrawerOpen(true)
      }
    },
    [isDesktop],
  )

  const handleCloseDialog = useCallback(() => {
    setTaskDialogOpen(false)
    setTaskDrawerOpen(false)
    resetFormState()
  }, [resetFormState])

  const handleSaveTask = async (e: React.MouseEvent) => {
    e.preventDefault()
    e.stopPropagation()

    const title = formState.title
    const description = formState.description

    if (!title.trim()) {
      toast({
        title: "Eroare",
        description: "Titlul sarcinii este obligatoriu.",
        variant: "destructive",
      })
      return
    }

    setIsLoading(true)
    try {
      const { data: user } = await supabase.auth.getUser()
      if (!user.user) {
        router.push("/login")
        return
      }

      if (editingTaskId) {

        const updatedTask = {
          title,
          description,
          status: formState.status,
          task_priority: formState.priority,
          due_date: formState.dueDate ? formState.dueDate.toISOString() : null,
        }

        const { error } = await supabase.from("tasks").update(updatedTask).eq("id", editingTaskId)

        if (error) throw error

        setTasks(tasks.map((task) => (task.id === editingTaskId ? { ...task, ...updatedTask } : task)))

        toast({
          title: "Sarcină actualizată",
          description: "Sarcina ta a fost actualizată cu succes.",
        })
      } else {

        const newTask = {
          user_id: user.user.id,
          title,
          description,
          status: formState.status,
          task_priority: formState.priority,
          due_date: formState.dueDate ? formState.dueDate.toISOString() : null,
          created_at: new Date().toISOString(),
        }

        const { data, error } = await supabase.from("tasks").insert([newTask]).select()

        if (error) throw error

        if (!data || data.length === 0) {
          toast({
            title: "Eroare",
            description: "Sarcina nu a putut fi creată.",
            variant: "destructive",
          })
        } else {
          setTasks([data[0], ...tasks])

          toast({
            title: "Sarcină adăugată",
            description: "Sarcina ta a fost adăugată cu succes.",
          })
        }
      }

      handleCloseDialog()
    } catch (error) {
      console.error("Error saving task:", error)
      toast({
        title: "Eroare",
        description: editingTaskId ? "Nu s-a putut actualiza sarcina." : "Nu s-a putut adăuga sarcina.",
        variant: "destructive",
      })
    } finally {
      setIsLoading(false)
    }
  }

  const handleDeleteTask = async (id: string) => {
    setIsLoading(true)
    try {
      const { error } = await supabase.from("tasks").delete().eq("id", id)

      if (error) throw error

      setTasks(tasks.filter((task) => task.id !== id))

      toast({
        title: "Sarcină ștearsă",
        description: "Sarcina a fost ștearsă cu succes.",
      })
    } catch (error) {
      console.error("Error deleting task:", error)
      toast({
        title: "Eroare",
        description: "Nu s-a putut șterge sarcina.",
        variant: "destructive",
      })
    } finally {
      setIsLoading(false)
    }
  }

  const handleUpdateTaskStatus = async (taskId: string, newStatus: Task["status"]) => {

    const taskToUpdate = tasks.find((task) => task.id === taskId)
    if (!taskToUpdate) return

    const oldStatus = taskToUpdate.status

    setTasks(tasks.map((task) => (task.id === taskId ? { ...task, status: newStatus } : task)))

    try {
      const { error } = await supabase.rpc("set_task_status", {
        p_task_id: taskId,
        p_status: newStatus,
      })

      if (error) throw error
    } catch (error) {
      console.error("Error updating task status:", error)

      setTasks(tasks.map((task) => (task.id === taskId ? { ...task, status: oldStatus } : task)))

      toast({
        title: "Eroare",
        description: "Nu s-a putut actualiza statusul sarcinii.",
        variant: "destructive",
      })
    }
  }

  const getTasksByStatus = (status: Task["status"]) => {
    return tasks.filter((task) => task.status === status)
  }

  const getTasksByDate = (date: Date) => {
    return tasks.filter((task) => {
      if (!task.due_date) return false
      return isSameDay(new Date(task.due_date), date)
    })
  }

  const weekDays = eachDayOfInterval({
    start: startOfWeek(currentWeek, { weekStartsOn: 1 }),
    end: endOfWeek(currentWeek, { weekStartsOn: 1 }),
  })

  const weekRangeLabel = `${format(weekDays[0], "d MMM", { locale: ro })} – ${format(weekDays[6], "d MMM yyyy", { locale: ro })}`

  const previousWeek = () => {
    setCurrentWeek(addDays(currentWeek, -7))
  }

  const nextWeek = () => {
    setCurrentWeek(addDays(currentWeek, 7))
  }

  const resetToCurrentWeek = () => {
    setCurrentWeek(new Date())
  }

  const changeMonth = (increment: number) => {
    const newDate = new Date(selectedMonth)
    newDate.setMonth(newDate.getMonth() + increment)
    setSelectedMonth(newDate)
  }

  const handleSelectDate = (date: Date, e: React.MouseEvent) => {
    e.preventDefault()
    e.stopPropagation()
    setFormState((prev) => ({ ...prev, dueDate: date }))
    setShowDatePicker(false)
  }

  const isSelectedDate = (date: Date) => {
    return formState.dueDate ? isSameDay(date, formState.dueDate) : false
  }

  const handleStatusChange = (value: string) => {
    setFormState((prev) => ({ ...prev, status: value as Task["status"] }))
  }

  const handlePriorityChange = (value: string) => {
    setFormState((prev) => ({ ...prev, priority: value as Task["task_priority"] }))
  }

  const handleDateButtonClick = (e: React.MouseEvent) => {
    e.preventDefault()
    e.stopPropagation()
    setShowDatePicker(!showDatePicker)
  }

  return (
    <div
      className={
        embedded
          ? "mx-auto w-full max-w-3xl space-y-6"
          : "container mx-auto px-4 py-8 min-h-[calc(100vh-200px)]"
      }
    >
      <div
        className={
          embedded
            ? "flex flex-col md:flex-row justify-between items-start md:items-center"
            : "flex flex-col md:flex-row justify-between items-start md:items-center mb-8"
        }
      >
        <div>
          <h1 className={embedded ? "text-2xl font-bold tracking-tight" : "text-3xl font-bold mb-2"}>
            Lista de sarcini
          </h1>

          <p className={cn("text-foreground/70", embedded && "mt-1 text-sm")}>
            Organizează-ți sarcinile și urmărește progresul tău
          </p>

        </div>

        {tasks.length > 0 && (
          <Button
            className="mt-4 md:mt-0 bg-accent hover:bg-accent/90 text-accent-foreground transition-all"
            onClick={handleOpenAddTask}
          >
            <Plus className="mr-2 h-4 w-4" />
            Adaugă sarcină
          </Button>

        )}

        {isDesktop && (
          <Dialog
            open={taskDialogOpen}
            onOpenChange={(open) => {
              setTaskDialogOpen(open)
              if (!open) resetFormState()
            }}
          >
            <DialogContent onClick={(e) => e.stopPropagation()}>
              <DialogHeader>
                <DialogTitle>{editingTaskId ? "Editează sarcina" : "Adaugă o sarcină nouă"}</DialogTitle>

                <DialogDescription>
                  {editingTaskId
                    ? "Modifică detaliile sarcinii tale."
                    : "Completează detaliile pentru noua ta sarcină."}
                </DialogDescription>

              </DialogHeader>

              <TaskForm
                formState={formState}
                setFormState={setFormState}
                handleStatusChange={handleStatusChange}
                handlePriorityChange={handlePriorityChange}
                handleDateButtonClick={handleDateButtonClick}
                showDatePicker={showDatePicker}
                setShowDatePicker={setShowDatePicker}
                dateButtonRef={dateButtonRef}
                datePickerRef={datePickerRef}
                formContainerRef={formContainerRef}
                selectedMonth={selectedMonth}
                setSelectedMonth={setSelectedMonth}
                changeMonth={changeMonth}
                handleSelectDate={handleSelectDate}
                isSelectedDate={isSelectedDate}
              />
              <DialogFooter>
                <Button variant="outline" onClick={handleCloseDialog} className="transition-all hover:bg-muted">
                  Anulează
                </Button>

                <Button
                  onClick={(e) => void handleSaveTask(e)}
                  className="bg-accent hover:bg-accent/90 text-accent-foreground transition-all"
                >
                  {editingTaskId ? "Actualizează" : "Adaugă"}
                </Button>

              </DialogFooter>

            </DialogContent>

          </Dialog>

        )}

        {!isDesktop && (
          <Drawer
            open={taskDrawerOpen}
            onOpenChange={(open) => {
              setTaskDrawerOpen(open)
              if (!open) resetFormState()
            }}
          >
            <DrawerContent>
              <DrawerHeader className="text-left">
                <DrawerTitle>{editingTaskId ? "Editează sarcina" : "Adaugă o sarcină nouă"}</DrawerTitle>

                <DrawerDescription>
                  {editingTaskId
                    ? "Modifică detaliile sarcinii tale."
                    : "Completează detaliile pentru noua ta sarcină."}
                </DrawerDescription>

              </DrawerHeader>

              <div className="px-4">
                <TaskForm
                  formState={formState}
                  setFormState={setFormState}
                  handleStatusChange={handleStatusChange}
                  handlePriorityChange={handlePriorityChange}
                  handleDateButtonClick={handleDateButtonClick}
                  showDatePicker={showDatePicker}
                  setShowDatePicker={setShowDatePicker}
                  dateButtonRef={dateButtonRef}
                  datePickerRef={datePickerRef}
                  formContainerRef={formContainerRef}
                  selectedMonth={selectedMonth}
                  setSelectedMonth={setSelectedMonth}
                  changeMonth={changeMonth}
                  handleSelectDate={handleSelectDate}
                  isSelectedDate={isSelectedDate}
                />
              </div>

              <DrawerFooter className="pt-2">
                <Button
                  onClick={(e) => void handleSaveTask(e)}
                  className="bg-accent hover:bg-accent/90 text-accent-foreground transition-all"
                >
                  {editingTaskId ? "Actualizează" : "Adaugă"}
                </Button>

                <DrawerClose asChild>
                  <Button variant="outline" onClick={resetFormState}>
                    Anulează
                  </Button>

                </DrawerClose>

              </DrawerFooter>

            </DrawerContent>

          </Drawer>

        )}
      </div>

      <div className="fixed -z-10 top-40 left-20 w-40 h-40 bg-primary/10 rounded-full opacity-30 animate-pulse"></div>

      <div className="fixed -z-10 bottom-20 right-40 w-60 h-60 bg-accent/10 rounded-full opacity-30 animate-pulse"></div>

      <div className="fixed -z-10 top-1/3 right-1/4 w-20 h-20 bg-primary/10 rotate-45 opacity-30"></div>

      <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-4">
        <TabsList>
          <TabsTrigger
            value="kanban"
            className="flex items-center gap-2 px-3 py-1.5 rounded-md text-sm font-medium transition-colors text-muted-foreground hover:bg-accent/15 hover:text-foreground data-[state=active]:bg-accent data-[state=active]:text-accent-foreground data-[state=active]:shadow-sm data-[state=active]:hover:bg-accent/90 data-[state=active]:hover:text-accent-foreground"
          >
            <LayoutGrid className="h-4 w-4" />
            <span>Kanban</span>

          </TabsTrigger>

          <TabsTrigger
            value="calendar"
            className="flex items-center gap-2 px-3 py-1.5 rounded-md text-sm font-medium transition-colors text-muted-foreground hover:bg-accent/15 hover:text-foreground data-[state=active]:bg-accent data-[state=active]:text-accent-foreground data-[state=active]:shadow-sm data-[state=active]:hover:bg-accent/90 data-[state=active]:hover:text-accent-foreground"
          >
            <CalendarIcon className="h-4 w-4" />
            <span>Calendar</span>

          </TabsTrigger>

        </TabsList>

        <TabsContent value="kanban">
          {loading ? (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {statusOptions.map((status) => (
                <div key={status.value} className="flex flex-col">
                  <div className="flex items-center mb-2">
                    <div className={`w-3 h-3 rounded-full ${status.color} mr-2`}></div>

                    <h3 className="font-medium">{status.label}</h3>

                    <span className="ml-2 text-xs text-foreground/60">(0)</span>

                  </div>

                  <div className="min-h-[200px] p-2 rounded-md bg-muted/30 flex-grow">
                    {[1, 2].map((i) => (
                      <div key={i} className="mb-2">
                        <Card className="border-2 animate-pulse">
                          <CardHeader className="p-3 pb-0">
                            <div className="h-5 w-3/4 bg-muted rounded"></div>

                          </CardHeader>

                          <CardContent className="p-3 pt-2">
                            <div className="h-3 w-1/2 bg-muted rounded mb-2"></div>

                            <div className="h-3 w-1/4 bg-muted rounded"></div>

                          </CardContent>

                        </Card>

                      </div>

                    ))}
                  </div>

                </div>

              ))}
            </div>

          ) : tasks.length === 0 ? (
            <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.3 }}>
              <Card className="border-2 dark:border-primary/20">
                <CardContent className="flex flex-col items-center justify-center py-12">
                  <CheckCircle className="h-12 w-12 text-foreground/50 mb-4" />
                  <p className="text-foreground/70 text-center">Nu ai nicio sarcină. Adaugă prima ta sarcină!</p>

                  <Button
                    className="mt-4 bg-accent hover:bg-accent/90 text-accent-foreground transition-all"
                    onClick={handleOpenAddTask}
                  >
                    <Plus className="mr-2 h-4 w-4" />
                    Adaugă sarcină
                  </Button>

                </CardContent>

              </Card>

            </motion.div>

          ) : (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {statusOptions.map((status) => {
                const statusTasks = getTasksByStatus(status.value as Task["status"])
                return (
                  <div key={status.value} className="flex flex-col">
                    <div className="flex items-center mb-2">
                      <div className={`w-3 h-3 rounded-full ${status.color} mr-2`}></div>

                      <h3 className="font-medium">{status.label}</h3>

                      <span className="ml-2 text-xs text-foreground/60">({statusTasks.length})</span>

                    </div>

                    <div className="min-h-[200px] p-2 rounded-md bg-muted/30 flex-grow">
                      <AnimatePresence initial={false}>
                        {statusTasks.map((task) => (
                          <motion.div
                            key={task.id}
                            layout
                            initial={{ opacity: 0, y: 10 }}
                            animate={{ opacity: 1, y: 0 }}
                            exit={{ opacity: 0, scale: 0.95 }}
                            transition={{ duration: 0.2, ease: "easeOut" }}
                            className="mb-2 relative group"
                          >
                            <TaskCard
                              task={task}
                              onEdit={handleOpenEditTask}
                              onDelete={setTaskToDeleteId}
                              onStatusChange={(taskId, status) => void handleUpdateTaskStatus(taskId, status)}
                            />
                          </motion.div>

                        ))}
                      </AnimatePresence>

                      {statusTasks.length === 0 && (
                        <div className="flex items-center justify-center h-full">
                          <p className="text-sm text-foreground/60">Nicio sarcină</p>

                        </div>

                      )}
                    </div>

                  </div>

                )
              })}
            </div>

          )}
        </TabsContent>

        <TabsContent value="calendar">
          <Card className="border-2 dark:border-primary/20">
            <CardHeader className="pb-2">
              <div className="grid grid-cols-[auto_1fr_auto] items-center gap-2 sm:gap-4">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={previousWeek}
                  aria-label="Săptămâna anterioară"
                  className="justify-self-start"
                >
                  <ArrowLeft className="h-4 w-4 md:mr-1" />
                  <span className="hidden md:inline">Săptămâna anterioară</span>

                </Button>

                <div className="flex min-w-0 flex-col items-center">
                  <CardTitle className="max-w-full truncate text-base sm:text-lg" title={weekRangeLabel}>
                    {weekRangeLabel}
                  </CardTitle>

                  <Button variant="ghost" size="sm" onClick={resetToCurrentWeek} className="whitespace-nowrap">
                    Săptămâna curentă
                  </Button>

                </div>

                <Button
                  variant="outline"
                  size="sm"
                  onClick={nextWeek}
                  aria-label="Săptămâna următoare"
                  className="justify-self-end"
                >
                  <span className="hidden md:inline">Săptămâna următoare</span>

                  <ArrowRight className="h-4 w-4 md:ml-1" />
                </Button>

              </div>

            </CardHeader>

            <CardContent>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-7">
                {weekDays.map((day) => {
                  const dayTasks = getTasksByDate(day)
                  const today = isToday(day)
                  const dayOfWeek = day.getDay()
                  const weekend = dayOfWeek === 0 || dayOfWeek === 6

                  return (
                    <div
                      key={format(day, "yyyy-MM-dd")}
                      className="flex min-w-0 flex-col rounded-lg border border-border/50 bg-muted/10 p-2"
                    >
                      <div
                        className={`mb-2 rounded-md p-2 text-center ${
                          today ? "bg-accent text-accent-foreground" : weekend ? "bg-muted/40" : ""
                        }`}
                      >
                        <div className="truncate text-xs text-foreground/60 uppercase">
                          {format(day, "EEEE", { locale: ro })}
                        </div>

                        <div className="text-xl font-bold">{format(day, "d", { locale: ro })}</div>

                      </div>

                      <div className="space-y-2">
                        {loading ? (
                          <div className="space-y-2">
                            <div className="h-12 bg-muted/50 rounded animate-pulse"></div>

                            <div className="h-12 bg-muted/50 rounded animate-pulse"></div>

                          </div>

                        ) : dayTasks.length > 0 ? (
                          dayTasks.map((task) => (
                            <CalendarTaskCard
                              key={task.id}
                              task={task}
                              onEdit={handleOpenEditTask}
                              onDelete={setTaskToDeleteId}
                            />
                          ))
                        ) : (
                          <div className="flex items-center justify-center rounded-md border border-dashed border-border/60 px-2 py-3">
                            <p className="text-xs text-foreground/60">Nicio sarcină</p>

                          </div>

                        )}
                      </div>

                    </div>

                  )
                })}
              </div>

            </CardContent>

          </Card>

        </TabsContent>

      </Tabs>

      <AlertDialog
        open={taskToDeleteId !== null}
        onOpenChange={(open) => {
          if (!open) setTaskToDeleteId(null)
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Șterge sarcina</AlertDialogTitle>

            <AlertDialogDescription>
              Sigur doriți să ștergeți această sarcină? Această acțiune nu poate fi anulată.
            </AlertDialogDescription>

          </AlertDialogHeader>

          <AlertDialogFooter>
            <AlertDialogCancel>Anulează</AlertDialogCancel>

            <AlertDialogAction
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
              onClick={() => {
                if (taskToDeleteId) void handleDeleteTask(taskToDeleteId)
                setTaskToDeleteId(null)
              }}
            >
              Șterge sarcina
            </AlertDialogAction>

          </AlertDialogFooter>

        </AlertDialogContent>

      </AlertDialog>

    </div>

  )
}
