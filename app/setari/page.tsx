"use client"

import { useCallback, useEffect, useRef, useState, useMemo } from "react"
import { useRouter } from "next/navigation"
import Link from "next/link"
import Layout from "@/components/layout"
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { createClient } from "@/lib/supabase/client"
import { DeleteAccount } from "@/components/settings/delete-account"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Badge } from "@/components/ui/badge"
import { Avatar, AvatarFallback } from "@/components/ui/avatar"
import { Progress } from "@/components/ui/progress"
import { toast } from "@/components/ui/use-toast"
import {
  Activity,
  AlertCircle,
  Check,
  CheckCircle2,
  Eye,
  Flame,
  Headphones,
  Loader2,
  Lock,
  Mail,
  RefreshCw,
  Save,
  ShieldAlert,
  Sparkles,
  Trophy,
  User,
  Zap,
} from "lucide-react"
import { motion } from "framer-motion"
import { calculateUserLevel } from "@/lib/utils/level-calculator"
import { getUserStreak, getHighestStreak } from "@/lib/utils/streak-calculator"
import { cn } from "@/lib/utils"
import type { Database } from "@/types/supabase"

type ProfileRow = Database["public"]["Tables"]["profiles"]["Row"]

type LearningStyle = "visual" | "auditory" | "kinesthetic"

interface LearningStyleConfig {
  label: string
  description: string
  icon: React.ElementType
  cardSelected: string
  iconWrap: string
  iconWrapSelected: string
  iconColor: string
  titleSelected: string
  descSelected: string
  statusSelected: string
  checkBg: string
}

const LEARNING_STYLES: Record<LearningStyle, LearningStyleConfig> = {
  visual: {
    label: "Vizual",
    description: "Înveți cel mai bine prin grafice, imagini, hărți mentale și diagrame.",
    icon: Eye,
    cardSelected:
      "border-blue-500 bg-blue-50 text-blue-950 dark:border-blue-400/70 dark:bg-blue-950/50 dark:text-blue-100",
    iconWrap: "bg-blue-100 text-blue-700 dark:bg-blue-950/70 dark:text-blue-300",
    iconWrapSelected: "bg-blue-600 text-white dark:bg-blue-500 dark:text-blue-950",
    iconColor: "text-blue-700 dark:text-blue-300",
    titleSelected: "text-blue-950 dark:text-blue-50",
    descSelected: "text-blue-900/90 dark:text-blue-200/90",
    statusSelected: "text-blue-800 dark:text-blue-200",
    checkBg: "bg-blue-600 text-white dark:bg-blue-400 dark:text-blue-950",
  },
  auditory: {
    label: "Auditiv",
    description: "Înveți cel mai bine prin discuții, explicații audio, repetare și podcasturi.",
    icon: Headphones,
    cardSelected:
      "border-purple-500 bg-purple-50 text-purple-950 dark:border-purple-400/70 dark:bg-purple-950/50 dark:text-purple-100",
    iconWrap: "bg-purple-100 text-purple-700 dark:bg-purple-950/70 dark:text-purple-300",
    iconWrapSelected: "bg-purple-600 text-white dark:bg-purple-500 dark:text-purple-950",
    iconColor: "text-purple-700 dark:text-purple-300",
    titleSelected: "text-purple-950 dark:text-purple-50",
    descSelected: "text-purple-900/90 dark:text-purple-200/90",
    statusSelected: "text-purple-800 dark:text-purple-200",
    checkBg: "bg-purple-600 text-white dark:bg-purple-400 dark:text-purple-950",
  },
  kinesthetic: {
    label: "Kinestezic",
    description: "Înveți cel mai bine prin experiențe practice, exerciții interacțive și acțiune.",
    icon: Activity,
    cardSelected:
      "border-orange-500 bg-orange-50 text-orange-950 dark:border-orange-400/70 dark:bg-orange-950/50 dark:text-orange-100",
    iconWrap: "bg-orange-100 text-orange-700 dark:bg-orange-950/70 dark:text-orange-300",
    iconWrapSelected: "bg-orange-600 text-white dark:bg-orange-500 dark:text-orange-950",
    iconColor: "text-orange-700 dark:text-orange-300",
    titleSelected: "text-orange-950 dark:text-orange-50",
    descSelected: "text-orange-900/90 dark:text-orange-200/90",
    statusSelected: "text-orange-800 dark:text-orange-200",
    checkBg: "bg-orange-600 text-white dark:bg-orange-400 dark:text-orange-950",
  },
} as const

