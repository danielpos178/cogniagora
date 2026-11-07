import Link from "next/link"
import { Code } from "lucide-react"
import { GoogleTranslateWidget } from "./google-translate-widget"

export function Footer() {
  return (
    <footer className="border-t py-6 md:py-0">
      <div className="container flex flex-col items-center justify-between gap-4 md:h-16 md:flex-row">
        <p className="text-center text-sm leading-loose text-muted-foreground md:text-left">
          An open source project built with Next.js by{" "}
          <Link
            href="https://github.com/danielpos178"
            className="font-medium underline underline-offset-4 hover:text-primary"
            target="_blank"
            rel="noopener noreferrer"
          >
            @danielpos178
          </Link>

        </p>

        <div className="flex items-center gap-4">
          <GoogleTranslateWidget />

          <Link
            href="https://github.com/danielpos178/cognispace"
            className="text-muted-foreground hover:text-foreground transition-colors"
            target="_blank"
            rel="noopener noreferrer"
          >
            <Code className="h-4 w-4" />
            <span className="sr-only">GitHub</span>

          </Link>

          <Link
            href="https://instagram.com/d.__.aniel"
            className="text-muted-foreground hover:text-foreground transition-colors"
            target="_blank"
            rel="noopener noreferrer"
          >
            <svg
              xmlns="http://www.w3.org/2000/svg"
              width="16"
              height="16"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
              className="h-4 w-4"
            >
              <rect width="20" height="20" x="2" y="2" rx="5" ry="5" />
              <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" />
              <line x1="17.5" x2="17.51" y1="6.5" y2="6.5" />
            </svg>

            <span className="sr-only">Instagram</span>

          </Link>

          <Link href="/termeni" className="text-sm text-muted-foreground hover:text-foreground transition-colors">
            Termeni și condiții
          </Link>

          <Link href="/documentatie" className="text-sm text-muted-foreground hover:text-foreground transition-colors">
            Documentație tehnică
          </Link>

        </div>

      </div>

    </footer>

  )
}
