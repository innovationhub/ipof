import fs from "node:fs"
import path from "node:path"
import { XMLParser } from "fast-xml-parser"
import sanitizeHtml from "sanitize-html"

import { verifyContentBaseline } from "./lib/content-baseline.mjs"
import { applyContentFormatting } from "./lib/content-formatting.mjs"
import {
  buildRuntimeAssetResolver,
  loadRuntimeAssetPolicy,
} from "./lib/runtime-assets.mjs"

const ROOT = process.cwd()
const SOURCE = path.join(ROOT, "data/source/xerte-2880.xml")
const OUTPUT = path.join(ROOT, "src/content/generated/course-content.json")
const MEDIA_MANIFEST = path.join(ROOT, "data/media-manifest.json")
const RUNTIME_ASSET_POLICY = "data/runtime-asset-policy.json"
const XERTE_ASSET_BASE =
  "https://xerte.lancaster.ac.uk/USER-FILES/2880-pilgrims-Nottingham/"
let linkedPdfPageIds = new Set()

const parser = new XMLParser({
  ignoreAttributes: false,
  attributeNamePrefix: "@_",
  preserveOrder: true,
  cdataPropName: "#cdata",
  textNodeName: "#text",
  trimValues: false,
})

const QUESTION_MODE_OVERRIDES = {
  PG1723122651256: "multiple",
}

const QUESTION_OPTION_OVERRIDES = {
  PG1723123085714: {
    correct: true,
    feedback:
      "A challenging situation may be an instance where there is unacceptable use or behaviour on a forum, such as posting messages which are against forum rules.",
  },
  PG1723123088690: {
    correct: true,
    feedback:
      "Technical issues can cause distress or frustration, it would typically need resolving by technical staff rather than moderators, but it can be challenging for moderators who know users are waiting.",
  },
  PG1723123091448: {
    correct: true,
    feedback: "Listening to difficulties that users are experiencing can be challenging.",
  },
  PG1724748519572: {
    correct: false,
    feedback:
      "Moderators should never give medical advice to a forum user experiencing a health problem as this is not their role",
  },
}

const appliedQuestionOverrides = new Set()

const STEP_TITLE_OVERRIDES = {
  PG1709112511105: "Topic 5: What the research says",
  PG1709550999170: "Topic 4: Mental Health on Online Forums - Self-reflection: Emotions wheel",
  PG1717576999937: "Topic 4: Mental Health on Online Forums - Self-reflection: Writing",
  PG1715942280887: "Topic 6: Managing Risk - Introduction",
  PG1716299095291: "Topic 7: Managing Challenging Situations - Examples",
  PG1716376031356: "Topic 8: Encouraging Activity - Introduction",
  PG1728291485527: "Topic 8: Animation",
  PG1696932682988: "Topic 9: Ongoing Learning - Introduction",
  PG1696931193139: "Topic 9: Ongoing Learning - Maintaining wellbeing",
  PG1717668401586: "Topic 9: Ongoing Learning - Self-reflection: Animation",
  PG1693925791018: "Topic 9: Ongoing Learning - Self-reflection: Writing",
}

const REMOVED_STEP_IDS = new Set(["PG1718880905850"])
const removedSteps = new Set()

const REMOVED_RESOURCE_STEP_IDS = new Set([
  "PG1696935343472",
  "PG1696935550900",
])

const appliedStepTitles = new Set()

function applyStepTitleOverride(id, sourceTitle) {
  const override = STEP_TITLE_OVERRIDES[id]
  if (override) appliedStepTitles.add(id)
  return override ?? sourceTitle
}

const moduleColours = [
  "#4D8EFF",
  "#00AFCF",
  "#DD5A38",
  "#F0C06E",
  "#656FB4",
  "#1A4B24",
  "#DD5A38",
  "#F0C06E",
  "#00AFCF",
  "#656FB4",
  "#1A4B24",
]

const moduleSummaries = {
  welcome: "Start here for course navigation, accessibility options, and the topic menu.",
  overview: "Understand who the training is for, why it exists, and how the modules work.",
  "the-moderator-role":
    "Explore the core tasks, boundaries, and responsibilities of forum moderation.",
  "moderator-support":
    "Review organisational, peer, and self-care support for moderators.",
  "mental-health-on-online-forums":
    "Consider how mental health, peer support, and online forums interact.",
  "expressing-empathy-through-language":
    "Practise using language that communicates empathy and responds to user needs.",
  "managing-risk":
    "Identify concerns, escalation routes, safeguarding, and risk-management practice.",
  "managing-challenging-situations":
    "Work through difficult posts, disagreements, triggering content, and boundaries.",
  "encouraging-activity":
    "Learn ways to keep forums active, accessible, welcoming, and supportive.",
  "ongoing-learning":
    "Reflect on continuing development, supervision, and learning as moderation evolves.",
  "course-summary": "Recap the main training themes and review next steps.",
}

