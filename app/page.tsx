import Layout from "@/components/layout"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import {
  ArrowRight,
  BookOpen,
  Brain,
  LineChart,
  CheckCircle,
  Target,
  GraduationCap,
  Briefcase,
  Lightbulb,
  Settings,
  Play,
  type LucideIcon,
} from "lucide-react"
import Link from "next/link"

interface FeatureItem {
  icon: LucideIcon
  title: string
  description: string
  chipClassName: string
}

const FEATURES: FeatureItem[] = [
  {
    icon: BookOpen,
    title: "Lecții interactive",
    description:
      "Materiale și activități concepute special pentru cum funcționează mintea ta, fie că reții vizual, auditiv sau prin practică.",
    chipClassName: "bg-primary/10 text-primary",
  },
  {
    icon: Target,
    title: "Test pentru stilul de învățare",
    description:
      "Un test rapid care îți arată care sunt punctele tale forte și cum poți reține informația mult mai ușor.",
    chipClassName: "bg-royal-gold-500/15 text-royal-gold-700 dark:text-royal-gold-300",
  },
  {
    icon: LineChart,
    title: "Analiză progres",
    description:
      "Statistici clare și vizuale care îți arată pașii înainte și unde mai poți crește.",
    chipClassName: "bg-primary/10 text-primary",
  },
]

const AUDIENCES: FeatureItem[] = [
  {
    icon: GraduationCap,
    title: "Elevilor și Studenților",
    description:
      "Metode de studiu care ți se potrivesc mănușă pentru a obține rezultate excelente fără stres inutil.",
    chipClassName: "bg-royal-gold-500/15 text-royal-gold-700 dark:text-royal-gold-300",
  },
  {
    icon: Briefcase,
    title: "Profesioniștilor",
    description:
      "Asimilează rapid informații noi și dezvoltă-ți continuu competențele în carieră.",
    chipClassName: "bg-primary/10 text-primary",
  },
  {
    icon: Lightbulb,
    title: "Oricui dorește să învețe eficient",
    description:
      "Transformă orice domeniu nou într-o aventură plăcută și productivă, pe ritmul tău.",
    chipClassName: "bg-royal-gold-500/15 text-royal-gold-700 dark:text-royal-gold-300",
  },
]

interface StepItem {
  icon: LucideIcon
  chipClassName: string
  title: string
  description: string
}

const STEPS: StepItem[] = [
  {
    icon: Settings,
    chipClassName: "bg-primary/10 text-primary",
    title: "1. Afli cum înveți",
    description:
      "Completezi testul nostru rapid pentru a descoperi stilul tău dominant de învățare.",
  },
  {
    icon: BookOpen,
    chipClassName: "bg-royal-gold-500/15 text-royal-gold-700 dark:text-royal-gold-300",
    title: "2. Primești lecții dedicate",
    description:
      "Accesezi materiale și activități alese special pentru felul în care reții informația.",
  },
  {
    icon: Play,
    chipClassName: "bg-primary/10 text-primary",
    title: "3. Progresezi cu drag",
    description:
      "Îți urmărești evoluția zilnică, câștigi XP și îți dezvolți obiceiuri de studiu durabile.",
  },
]

const BENEFITS: Array<{ title: string; description: string }> = [
  {
    title: "Învățare bazată pe știință",
    description: "Metode validate în neuroștiința cognitivă și psihologia educațională.",
  },
  {
    title: "În ritmul tău",
    description: "Fără presiune sau termene limită stresante, înveți când și cum vrei.",
  },
  {
    title: "Feedback constructiv",
    description: "Înțelegi exact ce ai de îmbunătățit prin recomandări personalizate.",
  },
  {
    title: "Comunitate faină",
    description: "Conectează-te cu alți cursanți, formați grupuri de studiu și evoluați împreună.",
  },
]

function FeatureCard({ item }: { item: FeatureItem }) {
  const Icon = item.icon
  return (
    <Card className="border border-border/60 shadow-sm transition-shadow hover:shadow">
      <CardContent className="p-6">
        <div
          className={`mb-4 flex h-11 w-11 items-center justify-center rounded-lg ${item.chipClassName}`}
        >
          <Icon className="h-6 w-6" aria-hidden />
        </div>

        <h3 className="text-lg font-semibold mb-2">{item.title}</h3>

        <p className="text-sm text-foreground/80 leading-relaxed">{item.description}</p>

      </CardContent>

    </Card>

  )
}

function SectionHeading({ children }: { children: string }) {
  return <h2 className="text-2xl font-bold tracking-tight mb-6">{children}</h2>

}

