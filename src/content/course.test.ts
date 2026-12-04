import assert from "node:assert/strict"
import { describe, it } from "node:test"

import { allResources, course, finalQuiz, glossary, modules, topicModules } from "@/content/course"

/** Copy assertions ignore inline formatting added by the content formatting rules. */
function plainText(html = "") {
  return html.replace(/<[^>]*>/g, "")
}

describe("generated course content", () => {
  it("contains the migrated module set and glossary", () => {
    assert.equal(course.source.templateId, "2880")
    assert.equal(course.source.baselineSha256, "92712d50c32421e1dd65584f541495d25cd2832ea08525cd2c752cc525d0676c")
    assert.equal(course.source.referenceOnly, true)
    assert.equal(course.source.runtimeDependency, false)
    assert.equal(modules.length, 11)
    assert.ok(glossary.length >= 20)
  })

  it("keeps module slugs unique and each module readable", () => {
    const slugs = new Set(modules.map((module) => module.slug))

    assert.equal(slugs.size, modules.length)
    for (const courseModule of modules) {
      assert.ok(courseModule.title.length > 3)
      assert.ok(courseModule.steps.length > 0)
    }
  })

  it("identifies exactly ten topic modules", () => {
    assert.equal(topicModules.length, 10)
    assert.equal(topicModules[0].summary, "Understand who the training is for, why it exists, and how the modules work.")
    for (const topic of topicModules) {
      const endpoint = topic.steps.find((step) => step.id === topic.completionStepId)
      if (topic.completionStepId) {
        assert.ok(endpoint)
        assert.match(endpoint.title, /^End of Topic \d+$/)
      }
      assert.equal(topic.estimatedMinutes, 15)
      if (topic.slug === "topic-10-course-summary") {
        assert.equal(topic.illustrationUrl, "/course-assets/course-summary.png")
      } else {
        assert.ok(topic.illustrationUrl)
        assert.match(topic.illustrationUrl, new RegExp(`/course-assets/topic${topicModules.indexOf(topic) + 1}-edit\\.png$`))
      }
    }
  })

  it("maps every canonical media step to one local asset and caption track", () => {
    const mediaSteps = modules.flatMap((courseModule) =>
      courseModule.steps.filter((step) => step.kind === "media")
    )

    assert.equal(course.source.mediaAssetCount, 10)
    assert.equal(mediaSteps.length, course.source.mediaAssetCount)
    assert.equal(new Set(mediaSteps.map((step) => step.mediaUrl)).size, mediaSteps.length)

    for (const step of mediaSteps) {
      assert.ok(step.mediaUrl)
      assert.ok(step.captionsUrl)
      assert.match(step.mediaUrl, /^\/media\/(?:videos|audio)\//)
      assert.match(step.captionsUrl, /^\/media\/captions\/.+\.en\.vtt$/)
      assert.ok(step.transcript)
      assert.equal(step.mediaApprovalStatus, "technical-selection-pending-content-owner")
      assert.equal(step.captionReviewStatus, "draft-timing-pending-human-review")
      assert.doesNotMatch(JSON.stringify(step), /xerte\.lancaster\.ac\.uk|Play_Video\.png/i)
    }

    assert.equal(mediaSteps.find((step) => step.id === "PG1725876756792")?.externalMediaUrl, "https://estream.lancaster.ac.uk/View.aspx?id=66040~5d~uUTFHGgELN&saml=1")
    assert.equal(mediaSteps.find((step) => step.id === "PG1725876756792")?.embedMediaUrl, "https://estream.lancaster.ac.uk/Embed.aspx?id=66040&code=dx~PJWAMgDtdChyhRIOwqXcejTEOVUeKr")
  })

  it("consolidates legacy launchers and hosted alternatives into each canonical media step", () => {
    const stepIds = new Set(
      modules.flatMap((courseModule) => courseModule.steps.map((step) => step.id))
    )
    const consolidatedIds = [
      "PG1742983687513",
      "PG1737537262520",
      "PG1742984226848",
      "PG1738070765833",
      "PG1742984692829",
      "PG1738071120694",
      "PG1742984822248",
      "PG1738071266285",
      "PG1755094470121",
      "PG1738071354938",
      "PG1742990073642",
      "PG1738071424347",
      "PG1742990280761",
      "PG1738071592843",
      "PG1742990425579",
      "PG1738071721881",
      "PG1742990582872",
      "PG1738071781626",
    ]

    assert.equal(consolidatedIds.every((id) => !stepIds.has(id)), true)
    assert.ok(
      plainText(
        modules
          .find((courseModule) => courseModule.slug === "topic-1-overview")
          ?.steps.find((step) => step.id === "PG1717669555498")?.html
      ).includes("please watch the animation")
    )
  })

  it("restores nested column-page learning content and rejects empty required steps", () => {
    const topicFour = modules.find(
      (courseModule) => courseModule.slug === "topic-4-mental-health-on-online-forums"
    )
    const positiveImpacts = topicFour?.steps.find(
      (step) => step.id === "PG1718028216954"
    )
    const negativeImpacts = topicFour?.steps.find(
      (step) => step.id === "PG1722419846501"
    )
    const hasRenderableContent = (step: NonNullable<typeof positiveImpacts>) =>
      Boolean(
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

    assert.ok(plainText(positiveImpacts?.html).includes("Feeling understood"))
    assert.ok(plainText(positiveImpacts?.html).includes("Having the opportunity to help others"))
    assert.ok(plainText(negativeImpacts?.html).includes("Being misinformed"))
    assert.ok(plainText(negativeImpacts?.html).includes("Worrying about other people in the forum"))
    assert.equal(topicFour?.steps.length, 16)
    assert.equal(
      modules
        .flatMap((courseModule) => courseModule.steps)
        .filter((step) => step.required)
        .every(hasRenderableContent),
      true
    )
  })

  it("normalises resource links with source module context", () => {
    const resources = allResources()

    assert.ok(resources.length > 10)
    assert.equal(resources.every((resource) => resource.moduleSlug && resource.moduleTitle), true)
    assert.partialDeepStrictEqual(resources.find((resource) => resource.url === "/downloads/five-ways-to-wellbeing.pdf"), {
      moduleSlug: "topic-4-mental-health-on-online-forums",
      sourceStepOrder: 3,
      sourceResourceId: "PG1722412595115",
    })
    assert.equal(
      resources.every(
        (resource) =>
          /^https:\/\//.test(resource.url) ||
          /^\/downloads\/[^/]+\.pdf$/.test(resource.url)
      ),
      true
    )
    assert.equal(
      resources.every(
        (resource) => !/^(?:https?:\/\/|www\.)/i.test(resource.title)
      ),
      true
    )
  })

  it("ships governed local assets without retired runtime references", () => {
    const serialized = JSON.stringify(course)
    const resources = allResources()
    const downloads = resources.filter(
      (resource) => resource.kind === "local-download"
    )

    assert.equal(course.source.localCourseAssetCount, 35)
    assert.equal(course.source.downloadCount, 1)
    assert.equal(course.source.externalLinkCount, 19)
    assert.doesNotMatch(serialized, /xerte|safelinks\.protection\.outlook|youtubeFwatch/i)
    assert.equal(downloads.length, 1)
    for (const download of downloads) {
      assert.match(download.url, /^\/downloads\/[^/]+\.pdf$/)
      assert.equal(download.format, "PDF")
      assert.ok(download.sizeBytes && download.sizeBytes > 0)
      assert.ok(download.accessibleSummaryHtml)
      assert.match(download.accessibleSummaryHtml, /^<h3>/)
    }
  })

  it("replaces obsolete welcome controls with standalone navigation guidance", () => {
    const welcome = modules.find((courseModule) => courseModule.slug === "welcome")

    assert.equal(welcome?.steps.length, 3)
    assert.deepEqual(welcome?.steps.map((step) => step.contentReviewStatus), [
      "replacement-navigation-copy-pending-content-owner",
      "replacement-navigation-copy-pending-content-owner",
      "replacement-accessibility-copy-pending-content-owner",
    ])
    assert.doesNotMatch(JSON.stringify(welcome), /display options|menu icon|left arrow|right arrow/i)
  })

  it("uses position-independent instructions for migrated interactions", () => {
    const serialized = JSON.stringify(course)

    assert.doesNotMatch(serialized, /white box provided on the right|click on the (?:headers|headings) below/i)
    assert.ok(serialized.includes("reflection fields below"))
    assert.ok(serialized.includes("Open each section"))
  })

  it("keeps final self-reflection inside topic 10 and the quiz standalone", () => {
    const topicTen = modules.find(
      (courseModule) => courseModule.slug === "topic-10-course-summary"
    )
    const oldFinalModule = modules.find(
      (courseModule) => courseModule.slug === "quiz-and-final-self-reflection"
    )
    const multipleChoice = finalQuiz.steps
      .filter((step) => step.type === "mcq")
      .flatMap((step) => step.questions ?? [])
    const matching = finalQuiz.steps.find((step) => step.type === "textMatch")

    assert.equal(oldFinalModule, undefined)
    assert.deepEqual(topicTen?.steps.map((step) => step.title), [
      "Course Summary",
      "Well done!",
      "What have we covered?",
      "Join Our Community of Practice",
      "Final Self-reflection",
      "Final quiz",
    ])
    assert.ok(topicTen?.steps.at(-1)?.html?.includes("/quiz"))
    assert.equal(topicTen?.steps.some((step) => step.type === "mcq" || step.type === "textMatch"), false)
    assert.equal(finalQuiz.steps.length, 10)
    assert.equal(multipleChoice.length, 9)
    assert.deepEqual(multipleChoice?.map((question) => question.mode), [
      "single",
      "single",
      "single",
      "multiple",
      "single",
      "single",
      "single",
      "multiple",
      "multiple",
    ])
    assert.equal(multipleChoice?.every((question) => question.options.length === 4), true)
    assert.equal(multipleChoice?.every((question) => question.options.some((option) => option.correct)), true)
    assert.equal(matching?.maxAttempts, 3)
    assert.equal(matching?.matches?.length, 3)
  })

  it("keeps linked lightbox PDFs beside their parent content instead of making them steps", () => {
    const topicFour = modules.find(
      (courseModule) => courseModule.slug === "topic-4-mental-health-on-online-forums"
    )
    const courseSummary = modules.find(
      (courseModule) => courseModule.slug === "topic-10-course-summary"
    )
    const fiveWays = topicFour?.steps.find((step) => step.id === "PG1722345725116")
    const community = courseSummary?.steps.find((step) => step.id === "PG1696933937399")
    const allSteps = modules.flatMap((courseModule) => courseModule.steps)

    assert.deepEqual(fiveWays?.supportingResources?.map((resource) => resource.id), [
      "PG1722412595115",
    ])
    assert.equal(community?.supportingResources, undefined)
    assert.equal(
      allSteps.some((step) =>
        ["PG1722412595115", "PG1696935343472", "PG1696935550900"].includes(step.id)
      ),
      false
    )
    assert.equal(allSteps.filter((step) => step.kind === "resource").length, 0)
  })

  it("preserves every migrated activity variant with a complete accessible data model", () => {
    const steps = modules.flatMap((courseModule) => courseModule.steps)
    const accordions = steps.filter((step) => step.type === "list")
    const sequentialSlides = steps.filter((step) => step.type === "nav")
    const diagram = steps.find((step) => step.type === "annotatedDiagram")
    const opinion = steps.find((step) => step.type === "opinion")

    assert.equal(accordions.length, 11)
    assert.equal(accordions.every((step) => (step.items?.length ?? 0) > 0), true)
    assert.equal(sequentialSlides.length, 5)
    assert.equal(sequentialSlides.every((step) => (step.items?.length ?? 0) > 0), true)

    assert.equal(diagram?.imageUrl, "/course-assets/emotions-wheel.png")
    assert.equal(diagram?.imageAlt, "Emotions colour wheel")
    assert.equal(diagram?.reveals?.length, 6)
    assert.equal(diagram?.reveals?.every((reveal) => reveal.title && reveal.html), true)

    assert.equal(opinion?.activityPrompt, "How well do you currently understand these kinds of challenges?")
    assert.equal(opinion?.activityOptions?.length, 4)
    assert.equal(new Set(opinion?.activityOptions?.map((option) => option.id)).size, 4)
    assert.ok(opinion?.activityFeedback?.includes("where could you find more resources"))
  })

  it("retains every source reflection field with a stable prompt identifier", () => {
    const reflectionSteps = modules.flatMap((courseModule) =>
      courseModule.steps.filter((step) => step.kind === "reflection")
    )
    const prompts = reflectionSteps.flatMap((step) => step.prompts ?? [])

    assert.equal(reflectionSteps.length, 9)
    assert.equal(prompts.length, 20)
    assert.equal(new Set(prompts.map((prompt) => prompt.id)).size, 20)
    assert.equal(prompts.every((prompt) => prompt.prompt.trim().length > 0), true)
  })
})
