import { describe, expect, it } from "vitest"

import { allResources, course, finalQuiz, glossary, modules, topicModules } from "@/content/course"

/** Copy assertions ignore inline formatting added by the content formatting rules. */
function plainText(html = "") {
  return html.replace(/<[^>]*>/g, "")
}

describe("generated course content", () => {
  it("contains the migrated module set and glossary", () => {
    expect(course.source.templateId).toBe("2880")
    expect(course.source.baselineSha256).toBe(
      "92712d50c32421e1dd65584f541495d25cd2832ea08525cd2c752cc525d0676c"
    )
    expect(course.source.referenceOnly).toBe(true)
    expect(course.source.runtimeDependency).toBe(false)
    expect(modules.length).toBe(11)
    expect(glossary.length).toBeGreaterThanOrEqual(20)
  })

  it("keeps module slugs unique and each module readable", () => {
    const slugs = new Set(modules.map((module) => module.slug))

    expect(slugs.size).toBe(modules.length)
    for (const courseModule of modules) {
      expect(courseModule.title.length).toBeGreaterThan(3)
      expect(courseModule.steps.length).toBeGreaterThan(0)
    }
  })

  it("identifies exactly ten topic modules", () => {
    expect(topicModules).toHaveLength(10)
    expect(topicModules[0].summary).toBe(
      "Understand who the training is for, why it exists, and how the modules work."
    )
    for (const topic of topicModules) {
      const endpoint = topic.steps.find((step) => step.id === topic.completionStepId)
      if (topic.completionStepId) {
        expect(endpoint?.title).toMatch(/^End of Topic \d+$/)
      }
      expect(topic.estimatedMinutes).toBe(15)
      if (topic.slug === "topic-10-course-summary") {
        expect(topic.illustrationUrl).toBe("/course-assets/course-summary.png")
      } else {
        expect(topic.illustrationUrl).toMatch(
          new RegExp(`/course-assets/topic${topicModules.indexOf(topic) + 1}-edit\\.png$`)
        )
      }
    }
  })

  it("maps every canonical media step to one local asset and caption track", () => {
    const mediaSteps = modules.flatMap((courseModule) =>
      courseModule.steps.filter((step) => step.kind === "media")
    )

    expect(course.source.mediaAssetCount).toBe(10)
    expect(mediaSteps).toHaveLength(course.source.mediaAssetCount)
    expect(new Set(mediaSteps.map((step) => step.mediaUrl)).size).toBe(mediaSteps.length)

    for (const step of mediaSteps) {
      expect(step.mediaUrl).toMatch(/^\/media\/(?:videos|audio)\//)
      expect(step.captionsUrl).toMatch(/^\/media\/captions\/.+\.en\.vtt$/)
      expect(step.transcript).toBeTruthy()
      expect(step.mediaApprovalStatus).toBe(
        "technical-selection-pending-content-owner"
      )
      expect(step.captionReviewStatus).toBe("draft-timing-pending-human-review")
      expect(JSON.stringify(step)).not.toMatch(
        /xerte\.lancaster\.ac\.uk|Play_Video\.png/i
      )
    }

    expect(
      mediaSteps.find((step) => step.id === "PG1725876756792")?.externalMediaUrl
    ).toBe(
      "https://estream.lancaster.ac.uk/View.aspx?id=66040~5d~uUTFHGgELN&saml=1"
    )
    expect(
      mediaSteps.find((step) => step.id === "PG1725876756792")?.embedMediaUrl
    ).toBe(
      "https://estream.lancaster.ac.uk/Embed.aspx?id=66040&code=dx~PJWAMgDtdChyhRIOwqXcejTEOVUeKr"
    )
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

    expect(consolidatedIds.every((id) => !stepIds.has(id))).toBe(true)
    expect(
      plainText(
        modules
          .find((courseModule) => courseModule.slug === "topic-1-overview")
          ?.steps.find((step) => step.id === "PG1717669555498")?.html
      )
    ).toContain("please watch the animation")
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

    expect(plainText(positiveImpacts?.html)).toContain("Feeling understood")
    expect(plainText(positiveImpacts?.html)).toContain("Having the opportunity to help others")
    expect(plainText(negativeImpacts?.html)).toContain("Being misinformed")
    expect(plainText(negativeImpacts?.html)).toContain("Worrying about other people in the forum")
    expect(topicFour?.steps).toHaveLength(16)
    expect(
      modules
        .flatMap((courseModule) => courseModule.steps)
        .filter((step) => step.required)
        .every(hasRenderableContent)
    ).toBe(true)
  })

  it("normalises resource links with source module context", () => {
    const resources = allResources()

    expect(resources.length).toBeGreaterThan(10)
    expect(resources.every((resource) => resource.moduleSlug && resource.moduleTitle)).toBe(true)
    expect(
      resources.find((resource) => resource.url === "/downloads/five-ways-to-wellbeing.pdf")
    ).toMatchObject({
      moduleSlug: "topic-4-mental-health-on-online-forums",
      sourceStepOrder: 3,
      sourceResourceId: "PG1722412595115",
    })
    expect(
      resources.every(
        (resource) =>
          /^https:\/\//.test(resource.url) ||
          /^\/downloads\/[^/]+\.pdf$/.test(resource.url)
      )
    ).toBe(true)
    expect(
      resources.every(
        (resource) => !/^(?:https?:\/\/|www\.)/i.test(resource.title)
      )
    ).toBe(true)
  })

  it("ships governed local assets without retired runtime references", () => {
    const serialized = JSON.stringify(course)
    const resources = allResources()
    const downloads = resources.filter(
      (resource) => resource.kind === "local-download"
    )

    expect(course.source.localCourseAssetCount).toBe(35)
    expect(course.source.downloadCount).toBe(3)
    expect(course.source.externalLinkCount).toBe(19)
    expect(serialized).not.toMatch(
      /xerte|safelinks\.protection\.outlook|youtubeFwatch/i
    )
    expect(downloads).toHaveLength(3)
    for (const download of downloads) {
      expect(download.url).toMatch(/^\/downloads\/[^/]+\.pdf$/)
      expect(download.format).toBe("PDF")
      expect(download.sizeBytes).toBeGreaterThan(0)
      expect(download.accessibleSummaryHtml).toMatch(/^<h3>/)
    }
  })

  it("replaces obsolete welcome controls with standalone navigation guidance", () => {
    const welcome = modules.find((courseModule) => courseModule.slug === "welcome")

    expect(welcome?.steps).toHaveLength(3)
    expect(welcome?.steps.map((step) => step.contentReviewStatus)).toEqual([
      "replacement-navigation-copy-pending-content-owner",
      "replacement-navigation-copy-pending-content-owner",
      "replacement-accessibility-copy-pending-content-owner",
    ])
    expect(JSON.stringify(welcome)).not.toMatch(
      /display options|menu icon|left arrow|right arrow/i
    )
  })

  it("uses position-independent instructions for migrated interactions", () => {
    const serialized = JSON.stringify(course)

    expect(serialized).not.toMatch(
      /white box provided on the right|click on the (?:headers|headings) below/i
    )
    expect(serialized).toContain("reflection fields below")
    expect(serialized).toContain("Open each section")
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

    expect(oldFinalModule).toBeUndefined()
    expect(topicTen?.steps.map((step) => step.title)).toEqual([
      "Course Summary",
      "Well done!",
      "What have we covered?",
      "What have we covered?",
      "Join Our Community of Practice",
      "Final Self-reflection",
      "Final quiz",
    ])
    expect(topicTen?.steps.at(-1)?.html).toContain("/quiz")
    expect(topicTen?.steps.some((step) => step.type === "mcq" || step.type === "textMatch"))
      .toBe(false)
    expect(finalQuiz.steps).toHaveLength(10)
    expect(multipleChoice).toHaveLength(9)
    expect(multipleChoice?.map((question) => question.mode)).toEqual([
      "single",
      "single",
      "single",
      "single",
      "single",
      "single",
      "single",
      "multiple",
      "multiple",
    ])
    expect(multipleChoice?.every((question) => question.options.length === 4)).toBe(true)
    expect(multipleChoice?.every((question) => question.options.some((option) => option.correct)))
      .toBe(true)
    expect(matching?.maxAttempts).toBe(3)
    expect(matching?.matches).toHaveLength(3)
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

    expect(fiveWays?.supportingResources?.map((resource) => resource.id)).toEqual([
      "PG1722412595115",
    ])
    expect(community?.supportingResources?.map((resource) => resource.id)).toEqual([
      "PG1696935343472",
      "PG1696935550900",
    ])
    expect(
      allSteps.some((step) =>
        ["PG1722412595115", "PG1696935343472", "PG1696935550900"].includes(step.id)
      )
    ).toBe(false)
    expect(allSteps.filter((step) => step.kind === "resource")).toHaveLength(0)
  })

  it("preserves every migrated activity variant with a complete accessible data model", () => {
    const steps = modules.flatMap((courseModule) => courseModule.steps)
    const accordions = steps.filter((step) => step.type === "list")
    const sequentialSlides = steps.filter((step) => step.type === "nav")
    const diagram = steps.find((step) => step.type === "annotatedDiagram")
    const opinion = steps.find((step) => step.type === "opinion")

    expect(accordions).toHaveLength(12)
    expect(accordions.every((step) => (step.items?.length ?? 0) > 0)).toBe(true)
    expect(sequentialSlides).toHaveLength(5)
    expect(sequentialSlides.every((step) => (step.items?.length ?? 0) > 0)).toBe(true)

    expect(diagram?.imageUrl).toBe("/course-assets/emotions-wheel.png")
    expect(diagram?.imageAlt).toBe("Emotions colour wheel")
    expect(diagram?.reveals).toHaveLength(6)
    expect(diagram?.reveals?.every((reveal) => reveal.title && reveal.html)).toBe(true)

    expect(opinion?.activityPrompt).toBe(
      "How well do you currently understand these kinds of challenges?"
    )
    expect(opinion?.activityOptions).toHaveLength(4)
    expect(new Set(opinion?.activityOptions?.map((option) => option.id))).toHaveLength(4)
    expect(opinion?.activityFeedback).toContain("where could you find more resources")
  })

  it("retains every source reflection field with a stable prompt identifier", () => {
    const reflectionSteps = modules.flatMap((courseModule) =>
      courseModule.steps.filter((step) => step.kind === "reflection")
    )
    const prompts = reflectionSteps.flatMap((step) => step.prompts ?? [])

    expect(reflectionSteps).toHaveLength(9)
    expect(prompts).toHaveLength(20)
    expect(new Set(prompts.map((prompt) => prompt.id))).toHaveLength(20)
    expect(prompts.every((prompt) => prompt.prompt.trim().length > 0)).toBe(true)
  })
})
