"use client"

import type React from "react"

import { useMemo, useState } from "react"
import Link from "next/link"
import { createClient } from "@/lib/supabase/client"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Card, CardContent, CardDescription, CardFooter, CardHeader } from "@/components/ui/card"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { CheckCircle } from "lucide-react"
import Layout from "@/components/layout"
import { useLoading } from "@/components/loading-provider"

export default function ForgotPassword() {
  const [email, setEmail] = useState("")
  const [error, setError] = useState<string | null>(null)
  const [sent, setSent] = useState(false)
  const [loading, setLoading] = useState(false)
  const supabase = useMemo(() => createClient(), [])
  const { setIsLoading } = useLoading()

  const handleResetRequest = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)
    setError(null)
    setIsLoading(true)

    try {
      const { error } = await supabase.auth.resetPasswordForEmail(email.trim(), {
        redirectTo: `${window.location.origin}/auth/callback?next=/auth/reset-password`,
      })

      if (error) {

        console.error("Password reset request failed:", error)
      }

      setSent(true)
    } catch (err) {
      console.error("Password reset request failed:", err)
      setSent(true)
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
            <h1 className="text-2xl font-semibold leading-none tracking-tight">Resetare parolă</h1>

            <CardDescription>
              Introdu adresa de email și îți trimitem un link pentru a-ți reseta parola.
            </CardDescription>

          </CardHeader>

          <CardContent>
            {sent ? (
              <Alert className="border-emerald-500/30 bg-emerald-500/10">
                <CheckCircle className="h-4 w-4 text-emerald-600 dark:text-emerald-400" aria-hidden />
                <AlertDescription>
                  Dacă există un cont pentru <span className="font-medium">{email.trim()}</span>, vei

                  primi un email cu instrucțiuni. Verifică și folderul de spam.
                </AlertDescription>

              </Alert>

            ) : (
              <form onSubmit={(e) => void handleResetRequest(e)} className="space-y-4">
                {error && (
                  <Alert variant="destructive">
                    <AlertDescription>{error}</AlertDescription>

                  </Alert>

                )}
                <div className="space-y-2">
                  <Label htmlFor="email">Email</Label>

                  <Input
                    id="email"
                    type="email"
                    placeholder="nume@exemplu.com"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    required
                    autoComplete="email"
                  />
                </div>

                <Button
                  type="submit"
                  className="w-full bg-accent hover:bg-accent/90 text-accent-foreground"
                  disabled={loading}
                >
                  {loading ? "Se trimite..." : "Trimite linkul de resetare"}
                </Button>

              </form>

            )}
          </CardContent>

          <CardFooter className="flex flex-col items-center">
            <div className="text-sm text-muted-foreground">
              Ți-ai amintit parola?{" "}
              <Link href="/login" className="text-accent hover:underline">
                Conectare
              </Link>

            </div>

          </CardFooter>

        </Card>

      </div>

    </Layout>

  )
}