const moduleIllustrations = {
  "topic-1-overview": "/course-assets/topic1-edit.png",
  "topic-2-the-moderator-role": "/course-assets/topic2-edit.png",
  "topic-3-moderator-support": "/course-assets/topic3-edit.png",
  "topic-4-mental-health-on-online-forums": "/course-assets/topic4-edit.png",
  "topic-5-expressing-empathy-through-language": "/course-assets/topic5-edit.png",
  "topic-6-managing-risk": "/course-assets/topic6-edit.png",
  "topic-7-managing-challenging-situations": "/course-assets/topic7-edit.png",
  "topic-8-encouraging-activity": "/course-assets/topic8-edit.png",
  "topic-9-ongoing-learning": "/course-assets/topic9-edit.png",
  "topic-10-course-summary": "/course-assets/course-summary.png",
}

function attrs(node) {
  return node?.[":@"] ?? {}
}

function attr(node, name) {
  return attrs(node)[`@_${name}`] ?? ""
}

function nodeType(node) {
  return Object.keys(node).find((key) => key !== ":@")
}

function children(node) {
  const type = nodeType(node)
  return Array.isArray(node[type]) ? node[type] : []
}

function cdataText(node) {
  const result = []
  function visit(value) {
    if (Array.isArray(value)) {
      value.forEach(visit)
      return
    }
    if (!value || typeof value !== "object") return
    if (typeof value["#text"] === "string") result.push(value["#text"])
    if (Array.isArray(value["#cdata"])) visit(value["#cdata"])
    for (const key of Object.keys(value)) {
      if (key !== "#text" && key !== "#cdata" && key !== ":@") visit(value[key])
    }
  }
  visit(children(node))
  return result.join("\n").trim()
}

function replaceFileLocations(html = "") {
  return html
    .replace(/(src|href)=["']FileLocation \+ '([^']+)'["']/g, (_, attrName, file) => {
      return `${attrName}="${XERTE_ASSET_BASE}${file}"`
    })
    .replace(/(url)=["']FileLocation \+ '([^']+)'["']/g, (_, attrName, file) => {
      return `${attrName}="${XERTE_ASSET_BASE}${file}"`
    })
    .replace(/FileLocation \+ '([^']+)'/g, (_, file) => `${XERTE_ASSET_BASE}${file}`)
}

function replaceInternalPdfLinks(html = "") {
  return html.replace(
    /<a\b[^>]*\bonclick="[^"]*ID:'(PG\d+)'[^"]*"[^>]*>([\s\S]*?)<\/a>/gi,
    (link, targetId, label) =>
      linkedPdfPageIds.has(targetId)
        ? `<a href="#resource-${targetId}">${label}</a>`
        : link
  )
}

function linkedPdfIdsFromNode(node) {
  return [
    ...new Set(
      [...JSON.stringify(node).matchAll(/ID:'(PG\d+)'/g)]
        .map((match) => match[1])
        .filter((id) => linkedPdfPageIds.has(id))
    ),
  ]
}

function cleanHtml(html = "") {
  const withAssets = replaceFileLocations(replaceInternalPdfLinks(html))
  return sanitizeHtml(withAssets, {
    allowedTags: [
      "p",
      "br",
      "strong",
      "b",
      "em",
      "i",
      "u",
      "ul",
      "ol",
      "li",
      "blockquote",
      "a",
      "img",
      "figure",
      "figcaption",
      "table",
      "thead",
      "tbody",
      "tr",
      "th",
      "td",
      "sup",
      "sub",
      "span",
      "h2",
      "h3",
      "h4",
    ],
    allowedAttributes: {
      a: ["href", "target", "rel"],
      img: ["src", "alt", "width", "height"],
      span: ["class"],
      "*": ["aria-label"],
    },
    transformTags: {
      a: (_tagName, attribs) => ({
        tagName: "a",
        attribs: {
          href: /^#resource-PG\d+$/.test(attribs.href ?? "")
            ? attribs.href
            : attribs.href?.startsWith("#")
              ? ""
              : attribs.href,
          ...(attribs.target === "_blank"
            ? { target: "_blank", rel: "noreferrer" }
            : {}),
        },
      }),
      img: (_tagName, attribs) => ({
        tagName: "img",
        attribs: {
          src: attribs.src,
          alt: attribs.alt ?? "",
          width: attribs.width,
          height: attribs.height,
        },
      }),
    },
    allowedSchemes: ["http", "https", "mailto"],
  }).trim()
}

function cleanText(value = "") {
  const html = replaceFileLocations(String(value))
  return sanitizeHtml(html, {
    allowedTags: [],
    allowedAttributes: {},
  })
    .replace(/\uFEFF/g, "")
    .replace(/&nbsp;/g, " ")
    .replace(/\s+/g, " ")
    .trim()
}

