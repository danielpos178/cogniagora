"use client"

import type React from "react"

import { useState, useEffect, useRef } from "react"
import { cn } from "@/lib/utils"
import { Button } from "@/components/ui/button"
import { Slider } from "@/components/ui/slider"
import { Label } from "@/components/ui/label"
import { Volume2, VolumeX, CloudRain, Wind, Waves, Activity } from "lucide-react"

type SoundType = "white" | "pink" | "brown" | "rain" | "waves" | "wind"

interface Sound {
  id: SoundType
  name: string
  icon: React.ElementType
  description: string
}

const sounds: Sound[] = [
  {
    id: "white",
    name: "Zgomot Alb (White Noise)",
    icon: Volume2,
    description: "Zgomot uniform, mască sunetele",
  },
  {
    id: "pink",
    name: "Zgomot Roz (Pink Noise)",
    icon: Volume2,
    description: "Zgomot echilibrat, sunet natural",
  },
  {
    id: "brown",
    name: "Zgomot Maro (Brown Noise)",
    icon: Volume2,
    description: "Zgomot adânc, concentrație profundă",
  },
  {
    id: "rain",
    name: "Sunet de Plouă (Rain Sounds)",
    icon: CloudRain,
    description: "Plouă ușoară pentru relaxare",
  },
  {
    id: "waves",
    name: "Valuri Oceanice (Ocean Waves)",
    icon: Waves,
    description: "Valuri calmante ale oceanului",
  },
  {
    id: "wind",
    name: "Sunet de Vânt (Wind Sounds)",
    icon: Wind,
    description: "Vânt ușor printre copaci",
  },
]

const emptySoundRefs: Record<SoundType, HTMLAudioElement | null> = {
  white: null,
  pink: null,
  brown: null,
  rain: null,
  waves: null,
  wind: null,
}

const defaultSoundVolumes: Record<SoundType, number> = {
  white: 70,
  pink: 70,
  brown: 70,
  rain: 70,
  waves: 70,
  wind: 70,
}

