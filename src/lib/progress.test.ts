import assert from "node:assert/strict"
import { describe, it } from "node:test"

import { topicModules } from "@/content/course"
import {
  LEGACY_PROGRESS_STORAGE_KEY,
  PROGRESS_STORAGE_KEY,
  clearAllReflectionDrafts,
  clearReflectionDraft,
  completeStep,
  createEmptyProgress,
  inferCompletedTopics,
  modulePercent,
  moduleStatus,
  parseProgress,
  progressSummary,
  readStoredProgress,
  resetCourseProgress,
  serializeProgress,
  setLastStep,
  setReflectionDraft,
  uncompleteStep,
  writeStoredProgress,
  type ProgressStorage,
} from "@/lib/progress"

const courseModule = topicModules[0]
const firstStep = courseModule.steps[0]
const endpoint = courseModule.steps.find((step) => step.id === courseModule.completionStepId)!
const requiredSteps = courseModule.steps

function completeRequiredSteps() {
  return requiredSteps.reduce(
    (progress, step) => completeStep(progress, courseModule, step.id),
    createEmptyProgress()
  )
}

function memoryStorage(initial: Record<string, string> = {}): ProgressStorage {
  const values = new Map(Object.entries(initial))
  return {
    getItem: (key) => values.get(key) ?? null,
    setItem: (key, value) => values.set(key, value),
    removeItem: (key) => values.delete(key),
  }
}

