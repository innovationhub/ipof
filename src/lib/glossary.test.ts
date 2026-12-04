import assert from "node:assert/strict"
import { describe, it } from "node:test"

import { glossary } from "@/content/course"
import {
  filterGlossaryTerms,
  glossaryIndexKey,
  groupGlossaryTerms,
} from "@/lib/glossary"

describe("glossary reference index", () => {
  it("preserves all governed terms and gives symbols an intentional group", () => {
    const groups = groupGlossaryTerms(glossary)

    assert.partialDeepStrictEqual(groups[0], {
      key: "symbols",
      terms: [{ term: "#" }],
    })
    assert.deepEqual(groups.flatMap((group) => group.terms), glossary)
    assert.equal(groups.flatMap((group) => group.terms).length, 29)
  })

  it("derives stable alphabet keys", () => {
    assert.equal(glossaryIndexKey("#"), "symbols")
    assert.equal(glossaryIndexKey("Avatar"), "A")
    assert.equal(glossaryIndexKey("  trolling"), "T")
  })

  it("searches terms and definitions without changing their content", () => {
    const moderatorTerms = filterGlossaryTerms(glossary, "MODERATOR").map((term) => term.term)
    assert.ok(moderatorTerms.includes("Community Manager"))
    assert.ok(moderatorTerms.includes("Moderator"))
    assert.deepEqual(filterGlossaryTerms(glossary, "profile picture").map((term) => term.term), ["Avatar"])
    assert.deepEqual(filterGlossaryTerms(glossary, "not-a-course-term"), [])
    assert.deepEqual(filterGlossaryTerms(glossary, "   "), glossary)
  })
})
