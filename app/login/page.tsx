"use client"

import type React from "react"

import { useState, useMemo } from "react"
import { useRouter } from "next/navigation"
import Link from "next/link"
import { createClient } from "@/lib/supabase/client"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Card, CardContent, CardDescription, CardFooter, CardHeader } from "@/components/ui/card"
import { Alert, AlertDescription } from "@/components/ui/alert"
import Layout from "@/components/layout"

import { useLoading } from "@/components/loading-provider"

export default function Login() {
  const [email, setEmail] = useState("")
  const [password, setPassword] = useState("")
  const [error, setError] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)
  const router = useRouter()
  const supabase = useMemo(() => createClient(), [])
  const { setIsLoading } = useLoading()

  const handleSignIn = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)
    setError(null)
    setIsLoading(true)

    try {
      const { error } = await supabase.auth.signInWithPassword({
        email,
        password,
      })

      if (error) {
        setError(error.message)
      } else {
        router.push("/dashboard")
        router.refresh()
      }
    } catch {
      setError("A apărut o eroare la conectare. Vă rugăm să încercați din nou.")
    } finally {
      setLoading(false)
      setIsLoading(false)
    }
  }

  return (
    <Layout hideNavigation={true}>
      <div className="container flex items-center justify-center min-h-[calc(100vh-4rem)] py-12">
        <Card className="w-full max-w-md">
          <CardHeader>
            <h1 className="text-2xl font-semibold leading-none tracking-tight">Conectare</h1>

            <CardDescription>Introduceți datele de conectare pentru a accesa contul dvs.</CardDescription>

          </CardHeader>

          <CardContent>
            <form onSubmit={(e) => void handleSignIn(e)} className="space-y-4">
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
                />
              </div>

              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <Label htmlFor="password">Parolă</Label>

                  <Link
                    href="/auth/forgot-password"
                    className="text-xs text-accent hover:underline"
                  >
                    Ți-ai uitat parola?
                  </Link>

                </div>

                <Input
                  id="password"
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                />
              </div>

              <Button
                type="submit"
                className="w-full bg-accent hover:bg-accent/90 text-accent-foreground"
                disabled={loading}
              >
                {loading ? "Se conectează..." : "Conectare"}
              </Button>

            </form>

          </CardContent>

          <CardFooter className="flex flex-col items-center">
            <div className="text-sm text-muted-foreground">
              Nu ai un cont?{" "}
              <Link href="/register" className="text-accent hover:underline">
                Înregistrează-te
              </Link>

            </div>

          </CardFooter>

        </Card>

      </div>

    </Layout>

  )
}
