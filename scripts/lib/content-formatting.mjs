/**
 * Declarative text-formatting rules applied to the generated course HTML.
 *
 * Phrase and line rules apply to the body of each step (`step.html`). Glossary
 * bolding also covers the step's accordion and slide sections (`step.items`).
 * Rules are scoped to a single step by default: the first glossary mention is
 * bolded once per step, not once per course.
 *
 * Rules run in a fixed order:
 *   1. `stepEdits`     - exact replacements scoped to one step id (raw HTML).
 *   2. `globalEdits`   - exact replacements applied to every step (raw HTML).
 *   3. `bulletPhrases` - turn each line containing a phrase into a list item.
 *   4. `largeTextPhrases` - wrap each line containing a phrase in a larger font.
 *   5. `italicPhrases` - wrap matching phrases in <em>, every occurrence.
 *   6. glossary terms  - wrap the first mention of each term in <strong>.
 *
 * Rules 5 and 6 only touch text nodes, never markup, and never re-format text
 * that is already inside a link, heading, <em> or <strong>. Because italics run
 * first, a glossary term already italicised as part of a phrase is skipped and
 * bolded at its next plain-text mention instead.
 *
 * Phrase matching is case-insensitive throughout. Line rules match against the
 * line's visible text, so a phrase still matches when it is split by markup.
 *
 * Every rule must match at least once; unused rules throw during generation so
 * that source-content drift is caught rather than silently ignored.
 */

/** Class applied to lines matched by `largeTextPhrases`; styled in globals.css. */
const LARGE_TEXT_CLASS = "course-line-lg"

/** Phrases italicised wherever they appear in a step body. */
export const italicPhrases = [
  "Online Mental Health Forums",
  "Topic 1: Overview",
  "Topic 2: The Moderator Role",
  "Topic 3: Moderator Support",
  "Topic 4: Mental Health on Online Forums",
  "Topic 5: Expressing Empathy Through Language",
  "Topic 6: Managing Risk",
  "Topic 7: Managing Challenging Situations",
  "Topic 8: Encouraging Activity",
  "Topic 9: Ongoing Learning"



]

/** Phrases whose line becomes a bullet point. */
export const bulletPhrases = [
  "Some moderators are employed or volunteer, based on their lived experience of mental health support issues and support users based on this.",
  "Some moderators are employed or volunteer because of their experience as practitioners with formal mental health training, bringing another type of experience to the role.",
  "Moderators can have both lived experience and clinical training, while in some forums, moderators might have neither.",

  "Identifying concerning activity",
  "Managing concerns and risk by following an escalation process",
  "Why it is important for all moderators to be fully trained in risk management",
  "Moderator supervision using an agreed framework",
  "We know that forums will have different ways of identifying and categorising risk. It is important for you to follow your own forum's guidelines and adapt the information here to your specific role.",

  "Taking regular breaks.",
  "Switching off when not working - if you're working from home, plan to leave the house during breaks, or leave your work laptop in another room when you finish your shift.",
  "Having a designated forum email, so your personal email is kept separate.",
  "Leaving on time",
  "Hobbies",
  "Stepping back from moderating when needed",
  "Boundary setting, including not working overtime or long hours.",
]

/** Phrases whose line is rendered a step larger. */
export const largeTextPhrases = [
  // "remember",
]

/** Exact replacements applied to every step body. */
export const globalEdits = [
  {
    find: /Click on the headers below to access(?: the)? content\./g,
    replace: "Open each section to read more.",
  },
  {
    find: /Click on the headers below to\s+view what support your organisation may offer\./g,
    replace: "Open each section to read what support your organisation may offer.",
  },
  {
    find: "Click on the headers below to read quotes from people talking about why they use forums.",
    replace: "Open each section to read why people use forums.",
  },
  {
    find: /Click on the headings\s+below to access content\./g,
    replace: "Open each section to read more.",
  },
  {
    find: "You can enter your responses in the white box provided on the right.",
    replace: "You can write your responses in the reflection fields below.",
  },
  {
    find: /<p>An accessible version of this image is available <a href="#resource-PG1722412595115">here\.\s*<\/a><\/p>/g,
    replace:
      '<p>An accessible version of this image is available here: <a href="#resource-PG1722412595115">Five Ways to Wellbeing accessible version</a>.</p>',
  },

]

