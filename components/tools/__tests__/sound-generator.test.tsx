import { act, fireEvent, render, screen } from "@testing-library/react"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"

import { SoundGenerator } from "../sound-generator"

function createMockAudio() {
  return {
    loop: false,
    volume: 1,
    crossOrigin: "",
    src: "",
    pause: vi.fn(),
    play: vi.fn().mockResolvedValue(undefined),
    load: vi.fn(),
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
    error: null,
    currentTime: 0,
  }
}

const mockAudio = vi.fn(createMockAudio)

vi.stubGlobal("Audio", mockAudio)

const SOUNDS = [
  { id: "white", name: "Zgomot Alb (White Noise)" },
  { id: "pink", name: "Zgomot Roz (Pink Noise)" },
  { id: "brown", name: "Zgomot Maro (Brown Noise)" },
  { id: "rain", name: "Sunet de Plouă (Rain Sounds)" },
  { id: "waves", name: "Valuri Oceanice (Ocean Waves)" },
  { id: "wind", name: "Sunet de Vânt (Wind Sounds)" },
] as const

const lastAudio = () =>
  mockAudio.mock.instances[mockAudio.mock.instances.length - 1] as ReturnType<typeof createMockAudio>

const eventHandler = (
  audio: ReturnType<typeof createMockAudio>,
  eventName: string,
): (() => void) | undefined => {
  const call = audio.addEventListener.mock.calls.find(([name]: string[]) => name === eventName)
  return call?.[1] as (() => void) | undefined
}

const getSoundButton = (name: string) => screen.getByText(name).closest("button")!

const getMuteButton = () =>
  screen.getAllByRole("button").find((button) => !SOUNDS.some(({ name }) => button.textContent?.includes(name)))!

const masterSlider = () => screen.getAllByRole("slider")[0]

beforeEach(() => {
  vi.clearAllMocks()
  vi.stubGlobal("Audio", mockAudio)
})

afterEach(() => {
  vi.unstubAllGlobals()
})