export default function Home() {
  return (
    <Layout>
      <div className="container mx-auto px-4 py-8">

        <div aria-hidden className="pointer-events-none fixed -z-10 top-40 left-20 w-40 h-40 bg-primary/10 rounded-full opacity-30 animate-pulse" />
        <div aria-hidden className="pointer-events-none fixed -z-10 bottom-20 right-40 w-60 h-60 bg-accent/10 rounded-full opacity-30 animate-pulse" />
        <div aria-hidden className="pointer-events-none fixed -z-10 top-1/3 right-1/4 w-20 h-20 bg-primary/10 rotate-45 opacity-30" />

        <div className="max-w-6xl mx-auto">

          <div className="flex flex-col items-center text-center pt-8 pb-4 sm:pt-12">
            <div className="mb-6 flex h-14 w-14 items-center justify-center rounded-xl bg-primary/10">
              <Brain className="h-7 w-7 text-primary" aria-hidden />
            </div>

            <h1 className="text-4xl md:text-5xl font-bold tracking-tight mb-4">
              Cogni<span className="text-primary">Space</span>

            </h1>

            <p className="text-lg md:text-xl text-foreground/80 max-w-2xl mb-8 leading-relaxed">
              Descoperi cum înveți cel mai bine și transformi studiul într-o experiență
              naturală, adaptată exact ritmului tău.
            </p>

            <div className="flex flex-col gap-3 sm:flex-row">
              <Button asChild size="lg" className="bg-accent hover:bg-accent/90 text-accent-foreground">
                <Link href="/register">Înregistrează-te gratuit</Link>

              </Button>

              <Button asChild size="lg" variant="outline">
                <Link href="/login">Conectare</Link>

              </Button>

            </div>

          </div>

          <div className="space-y-12 sm:space-y-16 mt-8">

            <section aria-labelledby="ce-iti-oferim">
              <SectionHeading>Ce îți oferim</SectionHeading>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4 sm:gap-6">
                {FEATURES.map((item) => (
                  <FeatureCard key={item.title} item={item} />
                ))}
              </div>

            </section>

            <section aria-labelledby="cui-se-adreseaza">
              <SectionHeading>Cui se adresează CogniSpace?</SectionHeading>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4 sm:gap-6">
                {AUDIENCES.map((item) => (
                  <FeatureCard key={item.title} item={item} />
                ))}
              </div>

            </section>

            <section aria-labelledby="cum-functioneaza">
              <SectionHeading>Cum funcționează?</SectionHeading>

              <div className="grid grid-cols-1 gap-8 md:grid-cols-3">
                {STEPS.map((step) => (
                  <div key={step.title} className="flex flex-col items-center text-center">
                    <div
                      className={`mb-4 flex h-14 w-14 items-center justify-center rounded-full ${step.chipClassName}`}
                    >
                      <step.icon className="h-7 w-7" aria-hidden />
                    </div>

                    <h3 className="text-lg font-semibold mb-2">{step.title}</h3>

                    <p className="text-sm text-foreground/80 leading-relaxed">{step.description}</p>

                  </div>

                ))}
              </div>

            </section>

            <section aria-labelledby="beneficii">
              <SectionHeading>Beneficii</SectionHeading>

              <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
                {BENEFITS.map((benefit) => (
                  <div key={benefit.title} className="flex gap-4">
                    <div className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-royal-gold-500/15">
                      <CheckCircle className="h-5 w-5 text-royal-gold-700 dark:text-royal-gold-300" aria-hidden />
                    </div>

                    <div>
                      <h3 className="font-semibold mb-1">{benefit.title}</h3>

                      <p className="text-sm text-foreground/80 leading-relaxed">{benefit.description}</p>

                    </div>

                  </div>

                ))}
              </div>

            </section>

          </div>

          <Card className="mt-12 sm:mt-16 border border-border/60 bg-card shadow-sm">
            <CardContent className="flex flex-col items-start gap-6 p-8 md:flex-row md:items-center md:justify-between">
              <div>
                <h2 className="text-2xl font-bold tracking-tight mb-2">Începe călătoria ta de învățare</h2>

                <p className="text-foreground/80 leading-relaxed">
                  Creează-ți un cont gratuit și descoperă o nouă modalitate de a învăța cu drag.
                </p>

              </div>

              <Button asChild size="lg" className="w-full shrink-0 bg-accent hover:bg-accent/90 text-accent-foreground md:w-auto">
                <Link href="/register">
                  Înregistrează-te gratuit <ArrowRight className="ml-2 h-4 w-4" aria-hidden />
                </Link>

              </Button>

            </CardContent>

          </Card>

        </div>

      </div>

    </Layout>

  )
}