describe("progress model", () => {
  it("starts topics at zero percent and not started", () => {
    const progress = createEmptyProgress()
    assert.equal(modulePercent(courseModule, progress), 0)
    assert.equal(moduleStatus(courseModule, progress), "not-started")
  })

  it("marks steps without completing a topic before its endpoint", () => {
    const once = completeStep(createEmptyProgress(), courseModule, firstStep.id)
    const twice = completeStep(once, courseModule, firstStep.id)

    assert.deepEqual(twice.completedStepIds[courseModule.slug], [firstStep.id])
    assert.ok(modulePercent(courseModule, twice) > 0)
    assert.ok(modulePercent(courseModule, twice) < 100)
    assert.equal(moduleStatus(courseModule, twice), "in-progress")
  })

  it("marks completed steps incomplete again", () => {
    const completed = completeStep(createEmptyProgress(), courseModule, firstStep.id)
    const incomplete = uncompleteStep(completed, courseModule, firstStep.id)

    assert.equal(incomplete.completedStepIds[courseModule.slug], undefined)
    assert.equal(modulePercent(courseModule, incomplete), 0)
    assert.equal(moduleStatus(courseModule, incomplete), "in-progress")
    assert.deepEqual(incomplete.lastLocation, {
      moduleSlug: courseModule.slug,
      stepId: firstStep.id,
    })
  })

  it("removes topic completion when any required step is marked incomplete", () => {
    const completed = completeRequiredSteps()
    const incomplete = uncompleteStep(completed, courseModule, endpoint.id)

    assert.ok(!incomplete.completedStepIds[courseModule.slug].includes(endpoint.id))
    assert.deepEqual(incomplete.completedTopicIds, [])
    assert.ok(modulePercent(courseModule, incomplete) < 100)
    assert.equal(moduleStatus(courseModule, incomplete), "in-progress")
  })

  it("records the last location without completing a skipped-to end screen", () => {
    const progress = setLastStep(createEmptyProgress(), courseModule, endpoint.id)

    assert.deepEqual(progress.completedTopicIds, [])
    assert.equal(modulePercent(courseModule, progress), 0)
    assert.equal(moduleStatus(courseModule, progress), "in-progress")
    assert.deepEqual(progress.lastLocation, {
      moduleSlug: courseModule.slug,
      stepId: endpoint.id,
    })
  })

  it("does not complete a topic when only its end screen is marked complete", () => {
    const progress = completeStep(createEmptyProgress(), courseModule, endpoint.id)

    assert.deepEqual(progress.completedStepIds[courseModule.slug], [endpoint.id])
    assert.deepEqual(progress.completedTopicIds, [])
    assert.ok(modulePercent(courseModule, progress) > 0)
    assert.ok(modulePercent(courseModule, progress) < 100)
    assert.equal(moduleStatus(courseModule, progress), "in-progress")
  })

  it("completes a topic when all required steps are marked complete", () => {
    const progress = completeRequiredSteps()

    assert.deepEqual(progress.completedTopicIds, [courseModule.slug])
    assert.equal(modulePercent(courseModule, progress), 100)
    assert.equal(moduleStatus(courseModule, progress), "complete")
  })

  it("reports overall completion across exactly ten topics", () => {
    const progress = completeRequiredSteps()
    const summary = progressSummary(topicModules, progress)

    assert.equal(summary.total, 10)
    assert.equal(summary.complete, 1)
    assert.equal(summary.percentage, 10)
  })

  it("round-trips the versioned record and safely resets unsupported data", () => {
    const progress = setReflectionDraft(
      completeStep(createEmptyProgress(), courseModule, firstStep.id),
      "topic-1-overview:intro:reflection",
      "I need to ask for support early."
    )

    const serialized = serializeProgress(progress)
    assert.deepEqual(JSON.parse(serializeProgress(parseProgress(serialized))), JSON.parse(serialized))
    assert.deepEqual(parseProgress("not json"), createEmptyProgress())
    assert.deepEqual(parseProgress(JSON.stringify({ schemaVersion: 99 })), createEmptyProgress())
  })

  it("migrates the legacy namespace, location and completed required steps", () => {
    const legacy = JSON.stringify({
      completedStepIds: { [courseModule.slug]: requiredSteps.map((step) => step.id) },
      lastModuleSlug: courseModule.slug,
      lastStepId: endpoint.id,
      reflectionDrafts: { private: "Keep this" },
    })
    const storage = memoryStorage({ [LEGACY_PROGRESS_STORAGE_KEY]: legacy })
    const stored = readStoredProgress(storage)
    const migrated = inferCompletedTopics(stored.progress, topicModules)

    assert.equal(stored.migrated, true)
    assert.deepEqual(migrated.lastLocation, {
      moduleSlug: courseModule.slug,
      stepId: endpoint.id,
    })
    assert.deepEqual(migrated.completedTopicIds, [courseModule.slug])

    writeStoredProgress(storage, migrated, true)
    const current = storage.getItem(PROGRESS_STORAGE_KEY)
    assert.ok(current)
    assert.match(current, /"schemaVersion":1/)
    assert.equal(storage.getItem(LEGACY_PROGRESS_STORAGE_KEY), null)
  })

  it("prunes topic completion when only the end screen was visited", () => {
    const progress = inferCompletedTopics(
      {
        ...createEmptyProgress(),
        completedTopicIds: [courseModule.slug],
        lastLocation: {
          moduleSlug: courseModule.slug,
          stepId: endpoint.id,
        },
      },
      topicModules
    )

    assert.deepEqual(progress.completedTopicIds, [])
    assert.deepEqual(progress.lastLocation, {
      moduleSlug: courseModule.slug,
      stepId: endpoint.id,
    })
  })

  it("preserves saved progress when a legacy media launcher is consolidated", () => {
    const progress = parseProgress(
      JSON.stringify({
        ...createEmptyProgress(),
        completedStepIds: {
          "topic-1-overview": ["PG1742983687513"],
        },
        lastLocation: {
          moduleSlug: "topic-1-overview",
          stepId: "PG1742983687513",
        },
      })
    )

    assert.deepEqual(progress.completedStepIds["topic-1-overview"], [
      "PG1717669555498",
    ])
    assert.deepEqual(progress.lastLocation, {
      moduleSlug: "topic-1-overview",
      stepId: "PG1717669555498",
    })
  })

  it("preserves final self-reflection drafts when the step moves into topic 10", () => {
    const progress = parseProgress(
      JSON.stringify({
        ...createEmptyProgress(),
        reflectionDrafts: {
          "quiz-and-final-self-reflection:PG1696942961967:PG1696942961974":
            "The summary helped me consolidate the training.",
        },
      })
    )

    assert.equal(
      progress.reflectionDrafts[
        "topic-10-course-summary:PG1696942961967:PG1696942961974"
      ],
      "The summary helped me consolidate the training."
    )
  })

  it("resets course state without erasing private reflections", () => {
    const progress = setReflectionDraft(
      completeRequiredSteps(),
      "private",
      "Keep this"
    )
    const reset = resetCourseProgress(progress)

    assert.deepEqual(reset.completedTopicIds, [])
    assert.equal(reset.lastLocation, undefined)
    assert.deepEqual(reset.reflectionDrafts, { private: "Keep this" })
  })

  it("clears one reflection without changing other private drafts", () => {
    const progress = {
      ...createEmptyProgress(),
      reflectionDrafts: {
        first: "Keep learning.",
        second: "Ask for support.",
      },
    }

    assert.deepEqual(clearReflectionDraft(progress, "first").reflectionDrafts, {
      second: "Ask for support.",
    })
    assert.ok(Object.hasOwn(progress.reflectionDrafts, "first"))
  })

  it("clears all reflections without changing course state", () => {
    const progress = {
      ...completeRequiredSteps(),
      reflectionDrafts: { first: "Private response" },
    }
    const cleared = clearAllReflectionDrafts(progress)

    assert.deepEqual(cleared.reflectionDrafts, {})
    assert.deepEqual(cleared.completedTopicIds, [courseModule.slug])
    assert.deepEqual(cleared.lastLocation, progress.lastLocation)
  })

  it("surfaces storage exceptions to callers instead of corrupting state", () => {
    const failingStorage: ProgressStorage = {
      getItem: () => {
        throw new DOMException("Blocked", "SecurityError")
      },
      setItem: () => {
        throw new DOMException("Quota", "QuotaExceededError")
      },
      removeItem: () => {
        throw new DOMException("Blocked", "SecurityError")
      },
    }

    assert.throws(() => readStoredProgress(failingStorage), /Blocked/)
    assert.throws(() => writeStoredProgress(failingStorage, createEmptyProgress()), /Quota/)
  })
})