const MAX_NAME_LENGTH = 50
const MAX_BIO_LENGTH = 500
const GENERIC_ERROR = "A apărut o eroare. Încearcă din nou."

function sanitize(value: string): string {
  return value.trim()
}

function initials(firstName: string | null, lastName: string | null, email: string | null): string {
  const f = sanitize(firstName ?? "")
  const l = sanitize(lastName ?? "")
  if (f && l) return `${f.charAt(0)}${l.charAt(0)}`.toUpperCase()
  if (f) return f.charAt(0).toUpperCase()
  if (email) return email.charAt(0).toUpperCase()
  return "?"
}

interface FieldErrors {
  firstName: string
  lastName: string
  bio: string
}

function validateForm(firstName: string, lastName: string, bio: string): FieldErrors {
  const errors: FieldErrors = { firstName: "", lastName: "", bio: "" }
  const first = sanitize(firstName)
  const last = sanitize(lastName)

  if (!first) errors.firstName = "Prenumele este obligatoriu."
  else if (first.length > MAX_NAME_LENGTH) {
    errors.firstName = "Prenumele poate avea maxim 50 de caractere."
  }

  if (!last) errors.lastName = "Numele este obligatoriu."
  else if (last.length > MAX_NAME_LENGTH) {
    errors.lastName = "Numele poate avea maxim 50 de caractere."
  }

  if (bio.length > MAX_BIO_LENGTH) {
    errors.bio = "Biografia poate avea maxim 500 de caractere."
  }

  return errors
}

function useBeforeUnload(shouldWarn: boolean): void {
  useEffect(() => {
    const handler = (event: BeforeUnloadEvent) => {
      if (!shouldWarn) return
      event.preventDefault()

      event.returnValue = ""
    }
    window.addEventListener("beforeunload", handler)
    return () => window.removeEventListener("beforeunload", handler)
  }, [shouldWarn])
}

function SectionSkeleton({ className }: { className?: string }) {
  return (
    <div className={cn("space-y-4", className)} aria-busy="true" aria-label="Se încarcă...">
      <div className="flex items-center gap-4">
        <SkeletonBlock className="h-12 w-12 shrink-0 rounded-full" />
        <div className="flex-1 space-y-2">
          <SkeletonBlock className="h-5 w-1/2" />
          <SkeletonBlock className="h-4 w-1/3" />
        </div>

      </div>

      <div className="space-y-2">
        <SkeletonBlock className="h-4 w-full" />
        <SkeletonBlock className="h-4 w-5/6" />
      </div>

      <SkeletonBlock className="h-20 w-full rounded-lg" />
    </div>

  )
}

function SkeletonBlock({ className }: { className?: string }) {
  return <div className={cn("animate-pulse rounded-md bg-muted", className)} />
}

