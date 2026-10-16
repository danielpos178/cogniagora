import { act, fireEvent, render, screen } from "@testing-library/react"
import { describe, expect, it, vi, beforeEach } from "vitest"

import { LikeButton } from "../like-button"
import { CommentThread } from "../comment-thread"
import { GroupPosts } from "../group-posts"

const mockRpc = vi.fn()
const mockFrom = vi.fn()

process.env.NEXT_PUBLIC_SUPABASE_URL = "http://localhost:54321"
process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY = "test-key"

vi.mock("@supabase/ssr", () => ({
  createBrowserClient: vi.fn(() => ({
    rpc: mockRpc,
    from: mockFrom,
  })),
}))

vi.mock("next/navigation", () => ({
  useRouter: vi.fn(() => ({
    refresh: vi.fn(),
  })),
}))

const TEST_USER_ID = "user-123"
const TEST_POST_ID = "post-1"

const renderLikeButton = (isLiked = false, likes = 0) =>
  render(<LikeButton postId={TEST_POST_ID} isLiked={isLiked} likes={likes} />)

const renderCommentThread = (comments: any[]) =>
  render(
    <CommentThread
      postId={TEST_POST_ID}
      comments={comments}
      currentUserId={TEST_USER_ID}
      isGroupAdmin={false}
    />,
  )

const renderGroupPosts = (posts: any[]) =>
  render(
    <GroupPosts
      posts={posts}
      groupId="group-1"
      isMember={true}
      currentUserId={TEST_USER_ID}
      isGroupAdmin={false}
    />,
  )

describe("LikeButton optimistic update", () => {
  beforeEach(() => {
    vi.clearAllMocks()
    mockRpc.mockResolvedValue({ data: null, error: null })
  })

  it("toggles liked state and like count optimistically on click", () => {
    renderLikeButton(false, 5)
    const button = screen.getByRole("button")
    expect(button).toBeInTheDocument()
    expect(screen.getByText("5")).toBeInTheDocument()
    fireEvent.click(button)
    expect(screen.getByText("6")).toBeInTheDocument()
  })

  it("rolls back optimistic update when the RPC errors", async () => {
    mockRpc.mockRejectedValueOnce(new Error("rpc error"))
    renderLikeButton(false, 5)
    const button = screen.getByRole("button")
    fireEvent.click(button)
    await act(async () => {})
    expect(screen.getByText("5")).toBeInTheDocument()
  })
})

describe("CommentThread recursive nesting", () => {
  beforeEach(() => {
    vi.clearAllMocks()
    mockRpc.mockResolvedValue({ data: { comments: [] }, error: null })
  })

  it("renders only root comments as top-level items", () => {
    const comments = [
      { id: "c1", content: "root 1", parent_id: null, user_id: "u1", author: { name: "A" }, created_at: new Date().toISOString() },
      { id: "c2", content: "root 2", parent_id: null, user_id: "u2", author: { name: "B" }, created_at: new Date().toISOString() },
    ]
    renderCommentThread(comments)

    expect(screen.getByText("root 1")).toBeInTheDocument()
    expect(screen.getByText("root 2")).toBeInTheDocument()
    expect(screen.getAllByText("A")).toHaveLength(2)
    expect(screen.getAllByText("B")).toHaveLength(2)
  })

  it("renders nested children including grandchildren at unlimited depth", () => {
    const comments = [
      { id: "c1", content: "root", parent_id: null, user_id: "u1", author: { name: "A" }, created_at: new Date().toISOString() },
      { id: "c2", content: "child 1", parent_id: "c1", user_id: "u2", author: { name: "B" }, created_at: new Date().toISOString() },
      { id: "c3", content: "grandchild 1", parent_id: "c2", user_id: "u3", author: { name: "C" }, created_at: new Date().toISOString() },
      { id: "c4", content: "great-grandchild 1", parent_id: "c3", user_id: "u4", author: { name: "D" }, created_at: new Date().toISOString() },
    ]
    renderCommentThread(comments)
    expect(screen.getByText("root")).toBeInTheDocument()
    expect(screen.getByText("child 1")).toBeInTheDocument()
    expect(screen.getByText("grandchild 1")).toBeInTheDocument()
    expect(screen.getByText("great-grandchild 1")).toBeInTheDocument()
    expect(screen.getAllByText("A")).toHaveLength(2)
    expect(screen.getAllByText("B")).toHaveLength(2)
    expect(screen.getAllByText("C")).toHaveLength(2)
    expect(screen.getAllByText("D")).toHaveLength(2)
  })

  it("does not render orphaned children whose parent is missing", () => {
    const comments = [
      { id: "c1", content: "orphan child", parent_id: "missing-parent", user_id: "u1", author: { name: "A" }, created_at: new Date().toISOString() },
    ]
    renderCommentThread(comments)
    expect(screen.queryByText("orphan child")).not.toBeInTheDocument()
  })
})

describe("GroupPosts comments handling", () => {
  beforeEach(() => {
    vi.clearAllMocks()
    mockFrom.mockReturnValue({
      insert: vi.fn().mockReturnValue({ eq: vi.fn().mockReturnValue({ data: null, error: null }) }),
      delete: vi.fn().mockReturnValue({ eq: vi.fn().mockReturnValue({ data: null, error: null }) }),
    })
    mockRpc.mockResolvedValue({ data: null, error: null })
  })

  it("renders post.comments count when it is an array", () => {
    const posts = [{
      id: "p1", content: "post content", comments: [], likes: 5,
      user_liked: false, author: { name: "A", avatar_url: null, learning_style: null },
      created_at: new Date().toISOString(), user_id: "u1",
    }]
    renderGroupPosts(posts)
    expect(screen.getByRole("button", { name: /0/ })).toBeInTheDocument()
  })

  it("renders post.comments count when it is a number", () => {
    const posts = [{
      id: "p1", content: "post content", comments: 3, likes: 0,
      user_liked: false, author: { name: "A", avatar_url: null, learning_style: null },
      created_at: new Date().toISOString(), user_id: "u1",
    }]
    renderGroupPosts(posts)
    expect(screen.getByText("3")).toBeInTheDocument()
  })
})

describe("CommentThread handleRefresh", () => {
  beforeEach(() => { vi.clearAllMocks() })

  it("stores refreshed comments into state after adding a comment", async () => {
    mockRpc
      .mockResolvedValueOnce({ data: null, error: null })
      .mockResolvedValueOnce({
        data: {
          comments: [{ id: "c-new", content: "refreshed comment", parent_id: null, user_id: "u2", author: { name: "B" }, created_at: new Date().toISOString() }],
        },
        error: null,
      })

    renderCommentThread([{
      id: "c1", content: "initial", parent_id: null, user_id: "u1",
      author: { name: "A" }, created_at: new Date().toISOString(),
    }])

    const textarea = screen.getByPlaceholderText("Scrie un comentariu...")
    fireEvent.change(textarea, { target: { value: "new comment" } })
    const form = textarea.closest("form")
    fireEvent.submit(form!)

    await act(async () => {})

    expect(screen.getByText("refreshed comment")).toBeInTheDocument()
    expect(screen.queryByText("initial")).not.toBeInTheDocument()
  })
})
