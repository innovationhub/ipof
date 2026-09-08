// @vitest-environment node

import { describe, expect, it } from "vitest"

import { applyContentFormatting, formatHtml } from "./content-formatting.mjs"

const italicRules = { italicPhrases: ["peer support"] }
const glossary = [{ term: "moderator", definition: "A person who moderates." }]

describe("italic phrases", () => {
  it("italicises every occurrence, ignoring case", () => {
    expect(
      formatHtml("<p>Peer support here, PEER SUPPORT there.</p>", { rules: italicRules })
    ).toBe("<p><em>Peer support</em> here, <em>PEER SUPPORT</em> there.</p>")
  })

  it("leaves markup, attributes and link text untouched", () => {
    const html = '<p><a href="/peer-support">peer support</a> and peer support</p>'
    expect(formatHtml(html, { rules: italicRules })).toBe(
      '<p><a href="/peer-support">peer support</a> and <em>peer support</em></p>'
    )
  })
})

describe("phrases split by markup", () => {
  it("italicises a phrase that spans spans and line breaks", () => {
    const html = "<p><span>You have completed Topic 2: The <span>Moderator</span><br />\nRole.</span></p>"
    expect(formatHtml(html, { rules: { italicPhrases: ["Topic 2: The Moderator Role"] } })).toBe(
      "<p><span>You have completed <em>Topic 2: The </em><span><em>Moderator</em></span><br /><em>\nRole</em>.</span></p>"
    )
  })

  it("tolerates stray whitespace before punctuation", () => {
    const html = "<p>Completed Topic 9 <span>: <span>Ongoing Learning.</span></span></p>"
    expect(formatHtml(html, { rules: { italicPhrases: ["Topic 9: Ongoing Learning"] } })).toBe(
      "<p>Completed <em>Topic 9 </em><span><em>: </em><span><em>Ongoing Learning</em>.</span></span></p>"
    )
  })

  it("does not match across text that is skipped", () => {
    const html = '<p>Topic 2: The <a href="/x">Moderator</a> Role</p>'
    expect(formatHtml(html, { rules: { italicPhrases: ["Topic 2: The Moderator Role"] } })).toBe(html)
  })
})

describe("glossary bolding", () => {
  it("bolds only the first mention of each term", () => {
    expect(
      formatHtml("<p>A moderator supports another moderator.</p>", {
        glossaryTerms: ["moderator"],
      })
    ).toBe("<p>A <strong>moderator</strong> supports another moderator.</p>")
  })

  it("does not bold a term that is already italicised", () => {
    expect(
      formatHtml("<p>Peer support helps. Ask for support.</p>", {
        rules: italicRules,
        glossaryTerms: ["support"],
      })
    ).toBe("<p><em>Peer support</em> helps. Ask for <strong>support</strong>.</p>")
  })
})

describe("bullet phrases", () => {
  it("turns each matching line into a list item and merges adjacent ones", () => {
    const html = "<p>Intro line<br />Remember to log it<br />Remember to escalate</p>"
    expect(formatHtml(html, { rules: { bulletPhrases: ["remember"] } })).toBe(
      "<p>Intro line</p><ul><li>Remember to log it</li><li>Remember to escalate</li></ul>"
    )
  })

  it("matches a phrase that is split by markup", () => {
    const html = "<p>Please <strong>remember</strong> to log it</p>"
    expect(formatHtml(html, { rules: { bulletPhrases: ["remember to log"] } })).toBe(
      "<ul><li>Please <strong>remember</strong> to log it</li></ul>"
    )
  })

  it("merges matching paragraphs into one list", () => {
    const html = "<p>Point one here</p>\n<p>Point two here</p>"
    expect(formatHtml(html, { rules: { bulletPhrases: ["point"] } })).toBe(
      "<ul><li>Point one here</li><li>Point two here</li></ul>"
    )
  })

  it("matches a phrase that ends in a full stop", () => {
    const html = "<p>They might have neither.</p>"
    expect(formatHtml(html, { rules: { bulletPhrases: ["They might have neither."] } })).toBe(
      "<ul><li>They might have neither.</li></ul>"
    )
  })

  it("leaves paragraphs without a match alone", () => {
    const html = "<p>Nothing to see here</p>"
    expect(formatHtml(html, { rules: { bulletPhrases: ["remember"] } })).toBe(html)
  })
})

describe("large text phrases", () => {
  it("wraps only the matching line", () => {
    const html = "<p>Key message here<br />Ordinary line</p>"
    expect(formatHtml(html, { rules: { largeTextPhrases: ["key message"] } })).toBe(
      '<p><span class="course-line-lg">Key message here</span><br />Ordinary line</p>'
    )
  })

  it("combines with a bullet on the same line", () => {
    const html = "<p>Key message here</p>"
    expect(
      formatHtml(html, {
        rules: { bulletPhrases: ["key message"], largeTextPhrases: ["key message"] },
      })
    ).toBe('<ul><li><span class="course-line-lg">Key message here</span></li></ul>')
  })
})

describe("step edits", () => {
  it("applies only to the matching step", () => {
    const rules = { stepEdits: [{ stepId: "PG1", find: "old line", replace: "new line" }] }
    expect(formatHtml("<p>old line</p>", { rules, stepId: "PG1" })).toBe("<p>new line</p>")
    expect(formatHtml("<p>old line</p>", { rules, stepId: "PG2" })).toBe("<p>old line</p>")
  })
})

describe("applyContentFormatting", () => {
  function modules() {
    return [
      {
        slug: "topic-1",
        steps: [
          {
            id: "PG1",
            html: "<p>A moderator writes.</p>",
            items: [{ html: "<p>Another moderator replies.</p>" }],
          },
          { id: "PG2", html: "<p>The moderator reviews.</p>" },
        ],
      },
    ]
  }

  it("bolds the first glossary mention once per step, body before sections", () => {
    const courseModules = modules()
    applyContentFormatting(courseModules, { rules: {}, glossary })
    const [stepOne, stepTwo] = courseModules[0].steps
    expect(stepOne.html).toContain("<strong>moderator</strong>")
    expect(stepOne.items[0].html).not.toContain("<strong>")
    expect(stepTwo.html).toContain("<strong>moderator</strong>")
  })

  it("bolds a term inside an accordion section when the step body never mentions it", () => {
    const courseModules = [
      {
        slug: "topic-1",
        steps: [
          {
            id: "PG1",
            html: "<p>Open each section.</p>",
            items: [{ html: "<p>A moderator replies.</p>" }, { html: "<p>Another moderator.</p>" }],
          },
        ],
      },
    ]
    applyContentFormatting(courseModules, { rules: {}, glossary })
    const [step] = courseModules[0].steps
    expect(step.items[0].html).toContain("<strong>moderator</strong>")
    expect(step.items[1].html).not.toContain("<strong>")
  })

  it("bolds terms once per module when module scoped", () => {
    const courseModules = modules()
    applyContentFormatting(courseModules, { rules: {}, glossary, glossaryScope: "module" })
    const [stepOne, stepTwo] = courseModules[0].steps
    expect(stepOne.html).toContain("<strong>moderator</strong>")
    expect(stepTwo.html).not.toContain("<strong>")
  })

  it("throws when a rule never matches", () => {
    expect(() =>
      applyContentFormatting(modules(), { rules: { italicPhrases: ["absent phrase"] } })
    ).toThrow(/Unused content formatting rules/)
  })
})