function slugify(value) {
  return cleanText(value)
    .toLowerCase()
    .replace(/&/g, "and")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
}

function htmlFromNode(node, fallbackAttr = "text") {
  const cdata = cdataText(node)
  return cleanHtml(cdata || attr(node, fallbackAttr))
}

function columnPageHtml(node) {
  return children(node)
    .filter((child) => nodeType(child) === "nestedPage")
    .map((child) => cleanHtml(attr(child, "text")))
    .filter(Boolean)
    .join("\n")
}

function mediaUrlFrom(value = "") {
  const cleaned = replaceFileLocations(value)
  return cleaned
    .replace(/^FileLocation \+ '/, XERTE_ASSET_BASE)
    .replace(/'$/, "")
    .trim()
}

function glossaryFrom(value = "") {
  const normalized = cleanText(value)
  return normalized
    .split("||")
    .map((entry) => entry.trim())
    .filter(Boolean)
    .map((entry) => {
      const [term, ...definition] = entry.split("|")
      return {
        term: cleanText(term),
        definition: cleanText(definition.join("|")),
      }
    })
    .filter((entry) => entry.term && entry.definition)
    .sort((a, b) => a.term.localeCompare(b.term))
}

function connectorPages(connector) {
  return children(connector)
    .filter((child) => nodeType(child) === "cMenuListedPage")
    .map((child) => ({
      title: cleanText(attr(child, "name")),
      pageID: attr(child, "pageID"),
    }))
}

// Xerte lets authors duplicate a panel without reissuing its linkID, so sibling
// nodes can share one id. These ids become React keys, and duplicates make the
// affected accordion panels open and close together. Keep the first occurrence
// and disambiguate the rest so every id in a list stays distinct.
function withUniqueIds(items) {
  const seen = new Set()
  return items.map((item, index) => {
    if (!seen.has(item.id)) {
      seen.add(item.id)
      return item
    }

    let id = `${item.id}-${index + 1}`
    let suffix = index + 1
    while (seen.has(id)) {
      suffix += 1
      id = `${item.id}-${suffix}`
    }
    seen.add(id)
    return { ...item, id }
  })
}

function listItems(node) {
  return withUniqueIds(
    children(node)
      .filter((child) => nodeType(child) === "listItem")
      .map((child, index) => ({
        id: attr(child, "linkID") || `${attr(node, "linkID")}-item-${index + 1}`,
        title: cleanText(attr(child, "name")) || `Item ${index + 1}`,
        html: cleanHtml(attr(child, "text")),
      }))
  )
}

function navItems(node) {
  return withUniqueIds(
    children(node)
      .filter((child) => ["navPage", "nestedPage"].includes(nodeType(child)))
      .map((child, index) => ({
        id: attr(child, "linkID") || `${attr(node, "linkID")}-nav-${index + 1}`,
        title: cleanText(attr(child, "name")) || `Slide ${index + 1}`,
        html: cleanHtml(attr(child, "text")),
      }))
  )
}

function reflectionPrompts(node) {
  return children(node)
    .filter((child) => nodeType(child) === "page")
    .map((child, index) => ({
      id: attr(child, "linkID") || `${attr(node, "linkID")}-prompt-${index + 1}`,
      prompt: cleanText(attr(child, "name")) || `Reflection ${index + 1}`,
      html: cleanHtml(attr(child, "text")),
    }))
    .filter((prompt) => prompt.prompt)
}

function annotatedReveals(node) {
  return children(node)
    .filter((child) => nodeType(child) === "flexhotspot")
    .map((child, index) => ({
      id: attr(child, "linkID") || `${attr(node, "linkID")}-reveal-${index + 1}`,
      title: cleanText(attr(child, "name")) || `Definition ${index + 1}`,
      html: cleanHtml(attr(child, "text")),
    }))
    .filter((reveal) => reveal.title && reveal.html)
}

function opinionActivity(node) {
  const opinionClass = children(node).find((child) => nodeType(child) === "opinionClass")
  const question = opinionClass
    ? children(opinionClass).find((child) => nodeType(child) === "opinionQuestion")
    : undefined
  if (!question) return {}

  return {
    activityPrompt: cleanText(attr(question, "prompt")),
    activityOptions: children(question)
      .filter((child) => nodeType(child) === "opinionOption")
      .map((child, index) => ({
        id: `${attr(child, "linkID") || attr(question, "linkID") || attr(node, "linkID")}-option-${index + 1}`,
        label: cleanText(attr(child, "text")) || `Option ${index + 1}`,
      }))
      .filter((option) => option.label),
    activityFeedback: cleanHtml(attr(node, "feedback")),
  }
}

function quizQuestions(node) {
  const questions = []
  function visit(value) {
    if (Array.isArray(value)) {
      value.forEach(visit)
      return
    }
    if (!value || typeof value !== "object") return
    const type = nodeType(value)
    if (type === "mcq" || type === "mcqQuestion" || type === "quizQuestion") {
      const questionFeedback = cleanText(attr(value, "feedback"))
      const options = children(value)
        .filter((child) => /option|answer/i.test(nodeType(child) ?? ""))
        .map((child, index) => {
          const optionId =
            attr(child, "linkID") || `${attr(value, "linkID")}-option-${index + 1}`
          const override = QUESTION_OPTION_OVERRIDES[optionId]
          if (override) appliedQuestionOverrides.add(optionId)
          return {
            id: optionId,
            label: cleanText(attr(child, "text") || attr(child, "name")),
            feedback:
              override?.feedback ?? (cleanText(attr(child, "feedback")) || questionFeedback),
            correct: override ? override.correct : attr(child, "correct") === "true",
          }
        })
        .filter((option) => option.label)
      const prompt = cleanText(
        attr(value, "prompt") || attr(value, "question") || attr(value, "text") || attr(value, "name")
      ).replace(
        /\s*\(?select\s+(?:one answer|all answers that apply)\.?\)?\s*$/i,
        ""
      )
      if (prompt || options.length) {
        const questionId =
          attr(value, "linkID") || `${attr(node, "linkID")}-question-${questions.length + 1}`
        const modeOverride = QUESTION_MODE_OVERRIDES[questionId]
        if (modeOverride) appliedQuestionOverrides.add(questionId)
        questions.push({
          id: questionId,
          prompt: prompt || `Question ${questions.length + 1}`,
          mode:
            modeOverride ?? (/multiple/i.test(attr(value, "type")) ? "multiple" : "single"),
          options,
        })
      }
      
    }
    for (const key of Object.keys(value)) {
      if (key !== ":@") visit(value[key])
    }
  }
  visit(node)
  return questions
}

function stepFromNode(node, index) {
  const type = nodeType(node)
  const id = attr(node, "linkID") || `step-${index + 1}`
    const title = applyStepTitleOverride(
    id,
    cleanText(attr(node, "name")) || `${type} ${index + 1}`
  )
  const hidden = attr(node, "hidePage") === "true"
  const linkedResourceIds = linkedPdfIdsFromNode(node)
  const base = {
    id,
    type,
    title,
    hidden,
    ...(linkedResourceIds.length > 0 ? { linkedResourceIds } : {}),
  }

  if (type === "columnPage") {
    return { ...base, kind: "html", html: columnPageHtml(node) }
  }

  if (type === "title" || type === "text") {
    return { ...base, kind: type === "title" ? "title" : "html", html: htmlFromNode(node) }
  }

  if (type === "list") {
    return {
      ...base,
      kind: "accordion",
      html: cleanHtml(attr(node, "text")),
      items: listItems(node),
    }
  }

  if (type === "nav") {
    return {
      ...base,
      kind: "slides",
      html: cleanHtml(attr(node, "text")),
      items: navItems(node),
    }
  }

  if (type === "textVideo" || type === "youtube") {
    const iframeHtml = htmlFromNode(node)
    const iframeMatch = iframeHtml.match(/src="([^"]+)"/)
    return {
      ...base,
      kind: "media",
      html: cleanHtml(attr(node, "text") || cdataText(node)),
      mediaType: type,
      mediaUrl: mediaUrlFrom(attr(node, "url")) || iframeMatch?.[1] || "",
      transcript: cleanHtml(attr(node, "transcript") || attr(node, "narrationTranscript")),
      tip: cleanText(attr(node, "tip")),
    }
  }

  if (type === "documentation") {
    return {
      ...base,
      kind: "reflection",
      html: cleanHtml(attr(node, "text")),
      prompts: reflectionPrompts(node),
      instructions:
        cleanText(attr(node, "instructions")) ||
        "Download your answers if you want to keep a copy.",
    }
  }

  if (type === "summary") {
    return {
      ...base,
      kind: "summary",
      html: cleanHtml(attr(node, "summary")),
    }
  }

  if (type === "pdf") {
    return {
      ...base,
      kind: "resource",
      url: mediaUrlFrom(attr(node, "url")),
      label: cleanText(attr(node, "open")) || "Open PDF",
    }
  }

  if (type === "quiz") {
    return {
      ...base,
      kind: "quiz",
      html: cleanHtml(attr(node, "text")),
      questions: quizQuestions(node),
    }
  }

  if (type === "annotatedDiagram") {
    return {
      ...base,
      kind: "activity",
      html: cleanHtml(attr(node, "text") || cdataText(node)),
      imageUrl: mediaUrlFrom(attr(node, "url")),
      imageAlt: cleanText(attr(node, "tip")) || "Annotated course diagram",
      reveals: annotatedReveals(node),
    }
  }

  if (type === "opinion") {
    return {
      ...base,
      kind: "activity",
      html: cleanHtml(attr(node, "text") || attr(node, "summary") || cdataText(node)),
      ...opinionActivity(node),
    }
  }

  if (type === "mcq") {
    return {
      ...base,
      kind: "activity",
      html: cleanHtml(attr(node, "text") || attr(node, "summary") || cdataText(node)),
      questions: quizQuestions(node),
    }
  }

  if (type === "textMatch") {
    return {
      ...base,
      kind: "activity",
      html: cleanHtml(attr(node, "text")),
      maxAttempts: Number(attr(node, "maxAttempts")) || 3,
      matches: children(node)
        .filter((child) => nodeType(child) === "sentence")
        .map((child, matchIndex) => ({
          id: attr(child, "linkID") || `${id}-match-${matchIndex + 1}`,
          prompt: cleanText(attr(child, "p1")),
          answer: cleanText(attr(child, "p2")),
        })),
    }
  }

  return {
    ...base,
    kind: "html",
    html: htmlFromNode(node) || cleanHtml(attr(node, "text")),
  }
}

function extractResources(steps, resolver) {
  const resources = []
  for (const step of steps) {
    const htmls = [
      step.html,
      step.transcript,
      ...(step.items ?? []).map((item) => item.html),
      ...(step.prompts ?? []).map((prompt) => prompt.html),
    ].filter(Boolean)
    if (step.url) {
      resources.push({
        title: step.title,
        url: step.url,
        type: step.url.toLowerCase().endsWith(".pdf") ? "pdf" : "file",
        ...resolver.metadataForUrl(step.url),
      })
    }
    for (const resource of step.supportingResources ?? []) {
      resources.push({
        title: resource.title,
        url: resource.url,
        type: resource.url.toLowerCase().endsWith(".pdf") ? "pdf" : "file",
        ...resolver.metadataForUrl(resource.url),
      })
    }
    for (const html of htmls) {
      for (const match of html.matchAll(/<a[^>]+href="([^"]+)"[^>]*>(.*?)<\/a>/g)) {
        if (!match[1]) continue
        if (match[1].startsWith("/") || match[1].startsWith("#")) continue
        resources.push({
          title: cleanText(match[2]) || match[1],
          url: match[1],
          type: match[1].toLowerCase().endsWith(".pdf") ? "pdf" : "link",
          ...resolver.metadataForUrl(match[1]),
        })
      }
    }
  }
  const seen = new Set()
  return resources.filter((resource) => {
    const key = `${resource.title}|${resource.url}`
    if (seen.has(key)) return false
    seen.add(key)
    return true
  })
}