export function SoundGenerator() {
  const [activeSound, setActiveSound] = useState<SoundType | null>(null)
  const [volume, setVolume] = useState(70)
  const [isLoading, setIsLoading] = useState(false)
  const [isMuted, setIsMuted] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [soundVolumes, setSoundVolumes] = useState<Record<SoundType, number>>(defaultSoundVolumes)
  const [soundRefs, setSoundRefs] = useState<Record<SoundType, HTMLAudioElement | null>>(emptySoundRefs)
  const soundRefsRef = useRef<Record<SoundType, HTMLAudioElement | null>>(emptySoundRefs)

  useEffect(() => {
    soundRefsRef.current = soundRefs
  })

  useEffect(() => {
    Object.entries(soundRefs).forEach(([id, audio]) => {
      if (audio) {
        audio.volume = (soundVolumes[id as SoundType] / 100) * (volume / 100)
      }
    })
  }, [volume, soundVolumes])

  useEffect(() => {

    return () => {
      Object.values(soundRefsRef.current).forEach((audio) => {
        if (audio) {
          audio.pause()
          audio.src = ""
        }
      })
    }
  }, [])

  const stopAllSounds = () => {
    Object.values(soundRefs).forEach((audio) => {
      if (audio) {
        audio.pause()
        audio.currentTime = 0
        audio.src = ""
      }
    })
    setSoundRefs(emptySoundRefs)
    setActiveSound(null)
    setIsLoading(false)
  }

  const handleMuteToggle = () => {
    if (isMuted) {
      setIsMuted(false)
    } else {
      stopAllSounds()
      setIsMuted(true)
    }
  }

  const toggleSound = async (soundType: SoundType) => {
    setError(null)

    const existing = soundRefs[soundType]
    if (existing) {
      existing.pause()
      existing.currentTime = 0
      existing.src = ""
      setSoundRefs(prev => ({ ...prev, [soundType]: null }))
      setActiveSound(prev => {
        if (prev !== soundType) return prev
        const others = Object.keys(soundRefs).filter(id => id !== soundType && soundRefs[id as SoundType])
        return (others[0] as SoundType) || null
      })
      return
    }

    setIsLoading(true)
    try {
      const audio = new Audio()
      audio.loop = true
      audio.volume = (soundVolumes[soundType] / 100) * (volume / 100)
      audio.crossOrigin = "anonymous"

      setSoundRefs(prev => ({ ...prev, [soundType]: audio }))

      const handleCanPlay = () => {
        if (soundRefsRef.current[soundType] !== audio) return
        setIsLoading(false)
        setActiveSound(soundType)
      }

      const handleError = () => {
        if (soundRefsRef.current[soundType] !== audio) return
        console.error("Audio error:", audio.error)
        setError(`Nu s-a putut încărca sunetul: ${soundType}`)
        setIsLoading(false)
        setSoundRefs(prev => ({ ...prev, [soundType]: null }))
      }

      audio.addEventListener("canplaythrough", handleCanPlay, { once: true })
      audio.addEventListener("error", handleError, { once: true })

      audio.src = `/sounds/${soundType}.mp3`

      try {
        await audio.play()
      } catch (playError) {
        if (soundRefsRef.current[soundType] !== audio) return
        console.error("Play error:", playError)
        setError(`Nu s-a putut reda sunetul. Încearcă să interacționezi cu pagina mai întâi.`)
        setIsLoading(false)
        setSoundRefs(prev => ({ ...prev, [soundType]: null }))
      }
    } catch (err) {
      setIsLoading(false)
      setError(`Eroare la configurarea audio: ${err instanceof Error ? err.message : "Eroare necunoscută"}`)
      setSoundRefs(prev => ({ ...prev, [soundType]: null }))
    }
  }

  return (
    <div className="mx-auto w-full max-w-3xl space-y-6">
      <div>
        <h2 className="text-2xl font-bold tracking-tight">Sunete ambientale</h2>

        <p className="mt-1 text-sm text-foreground/70">
          Folosește sunete ambientale pentru a-ți îmbunătăți concentrația și a reduce distragerile
        </p>

      </div>

      <div className="flex items-center gap-2 rounded-xl bg-muted/40 px-3 py-2 sm:gap-3">
        <Label htmlFor="volume" className="mb-0 shrink-0 text-sm">
          Volum: {volume}%
        </Label>

        <Button
          variant="ghost"
          size="icon"
          onClick={handleMuteToggle}
          aria-label={isMuted ? "Activează sunetul" : "Oprește sunetul"}
          aria-pressed={isMuted}
          className="h-9 w-9 shrink-0 rounded-lg transition-colors hover:bg-accent/10"
        >
          {isMuted ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
        </Button>

        <Slider
          id="volume"
          value={[volume]}
          onValueChange={(value) => setVolume(value[0])}
          min={0}
          max={100}
          step={1}
          disabled={isMuted}
          className="flex-1"
        />
        <Volume2 className="h-4 w-4 text-foreground/60 shrink-0" />
      </div>

      {error && <div className="p-3 bg-destructive/10 text-destructive rounded-xl text-sm">{error}</div>}

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {sounds.map((sound) => {
          const isPlaying = soundRefs[sound.id] !== null
          const isActive = activeSound === sound.id
          return (
            <div
              key={sound.id}
              className={cn(
                "flex flex-col gap-2 rounded-xl border p-4 transition-colors duration-200",
                isActive
                  ? "border-accent bg-accent text-accent-foreground shadow-sm shadow-accent/25"
                  : "border-border/60 bg-card hover:border-accent/50 hover:bg-accent/5"
              )}
            >
              <button
                type="button"
                onClick={() => void toggleSound(sound.id)}
                disabled={isLoading}
                aria-pressed={isActive}
                className="flex w-full flex-col items-start gap-2 rounded-lg text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background disabled:cursor-not-allowed disabled:opacity-60"
              >
                <div className="flex items-center gap-2 shrink-0">
                  <sound.icon
                    className={cn("h-8 w-8", isActive ? "text-accent-foreground" : "text-foreground/60")}
                  />
                  {isActive && !isLoading && (
                    <>
                      <Activity className="h-3 w-3 text-accent-foreground animate-pulse" />
                      <span className="text-[10px] font-bold tracking-tighter text-accent-foreground uppercase">
                        Activ
                      </span>

                    </>

                  )}
                </div>

                <div className="font-medium text-sm leading-tight shrink-0">{sound.name}</div>

                <p
                  className={cn(
                    "text-xs break-words overflow-hidden",
                    isActive ? "text-accent-foreground/80" : "text-foreground/70"
                  )}
                >
                  {sound.description}
                </p>

                {isLoading && isActive && (
                  <div className="text-xs text-accent-foreground mt-1 shrink-0">Se încarcă...</div>

                )}
              </button>

              <div className="mt-auto flex w-full items-center gap-2 shrink-0">
                {isPlaying ? (
                  <>
                    <Label
                      className={cn(
                        "text-[10px] font-bold tracking-tighter uppercase shrink-0",
                        isActive ? "text-accent-foreground/80" : "text-foreground/70"
                      )}
                    >
                      Volum
                    </Label>

                    <Slider
                      value={[soundVolumes[sound.id]]}
                      onValueChange={(value) => {
                        const v = value[0]
                        setSoundVolumes((prev) => ({ ...prev, [sound.id]: v }))
                        const audio = soundRefs[sound.id]
                        if (audio) {
                          audio.volume = (v / 100) * (volume / 100)
                        }
                      }}
                      min={0}
                      max={100}
                      step={1}
                      aria-label={`Volum ${sound.name}`}
                      className="w-24 shrink-0"
                    />
                  </>

                ) : (
                  <div className="h-5 w-24 shrink-0" />
                )}
              </div>

            </div>

          )
        })}
      </div>

      <div className="text-xs text-foreground/60 text-center">
        Apasă pe un sunet pentru a porni redarea.
      </div>

    </div>

  )
}
