"use client"

import { useEffect, useState } from "react"
import { Globe } from "lucide-react"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"

const SOURCE_LANGUAGE = "ro" as const
const GOOGLE_TRANSLATE_COOKIE = "googtrans"
const GOOGLE_TRANSLATE_CONTAINER_ID = "google_translate_element"
const GOOGLE_TRANSLATE_SCRIPT_ID = "google-translate-script"

type LanguageCode = "ro" | "en" | "fr" | "de" | "es" | "it" | "ru" | "uk" | "hu" | "bg"

type Language = {
  code: LanguageCode
  nativeName: string
}

const LANGUAGES: readonly Language[] = [
  { code: "ro", nativeName: "Română" },
  { code: "en", nativeName: "English" },
  { code: "fr", nativeName: "Français" },
  { code: "de", nativeName: "Deutsch" },
  { code: "es", nativeName: "Español" },
  { code: "it", nativeName: "Italiano" },
  { code: "ru", nativeName: "Русский" },
  { code: "uk", nativeName: "Українська" },
  { code: "hu", nativeName: "Magyar" },
  { code: "bg", nativeName: "Български" },
] as const

const SUPPORTED_LANGUAGE_CODES = new Set<string>(LANGUAGES.map((language) => language.code))

type GoogleTranslateWindow = Window & {
  googleTranslateElementInit?: () => void
  google?: {
    translate?: {
      TranslateElement: new (
        options: {
          pageLanguage: string
          autoDisplay: boolean
          includedLanguages: string
        },
        elementId: string,
      ) => unknown
    }
  }
}

function decodeCookieValue(value: string) {
  try {
    return decodeURIComponent(value)
  } catch {
    return value
  }
}

function getLanguageFromCookie(): LanguageCode {
  const cookiePrefix = `${GOOGLE_TRANSLATE_COOKIE}=`
  const cookie = document.cookie
    .split(";")
    .map((part) => part.trim())
    .filter((part) => part.startsWith(cookiePrefix))
    .map((part) => decodeCookieValue(part.slice(cookiePrefix.length)))
    .filter(Boolean)
    .pop()

  if (!cookie) return SOURCE_LANGUAGE

  const target = cookie.split("/").filter(Boolean).pop()?.split("-")[0]?.toLowerCase()

  if (target && SUPPORTED_LANGUAGE_CODES.has(target)) {
    return target as LanguageCode
  }

  return SOURCE_LANGUAGE
}

function clearGoogleTranslateCookies() {
  const hostname = window.location.hostname
  const domains = new Set<string | undefined>([undefined, hostname, `.${hostname}`])

  if (hostname.includes(".")) {
    const rootDomain = hostname.split(".").slice(-2).join(".")
    domains.add(rootDomain)
    domains.add(`.${rootDomain}`)
  }

  for (const domain of domains) {
    document.cookie = `${GOOGLE_TRANSLATE_COOKIE}=; expires=Thu, 01 Jan 1970 00:00:00 GMT; path=/${
      domain ? `; domain=${domain}` : ""
    }`
  }
}

function setLanguageCookie(language: LanguageCode) {
  clearGoogleTranslateCookies()

  if (language === SOURCE_LANGUAGE) return

  document.cookie = `${GOOGLE_TRANSLATE_COOKIE}=/${SOURCE_LANGUAGE}/${language}; path=/; max-age=31536000; SameSite=Lax`
}

function ensureTranslateContainer() {
  let container = document.getElementById(GOOGLE_TRANSLATE_CONTAINER_ID)

  if (!container) {
    container = document.createElement("div")
    container.id = GOOGLE_TRANSLATE_CONTAINER_ID
    container.style.display = "none"
    container.setAttribute("aria-hidden", "true")
    document.body.appendChild(container)
  }

  return container
}

function initializeGoogleTranslate() {
  const translateWindow = window as GoogleTranslateWindow
  const TranslateElement = translateWindow.google?.translate?.TranslateElement
  if (!TranslateElement) return

  const container = ensureTranslateContainer()
  if (container.dataset.initialized === "true") return

  container.replaceChildren()
  new TranslateElement(
    {
      pageLanguage: SOURCE_LANGUAGE,
      autoDisplay: false,
      includedLanguages: LANGUAGES.map((language) => language.code).join(","),
    },
    GOOGLE_TRANSLATE_CONTAINER_ID,
  )
  container.dataset.initialized = "true"
}

function loadGoogleTranslate() {
  const translateWindow = window as GoogleTranslateWindow

  translateWindow.googleTranslateElementInit = initializeGoogleTranslate

  if (translateWindow.google?.translate?.TranslateElement) {
    initializeGoogleTranslate()
    return
  }

  const existingScript = document.querySelector<HTMLScriptElement>(
    'script[src*="translate.google.com/translate_a/element.js"]',
  )
  if (existingScript) return

  const script = document.createElement("script")
  script.id = GOOGLE_TRANSLATE_SCRIPT_ID
  script.src = "https://translate.google.com/translate_a/element.js?cb=googleTranslateElementInit"
  script.async = true
  document.body.appendChild(script)
}

export function GoogleTranslateWidget() {
  const [currentLanguage, setCurrentLanguage] = useState<LanguageCode>(SOURCE_LANGUAGE)
  const [isOpen, setIsOpen] = useState(false)

  useEffect(() => {
    const syncLanguage = () => {
      const language = getLanguageFromCookie()
      setCurrentLanguage(language)
      if (language !== SOURCE_LANGUAGE) {
        loadGoogleTranslate()
      }
    }

    syncLanguage()

    window.addEventListener("pageshow", syncLanguage)
    return () => window.removeEventListener("pageshow", syncLanguage)
  }, [])

  const changeLanguage = (language: LanguageCode) => {
    setIsOpen(false)

    if (language === currentLanguage) return

    setLanguageCookie(language)
    setCurrentLanguage(language)
    window.location.reload()
  }

  const currentLanguageData =
    LANGUAGES.find((language) => language.code === currentLanguage) ?? LANGUAGES[0]

  return (
    <div className="notranslate" translate="no">
      <DropdownMenu open={isOpen} onOpenChange={setIsOpen}>
        <DropdownMenuTrigger
          className="flex items-center gap-1 rounded-sm text-sm text-muted-foreground transition-colors hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
          translate="no"
        >
          <Globe className="h-4 w-4" aria-hidden="true" />
          <span lang={currentLanguage}>{currentLanguageData.nativeName}</span>

        </DropdownMenuTrigger>

        <DropdownMenuContent align="end" className="notranslate w-44" translate="no">
          <DropdownMenuRadioGroup
            value={currentLanguage}
            onValueChange={(value) => changeLanguage(value as LanguageCode)}
          >
            {LANGUAGES.map((language) => (
              <DropdownMenuRadioItem
                key={language.code}
                value={language.code}
                className="notranslate cursor-pointer"
                translate="no"
              >
                <span lang={language.code}>{language.nativeName}</span>

              </DropdownMenuRadioItem>

            ))}
          </DropdownMenuRadioGroup>

        </DropdownMenuContent>

      </DropdownMenu>

    </div>

  )
}
