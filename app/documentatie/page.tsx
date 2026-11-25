import Layout from "@/components/layout"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Code } from "lucide-react"

export default function DocumentationPage() {
  return (
    <Layout>
      <div className="container mx-auto px-4 py-8 min-h-[calc(100vh-4rem)]">
        <div className="flex items-center gap-2 mb-2">
          <Code className="h-6 w-6 text-accent" />
          <h1 className="text-3xl font-bold">Documentație Tehnică</h1>

        </div>

        <p className="text-muted-foreground mb-8">
          Documentație tehnică actualizată pentru starea curentă a platformei CogniSpace
        </p>

        <Tabs defaultValue="architecture" className="space-y-4">
          <TabsList className="grid grid-cols-2 md:grid-cols-4 lg:w-[600px]">
            <TabsTrigger value="architecture">Arhitectură</TabsTrigger>

            <TabsTrigger value="api">API & Rute</TabsTrigger>

            <TabsTrigger value="database">Bază de date</TabsTrigger>

            <TabsTrigger value="deployment">Deployment</TabsTrigger>

          </TabsList>

          <TabsContent value="architecture">
            <Card>
              <CardHeader>
                <CardTitle>Arhitectura aplicației</CardTitle>

              </CardHeader>

              <CardContent className="space-y-4">
                <div className="prose dark:prose-invert max-w-none">
                  <h3>Prezentare generală</h3>

                  <p>
                    CogniSpace este o platformă educațională modernă construită cu <strong>Next.js 16 (App Router)</strong>, React 19 și TypeScript. Utilizează randare hibridă (SSR/CSR), randare reactivă și Supabase pentru backend, autentificare, stocare și baze de date PostgreSQL.
                  </p>

                  <h3>Structura proiectului</h3>

                  <pre className="bg-muted p-4 rounded-md overflow-auto text-sm">
                    {`
/app                  # Directorul principal pentru App Router (pagini, rute API, layout-uri)
  /api                # Endpoint-uri API (grupuri, lecții, admin, sunete)
  /dashboard          # Panou de control principal și activitate recentă
  /lectii             # Catalogul de lecții și vizualizator de conținut ([id])
  /progres            # Statistici, grafice de activitate, insigne și streaks
  /unelte             # Instrumente de studiu (Pomodoro, sunete ambientale, etc.)
  /setari             # Setări cont utilizator și ștergere cont
  /grupuri            # Comunitate, grupuri de studiu și coduri de invitație
  /todo               # Management task-uri (Kanban & Calendar)
  /agenda             # Obiective de studiu și jurnal de reflecție
  /quiz               # Test interactiv pentru determinarea stilului de învățare

/components           # Componente React reutilizabile
  /ui                 # Componente bazate pe shadcn/ui & Radix UI
  /dashboard          # Widget-uri pentru dashboard (stats, quote, task-uri)
  /lessons            # Carduri lecții, conținut și marcare ca finalizat
  /progress           # Grafice de activitate și afișare serie (streak)
  /settings           # Gestionare profil și ștergere cont

/lib                  # Utilități și logici de business
  /supabase           # Clienți Supabase (browser, server, proxy)
  /utils              # Calculatoare de nivel XP, streaks, performanță

/public               # Fișiere statice, PWA manifest, service-worker.js, sunete ambientale
                    `}
                  </pre>

                  <h3>Stack tehnologic</h3>

                  <ul>
                    <li>
                      <strong>Frontend:</strong> React 19, Next.js 16, TailwindCSS, shadcn/ui, Framer Motion
                    </li>

                    <li>
                      <strong>Backend & Bază de date:</strong> Next.js Server Actions / API Routes, Supabase (PostgreSQL, RLS)
                    </li>

                    <li>
                      <strong>Autentificare:</strong> Supabase Auth (@supabase/ssr)
                    </li>

                    <li>
                      <strong>Pivoti de gamification:</strong> Sistem XP, Niveluri calculate (150 XP / nivel), Serii (Streaks), Insigne (Badges)
                    </li>

                    <li>
                      <strong>PWA:</strong> Service Worker înregistrat pentru funcționalitate offline și cache

                    </li>

                  </ul>

                </div>

              </CardContent>

            </Card>

          </TabsContent>

          <TabsContent value="api">
            <Card>
              <CardHeader>
                <CardTitle>Rute API și Endpoint-uri</CardTitle>

              </CardHeader>

              <CardContent className="space-y-4">
                <div className="prose dark:prose-invert max-w-none">
                  <h3>End-point-uri active</h3>

                  <p>Aplicația utilizează atât Server Actions directe către Supabase, cât și rute API dedicate:</p>

                  <h4>Admin & Utilitare</h4>

                  <ul>
                    <li><code>GET/POST /api/admin/lessons</code> - Gestionare lecții pentru administratori</li>
                    <li><code>DELETE /api/admin/lessons/[id]</code> - Ștergere lecții</li>
                    <li><code>POST /api/admin/delete-user</code> - Ștergere completă utilizator</li>
                    <li><code>POST /api/delete-account</code> - Ștergere cont din setări</li>
                  </ul>

                  <h4>Grupuri și Comunitate</h4>

                  <ul>
                    <li><code>GET/POST /api/groups</code> - Listare și creare grupuri de studiu</li>
                    <li><code>GET/PUT/DELETE /api/groups/[id]</code> - Detalii, actualizare și ștergere grup</li>
                    <li><code>POST /api/groups/join</code> - Alăturare grup pe baza codului de invitație</li>
                    <li><code>GET /api/groups/members</code> - Gestiune membri grup</li>
                  </ul>

                  <h4>Conținut și Sunete</h4>

                  <ul>
                    <li><code>GET /api/lessons/[path]</code> - Încărcare conținut lecție</li>
                    <li><code>GET /api/sitemap/lessons</code> - Sitemap XML dinamic pentru lecții</li>
                  </ul>

                  <h3>Securitate</h3>

                  <p>
                    Toate rutele protejate validează sesiunea utilizatorului prin intermediul clientului Supabase SSR și sunt protejate prin politici Row Level Security (RLS) la nivelul bazei de date PostgreSQL.
                  </p>

                </div>

              </CardContent>

            </Card>

          </TabsContent>

          <TabsContent value="database">
            <Card>
              <CardHeader>
                <CardTitle>Schema Bazei de Date (PostgreSQL)</CardTitle>

              </CardHeader>

              <CardContent className="space-y-4">
                <div className="prose dark:prose-invert max-w-none">
                  <h3>Tabele Principale</h3>

                  <p>Baza de date folosește următoarele tabele relaționale principale:</p>

                  <ul>
                    <li><strong>profiles:</strong> Stochează datele utilizatorului (nume, stil de învățare, XP, streak, rol).</li>
                    <li><strong>lessons:</strong> Lecțiile disponibile (titlu, dificultate, stil de învățare, recompensă XP, conținut).</li>
                    <li><strong>lesson_progress:</strong> Urmărirea progresului pe lecții pentru fiecare utilizator (completat, data completării).</li>
                    <li><strong>tasks:</strong> Sistemul de sarcini (To Do) cu statusuri (todo, in-progress, done) și prioritate.</li>
                    <li><strong>goals:</strong> Obiective de învățare setate în agendă, cu recompense XP.</li>
                    <li><strong>journal_entries:</strong> Intrări în jurnalul de studiu (starea de spirit/mood, metodă de studiu).</li>

                    <li><strong>activity_log:</strong> Jurnalul de activități recente (finalizări lecții, task-uri, insigne).</li>
                    <li><strong>user_settings:</strong> Preferințe pentru temporizatorul Pomodoro.</li>
                    <li><strong>method_usage:</strong> Contorizare utilizare metode de studiu (Pomodoro, etc.).</li>
                    <li><strong>badges & user_badges:</strong> Sistem de insigne și insigne obținute de utilizatori.</li>
                    <li><strong>groups & group_members:</strong> Grupuri de studiu și membri cu roluri (owner, admin, member).</li>
                    <li><strong>xp_events & daily_activity:</strong> Ledger pentru XP și activitate zilnică (pentru calculul seriilor/streak).</li>

                  </ul>

                </div>

              </CardContent>

            </Card>

          </TabsContent>

          <TabsContent value="deployment">
            <Card>
              <CardHeader>
                <CardTitle>Deployment și Configurare</CardTitle>

              </CardHeader>

              <CardContent className="space-y-4">
                <div className="prose dark:prose-invert max-w-none">
                  <h3>Variabile de Mediu necesare (.env.local)</h3>

                  <pre className="bg-muted p-4 rounded-md overflow-auto text-sm">
                    {`
NEXT_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=your-anon-key
SUPABASE_SERVICE_ROLE_KEY=your-service-role-key
                    `}
                  </pre>

                  <h3>Comenzi de Dezvoltare</h3>

                  <ul>
                    <li><code>pnpm dev</code> - Pornește serverul de dezvoltare (Next.js cu Turbopack)</li>
                    <li><code>pnpm build</code> - Creează build-ul de producție optimizat</li>
                    <li><code>pnpm start</code> - Pornește serverul în mod producție</li>
                  </ul>

                  <h3>Hosting</h3>

                  <p>
                    Aplicația este configurată pentru a rula optim pe platforma <strong>Vercel</strong>, cu conexiune directă la baza de date cloud <strong>Supabase</strong>.
                  </p>

                </div>

              </CardContent>

            </Card>

          </TabsContent>

        </Tabs>

      </div>

    </Layout>

  )
}