describe("SoundGenerator", () => {
  describe("rendering", () => {
    it("renders the ambient sounds card and all 6 sound tiles with Romanian names", () => {
      render(<SoundGenerator />)

      expect(screen.getByText("Sunete ambientale")).toBeInTheDocument()

      for (const sound of SOUNDS) {
        expect(screen.getByText(sound.name)).toBeInTheDocument()
        expect(getSoundButton(sound.name)).toBeInTheDocument()
      }

      expect(
        screen
          .getAllByRole("button")
          .filter((button) => SOUNDS.some(({ name }) => button.textContent?.includes(name))),
      ).toHaveLength(6)
    })
  })

  describe("playing sounds", () => {
    it("clicking a tile creates an Audio for that sound and plays it", async () => {
      render(<SoundGenerator />)

      const button = getSoundButton(SOUNDS[0].name)
      await act(async () => {
        fireEvent.click(button)
      })

      expect(mockAudio).toHaveBeenCalledTimes(1)

      const audio = lastAudio()
      expect(audio.src).toBe("/sounds/white.mp3")
      expect(audio.loop).toBe(true)
      expect(audio.crossOrigin).toBe("anonymous")
      expect(audio.play).toHaveBeenCalledTimes(1)

      act(() => {
        eventHandler(audio, "canplaythrough")?.()
      })

      expect(screen.getByText("Activ")).toBeInTheDocument()
    })

    it("clicking the active tile stops that sound", async () => {
      render(<SoundGenerator />)

      const button = getSoundButton(SOUNDS[0].name)
      await act(async () => {
        fireEvent.click(button)
      })
      const audio = lastAudio()
      act(() => {
        eventHandler(audio, "canplaythrough")?.()
      })
      expect(screen.getByText("Activ")).toBeInTheDocument()

      await act(async () => {
        fireEvent.click(button)
      })

      expect(audio.pause).toHaveBeenCalled()
      expect(audio.currentTime).toBe(0)
      expect(audio.src).toBe("")
      expect(screen.queryByText("Activ")).toBeNull()
    })

    it('shows the "Activ" badge on the playing sound', async () => {
      render(<SoundGenerator />)

      const button = getSoundButton(SOUNDS[3].name)
      await act(async () => {
        fireEvent.click(button)
      })

      const audio = lastAudio()
      act(() => {
        eventHandler(audio, "canplaythrough")?.()
      })

      expect(screen.getByText("Activ")).toBeInTheDocument()
      expect(screen.queryByText("Se încarcă...")).toBeNull()
    })
  })

  describe("muting", () => {
    it("toggling mute stops all sounds and flips the muted state", async () => {
      render(<SoundGenerator />)

      const button = getSoundButton(SOUNDS[0].name)
      await act(async () => {
        fireEvent.click(button)
      })
      const audio = lastAudio()
      act(() => {
        eventHandler(audio, "canplaythrough")?.()
      })

      const muteButton = getMuteButton()

      expect(masterSlider()).not.toHaveAttribute("data-disabled")

      await act(async () => {
        fireEvent.click(muteButton)
      })

      expect(audio.pause).toHaveBeenCalled()
      expect(audio.src).toBe("")
      expect(screen.queryByText("Activ")).toBeNull()

      expect(masterSlider()).toHaveAttribute("data-disabled", "")

      await act(async () => {
        fireEvent.click(muteButton)
      })
      expect(masterSlider()).not.toHaveAttribute("data-disabled")
    })
  })

  describe("volume", () => {
    it("applies the master and per-sound default volumes to the audio", async () => {
      render(<SoundGenerator />)

      const button = getSoundButton(SOUNDS[0].name)
      await act(async () => {
        fireEvent.click(button)
      })
      const audio = lastAudio()
      act(() => {
        eventHandler(audio, "canplaythrough")?.()
      })

      expect(audio.volume).toBeCloseTo(0.49)
    })

    it("moving the master volume slider updates the sound volume", async () => {
      render(<SoundGenerator />)

      const button = getSoundButton(SOUNDS[0].name)
      await act(async () => {
        fireEvent.click(button)
      })
      const audio = lastAudio()
      act(() => {
        eventHandler(audio, "canplaythrough")?.()
      })

      act(() => {
        fireEvent.keyDown(masterSlider(), { key: "ArrowRight" })
      })

      expect(audio.volume).toBeCloseTo(0.497)
    })

    it("shows the per-sound volume slider only while the sound is playing", async () => {
      render(<SoundGenerator />)

      expect(screen.getAllByRole("slider")).toHaveLength(1)

      const button = getSoundButton(SOUNDS[0].name)
      await act(async () => {
        fireEvent.click(button)
      })
      const audio = lastAudio()
      act(() => {
        eventHandler(audio, "canplaythrough")?.()
      })

      expect(screen.getAllByRole("slider")).toHaveLength(2)

      act(() => {
        fireEvent.keyDown(screen.getAllByRole("slider")[1], { key: "ArrowRight" })
      })

      expect(audio.volume).toBeCloseTo(0.497)
    })
  })

  describe("errors", () => {
    it("displays an error state when the audio fails to load", async () => {
      render(<SoundGenerator />)

      const button = getSoundButton(SOUNDS[2].name)
      await act(async () => {
        fireEvent.click(button)
      })

      const audio = lastAudio()
      act(() => {
        eventHandler(audio, "error")?.()
      })

      expect(screen.getByText("Nu s-a putut încărca sunetul: brown")).toBeInTheDocument()
      expect(screen.queryByText("Activ")).toBeNull()
    })
  })

  describe("cleanup", () => {
    it("stops all audio on unmount", async () => {
      const { unmount } = render(<SoundGenerator />)

      const [whiteButton, rainButton] = [SOUNDS[0].name, SOUNDS[3].name].map(getSoundButton)
      await act(async () => {
        fireEvent.click(whiteButton)
        fireEvent.click(rainButton)
      })

      const audios = mockAudio.mock.instances.map(
        (instance) => instance as ReturnType<typeof createMockAudio>,
      )
      expect(audios).toHaveLength(2)
      audios.forEach((audio) => {
        act(() => {
          eventHandler(audio, "canplaythrough")?.()
        })
      })

      unmount()

      audios.forEach((audio) => {
        expect(audio.pause).toHaveBeenCalled()
        expect(audio.src).toBe("")
      })
    })
  })
})
