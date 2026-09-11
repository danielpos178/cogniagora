import { describe, expectTypeOf, it } from "vitest"
import type { Database, Tables, Json } from "../supabase"

describe("lessons schema types", () => {
  it("Row has the expected column types", () => {
    type Row = Tables<"lessons">["Row"]
    expectTypeOf<Row["id"]>().toEqualTypeOf<string>()
    expectTypeOf<Row["title"]>().toEqualTypeOf<string>()
    expectTypeOf<Row["description"]>().toEqualTypeOf<string | null>()
    expectTypeOf<Row["content"]>().toEqualTypeOf<string | null>()
    expectTypeOf<Row["difficulty"]>().toEqualTypeOf<string>()
    expectTypeOf<Row["learning_style"]>().toEqualTypeOf<string | null>()
    expectTypeOf<Row["xp_reward"]>().toEqualTypeOf<number>()
    expectTypeOf<Row["estimated_duration"]>().toEqualTypeOf<number>()
    expectTypeOf<Row["tags"]>().toEqualTypeOf<string[]>()
    expectTypeOf<Row["is_published"]>().toEqualTypeOf<boolean>()
    expectTypeOf<Row["created_by"]>().toEqualTypeOf<string | null>()
  })

  it("Insert requires only title (everything else optional/defaulted)", () => {
    type Insert = Tables<"lessons">["Insert"]
    expectTypeOf<Insert["title"]>().toEqualTypeOf<string>()
    expectTypeOf<Insert["xp_reward"]>().toEqualTypeOf<number | undefined>()
    expectTypeOf<Insert["is_published"]>().toEqualTypeOf<boolean | undefined>()

    expectTypeOf<{ title: string }>().toMatchTypeOf<Insert>()
  })

  it("there is deliberately no `category` column", () => {
    type Row = Tables<"lessons">["Row"]
    expectTypeOf<"category" extends keyof Row ? true : false>().toEqualTypeOf<false>()
  })
})

describe("profiles schema types", () => {
  it("Row exposes xp/streak as nullable numbers and role as the enum union", () => {
    type Row = Tables<"profiles">["Row"]
    expectTypeOf<Row["xp"]>().toEqualTypeOf<number | null>()
    expectTypeOf<Row["streak"]>().toEqualTypeOf<number | null>()
    expectTypeOf<Row["learning_style"]>().toEqualTypeOf<string | null>()
    expectTypeOf<Row["role"]>().toEqualTypeOf<"user" | "teacher" | "admin" | null>()
  })
})

describe("groups schema types", () => {
  it("Row carries invite_code, privacy flag and topics", () => {
    type Row = Tables<"groups">["Row"]
    expectTypeOf<Row["invite_code"]>().toEqualTypeOf<string>()
    expectTypeOf<Row["is_private"]>().toEqualTypeOf<boolean>()
    expectTypeOf<Row["topics"]>().toEqualTypeOf<string[] | null>()
    expectTypeOf<Row["created_by"]>().toEqualTypeOf<string>()
  })

  it("group_members role is a plain string column", () => {
    type Row = Tables<"group_members">["Row"]
    expectTypeOf<Row["role"]>().toEqualTypeOf<string>()
    expectTypeOf<Row["group_id"]>().toEqualTypeOf<string>()
  })
})

describe("lesson_progress schema types", () => {
  it("Row tracks completion state", () => {
    type Row = Tables<"lesson_progress">["Row"]
    expectTypeOf<Row["completed"]>().toEqualTypeOf<boolean>()
    expectTypeOf<Row["completed_at"]>().toEqualTypeOf<string | null>()
    expectTypeOf<Row["lesson_id"]>().toEqualTypeOf<string>()

    expectTypeOf<Row["progress_percentage"]>().toEqualTypeOf<number>()
    expectTypeOf<Row["time_spent"]>().toEqualTypeOf<number>()
    expectTypeOf<Row["updated_at"]>().toEqualTypeOf<string>()
  })
})

describe("user_badges schema types", () => {
  it("has NO surrogate id column (PK is user_id + badge_id)", () => {
    type Row = Tables<"user_badges">["Row"]

    expectTypeOf<"id" extends keyof Row ? true : false>().toEqualTypeOf<false>()
    expectTypeOf<Row["user_id"]>().toEqualTypeOf<string>()
    expectTypeOf<Row["badge_id"]>().toEqualTypeOf<string>()
    expectTypeOf<Row["earned_at"]>().toEqualTypeOf<string>()
  })
})

describe("schema-level contracts", () => {
  it("core tables exist in the Database type", () => {
    expectTypeOf<"lessons">().toExtend<keyof Database["public"]["Tables"]>()
    expectTypeOf<"profiles">().toExtend<keyof Database["public"]["Tables"]>()
    expectTypeOf<"groups">().toExtend<keyof Database["public"]["Tables"]>()
    expectTypeOf<"user_badges">().toExtend<keyof Database["public"]["Tables"]>()
  })

  it("Json accepts the JSON value family", () => {
    expectTypeOf<string>().toExtend<Json>()
    expectTypeOf<number>().toExtend<Json>()
    expectTypeOf<boolean>().toExtend<Json>()
    expectTypeOf<null>().toExtend<Json>()
    expectTypeOf<Json[]>().toExtend<Json>()
    expectTypeOf<{ [key: string]: Json }>().toExtend<Json>()
  })
})