function applyRuntimeAssetPolicy(modules, policy) {
  const resolver = buildRuntimeAssetResolver(policy)
  for (const courseModule of modules) {
    courseModule.steps = courseModule.steps.map((step) => {
      const htmlOverride = resolver.stepHtmlOverrides.get(step.id)
      const transformed = {
        ...step,
        html: resolver.rewriteHtml(htmlOverride?.html ?? step.html),
        transcript: resolver.rewriteHtml(step.transcript),
        items: step.items?.map((item) => {
          const itemOverride = resolver.itemHtmlOverrides.get(item.id)
          return {
            ...item,
            html: resolver.rewriteHtml(itemOverride?.html ?? item.html),
          }
        }),
        prompts: step.prompts?.map((prompt) => ({
          ...prompt,
          html: resolver.rewriteHtml(prompt.html),
        })),
        reveals: step.reveals?.map((reveal) => ({
          ...reveal,
          html: resolver.rewriteHtml(reveal.html),
        })),
        activityFeedback: step.activityFeedback
          ? resolver.rewriteHtml(step.activityFeedback)
          : undefined,
        supportingResources: step.supportingResources?.map((resource) => {
          const resolved = resolver.resolveResourceUrl(resource.url)
          return {
            ...resource,
            url: resolved.url,
            label:
              resolved.kind === "local-download"
                ? `Download ${resolved.format}`
                : resource.label,
            resourceKind: resolved.kind,
            resourceFormat: resolved.format,
            resourceSizeBytes: resolved.sizeBytes,
            resourceReviewStatus: resolved.reviewStatus,
            accessibleSummaryHtml: resolved.accessibleSummaryHtml,
          }
        }),
      }
      if (htmlOverride) {
        transformed.contentReviewStatus = htmlOverride.reviewStatus
      }
      if (step.url) {
        const resource = resolver.resolveResourceUrl(step.url)
        Object.assign(transformed, {
          url: resource.url,
          label:
            resource.kind === "local-download"
              ? `Download ${resource.format}`
              : step.label,
          resourceKind: resource.kind,
          resourceFormat: resource.format,
          resourceSizeBytes: resource.sizeBytes,
          resourceReviewStatus: resource.reviewStatus,
          accessibleSummaryHtml: resource.accessibleSummaryHtml,
        })
      }
      if (step.imageUrl) {
        const image = resolver.resolveRetiredAsset(step.imageUrl)
        if (!image || image.action === "remove") {
          throw new Error(`Activity image is not available: ${step.imageUrl}`)
        }
        transformed.imageUrl = image.url
      }
      return transformed
    })
    courseModule.resources = extractResources(courseModule.steps, resolver)
  }

  const serialized = JSON.stringify(modules)
  const localCourseAssets = new Set(
    [...serialized.matchAll(/\/course-assets\/[^"\\]+/g)].map((match) => match[0])
  )
  return {
    localCourseAssetCount: localCourseAssets.size,
    downloadCount: policy.downloads.length,
    externalLinkCount: new Set(policy.externalLinks.map((link) => link.url)).size,
  }
}

function consolidateLinkedPdfResources(modules) {
  const resourcesById = new Map(
    modules
      .flatMap((courseModule) => courseModule.steps)
      .filter((step) => step.kind === "resource")
      .map((step) => [step.id, step])
  )
  const consolidatedIds = new Set()

  for (const courseModule of modules) {
    courseModule.steps = courseModule.steps.map((step) => {
      const supportingResources = (step.linkedResourceIds ?? []).flatMap((id) => {
        const resource = resourcesById.get(id)
        if (!resource) throw new Error(`Linked PDF resource step not found: ${id}`)
        consolidatedIds.add(id)
        if (REMOVED_RESOURCE_STEP_IDS.has(id)) return []
        return {
          id: resource.id,
          title: resource.title,
          url: resource.url,
          label: resource.label,
        }
      })
      const cleanStep = { ...step }
      delete cleanStep.linkedResourceIds
      return supportingResources.length > 0
        ? { ...cleanStep, supportingResources }
        : cleanStep
    })
  }

  for (const courseModule of modules) {
    courseModule.steps = courseModule.steps
      .filter((step) => !consolidatedIds.has(step.id))
      .map((step, index) => ({ ...step, order: index + 1 }))
  }
}

function removeObsoleteMediaTrigger(html) {
  if (!html) return html
  return html
    .replace(
      /<p\b[^>]*>[\s\S]*?<\/p>/gi,
      (paragraph) => (/\/Play_Video\.png/i.test(paragraph) ? "" : paragraph)
    )
    .replace(/<p>\s*(?:<br\s*\/?>\s*)*(?:&nbsp;|\u00a0)?\s*<\/p>/gi, "")
    .trim()
}

function applyMediaManifest(modules) {
  const manifest = JSON.parse(fs.readFileSync(MEDIA_MANIFEST, "utf8"))
  if (manifest.schemaVersion !== 1 || !Array.isArray(manifest.assets)) {
    throw new Error("Unsupported media manifest schema")
  }

  const canonical = new Map()
  const consolidatedIds = new Set()
  const launcherIds = new Set()
  for (const asset of manifest.assets) {
    if (
      canonical.has(asset.canonicalStepId) ||
      consolidatedIds.has(asset.canonicalStepId) ||
      launcherIds.has(asset.canonicalStepId)
    ) {
      throw new Error(`Duplicate canonical media step: ${asset.canonicalStepId}`)
    }
    if (!Array.isArray(asset.consolidatedStepIds)) {
      throw new Error(`Missing consolidated media step list for ${asset.id}`)
    }
    if (!["video", "audio"].includes(asset.format)) {
      throw new Error(`Unsupported media format for ${asset.id}: ${asset.format}`)
    }
    if (!asset.src.startsWith("/media/") || !asset.captions.startsWith("/media/")) {
      throw new Error(`Media asset ${asset.id} must use local public paths`)
    }
    if (asset.externalUrl && !URL.canParse(asset.externalUrl)) {
      throw new Error(`Media asset ${asset.id} has an invalid external URL`)
    }
    if (asset.embedUrl && !URL.canParse(asset.embedUrl)) {
      throw new Error(`Media asset ${asset.id} has an invalid embed URL`)
    }
    canonical.set(asset.canonicalStepId, asset)
    if (asset.launcherStepId) {
      if (
        canonical.has(asset.launcherStepId) ||
        consolidatedIds.has(asset.launcherStepId) ||
        launcherIds.has(asset.launcherStepId)
      ) {
        throw new Error(`Media launcher step is mapped more than once: ${asset.launcherStepId}`)
      }
      launcherIds.add(asset.launcherStepId)
    }
    for (const id of asset.consolidatedStepIds) {
      if (canonical.has(id) || consolidatedIds.has(id) || launcherIds.has(id)) {
        throw new Error(`Media step is mapped more than once: ${id}`)
      }
      consolidatedIds.add(id)
    }
  }

  const sourceSteps = new Map(
    modules.flatMap((courseModule) => courseModule.steps).map((step) => [step.id, step])
  )
  const foundCanonicalIds = new Set()
  const foundConsolidatedIds = new Set()
  const foundLauncherIds = new Set()
  for (const courseModule of modules) {
    courseModule.steps = courseModule.steps
      .filter((step) => {
        if (consolidatedIds.has(step.id)) {
          foundConsolidatedIds.add(step.id)
          return false
        }
        if (launcherIds.has(step.id)) {
          foundLauncherIds.add(step.id)
          return false
        }
        return true
      })
      .map((step) => {
        const asset = canonical.get(step.id)
        if (!asset) return step
        foundCanonicalIds.add(step.id)
        const launcher = asset.launcherStepId
          ? sourceSteps.get(asset.launcherStepId)
          : undefined
        const launcherHtml =
          launcher && cleanText(launcher.title) === cleanText(step.title)
            ? removeObsoleteMediaTrigger(launcher.html)
            : ""
        return {
          ...step,
          html: launcherHtml || removeObsoleteMediaTrigger(step.html),
          mediaUrl: asset.src,
          externalMediaUrl: asset.externalUrl,
          embedMediaUrl: asset.embedUrl,
          captionsUrl: asset.captions,
          mediaFormat: asset.format,
          mediaApprovalStatus: asset.approvalStatus,
          captionReviewStatus: asset.captionReviewStatus,
        }
      })
      .map((step, index) => ({ ...step, order: index + 1 }))
  }

  for (const id of canonical.keys()) {
    if (!foundCanonicalIds.has(id)) throw new Error(`Canonical media step not found: ${id}`)
  }
  for (const id of consolidatedIds) {
    if (!foundConsolidatedIds.has(id)) throw new Error(`Consolidated media step not found: ${id}`)
  }
  for (const id of launcherIds) {
    if (!foundLauncherIds.has(id)) throw new Error(`Media launcher step not found: ${id}`)
  }

  return manifest
}

function hasRenderableContent(step) {
  return Boolean(
    step.html ||
      step.mediaUrl ||
      step.url ||
      step.items?.length ||
      step.prompts?.length ||
      step.reveals?.length ||
      step.activityPrompt ||
      step.activityOptions?.length ||
      step.questions?.length ||
      step.matches?.length ||
      step.supportingResources?.length
  )
}

function verifyGeneratedSteps(modules) {
  for (const courseModule of modules) {
    for (const step of courseModule.steps) {
      if (step.required && !hasRenderableContent(step)) {
        throw new Error(
          `Required course step has no renderable content: ${courseModule.slug}/${step.id}`
        )
      }
    }
  }
}

function extractFinalQuiz(modules) {
  const finalModule = modules.find(
    (courseModule) => courseModule.slug === "quiz-and-final-self-reflection"
  )
  const quizSteps = (finalModule?.steps ?? [])
    .filter((step) => step.type === "mcq" || step.type === "textMatch")
    .map((step, index) => ({ ...step, order: index + 1, required: true }))
  const questions = quizSteps
    .filter((step) => step.type === "mcq")
    .flatMap((step) => step.questions ?? [])
  const matchingStep = quizSteps.find((step) => step.type === "textMatch")

  if (questions.length !== 9 || (matchingStep?.matches ?? []).length !== 3) {
    throw new Error("The final quiz must contain nine multiple-choice questions and three matches")
  }

  return { steps: quizSteps }
}

function applyTopicTenFinalReflectionAdjustment(modules) {
  const topicTen = modules.find(
    (courseModule) => courseModule.slug === "topic-10-course-summary"
  )
  const finalModuleIndex = modules.findIndex(
    (courseModule) => courseModule.slug === "quiz-and-final-self-reflection"
  )
  const finalModule = modules[finalModuleIndex]
  if (!topicTen || !finalModule) return

  const finalReflection = finalModule.steps.find((step) => step.id === "PG1696942961967")
  if (!finalReflection) {
    throw new Error("Final self-reflection step not found")
  }

  topicTen.steps = [
    ...topicTen.steps,
    {
      ...finalReflection,
      order: topicTen.steps.length + 1,
      required: true,
    },
    {
      id: "topic-10-final-quiz-link",
      type: "text",
      title: "Final quiz",
      hidden: false,
      kind: "html",
      html:
        '<p>You have reached the end of Topic 10. You can now choose to complete the final quiz.</p><p><a href="/quiz">Go to final quiz</a></p>',
      order: topicTen.steps.length + 2,
      required: true,
      transcript: "",
    },
  ]

  modules.splice(finalModuleIndex, 1)
}

const baseline = verifyContentBaseline(ROOT)
const runtimeAssetPolicy = loadRuntimeAssetPolicy(ROOT)
const xml = fs.readFileSync(SOURCE, "utf8")
const parsed = parser.parse(xml)
const learningObject = parsed.find((entry) => entry.learningObject)
if (!learningObject) throw new Error("No learningObject found in Xerte XML")

const rootAttrs = attrs(learningObject)
const nodes = learningObject.learningObject
linkedPdfPageIds = new Set(
  nodes
    .filter((node) => nodeType(node) === "pdf")
    .map((node) => attr(node, "linkID"))
    .filter(Boolean)
)
const connector = nodes.find((node) => nodeType(node) === "connectorMenu")
const menu = connectorPages(connector)
const starts = menu
  .map((item) => ({
    ...item,
    index: nodes.findIndex((node) => attr(node, "linkID") === item.pageID),
  }))
  .filter((item) => item.index >= 0)

const modules = starts.map((start, moduleIndex) => {
  const next = starts[moduleIndex + 1]
  const slice = nodes.slice(start.index, next ? next.index : nodes.length)
  const slug = slugify(start.title)
  const rawSteps = slice
    .filter((node) => nodeType(node) !== "connectorMenu")
    .map(stepFromNode)
    .filter((step) => {
      if (step.kind === "media" && !step.mediaUrl && !step.transcript && !step.html) return false
      if (step.kind === "accordion" && step.items.length === 0 && !step.html) return false
      if (step.kind === "reflection" && step.prompts.length === 0 && !step.html) return false
      if (step.hidden && step.kind === "html" && !step.html) return false
      return true
    })

  const visibleSteps = rawSteps.filter((step) => {
    if (REMOVED_STEP_IDS.has(step.id)) {
      removedSteps.add(step.id)
      return false
    }
    return !step.hidden || step.kind === "media"
  })
  const steps = visibleSteps.map((step, index) => ({
    ...step,
    order: index + 1,
    required: !step.hidden,
  }))
  const completionStep =
    steps.find((step) => /^End of Topic \d+$/i.test(step.title)) ??
    [...steps].reverse().find((step) => step.kind === "summary")

  return {
    id: slug,
    slug,
    title: start.title,
    menuTitle: start.title,
    summary:
      moduleSummaries[slug] ??
      moduleSummaries[slug.replace(/^topic-\d+-/, "")] ??
      "Work through this topic in short learning steps, then review the summary.",
    estimatedMinutes: slug === "welcome" ? 5 : 15,
    colour: moduleColours[moduleIndex % moduleColours.length],
    illustrationUrl: moduleIllustrations[slug],
    sourcePageId: start.pageID,
    completionStepId: /^topic-(?:[1-9]|10)-/.test(slug) ? completionStep?.id : undefined,
    steps,
    resources: [],
  }
})

const finalQuiz = extractFinalQuiz(modules)
consolidateLinkedPdfResources(modules)
applyTopicTenFinalReflectionAdjustment(modules)
const mediaManifest = applyMediaManifest(modules)
const runtimeAssetSummary = applyRuntimeAssetPolicy(modules, runtimeAssetPolicy)
const glossary = glossaryFrom(rootAttrs["@_glossary"])
applyContentFormatting(modules, { glossary })

const course = {
  source: {
    templateId: "2880",
    referenceOnly: baseline.referenceOnly,
    runtimeDependency: baseline.runtimeDependency,
    baselineSha256: baseline.sha256,
    baselineLastUpdatedAt: baseline.sourceLastUpdatedAt,
    mediaManifestPath: "data/media-manifest.json",
    mediaAssetCount: mediaManifest.assets.length,
    runtimeAssetPolicyPath: RUNTIME_ASSET_POLICY,
    localCourseAssetCount: runtimeAssetSummary.localCourseAssetCount,
    downloadCount: runtimeAssetSummary.downloadCount,
    externalLinkCount: runtimeAssetSummary.externalLinkCount,
    navigation: rootAttrs["@_navigation"],
    theme: rootAttrs["@_theme"],
    progressBar: rootAttrs["@_progressBar"],
  },
  title: "Mental Health Forum Moderator Training",
  description:
    "Training for moderators of online mental health peer support forums.",
  modules,
  finalQuiz,
  glossary,
}

const unusedStepTitles = Object.keys(STEP_TITLE_OVERRIDES).filter(
  (id) => !appliedStepTitles.has(id)
)
if (unusedStepTitles.length) {
  throw new Error(`Unused step title overrides: ${unusedStepTitles.join(", ")}`)
}

const unusedQuestionOverrides = [
  ...Object.keys(QUESTION_MODE_OVERRIDES),
  ...Object.keys(QUESTION_OPTION_OVERRIDES),
].filter((id) => !appliedQuestionOverrides.has(id))
if (unusedQuestionOverrides.length) {
  throw new Error(`Unused question overrides: ${unusedQuestionOverrides.join(", ")}`)
}

verifyGeneratedSteps(course.modules)

fs.mkdirSync(path.dirname(OUTPUT), { recursive: true })
fs.writeFileSync(OUTPUT, `${JSON.stringify(course, null, 2)}\n`)
console.log(`Wrote ${OUTPUT}`)
console.log(`${course.modules.length} modules, ${course.modules.reduce((sum, m) => sum + m.steps.length, 0)} steps`)
console.log(`${course.glossary.length} glossary terms`)