/** Exact replacements applied to a single step body. */
export const stepEdits = [
  // {
  //   stepId: "PG1716200475183",
  //   find: /acknowledge the\s+difficulty the user is experiencing/,
  //   replace: "acknowledge the difficulty the user is experiencing",
  // },
  // {
  //   stepId: "PG1716210974866",
  //   find: /to build a\s+comprehensive/,
  //   replace: "to build a comprehensive",
  // },
  {
    // The source breaks the topic name over two lines mid-phrase.
    stepId: "PG1717682230535",
    find: /The Moderator<br\s*\/?>\s*Role\./g,
    replace: "The Moderator Role.",
  },
  {
    stepId: "PG1696933937399",
    find: "<p>We also have a Community of Practice (which you are welcome to join).</p><p>This is a place where you can talk with other moderators and share experiences and tips.</p>",
    replace:
      "<p>We have worked with Hyfon to create a community of practice. Hyfon are building a connected network of peer support hosts, moderators, and practitioners who believe in the power of lived experience to make a difference. This is a professional space for people who guide, facilitate, and sustain peer-led communities, a place to share practice, exchange ideas, and strengthen collective impact.</p><p>By joining Hyfon, you'll connect with others who understand the challenges and rewards of facilitating peer support. You'll gain access to shared learning, resources, and discussions designed to help you create safe, inclusive, and effective spaces for others.</p>",
  },
  {
    stepId: "PG1696933937399",
    find: "To join the Community of Practice please fill out this form:",
    replace: "To join Hyfon please fill out this form:",
  },
  // The remaining end-of-topic lines carry stray stops, a doubled stop and a
  // mid-phrase line break from the source. Tidied here so each topic name
  // reads as one phrase and italicises as one run.
  {
    stepId: "PG1717682350799",
    find: /Through Language\.<\/span>\./,
    replace: "Through Language.</span>",
  },
  {
    stepId: "PG1717682377514",
    find: /<br\s*\/?>\s*Risk\./,
    replace: " Risk",
  },
  {
    stepId: "PG1717682475743",
    // The stray gap before the colon is a non-breaking space in the source.
    find: /Topic 9\s*(<span><span>)\s*:\s*/,
    replace: "Topic 9$1: ",
  },
  {
    stepId: "PG1717682475743",
    find: "Ongoing Learning.",
    replace: "Ongoing Learning",
  },
]

export const formattingRules = {
  stepEdits,
  globalEdits,
  bulletPhrases,
  largeTextPhrases,
  italicPhrases,
}

function escapeRegExp(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")
}

/**
 * Builds a pattern that tolerates the whitespace the Xerte source scatters
 * through its copy: any run of whitespace matches any run, and punctuation may
 * be preceded by whitespace ("Topic 9 : Ongoing Learning").
 */
function phrasePattern(phrase, flags) {
  const trimmed = phrase.trim()
  const body = escapeRegExp(trimmed)
    .replace(/\s+/g, "\\s+")
    .replace(/(\\\.|\\\?|[:;,!])/g, "\\s*$1")
  // A word boundary only applies where the phrase itself starts or ends on a
  // word character; "…neither." would otherwise need a letter after the stop.
  const prefix = /^\w/.test(trimmed) ? "\\b" : ""
  const suffix = /\w$/.test(trimmed) ? "\\b" : ""
  return new RegExp(`${prefix}${body}${suffix}`, flags)
}

function textOf(html) {
  return html
    .replace(/<[^>]*>/g, "")
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
}

function applyEdit(html, rule, onApplied) {
  const next =
    rule.find instanceof RegExp
      ? html.replace(rule.find, rule.replace)
      : html.split(rule.find).join(rule.replace)
  if (next !== html) onApplied()
  return next
}

/**
 * Wraps every match of `pattern` in `<tag>`, matching across inline markup:
 * the Xerte copy splits phrases with <span> and <br>, so "Topic 5: Expressing
 * Empathy" can straddle four elements. Text inside `skipTags` neither matches
 * nor gets wrapped, and a match that spans several text nodes is wrapped
 * fragment by fragment so the markup stays well nested.
 *
 * Returns the rewritten HTML and the number of matches wrapped.
 */
