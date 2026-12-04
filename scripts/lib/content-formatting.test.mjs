import assert from "node:assert/strict"
import { describe, it } from "node:test"

import { applyContentFormatting, formatHtml } from "./content-formatting.mjs"

const italicRules = { italicPhrases: ["peer support"] }
const glossary = [{ term: "moderator", definition: "A person who moderates." }]

describe("italic phrases", () => {
  it("italicises every occurrence, ignoring case", () => {
    assert.equal(formatHtml("<p>Peer support here, PEER SUPPORT there.</p>", { rules: italicRules }), "<p><em>Peer support</em> here, <em>PEER SUPPORT</em> there.</p>")
  })

  it("leaves markup, attributes and link text untouched", () => {
    const html = '<p><a href="/peer-support">peer support</a> and peer support</p>'
    assert.equal(formatHtml(html, { rules: italicRules }), '<p><a href="/peer-support">peer support</a> and <em>peer support</em></p>')
  })
})

describe("phrases split by markup", () => {
  it("italicises a phrase that spans spans and line breaks", () => {
    const html = "<p><span>You have completed Topic 2: The <span>Moderator</span><br />\nRole.</span></p>"
    assert.equal(formatHtml(html, { rules: { italicPhrases: ["Topic 2: The Moderator Role"] } }), "<p><span>You have completed <em>Topic 2: The </em><span><em>Moderator</em></span><br /><em>\nRole</em>.</span></p>")
  })

  it("tolerates stray whitespace before punctuation", () => {
    const html = "<p>Completed Topic 9 <span>: <span>Ongoing Learning.</span></span></p>"
    assert.equal(formatHtml(html, { rules: { italicPhrases: ["Topic 9: Ongoing Learning"] } }), "<p>Completed <em>Topic 9 </em><span><em>: </em><span><em>Ongoing Learning</em>.</span></span></p>")
  })

  it("does not match across text that is skipped", () => {
    const html = '<p>Topic 2: The <a href="/x">Moderator</a> Role</p>'
    assert.equal(formatHtml(html, { rules: { italicPhrases: ["Topic 2: The Moderator Role"] } }), html)
  })
})

describe("glossary bolding", () => {
  it("bolds only the first mention of each term", () => {
    assert.equal(
      formatHtml("<p>A moderator supports another moderator.</p>", {
        glossaryTerms: ["moderator"],
      }),
      "<p>A <strong>moderator</strong> supports another moderator.</p>"
    )
  })

  it("does not bold a term that is already italicised", () => {
    assert.equal(
      formatHtml("<p>Peer support helps. Ask for support.</p>", {
        rules: italicRules,
        glossaryTerms: ["support"],
      }),
      "<p><em>Peer support</em> helps. Ask for <strong>support</strong>.</p>"
    )
  })
})

describe("bullet phrases", () => {
  it("turns each matching line into a list item and merges adjacent ones", () => {
    const html = "<p>Intro line<br />Remember to log it<br />Remember to escalate</p>"
    assert.equal(formatHtml(html, { rules: { bulletPhrases: ["remember"] } }), "<p>Intro line</p><ul><li>Remember to log it</li><li>Remember to escalate</li></ul>")
  })

  it("matches a phrase that is split by markup", () => {
    const html = "<p>Please <strong>remember</strong> to log it</p>"
    assert.equal(formatHtml(html, { rules: { bulletPhrases: ["remember to log"] } }), "<ul><li>Please <strong>remember</strong> to log it</li></ul>")
  })

  it("merges matching paragraphs into one list", () => {
    const html = "<p>Point one here</p>\n<p>Point two here</p>"
    assert.equal(formatHtml(html, { rules: { bulletPhrases: ["point"] } }), "<ul><li>Point one here</li><li>Point two here</li></ul>")
  })

  it("matches a phrase that ends in a full stop", () => {
    const html = "<p>They might have neither.</p>"
    assert.equal(formatHtml(html, { rules: { bulletPhrases: ["They might have neither."] } }), "<ul><li>They might have neither.</li></ul>")
  })

  it("leaves paragraphs without a match alone", () => {
    const html = "<p>Nothing to see here</p>"
    assert.equal(formatHtml(html, { rules: { bulletPhrases: ["remember"] } }), html)
  })
})

describe("large text phrases", () => {
  it("wraps only the matching line", () => {
    const html = "<p>Key message here<br />Ordinary line</p>"
    assert.equal(formatHtml(html, { rules: { largeTextPhrases: ["key message"] } }), '<p><span class="course-line-lg">Key message here</span><br />Ordinary line</p>')
  })

  it("combines with a bullet on the same line", () => {
    const html = "<p>Key message here</p>"
    assert.equal(
      formatHtml(html, {
        rules: { bulletPhrases: ["key message"], largeTextPhrases: ["key message"] },
      }),
      '<ul><li><span class="course-line-lg">Key message here</span></li></ul>'
    )
  })
})

describe("step edits", () => {
  it("applies only to the matching step", () => {
    const rules = { stepEdits: [{ stepId: "PG1", find: "old line", replace: "new line" }] }
    assert.equal(formatHtml("<p>old line</p>", { rules, stepId: "PG1" }), "<p>new line</p>")
    assert.equal(formatHtml("<p>old line</p>", { rules, stepId: "PG2" }), "<p>old line</p>")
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
    assert.ok(stepOne.html.includes("<strong>moderator</strong>"))
    assert.ok(!stepOne.items[0].html.includes("<strong>"))
    assert.ok(stepTwo.html.includes("<strong>moderator</strong>"))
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
    assert.ok(step.items[0].html.includes("<strong>moderator</strong>"))
    assert.ok(!step.items[1].html.includes("<strong>"))
  })

  it("bolds terms once per module when module scoped", () => {
    const courseModules = modules()
    applyContentFormatting(courseModules, { rules: {}, glossary, glossaryScope: "module" })
    const [stepOne, stepTwo] = courseModules[0].steps
    assert.ok(stepOne.html.includes("<strong>moderator</strong>"))
    assert.ok(!stepTwo.html.includes("<strong>"))
  })

  it("throws when a rule never matches", () => {
    assert.throws(
      () =>
      applyContentFormatting(modules(), { rules: { italicPhrases: ["absent phrase"] } }),
      /Unused content formatting rules/
    )
  })
})