export default function SettingsPage() {
  const router = useRouter()
  const supabase = useMemo(() => createClient(), [])

  const [identityLoading, setIdentityLoading] = useState(true)
  const [personalLoading, setPersonalLoading] = useState(true)
  const [progressLoading, setProgressLoading] = useState(true)
  const [securityLoading, setSecurityLoading] = useState(true)

  const [identityError, setIdentityError] = useState<string | null>(null)
  const [personalError, setPersonalError] = useState<string | null>(null)
  const [progressError] = useState<string | null>(null)
  const [securityError] = useState<string | null>(null)

  const [user, setUser] = useState<{
    id: string
    email: string | null
    emailConfirmedAt: string | null
  } | null>(null)
  const [profile, setProfile] = useState<ProfileRow | null>(null)
  const [streak, setStreak] = useState(0)
  const [highestStreak, setHighestStreak] = useState(0)

  const [firstName, setFirstName] = useState("")
  const [lastName, setLastName] = useState("")
  const [bio, setBio] = useState("")
  const [learningStyle, setLearningStyle] = useState<LearningStyle | null>(null)

  const [errors, setErrors] = useState<FieldErrors>({ firstName: "", lastName: "", bio: "" })
  const [saving, setSaving] = useState(false)
  const [savingStyle, setSavingStyle] = useState(false)

  const originalRef = useRef<{
    firstName: string
    lastName: string
    bio: string
    learningStyle: LearningStyle | null
  } | null>(null)

  const isDirty =
    originalRef.current !== null &&
    (sanitize(firstName) !== originalRef.current.firstName ||
      sanitize(lastName) !== originalRef.current.lastName ||
      bio !== originalRef.current.bio ||
      learningStyle !== originalRef.current.learningStyle)

  const formValid =
    !errors.firstName &&
    !errors.lastName &&
    !errors.bio &&
    sanitize(firstName).length > 0 &&
    sanitize(lastName).length > 0

  const canSave = formValid && isDirty && !saving

  useBeforeUnload(isDirty)

  const loadData = useCallback(async () => {
    try {
      const { data: authData, error: authError } = await supabase.auth.getUser()
      if (authError || !authData.user) {
        router.push("/login")
        return
      }

      setUser({
        id: authData.user.id,
        email: authData.user.email ?? null,
        emailConfirmedAt: authData.user.email_confirmed_at ?? null,
      })

      const [profileRes, streakRes, highestStreakRes] = await Promise.all([
        supabase
          .from("profiles")
          .select(
            "id, first_name, last_name, full_name, learning_style, created_at, updated_at, xp, streak, highest_streak, last_activity_date, role, bio, avatar_url",
          )
          .eq("id", authData.user.id)
          .single(),
        getUserStreak(supabase, authData.user.id),
        getHighestStreak(supabase, authData.user.id),
      ])

      let profileData: ProfileRow | null = profileRes.data ?? null
      const profileError = profileRes.error

      if (profileError && profileError.code === "PGRST116") {
        const { data: rpcData, error: rpcError } = await supabase.rpc("ensure_my_profile")
        if (rpcError) {
          setIdentityError("Nu s-a putut crea profilul.")
          setIdentityLoading(false)
          return
        }
        profileData = rpcData as ProfileRow | null
      } else if (profileError) {
        setIdentityError("Nu s-a putut încărca profilul.")
        setIdentityLoading(false)
        return
      }

      if (!profileData) {
        setIdentityError("Profilul nu a fost găsit.")
        setIdentityLoading(false)
        return
      }

      setProfile(profileData)
      setStreak(streakRes ?? 0)
      setHighestStreak(highestStreakRes ?? 0)

      const first = sanitize(profileData.first_name ?? "")
      const last = sanitize(profileData.last_name ?? "")
      setFirstName(first)
      setLastName(last)
      setBio(profileData.bio ?? "")
      setLearningStyle((profileData.learning_style as LearningStyle | null) ?? null)

      originalRef.current = {
        firstName: first,
        lastName: last,
        bio: profileData.bio ?? "",
        learningStyle: (profileData.learning_style as LearningStyle | null) ?? null,
      }
    } catch {
      setIdentityError(GENERIC_ERROR)
    } finally {
      setIdentityLoading(false)
      setPersonalLoading(false)
      setProgressLoading(false)
      setSecurityLoading(false)
    }
  }, [supabase, router])

  useEffect(() => {
    void loadData()
  }, [loadData])

  const fullName = `${sanitize(firstName)} ${sanitize(lastName)}`.trim()
  const roleLabel = profile?.role === "admin" ? "Administrator" : profile?.role === "teacher" ? "Profesor" : "Utilizator"
  const isEmailVerified = !!user?.emailConfirmedAt
  const handleFirstNameChange = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      const value = e.target.value
      setFirstName(value)
      setErrors(validateForm(value, lastName, bio))
    },
    [lastName, bio],
  )

  const handleLastNameChange = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      const value = e.target.value
      setLastName(value)
      setErrors(validateForm(firstName, value, bio))
    },
    [firstName, bio],
  )

  const handleBioChange = useCallback(
    (e: React.ChangeEvent<HTMLTextAreaElement>) => {
      setBio(e.target.value)
      setErrors(validateForm(firstName, lastName, e.target.value))
    },
    [firstName, lastName],
  )

  const handleSaveProfile = async () => {
    if (!profile || !canSave) return

    setSaving(true)
    setPersonalError(null)

    try {
      const update: Partial<ProfileRow> = {
        first_name: sanitize(firstName) || null,
        last_name: sanitize(lastName) || null,
        full_name: fullName || null,
        bio: bio || null,
        updated_at: new Date().toISOString(),
      }

      const { error } = await supabase.from("profiles").update(update).eq("id", profile.id)

      if (error) throw error

      await supabase.auth.updateUser({
        data: {
          first_name: sanitize(firstName),
          last_name: sanitize(lastName),
          full_name: fullName,
        },
      })

      setProfile((prev) => (prev ? { ...prev, ...update } : prev))
      originalRef.current = {
        firstName: sanitize(firstName),
        lastName: sanitize(lastName),
        bio,
        learningStyle,
      }
      setErrors({ firstName: "", lastName: "", bio: "" })

      toast({
        title: "Profil actualizat",
        description: "Informațiile tale au fost salvate cu succes.",
      })
    } catch {
      setPersonalError("Nu s-a putut actualiza profilul. Încearcă din nou.")
    } finally {
      setSaving(false)
    }
  }

  const handleLearningStyleChange = async (style: LearningStyle) => {
    if (!profile || savingStyle) return

    setSavingStyle(true)
    try {
      const { error } = await supabase
        .from("profiles")
        .update({ learning_style: style, updated_at: new Date().toISOString() })
        .eq("id", profile.id)

      if (error) throw error

      setLearningStyle(style)
      setProfile((prev) => (prev ? { ...prev, learning_style: style } : prev))

      const config = LEARNING_STYLES[style]
      toast({
        title: "Stil de învățare actualizat",
        description: `Ai selectat stilul ${config.label}.`,
      })
    } catch {
      toast({
        title: "Eroare",
        description: "Nu s-a putut actualiza stilul de învățare. Încearcă din nou.",
        variant: "destructive",
      })
    } finally {
      setSavingStyle(false)
    }
  }

  const xp = profile?.xp ?? 0
  const levelInfo = calculateUserLevel(xp)
  const progress =
    levelInfo.nextLevelXP > 0
      ? Math.min(100, Math.round((levelInfo.currentLevelXP / levelInfo.nextLevelXP) * 100))
      : 0
  const cardClass = "border border-border/80 bg-card/95 backdrop-blur-sm shadow-sm"

  return (
    <Layout>
      <div className="container mx-auto px-4 py-8 max-w-4xl min-h-[calc(100vh-200px)] space-y-6">

        <div className="fixed -z-10 top-40 left-20 w-40 h-40 bg-primary/10 rounded-full opacity-30 animate-pulse"></div>

        <div className="fixed -z-10 bottom-20 right-40 w-60 h-60 bg-accent/10 rounded-full opacity-30 animate-pulse"></div>

        <div className="fixed -z-10 top-1/3 right-1/4 w-20 h-20 bg-primary/10 rotate-45 opacity-30"></div>

        <motion.div
          initial={{ opacity: 0, y: -15 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.3 }}
          className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 pb-1"
        >
          <div className="space-y-1">
            <h1 className="text-3xl font-bold tracking-tight text-foreground">Setări Cont</h1>

            <p className="text-sm sm:text-base text-muted-foreground">
              Personalizează-ți profilul, stilul de învățare și preferințele
            </p>

          </div>

          {isDirty && (
            <Badge
              variant="outline"
              className="w-fit border-amber-300 bg-amber-50 text-amber-800 dark:border-amber-700 dark:bg-amber-950/60 dark:text-amber-300"
            >
              Modificări nesalvate
            </Badge>

          )}
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4, delay: 0.05 }}
        >
          <Card className={cardClass}>
            <CardHeader>
              <div className="flex items-start gap-3">
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
                  <User className="h-5 w-5" aria-hidden="true" />
                </div>

                <div className="space-y-1">
                  <CardTitle>Identitate cont</CardTitle>

                  <CardDescription>
                    Avatar, nume complet, adresa de email și rolul tău în platformă.
                  </CardDescription>

                </div>

              </div>

            </CardHeader>

            <CardContent className="space-y-4">
              {identityLoading ? (
                <SectionSkeleton />
              ) : identityError ? (
                <div
                  className="flex items-center gap-2 rounded-lg border border-destructive/30 bg-destructive/10 p-4 text-sm text-destructive"
                  role="alert"
                >
                  <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>{identityError}</span>

                </div>

              ) : (
                <div className="flex flex-col sm:flex-row items-center sm:items-center gap-5">
                  <div className="relative shrink-0">
                    <Avatar className="h-20 w-20 border-2 border-primary/25 shadow-sm">
                      <AvatarFallback className="bg-primary/15 text-primary font-bold text-xl">
                        {initials(
                          profile?.first_name ?? null,
                          profile?.last_name ?? null,
                          user?.email ?? null,
                        )}
                      </AvatarFallback>

                    </Avatar>

                  </div>

                  <div className="flex-1 min-w-0 text-center sm:text-left space-y-2">
                    <div className="flex flex-col sm:flex-row sm:items-center gap-2 sm:justify-between">
                      <h3 className="text-xl font-bold tracking-tight text-foreground truncate">
                        {profile?.full_name || fullName || "Utilizator"}
                      </h3>

                      <div className="flex flex-wrap items-center justify-center sm:justify-end gap-2">
                        <Badge variant="outline" className="font-medium">
                          {roleLabel}
                        </Badge>

                        <Badge
                          variant="outline"
                          className={cn(
                            "gap-1 font-medium",
                            isEmailVerified
                              ? "border-emerald-300 bg-emerald-50 text-emerald-800 dark:border-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300"
                              : "border-amber-300 bg-amber-50 text-amber-800 dark:border-amber-700 dark:bg-amber-950/60 dark:text-amber-300",
                          )}
                        >
                          {isEmailVerified ? (
                            <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                          ) : (
                            <AlertCircle className="h-3.5 w-3.5" aria-hidden="true" />
                          )}
                          {isEmailVerified ? "Email verificat" : "Email neverificat"}
                        </Badge>

                      </div>

                    </div>

                    <div className="flex items-center justify-center sm:justify-start gap-2 text-sm text-muted-foreground">
                      <Mail className="h-4 w-4 shrink-0" aria-hidden="true" />
                      <span className="truncate" title={user?.email ?? ""}>
                        {user?.email ?? "Fără email asociat"}
                      </span>

                    </div>

                  </div>

                </div>

              )}
            </CardContent>

          </Card>

        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4, delay: 0.1 }}
        >
          <Card className={cardClass}>
            <CardHeader>
              <div className="flex items-start gap-3">
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
                  <User className="h-5 w-5" aria-hidden="true" />
                </div>

                <div className="space-y-1">
                  <CardTitle>Informații personale</CardTitle>

                  <CardDescription>
                    Gestionează detaliile personale afișate în profil și comunitate.
                  </CardDescription>

                </div>

              </div>

            </CardHeader>

            <CardContent className="space-y-5">
              {personalLoading ? (
                <SectionSkeleton />
              ) : personalError ? (
                <div
                  className="flex items-center gap-2 rounded-lg border border-destructive/30 bg-destructive/10 p-4 text-sm text-destructive"
                  role="alert"
                >
                  <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>{personalError}</span>

                </div>

              ) : (
                <>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label htmlFor="firstName">Prenume</Label>

                      <Input
                        id="firstName"
                        value={firstName}
                        onChange={handleFirstNameChange}
                        disabled={personalLoading || saving}
                        aria-invalid={!!errors.firstName}
                        aria-describedby={errors.firstName ? "firstName-error" : undefined}
                      />
                      {errors.firstName && (
                        <p
                          id="firstName-error"
                          className="flex items-center gap-1.5 text-xs text-destructive"
                          role="alert"
                        >
                          <AlertCircle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                          <span>{errors.firstName}</span>

                        </p>

                      )}
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="lastName">Nume</Label>

                      <Input
                        id="lastName"
                        value={lastName}
                        onChange={handleLastNameChange}
                        disabled={personalLoading || saving}
                        aria-invalid={!!errors.lastName}
                        aria-describedby={errors.lastName ? "lastName-error" : undefined}
                      />
                      {errors.lastName && (
                        <p
                          id="lastName-error"
                          className="flex items-center gap-1.5 text-xs text-destructive"
                          role="alert"
                        >
                          <AlertCircle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                          <span>{errors.lastName}</span>

                        </p>

                      )}
                    </div>

                  </div>

                  <div className="space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <Label htmlFor="bio">Biografie</Label>

                      <span
                        className={cn(
                          "text-xs tabular-nums",
                          bio.length > MAX_BIO_LENGTH
                            ? "font-medium text-destructive"
                            : "text-muted-foreground",
                        )}
                      >
                        {bio.length}/{MAX_BIO_LENGTH}
                      </span>

                    </div>

                    <Textarea
                      id="bio"
                      value={bio}
                      onChange={handleBioChange}
                      disabled={personalLoading || saving}
                      placeholder="Spune-ne câteva cuvinte despre tine..."
                      rows={4}
                      aria-invalid={!!errors.bio}
                      aria-describedby={errors.bio ? "bio-error" : undefined}
                    />
                    {errors.bio && (
                      <p
                        id="bio-error"
                        className="flex items-center gap-1.5 text-xs text-destructive"
                        role="alert"
                      >
                        <AlertCircle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                        <span>{errors.bio}</span>

                      </p>

                    )}
                  </div>

                </>

              )}
            </CardContent>

            <CardFooter className="flex flex-col-reverse sm:flex-row sm:items-center justify-between gap-3 border-t bg-muted/30 px-6 py-4">
              <div className="text-xs text-muted-foreground">
                {!canSave && isDirty && !formValid ? (
                  <span className="flex items-center gap-1.5 text-destructive">
                    <AlertCircle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                    Corectează erorile de mai sus înainte de salvare.
                  </span>

                ) : isDirty ? (
                  <span>Ai modificări nesalvate.</span>

                ) : (
                  <span>Toate modificările sunt salvate.</span>

                )}
              </div>

              <Button
                onClick={() => void handleSaveProfile()}
                disabled={!canSave}
                className="w-full sm:w-auto bg-primary hover:bg-primary/90 text-primary-foreground"
              >
                {saving ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" aria-hidden="true" />
                    Se salvează...
                  </>

                ) : (
                  <>
                    <Save className="mr-2 h-4 w-4" aria-hidden="true" />
                    Salvează modificările
                  </>

                )}
              </Button>

            </CardFooter>

          </Card>

        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4, delay: 0.15 }}
        >
          <Card className={cardClass}>
            <CardHeader>
              <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
                <div className="flex items-start gap-3">
                  <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
                    <Sparkles className="h-5 w-5" aria-hidden="true" />
                  </div>

                  <div className="space-y-1">
                    <CardTitle>Stilul de învățare</CardTitle>

                    <CardDescription>
                      Alege stilul tău preferat pentru a personaliza conținutul lecțiilor.
                    </CardDescription>

                  </div>

                </div>

                <Link href="/quiz" className="shrink-0">
                  <Button variant="outline" size="sm" className="w-full sm:w-auto gap-2">
                    <RefreshCw className="h-4 w-4" aria-hidden="true" />
                    Refă testul complet
                  </Button>

                </Link>

              </div>

            </CardHeader>

            <CardContent className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4 items-stretch">
                {(Object.entries(LEARNING_STYLES) as [LearningStyle, LearningStyleConfig][]).map(
                  ([id, config]) => {
                    const isSelected = learningStyle === id
                    const Icon = config.icon
                    return (
                      <button
                        key={id}
                        type="button"
                        disabled={savingStyle}
                        aria-pressed={isSelected}
                        onClick={() => void handleLearningStyleChange(id)}
                        className={cn(
                          "group flex h-full flex-col justify-between rounded-xl border p-4 text-left transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-70",
                          isSelected
                            ? cn("border-2 shadow-sm", config.cardSelected)
                            : "border-border bg-card text-card-foreground hover:border-primary/50 hover:bg-muted/40",
                        )}
                      >
                        <div className="space-y-3">
                          <div className="flex items-start justify-between gap-2">
                            <div
                              className={cn(
                                "flex h-10 w-10 items-center justify-center rounded-lg transition-colors",
                                isSelected ? config.iconWrapSelected : config.iconWrap,
                              )}
                            >
                              <Icon className="h-5 w-5" aria-hidden="true" />
                            </div>

                            {isSelected && (
                              <span
                                className={cn(
                                  "inline-flex h-6 w-6 items-center justify-center rounded-full",
                                  config.checkBg,
                                )}
                                aria-hidden="true"
                              >
                                <Check className="h-3.5 w-3.5 stroke-[2.5]" />
                              </span>

                            )}
                          </div>

                          <div className="space-y-1">
                            <h3
                              className={cn(
                                "text-base font-semibold",
                                isSelected ? config.titleSelected : "text-foreground",
                              )}
                            >
                              {config.label}
                            </h3>

                            <p
                              className={cn(
                                "text-xs leading-relaxed",
                                isSelected ? config.descSelected : "text-muted-foreground",
                              )}
                            >
                              {config.description}
                            </p>

                          </div>

                        </div>

                        <div className="mt-4 flex items-center justify-between border-t border-current/15 pt-2.5">
                          <span
                            className={cn(
                              "text-xs font-medium",
                              isSelected ? config.statusSelected : "text-muted-foreground",
                            )}
                          >
                            {isSelected ? "Stilul tău activ" : "Alege acest stil"}
                          </span>

                          {savingStyle && isSelected && (
                            <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                          )}
                        </div>

                      </button>

                    )
                  },
                )}
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 text-sm text-muted-foreground">
                {learningStyle ? (
                  <div className="flex items-center gap-2">
                    <CheckCircle2
                      className="h-4 w-4 text-emerald-600 dark:text-emerald-400"
                      aria-hidden="true"
                    />
                    <span>
                      Stilul curent:{" "}
                      <strong className="text-foreground">
                        {LEARNING_STYLES[learningStyle].label}
                      </strong>

                    </span>

                  </div>

                ) : (
                  <span>Nu ai selectat încă un stil de învățare.</span>

                )}
                {savingStyle && (
                  <span className="flex items-center gap-1.5 text-xs">
                    <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                    Se salvează preferința...
                  </span>

                )}
              </div>

            </CardContent>

          </Card>

        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4, delay: 0.2 }}
        >
          <Card className={cardClass}>
            <CardHeader>
              <div className="flex items-start gap-3">
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
                  <Trophy className="h-5 w-5" aria-hidden="true" />
                </div>

                <div className="space-y-1">
                  <CardTitle>Progresul meu</CardTitle>

                  <CardDescription>
                    XP, nivel, serie curentă și progresul către nivelul următor.
                  </CardDescription>

                </div>

              </div>

            </CardHeader>

            <CardContent className="space-y-6">
              {progressLoading ? (
                <SectionSkeleton />
              ) : progressError ? (
                <div
                  className="flex items-center gap-2 rounded-lg border border-destructive/30 bg-destructive/10 p-4 text-sm text-destructive"
                  role="alert"
                >
                  <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>{progressError}</span>

                </div>

              ) : (
                <>
                  <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
                    <div className="rounded-xl border border-border/70 bg-muted/40 p-4 space-y-2">
                      <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-blue-100 text-blue-700 dark:bg-blue-950/70 dark:text-blue-300">
                        <Trophy className="h-4 w-4" aria-hidden="true" />
                      </div>

                      <div>
                        <p className="text-xs font-medium text-muted-foreground">Nivel</p>

                        <p className="text-2xl font-bold tabular-nums text-foreground">
                          {levelInfo.level}
                        </p>

                      </div>

                    </div>

                    <div className="rounded-xl border border-border/70 bg-muted/40 p-4 space-y-2">
                      <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-orange-100 text-orange-700 dark:bg-orange-950/70 dark:text-orange-300">
                        <Flame className="h-4 w-4" aria-hidden="true" />
                      </div>

                      <div>
                        <p className="text-xs font-medium text-muted-foreground">Serie curentă</p>

                        <p className="text-2xl font-bold tabular-nums text-foreground">
                          {streak}{" "}
                          <span className="text-sm font-medium text-muted-foreground">
                            {streak === 1 ? "zi" : "zile"}
                          </span>

                        </p>

                      </div>

                    </div>

                    <div className="rounded-xl border border-border/70 bg-muted/40 p-4 space-y-2">
                      <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-amber-100 text-amber-800 dark:bg-amber-950/70 dark:text-amber-300">
                        <Sparkles className="h-4 w-4" aria-hidden="true" />
                      </div>

                      <div>
                        <p className="text-xs font-medium text-muted-foreground">Serie record</p>

                        <p className="text-2xl font-bold tabular-nums text-foreground">
                          {highestStreak}{" "}
                          <span className="text-sm font-medium text-muted-foreground">
                            {highestStreak === 1 ? "zi" : "zile"}
                          </span>

                        </p>

                      </div>

                    </div>

                    <div className="rounded-xl border border-border/70 bg-muted/40 p-4 space-y-2">
                      <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-emerald-100 text-emerald-700 dark:bg-emerald-950/70 dark:text-emerald-300">
                        <Zap className="h-4 w-4" aria-hidden="true" />
                      </div>

                      <div>
                        <p className="text-xs font-medium text-muted-foreground">XP total</p>

                        <p className="text-2xl font-bold tabular-nums text-foreground">
                          {xp.toLocaleString()}{" "}
                          <span className="text-sm font-medium text-muted-foreground">XP</span>

                        </p>

                      </div>

                    </div>

                  </div>

                  <div className="rounded-xl border border-border/70 bg-muted/30 p-4 space-y-2.5">
                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-medium">
                      <span className="text-foreground">
                        Progres către nivelul {levelInfo.level + 1}
                      </span>

                      <div className="flex items-center gap-2 tabular-nums">
                        <span className="font-semibold text-foreground">{progress}%</span>

                        <span className="text-muted-foreground">
                          ({levelInfo.currentLevelXP} / {levelInfo.nextLevelXP} XP)
                        </span>

                      </div>

                    </div>

                    <Progress value={progress} className="h-2.5" />
                  </div>

                </>

              )}
            </CardContent>

          </Card>

        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4, delay: 0.25 }}
        >
          <Card className={cardClass}>
            <CardHeader>
              <div className="flex items-start gap-3">
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
                  <Lock className="h-5 w-5" aria-hidden="true" />
                </div>

                <div className="space-y-1">
                  <CardTitle>Securitate</CardTitle>

                  <CardDescription>
                    Setări legate de accesul la cont și autentificare.
                  </CardDescription>

                </div>

              </div>

            </CardHeader>

            <CardContent>
              {securityLoading ? (
                <SectionSkeleton />
              ) : securityError ? (
                <div
                  className="flex items-center gap-2 rounded-lg border border-destructive/30 bg-destructive/10 p-4 text-sm text-destructive"
                  role="alert"
                >
                  <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>{securityError}</span>

                </div>

              ) : (
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 rounded-lg border bg-muted/40 p-4">
                  <div className="flex items-start gap-3">
                    <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-background border border-border text-muted-foreground">
                      <Lock className="h-4 w-4" aria-hidden="true" />
                    </div>

                    <div className="space-y-1">
                      <h4 className="text-sm font-semibold text-foreground">Parolă</h4>

                      <p className="text-xs leading-relaxed text-muted-foreground">
                        Parola este gestionată prin furnizorul de autentificare și nu poate fi
                        modificată de aici. Pentru a o schimba, utilizează opțiunea „Uitare parolă”
                        de pe pagina de conectare.
                      </p>

                    </div>

                  </div>

                  <Link href="/login" className="shrink-0">
                    <Button variant="outline" size="sm" className="w-full sm:w-auto">
                      Pagina de conectare
                    </Button>

                  </Link>

                </div>

              )}
            </CardContent>

          </Card>

        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4, delay: 0.3 }}
        >
          <Card className="border border-destructive/40 bg-destructive/5 dark:bg-destructive/10 shadow-sm backdrop-blur-sm">
            <CardHeader>
              <div className="flex items-start gap-3">
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-destructive/15 text-destructive">
                  <ShieldAlert className="h-5 w-5" aria-hidden="true" />
                </div>

                <div className="space-y-1">
                  <CardTitle className="text-destructive">Zona de pericol</CardTitle>

                  <CardDescription className="text-muted-foreground">
                    Acțiuni ireversibile. Ștergerea contului elimină permanent toate datele,
                    progresul și resursele asociate.
                  </CardDescription>

                </div>

              </div>

            </CardHeader>

            <CardContent className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-t border-destructive/20 pt-5">
              <p className="text-xs text-muted-foreground max-w-xl">
                Odată confirmată, ștergerea contului nu poate fi anulată. Asigură-te că ai salvat
                orice informație importantă înainte de a continua.
              </p>

              <div className="shrink-0">
                <DeleteAccount />
              </div>

            </CardContent>

          </Card>

        </motion.div>

      </div>

    </Layout>

  )
}