function wrapMatches(html, pattern, tag, skipTags, limit = Infinity) {
  const tokens = html.split(/(<[^>]*>)/)
  const segments = []
  let visible = ""
  let skipDepth = 0

  tokens.forEach((token, index) => {
    if (token.startsWith("<")) {
      const match = /^<\s*(\/?)\s*([a-zA-Z][a-zA-Z0-9]*)/.exec(token)
      if (!match) return
      const name = match[2].toLowerCase()
      // A line break reads as a space, so phrases can span one.
      if (name === "br") {
        visible += " "
        return
      }
      if (skipTags.has(name) && !token.endsWith("/>")) {
        if (match[1]) skipDepth = Math.max(0, skipDepth - 1)
        else skipDepth += 1
      }
      return
    }
    if (!token) return
    const start = visible.length
    // Skipped text still occupies space, so a match cannot span across it.
    visible += skipDepth > 0 ? "\u0000".repeat(token.length) : token
    if (skipDepth === 0) segments.push({ index, start, end: visible.length })
  })

  const edits = new Map()
  let count = 0
  for (const match of visible.matchAll(pattern)) {
    if (count >= limit) break
    const start = match.index
    const end = start + match[0].length
    const covered = segments.filter(
      (segment) => segment.start < end && segment.end > start
    )
    if (!covered.length) continue
    count += 1
    for (const segment of covered) {
      const from = Math.max(start, segment.start) - segment.start
      const to = Math.min(end, segment.end) - segment.start
      const list = edits.get(segment.index) ?? []
      list.push({ from, to })
      edits.set(segment.index, list)
    }
  }

  if (!count) return { html, count }

  for (const [index, ranges] of edits) {
    let text = tokens[index]
    for (const { from, to } of ranges.sort((a, b) => b.from - a.from)) {
      text = `${text.slice(0, from)}<${tag}>${text.slice(from, to)}</${tag}>${text.slice(to)}`
    }
    tokens[index] = text
  }

  return { html: tokens.join(""), count }
}

/** Italics may span bold text; they must not nest inside existing emphasis. */
const ITALIC_SKIP_TAGS = new Set(["a", "em", "i", "h2", "h3", "h4", "figcaption"])
const GLOSSARY_SKIP_TAGS = new Set([...ITALIC_SKIP_TAGS, "strong", "b"])

function applyItalics(html, phrases, onApplied) {
  return phrases.reduce((current, phrase) => {
    const result = wrapMatches(
      current,
      phrasePattern(phrase, "gi"),
      "em",
      ITALIC_SKIP_TAGS
    )
    if (result.count) onApplied(phrase)
    return result.html
  }, html)
}

function applyGlossaryBold(html, terms, bolded, onApplied) {
  return terms.reduce((current, term) => {
    if (bolded.has(term)) return current
    const result = wrapMatches(
      current,
      phrasePattern(term, "gi"),
      "strong",
      GLOSSARY_SKIP_TAGS,
      1
    )
    if (!result.count) return current
    bolded.add(term)
    onApplied(term)
    return result.html
  }, html)
}

/**
 * Splits each paragraph into lines (on <br>) and rewrites the lines whose
 * visible text matches a bullet or large-text phrase. Consecutive bulleted
 * lines are merged into one list.
 */
function applyLineRules(html, { bulletPhrases: bullets, largeTextPhrases: large }, onApplied) {
  if (!bullets.length && !large.length) return html

  const rewritten = html.replace(/<p>([\s\S]*?)<\/p>/gi, (paragraph, inner) => {
    const classified = inner.split(/<br\s*\/?>/i).map((line) => {
      const text = textOf(line)
      const bullet = bullets.find((phrase) => phrasePattern(phrase, "i").test(text))
      const larger = large.find((phrase) => phrasePattern(phrase, "i").test(text))
      if (bullet) onApplied(bullet)
      if (larger) onApplied(larger)
      return { line, bullet: Boolean(bullet), larger: Boolean(larger) }
    })

    if (!classified.some((entry) => entry.bullet || entry.larger)) return paragraph

    const render = (entry) =>
      entry.larger ? `<span class="${LARGE_TEXT_CLASS}">${entry.line.trim()}</span>` : entry.line

    const blocks = []
    let group = null
    for (const entry of classified) {
      const kind = entry.bullet ? "list" : "paragraph"
      if (group?.kind !== kind) {
        group = { kind, entries: [] }
        blocks.push(group)
      }
      group.entries.push(entry)
    }

    return blocks
      .map((block) => {
        if (block.kind === "list") {
          const items = block.entries
            .map((entry) => `<li>${render(entry).trim()}</li>`)
            .join("")
          return `<ul>${items}</ul>`
        }
        const body = block.entries.map(render).join("<br />")
        return body.trim() ? `<p>${body}</p>` : ""
      })
      .join("")
  })

  // Consecutive bulleted paragraphs become one list rather than several.
  return rewritten.replace(/<\/ul>\s*<ul>/g, "")
}

/**
 * Formats one step body. Exported for unit tests; generation should call
 * `applyContentFormatting` so that rule usage is tracked across the course.
 */
