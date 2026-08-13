import { describe, expect, it } from "vitest"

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
    expect(modulePercent(courseModule, progress)).toBe(0)
    expect(moduleStatus(courseModule, progress)).toBe("not-started")
  })

  it("marks steps without completing a topic before its endpoint", () => {
    const once = completeStep(createEmptyProgress(), courseModule, firstStep.id)
    const twice = completeStep(once, courseModule, firstStep.id)

    expect(twice.completedStepIds[courseModule.slug]).toEqual([firstStep.id])
    expect(modulePercent(courseModule, twice)).toBeGreaterThan(0)
    expect(modulePercent(courseModule, twice)).toBeLessThan(100)
    expect(moduleStatus(courseModule, twice)).toBe("in-progress")
  })

  it("marks completed steps incomplete again", () => {
    const completed = completeStep(createEmptyProgress(), courseModule, firstStep.id)
    const incomplete = uncompleteStep(completed, courseModule, firstStep.id)

    expect(incomplete.completedStepIds[courseModule.slug]).toBeUndefined()
    expect(modulePercent(courseModule, incomplete)).toBe(0)
    expect(moduleStatus(courseModule, incomplete)).toBe("in-progress")
    expect(incomplete.lastLocation).toEqual({
      moduleSlug: courseModule.slug,
      stepId: firstStep.id,
    })
  })

  it("removes topic completion when its endpoint is marked incomplete", () => {
    const completed = completeStep(createEmptyProgress(), courseModule, endpoint.id)
    const incomplete = uncompleteStep(completed, courseModule, endpoint.id)

    expect(incomplete.completedStepIds[courseModule.slug]).toBeUndefined()
    expect(incomplete.completedTopicIds).toEqual([])
    expect(modulePercent(courseModule, incomplete)).toBe(0)
    expect(moduleStatus(courseModule, incomplete)).toBe("in-progress")
  })

  it("completes a topic when its end screen is reached", () => {
    const progress = setLastStep(createEmptyProgress(), courseModule, endpoint.id)

    expect(progress.completedTopicIds).toEqual([courseModule.slug])
    expect(modulePercent(courseModule, progress)).toBe(100)
    expect(moduleStatus(courseModule, progress)).toBe("complete")
  })

  it("reports overall completion across exactly nine topics", () => {
    const progress = setLastStep(createEmptyProgress(), courseModule, endpoint.id)
    const summary = progressSummary(topicModules, progress)

    expect(summary.total).toBe(9)
    expect(summary.complete).toBe(1)
    expect(summary.percentage).toBe(11)
  })

  it("round-trips the versioned record and safely resets unsupported data", () => {
    const progress = setReflectionDraft(
      completeStep(createEmptyProgress(), courseModule, firstStep.id),
      "topic-1-overview:intro:reflection",
      "I need to ask for support early."
    )

    expect(parseProgress(serializeProgress(progress))).toEqual(progress)
    expect(parseProgress("not json")).toEqual(createEmptyProgress())
    expect(parseProgress(JSON.stringify({ schemaVersion: 99 }))).toEqual(
      createEmptyProgress()
    )
  })

  it("migrates the legacy namespace, location and completed endpoint", () => {
    const legacy = JSON.stringify({
      completedStepIds: { [courseModule.slug]: [endpoint.id] },
      lastModuleSlug: courseModule.slug,
      lastStepId: endpoint.id,
      reflectionDrafts: { private: "Keep this" },
    })
    const storage = memoryStorage({ [LEGACY_PROGRESS_STORAGE_KEY]: legacy })
    const stored = readStoredProgress(storage)
    const migrated = inferCompletedTopics(stored.progress, topicModules)

    expect(stored.migrated).toBe(true)
    expect(migrated.lastLocation).toEqual({
      moduleSlug: courseModule.slug,
      stepId: endpoint.id,
    })
    expect(migrated.completedTopicIds).toEqual([courseModule.slug])

    writeStoredProgress(storage, migrated, true)
    expect(storage.getItem(PROGRESS_STORAGE_KEY)).toContain('"schemaVersion":1')
    expect(storage.getItem(LEGACY_PROGRESS_STORAGE_KEY)).toBeNull()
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

    expect(progress.completedStepIds["topic-1-overview"]).toEqual([
      "PG1717669555498",
    ])
    expect(progress.lastLocation).toEqual({
      moduleSlug: "topic-1-overview",
      stepId: "PG1717669555498",
    })
  })

  it("resets course state without erasing private reflections", () => {
    const progress = setReflectionDraft(
      setLastStep(createEmptyProgress(), courseModule, endpoint.id),
      "private",
      "Keep this"
    )
    const reset = resetCourseProgress(progress)

    expect(reset.completedTopicIds).toEqual([])
    expect(reset.lastLocation).toBeUndefined()
    expect(reset.reflectionDrafts).toEqual({ private: "Keep this" })
  })

  it("clears one reflection without changing other private drafts", () => {
    const progress = {
      ...createEmptyProgress(),
      reflectionDrafts: {
        first: "Keep learning.",
        second: "Ask for support.",
      },
    }

    expect(clearReflectionDraft(progress, "first").reflectionDrafts).toEqual({
      second: "Ask for support.",
    })
    expect(progress.reflectionDrafts).toHaveProperty("first")
  })

  it("clears all reflections without changing course state", () => {
    const progress = {
      ...setLastStep(createEmptyProgress(), courseModule, endpoint.id),
      reflectionDrafts: { first: "Private response" },
    }
    const cleared = clearAllReflectionDrafts(progress)

    expect(cleared.reflectionDrafts).toEqual({})
    expect(cleared.completedTopicIds).toEqual([courseModule.slug])
    expect(cleared.lastLocation).toEqual(progress.lastLocation)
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

    expect(() => readStoredProgress(failingStorage)).toThrow("Blocked")
    expect(() => writeStoredProgress(failingStorage, createEmptyProgress())).toThrow(
      "Quota"
    )
  })
})
