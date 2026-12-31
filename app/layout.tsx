import type React from "react"
import "../styles/theme.css"
import "./globals.css"
import { Inter } from "next/font/google"
import { ThemeProvider } from "@/components/theme-provider"
import { Toaster } from "@/components/ui/toaster"
import { LoadingProvider } from "@/components/loading-provider"
import { BadgeNotificationProvider } from "@/components/badge-notification-provider"
import type { Metadata, Viewport } from "next"
import { PerformanceMonitor } from "./performance-monitor"
import { RegisterServiceWorker as RegisterSW } from "./register-sw"
import { cn } from "@/lib/utils"

const inter = Inter({
  subsets: ["latin"],
  display: "swap",
  preload: true,
})

export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL || "https://cogniagora.vercel.app"),
  title: {
    default: "CogniAgora",
    template: "%s | CogniAgora",
  },
  description: "Învață în stilul tău preferat cu o aplicație adaptată nevoilor tale de învățare",
  keywords: ["învățare", "educație", "adaptiv", "personalizat", "lecții", "studiu", "open source", "impreuna"],
  authors: [{ name: "Postelnicu Daniel" }, { name: "Postelnicu Ioachim-Florian-Daniel" }],
  creator: "Postelnicu Ioachim-Florian-Daniel",
  publisher: "Postelnicu Daniel",
  formatDetection: {
    email: false,
    address: false,
    telephone: false,
  },
  manifest: "/manifest.json",

  robots: {
    index: true,
    follow: true,
  },
  openGraph: {
    type: "website",
    locale: "ro_RO",
    url: "https://cogniagora.vercel.app/",
    title: "CogniAgora",
    description: "Platformă educațională care te ajută să descoperi și să valorifici stilul tău unic de învățare",
    siteName: "CogniAgora",
    images: [
      {
        url: "/og-image.jpg",
        width: 1200,
        height: 630,
        alt: "Aplicație de învățare interactivă",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "CogniAgora",
    description: "Platformă educațională care te ajută să descoperi și să valorifici stilul tău unic de învățare",
    images: ["/og-image.jpg"],
  },
  alternates: {
    canonical: "https://cogniagora.vercel.app/",
    languages: {
      "ro-RO": "https://cogniagora.vercel.app/",
    },
  },
  category: "education",
  appleWebApp: {
    capable: true,
    title: "CogniAgora",
    statusBarStyle: "black-translucent",
  },
  applicationName: "CogniAgora",

  other: {
    "apple-mobile-web-app-capable": "yes",
    "mobile-web-app-capable": "yes",
  },
    generator: 'v0.dev'
}

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 5,
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#e8f3fc" },
    { media: "(prefers-color-scheme: dark)", color: "#041220" },
  ],
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="ro" suppressHydrationWarning>
      <head>
        <link rel="manifest" href="/manifest.json" />
        <meta name="theme-color" content="#041220" />
        <link rel="apple-touch-icon" href="/icons/icon-192x192.png" />
        <meta name="apple-mobile-web-app-capable" content="yes" />
        <meta name="apple-mobile-web-app-status-bar-style" content="black-translucent" />
        <meta name="apple-mobile-web-app-title" content="CogniAgora" />

        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />

        <link rel="icon" type="image/png" sizes="192x192" href="/icons/icon-192x192.png" />
        <link rel="icon" type="image/png" sizes="512x512" href="/icons/icon-512x512.png" />
        <link rel="shortcut icon" href="/favicon.ico" />

      </head>

      <body className={cn("min-h-screen bg-background font-sans antialiased", inter.className)}>
        <ThemeProvider attribute="class" defaultTheme="system" enableSystem>
          <LoadingProvider>
            <BadgeNotificationProvider>
              <RegisterSW />
              <PerformanceMonitor />
              <Toaster />
              {children}
            </BadgeNotificationProvider>

          </LoadingProvider>

        </ThemeProvider>

      </body>

    </html>

  )
}