export function formatHtml(
  html,
  {
    rules = formattingRules,
    glossaryTerms = [],
    boldedTerms = new Set(),
    stepId = "",
    onApplied = () => {},
  } = {}
) {
  if (!html) return html
  let next = html

  for (const rule of rules.stepEdits ?? []) {
    if (rule.stepId !== stepId) continue
    next = applyEdit(next, rule, () => onApplied(rule))
  }
  for (const rule of rules.globalEdits ?? []) {
    next = applyEdit(next, rule, () => onApplied(rule))
  }
  next = applyLineRules(
    next,
    {
      bulletPhrases: rules.bulletPhrases ?? [],
      largeTextPhrases: rules.largeTextPhrases ?? [],
    },
    onApplied
  )
  next = applyItalics(next, rules.italicPhrases ?? [], onApplied)
  next = applyGlossaryBold(next, glossaryTerms, boldedTerms, onApplied)
  return next
}

/**
 * Formats nested content (accordion and slide sections). Runs the step edits,
 * line rules and glossary bolding, sharing the step's bolded-term set so a term
 * already bolded in the step body is not bolded again in its sections.
 */
export function formatNestedHtml(
  html,
  {
    rules = formattingRules,
    glossaryTerms = [],
    boldedTerms = new Set(),
    stepId,
    onApplied = () => {},
  } = {}
) {
  if (!html) return html
  let next = html

  // if (stepId === "PG1716200475183" || stepId === "PG1716210974866") {
  //   const i = Math.max(next.indexOf("difficulty"), next.indexOf("comprehensive"))
  //   if (i >= 0) console.log(stepId, JSON.stringify(next.slice(Math.max(0, i - 90), i + 30)))
  // }

  for (const rule of rules.stepEdits ?? []) {
    if (rule.stepId !== stepId) continue
    next = applyEdit(next, rule, () => onApplied(rule))
  }
  next = applyLineRules(
    next,
    {
      bulletPhrases: rules.bulletPhrases ?? [],
      largeTextPhrases: rules.largeTextPhrases ?? [],
    },
    onApplied
  )
  return applyGlossaryBold(next, glossaryTerms, boldedTerms, onApplied)
}

/**
 * Applies the rule set to every step body and throws if any rule never
 * matched. `glossary` is the generated glossary; the first mention of each of
 * its terms is bolded once per `glossaryScope` ("step" by default, or
 * "module"/"course"), across the step body and its accordion sections.
 */
export function applyContentFormatting(
  modules,
  { rules = formattingRules, glossary = [], glossaryScope = "step" } = {}
) {
  const applied = new Set()
  const onApplied = (rule) => applied.add(rule)
  // Longest first so "peer support forum" wins over "forum" on the same line.
  const glossaryTerms = glossary
    .map((entry) => entry.term)
    .filter(Boolean)
    .sort((a, b) => b.length - a.length)

  const courseTerms = new Set()
  for (const courseModule of modules) {
    const moduleTerms = new Set()
    for (const step of courseModule.steps) {
      const boldedTerms =
        glossaryScope === "course"
          ? courseTerms
          : glossaryScope === "module"
            ? moduleTerms
            : new Set()

      if (typeof step.html === "string") {
        step.html = formatHtml(step.html, {
          rules,
          glossaryTerms,
          boldedTerms,
          stepId: step.id,
          onApplied,
        })
      }

      for (const item of step.items ?? []) {
        if (typeof item.html !== "string") continue
                item.html = formatNestedHtml(item.html, {
          rules,
          glossaryTerms,
          boldedTerms,
          stepId: step.id,
          onApplied,
        })
      }
    }
  }

  const unused = [
    ...(rules.stepEdits ?? []).map((rule) => ({ rule, label: `stepEdit ${rule.stepId}` })),
    ...(rules.globalEdits ?? []).map((rule) => ({ rule, label: `globalEdit ${rule.find}` })),
    ...(rules.bulletPhrases ?? []).map((rule) => ({ rule, label: `bulletPhrase "${rule}"` })),
    ...(rules.largeTextPhrases ?? []).map((rule) => ({
      rule,
      label: `largeTextPhrase "${rule}"`,
    })),
    ...(rules.italicPhrases ?? []).map((rule) => ({ rule, label: `italicPhrase "${rule}"` })),
  ].filter(({ rule }) => !applied.has(rule))

  if (unused.length) {
    throw new Error(
      `Unused content formatting rules: ${unused.map(({ label }) => label).join(", ")}`
    )
  }

  return {
    ruleCount: applied.size,
    glossaryTermsBolded: glossaryTerms.filter((term) => applied.has(term)).length,
  }
}
