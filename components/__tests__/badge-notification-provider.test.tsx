import { act } from "react"
import { render, screen, waitFor } from "@testing-library/react"
import { describe, expect, it, vi, beforeEach } from "vitest"

import { BadgeNotificationProvider } from "../badge-notification-provider"
import { createClient } from "../../lib/supabase/client"

vi.mock("@/components/achievements/badge-unlock-popup", () => ({
  BadgeUnlockPopup: ({
    badgeId,
    open,
  }: {
    badgeId?: string
    open?: boolean
    onOpenChange?: (open: boolean) => void
  }) => (
    <div
      data-testid="badge-unlock-popup"
      data-badge-id={badgeId ?? ""}
      data-open={String(open ?? false)}
    />
  ),
}))

const mockChannel = {
  on: vi.fn(),
  subscribe: vi.fn(),
}

const mockChannelFn = vi.fn(() => mockChannel)
const mockRemoveChannel = vi.fn()
const mockGetUser = vi.fn()

vi.mock("../../lib/supabase/client", () => ({
  createClient: vi.fn(() => ({
    auth: {
      getUser: mockGetUser,
    },
    channel: mockChannelFn,
    removeChannel: mockRemoveChannel,
  })),
}))

const TEST_USER_ID = "user-123"
const TEST_USER = { id: TEST_USER_ID }

const renderProvider = (user: { id: string } | null) => {
  mockGetUser.mockResolvedValue({ data: { user } })
  return render(
    <BadgeNotificationProvider>
      <div data-testid="children">children</div>

    </BadgeNotificationProvider>,

  )
}

const waitForSubscription = async () => {
  await waitFor(() => expect(mockChannelFn).toHaveBeenCalled())
  await act(async () => {})
}

describe("BadgeNotificationProvider", () => {
  beforeEach(() => {
    vi.clearAllMocks()

    mockGetUser.mockResolvedValue({ data: { user: TEST_USER } })
  })

  describe("when no user is logged in", () => {
    it("does not attempt to create a channel subscription", async () => {
      renderProvider(null)
      await act(async () => {})

      expect(mockGetUser).toHaveBeenCalledTimes(1)
      expect(mockChannelFn).not.toHaveBeenCalled()
      expect(mockRemoveChannel).not.toHaveBeenCalled()
      expect(screen.queryByTestId("badge-unlock-popup")).toBeNull()
      expect(screen.getByTestId("children")).toBeInTheDocument()
    })
  })

  describe("when a user is logged in", () => {
    it("creates a channel with the badge-unlocks-N name format", async () => {
      renderProvider(TEST_USER)
      await waitForSubscription()

      expect(createClient).toHaveBeenCalledTimes(1)
      expect(mockChannelFn).toHaveBeenCalledWith(expect.stringMatching(/^badge-unlocks-\d+$/))
    })

    it("calls .on() before .subscribe()", async () => {
      renderProvider(TEST_USER)
      await waitForSubscription()

      const onOrder = mockChannel.on.mock.invocationCallOrder[0]
      const subscribeOrder = mockChannel.subscribe.mock.invocationCallOrder[0]
      expect(onOrder).toBeDefined()
      expect(subscribeOrder).toBeDefined()
      expect(onOrder).toBeLessThan(subscribeOrder)
    })

    it("subscribes to INSERTs on user_badges filtered by the current user", async () => {
      renderProvider(TEST_USER)
      await waitForSubscription()

      expect(mockChannel.on).toHaveBeenCalledWith(
        "postgres_changes",
        expect.objectContaining({
          event: "INSERT",
          schema: "public",
          table: "user_badges",
          filter: `user_id=eq.${TEST_USER_ID}`,
        }),
        expect.any(Function),
      )
      expect(mockChannel.subscribe).toHaveBeenCalledTimes(1)
    })
  })

  describe("badge unlock payload", () => {
    it("shows the badge notification when a postgres_changes payload arrives with badge_id", async () => {
      renderProvider(TEST_USER)
      await waitForSubscription()

      const onCallback = mockChannel.on.mock.calls[0][2]
      expect(typeof onCallback).toBe("function")

      await act(async () => {
        onCallback({ new: { badge_id: "badge-abc" }, old: null })
      })

      await waitFor(() => {
        const popup = screen.getByTestId("badge-unlock-popup")
        expect(popup).toHaveAttribute("data-badge-id", "badge-abc")
        expect(popup).toHaveAttribute("data-open", "true")
      })
    })
  })

  describe("cleanup on unmount", () => {
    it("calls supabase.removeChannel(channel)", async () => {
      const { unmount } = renderProvider(TEST_USER)
      await waitForSubscription()

      expect(mockRemoveChannel).not.toHaveBeenCalled()

      unmount()

      expect(mockRemoveChannel).toHaveBeenCalledTimes(1)
      expect(mockRemoveChannel).toHaveBeenCalledWith(mockChannel)
    })

    it("ignores callbacks after the effect is cancelled (no state updates after unmount)", async () => {
      const errorSpy = vi.spyOn(console, "error").mockImplementation(() => {})
      try {
        const { unmount } = renderProvider(TEST_USER)
        await waitForSubscription()

        const onCallback = mockChannel.on.mock.calls[0][2]

        unmount()

        await act(async () => {
          onCallback({ new: { badge_id: "badge-after-unmount" }, old: null })
        })

        expect(screen.queryByTestId("badge-unlock-popup")).toBeNull()
        expect(screen.queryByTestId("children")).toBeNull()

        expect(errorSpy).not.toHaveBeenCalled()
      } finally {
        errorSpy.mockRestore()
      }
    })
  })

  describe("Supabase auth errors", () => {
    it("is caught gracefully without crashing the provider", async () => {
      mockGetUser.mockRejectedValue(new Error("Supabase auth unavailable"))

      render(
        <BadgeNotificationProvider>
          <div data-testid="children">children</div>

        </BadgeNotificationProvider>,

      )

      await act(async () => {})

      expect(screen.getByTestId("children")).toBeInTheDocument()
      expect(mockChannelFn).not.toHaveBeenCalled()
    })
  })
})
