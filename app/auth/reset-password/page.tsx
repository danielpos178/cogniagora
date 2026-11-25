"use client"

import type React from "react"

import { useEffect, useMemo, useState } from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { createClient } from "@/lib/supabase/client"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Card, CardContent, CardDescription, CardFooter, CardHeader } from "@/components/ui/card"
import { Alert, AlertDescription } from "@/components/ui/alert"
import Layout from "@/components/layout"
import { useLoading } from "@/components/loading-provider"

const MIN_PASSWORD_LENGTH = 8

type SessionState = "checking" | "recovery" | "missing"

export default function ResetPassword() {
  const [password, setPassword] = useState("")
  const [confirmPassword, setConfirmPassword] = useState("")
  const [error, setError] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)
  const [sessionState, setSessionState] = useState<SessionState>("checking")
  const router = useRouter()
  const supabase = useMemo(() => createClient(), [])
  const { setIsLoading } = useLoading()

  useEffect(() => {
    let cancelled = false

    const timer = setTimeout(() => {
      if (!cancelled) setSessionState((prev) => (prev === "checking" ? "missing" : prev))
    }, 3000)

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event) => {
      if (cancelled) return
      if (event === "PASSWORD_RECOVERY" || event === "SIGNED_IN") {
        clearTimeout(timer)
        setSessionState("recovery")
      }
    })

    void supabase.auth.getSession().then(({ data: { session } }) => {
      if (!cancelled && session) {
        clearTimeout(timer)
        setSessionState("recovery")
      }
    })

    return () => {
      cancelled = true
      clearTimeout(timer)
      subscription.unsubscribe()
    }
  }, [supabase])

  const handleUpdatePassword = async (e: React.FormEvent) => {
    e.preventDefault()
    setError(null)

    if (password.length < MIN_PASSWORD_LENGTH) {
      setError(`Parola trebuie să aibă cel puțin ${MIN_PASSWORD_LENGTH} caractere.`)
      return
    }
    if (password !== confirmPassword) {
      setError("Parolele nu se potrivesc.")
      return
    }

    setLoading(true)
    setIsLoading(true)

    try {
      const { error: updateError } = await supabase.auth.updateUser({ password })

      if (updateError) {
        setError(updateError.message)
        return
      }

      router.push("/dashboard")
      router.refresh()
    } catch {
      setError("A apărut o eroare la resetarea parolei. Încearcă din nou.")
    } finally {
      setLoading(false)
      setIsLoading(false)
    }
  }

  return (
    <Layout hideNavigation={true}>
      <div className="container flex items-center justify-center min-h-[calc(100vh-4rem)] py-12">
        <Card className="w-full max-w-md border border-border/60 shadow-sm">
          <CardHeader>
            <h1 className="text-2xl font-semibold leading-none tracking-tight">Parolă nouă</h1>

            <CardDescription>
              Alege o parolă nouă pentru contul tău (minimum {MIN_PASSWORD_LENGTH} caractere).
            </CardDescription>

          </CardHeader>

          <CardContent>
            {sessionState === "checking" ? (
              <p className="text-sm text-muted-foreground" role="status">
                Se verifică linkul de resetare…
              </p>

            ) : sessionState === "missing" ? (
              <Alert variant="destructive">
                <AlertDescription>
                  Linkul de resetare nu mai este valid (a expirat sau a fost deja folosit).
                  Solicită un link nou pentru a continua.
                </AlertDescription>

              </Alert>

            ) : (
              <form onSubmit={(e) => void handleUpdatePassword(e)} className="space-y-4">
                {error && (
                  <Alert variant="destructive">
                    <AlertDescription>{error}</AlertDescription>

                  </Alert>

                )}
                <div className="space-y-2">
                  <Label htmlFor="password">Parolă nouă</Label>

                  <Input
                    id="password"
                    type="password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    required
                    minLength={MIN_PASSWORD_LENGTH}
                    autoComplete="new-password"
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="confirmPassword">Confirmă parola</Label>

                  <Input
                    id="confirmPassword"
                    type="password"
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    required
                    minLength={MIN_PASSWORD_LENGTH}
                    autoComplete="new-password"
                  />
                </div>

                <Button
                  type="submit"
                  className="w-full bg-accent hover:bg-accent/90 text-accent-foreground"
                  disabled={loading}
                >
                  {loading ? "Se salvează..." : "Setează parola nouă"}
                </Button>

              </form>

            )}
          </CardContent>

          <CardFooter className="flex flex-col items-center gap-2">
            <div className="text-sm text-muted-foreground">
              {sessionState === "missing" ? (
                <>
                  <Link href="/auth/forgot-password" className="text-accent hover:underline">
                    Solicită un link nou
                  </Link>

                </>

              ) : (
                <>
                  Ți-ai amintit parola?{" "}
                  <Link href="/login" className="text-accent hover:underline">
                    Conectare
                  </Link>

                </>

              )}
            </div>

          </CardFooter>

        </Card>

      </div>

    </Layout>

  )
}
