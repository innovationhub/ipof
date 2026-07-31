import { describe, expect, it } from "vitest"

import { glossary } from "@/content/course"
import {
  filterGlossaryTerms,
  glossaryIndexKey,
  groupGlossaryTerms,
} from "@/lib/glossary"

describe("glossary reference index", () => {
  it("preserves all governed terms and gives symbols an intentional group", () => {
    const groups = groupGlossaryTerms(glossary)

    expect(groups[0]).toMatchObject({
      key: "symbols",
      terms: [expect.objectContaining({ term: "#" })],
    })
    expect(groups.flatMap((group) => group.terms)).toEqual(glossary)
    expect(groups.flatMap((group) => group.terms)).toHaveLength(29)
  })

  it("derives stable alphabet keys", () => {
    expect(glossaryIndexKey("#")).toBe("symbols")
    expect(glossaryIndexKey("Avatar")).toBe("A")
    expect(glossaryIndexKey("  trolling")).toBe("T")
  })

  it("searches terms and definitions without changing their content", () => {
    expect(filterGlossaryTerms(glossary, "MODERATOR").map((term) => term.term)).toEqual(
      expect.arrayContaining(["Community Manager", "Moderator"])
    )
    expect(filterGlossaryTerms(glossary, "profile picture")).toEqual([
      expect.objectContaining({ term: "Avatar" }),
    ])
    expect(filterGlossaryTerms(glossary, "not-a-course-term")).toEqual([])
    expect(filterGlossaryTerms(glossary, "   ")).toEqual(glossary)
  })
})
