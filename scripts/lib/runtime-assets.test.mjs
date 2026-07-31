// @vitest-environment node

import { describe, expect, it } from "vitest"

import { buildRuntimeAssetResolver } from "./runtime-assets.mjs"

function policy() {
  return {
    schemaVersion: 1,
    ownedAssetReviewStatus: "technical-copy-pending-content-owner",
    stepHtmlOverrides: [],
    removedAssets: [
      {
        sourcePath: "media/Forum_moderation/Play_Video.png",
        rationale: "Obsolete control",
      },
    ],
    downloads: [
      {
        sourcePath: "media/Forum_moderation/guide.pdf",
        url: "/downloads/guide.pdf",
        title: "Moderator guide",
        format: "PDF",
        sizeBytes: 1234,
        reviewStatus: "pending-owner-review",
        accessibleSummaryHtml: "<p>Accessible guide.</p>",
      },
    ],
    externalLinks: [
      {
        match: "https://example.org/old",
        url: "https://example.org/current",
        title: "Current guidance",
        reviewStatus: "reachable-pending-content-owner",
      },
      {
        match: "https://www.youtubeFwatch?v=1Evwgu369Jw&ab_channel=RSA",
        url: "https://www.youtube.com/watch?v=1Evwgu369Jw",
        title: "Brené Brown on Empathy",
        reviewStatus: "corrected-pending-content-owner",
      },
    ],
  }
}

describe("runtime asset governance", () => {
  it("decodes a protected link and replaces a raw URL label", () => {
    const resolver = buildRuntimeAssetResolver(policy())
    const protectedLink = `https://tenant.safelinks.protection.outlook.com/?url=${encodeURIComponent(
      "https://example.org/old"
    )}`

    expect(
      resolver.rewriteHtml(`<a href="${protectedLink}">${protectedLink}</a>`)
    ).toBe(
      '<a href="https://example.org/current" target="_blank" rel="noopener noreferrer">Current guidance</a>'
    )
  })

  it("corrects the governed malformed video destination", () => {
    const resolver = buildRuntimeAssetResolver(policy())

    expect(
      resolver.rewriteHtml(
        '<a href="https://www.youtubeFwatch?v=1Evwgu369Jw&amp;ab_channel=RSA">Watch</a>'
      )
    ).toBe(
      '<a href="https://www.youtube.com/watch?v=1Evwgu369Jw" target="_blank" rel="noopener noreferrer">Watch</a>'
    )
  })

  it("localises course images and removes obsolete player controls", () => {
    const resolver = buildRuntimeAssetResolver(policy())
    const prefix =
      "https://xerte.lancaster.ac.uk/USER-FILES/2880-pilgrims-Nottingham/"

    expect(
      resolver.rewriteHtml(
        `<img src="${prefix}media/Forum_moderation/Topic%201.png" alt="Topic">`
      )
    ).toBe('<img src="/course-assets/topic-1.png" alt="Topic">')
    expect(
      resolver.rewriteHtml(
        `<p><img src="${prefix}media/Forum_moderation/Play_Video.png" alt="Play"></p>`
      )
    ).toBe("")
  })

  it("adds local download metadata without exposing migration internals", () => {
    const resolver = buildRuntimeAssetResolver(policy())

    expect(resolver.metadataForUrl("/downloads/guide.pdf")).toEqual({
      kind: "local-download",
      title: "Moderator guide",
      format: "PDF",
      sizeBytes: 1234,
      reviewStatus: "pending-owner-review",
      accessibleSummaryHtml: "<p>Accessible guide.</p>",
    })
  })

  it("fails closed for an unreviewed external destination", () => {
    const resolver = buildRuntimeAssetResolver(policy())

    expect(() =>
      resolver.rewriteHtml('<a href="https://unreviewed.example/">Unknown</a>')
    ).toThrow("Ungoverned external link")
  })
})
