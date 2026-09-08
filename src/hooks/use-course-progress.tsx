"use client"

import * as React from "react"

import { useAnalytics } from "@/components/analytics-provider"
import { getModule, topicModules } from "@/content/course"
import { quizScoreBand } from "@/lib/analytics"
import {
  PROGRESS_STORAGE_KEY,
  beginQuizAttempt,
  clearAllReflectionDrafts,
  clearReflectionDraft,
  completeStep,
  createEmptyProgress,
  inferCompletedTopics,
  parseProgress,
  readStoredProgress,
  resetCourseProgress,
  saveQuizInProgress,
  setLastStep,
  setQuizAttempt,
  setReflectionDraft,
  uncompleteStep,
  writeStoredProgress,
  type ProgressState,
  type QuizAttempt,
  type QuizInProgress,
  setUiPreference as setUiPreferenceInProgress,
  type UiPreferences, 
} from "@/lib/progress"

type StorageStatus = "available" | "unavailable"

type CourseProgressContextValue = {
  progress: ProgressState
  isLoaded: boolean
  storageStatus: StorageStatus
  storageMessage?: string
  markStepComplete: (moduleSlug: string, stepId: string) => void
  markStepIncomplete: (moduleSlug: string, stepId: string) => void
  markLastStep: (moduleSlug: string, stepId: string) => void
  saveReflection: (key: string, value: string) => void
  clearReflection: (key: string) => void
  clearAllReflections: () => void
  saveQuizAttempt: (attempt: QuizAttempt) => void
  beginQuizRetake: (seed: string) => void
  saveQuizState: (patch: Partial<QuizInProgress>) => void
  setUiPreference: (patch: Partial<UiPreferences>) => void
  resetProgress: () => void
}

const CourseProgressContext = React.createContext<CourseProgressContextValue | null>(null)

export function CourseProgressProvider({ children }: { children: React.ReactNode }) {
  const { track } = useAnalytics()
  const [progress, setProgress] = React.useState<ProgressState>(createEmptyProgress)
  const [isLoaded, setIsLoaded] = React.useState(false)
  const [storageNotice, setStorageNotice] = React.useState<string>()
  const [storageError, setStorageError] = React.useState<string>()
  const removeLegacyRef = React.useRef(false)
  const isLoadedRef = React.useRef(false)
  const pendingMutationsRef = React.useRef<Array<(progress: ProgressState) => ProgressState>>([])
  const previousAnalyticsProgressRef = React.useRef<ProgressState | undefined>(undefined)

  React.useEffect(() => {
    let cancelled = false

    queueMicrotask(() => {
      if (cancelled) return
      try {
        const stored = readStoredProgress(window.localStorage)
        let loadedProgress = inferCompletedTopics(stored.progress, topicModules)
        for (const mutation of pendingMutationsRef.current) {
          loadedProgress = mutation(loadedProgress)
        }
        pendingMutationsRef.current = []
        isLoadedRef.current = true
        setProgress(loadedProgress)
        setStorageNotice(stored.notice)
        removeLegacyRef.current = stored.migrated
      } catch {
        let memoryProgress = createEmptyProgress()
        for (const mutation of pendingMutationsRef.current) {
          memoryProgress = mutation(memoryProgress)
        }
        pendingMutationsRef.current = []
        isLoadedRef.current = true
        setProgress(memoryProgress)
        setStorageError(
          "Progress cannot be saved in this browser right now. You can still use the full course."
        )
      } finally {
        setIsLoaded(true)
      }
    })

    return () => {
      cancelled = true
    }
  }, [])

  const updateProgress = React.useCallback(
    (mutation: (current: ProgressState) => ProgressState) => {
      if (!isLoadedRef.current) {
        pendingMutationsRef.current.push(mutation)
        return
      }
      setProgress(mutation)
    },
    []
  )

  React.useEffect(() => {
    if (!isLoaded) return
    let cancelled = false
    try {
      writeStoredProgress(window.localStorage, progress, removeLegacyRef.current)
      removeLegacyRef.current = false
      queueMicrotask(() => {
        if (!cancelled) setStorageError(undefined)
      })
    } catch {
      queueMicrotask(() => {
        if (cancelled) return
        setStorageError(
          "Progress cannot be saved in this browser right now. You can still use the full course."
        )
      })
    }
    return () => {
      cancelled = true
    }
  }, [isLoaded, progress])

  React.useEffect(() => {
    function syncProgress(event: StorageEvent) {
      if (event.storageArea !== window.localStorage || event.key !== PROGRESS_STORAGE_KEY) return
      setProgress(inferCompletedTopics(parseProgress(event.newValue), topicModules))
    }
    window.addEventListener("storage", syncProgress)
    return () => window.removeEventListener("storage", syncProgress)
  }, [])

  React.useEffect(() => {
    if (!isLoaded) return
    const previous = previousAnalyticsProgressRef.current
    previousAnalyticsProgressRef.current = progress
    if (!previous) return

    for (const moduleSlug of progress.completedTopicIds) {
      if (!previous.completedTopicIds.includes(moduleSlug)) {
        track(
          "module_complete",
          {
            moduleId: moduleSlug,
            completionCount: progress.completedTopicIds.length,
          },
          `module-complete:${moduleSlug}`
        )
      }
    }

    if (
      progress.quizAttempt &&
      progress.quizAttempt.completedAt !== previous.quizAttempt?.completedAt
    ) {
      track(
        "quiz_complete",
        {
          scoreBand: quizScoreBand(progress.quizAttempt.score),
          completionCount: progress.completedTopicIds.length,
        },
        `quiz-complete:${progress.quizAttempt.completedAt}`
      )
    }
  }, [isLoaded, progress, track])

  const markStepComplete = React.useCallback((moduleSlug: string, stepId: string) => {
    const courseModule = getModule(moduleSlug)
    if (!courseModule) return
    updateProgress((current) => completeStep(current, courseModule, stepId))
  }, [updateProgress])

  const markStepIncomplete = React.useCallback((moduleSlug: string, stepId: string) => {
    const courseModule = getModule(moduleSlug)
    if (!courseModule) return
    updateProgress((current) => uncompleteStep(current, courseModule, stepId))
  }, [updateProgress])

  const markLastStep = React.useCallback((moduleSlug: string, stepId: string) => {
    const courseModule = getModule(moduleSlug)
    if (!courseModule) return
    updateProgress((current) => setLastStep(current, courseModule, stepId))
  }, [updateProgress])

  const saveReflection = React.useCallback((key: string, value: string) => {
    updateProgress((current) => setReflectionDraft(current, key, value))
  }, [updateProgress])

  const clearReflection = React.useCallback((key: string) => {
    updateProgress((current) => clearReflectionDraft(current, key))
  }, [updateProgress])

  const clearAllReflections = React.useCallback(() => {
    updateProgress(clearAllReflectionDrafts)
  }, [updateProgress])

  const saveQuizAttempt = React.useCallback((attempt: QuizAttempt) => {
    updateProgress((current) => setQuizAttempt(current, attempt))
  }, [updateProgress])

  const beginQuizRetake = React.useCallback((seed: string) => {
    updateProgress((current) => beginQuizAttempt(current, seed, new Date().toISOString()))
  }, [updateProgress])

  const saveQuizState = React.useCallback((patch: Partial<QuizInProgress>) => {
    updateProgress((current) => saveQuizInProgress(current, patch))
  }, [updateProgress])

  const setUiPreference = React.useCallback((patch: Partial<UiPreferences>) => {
    updateProgress((current) => setUiPreferenceInProgress(current, patch))
  }, [updateProgress])

  const resetProgress = React.useCallback(() => {
    const completedState = [...progress.completedTopicIds].sort().join(":") || "empty"
    track(
      "progress_reset",
      { completionCount: progress.completedTopicIds.length },
      `progress-reset:${completedState}`
    )
    updateProgress((current) => resetCourseProgress(current))
  }, [progress.completedTopicIds, track, updateProgress])


  const value = React.useMemo<CourseProgressContextValue>(
    () => ({
      progress,
      isLoaded,
      storageStatus: storageError ? "unavailable" : "available",
      storageMessage: storageError ?? storageNotice,
      markStepComplete,
      markStepIncomplete,
      markLastStep,
      saveReflection,
      clearReflection,
      clearAllReflections,
      saveQuizAttempt,
      resetProgress,
      beginQuizRetake,
      saveQuizState,
      setUiPreference,
    }),
    [
      progress,
      isLoaded,
      storageError,
      storageNotice,
      markStepComplete,
      markStepIncomplete,
      markLastStep,
      saveReflection,
      clearReflection,
      clearAllReflections,
      saveQuizAttempt,
      resetProgress,
      beginQuizRetake,
      saveQuizState,
      setUiPreference,
    ]
  )

  return (
    <CourseProgressContext.Provider value={value}>
      {children}
    </CourseProgressContext.Provider>
  )
}

export function useCourseProgress() {
  const context = React.useContext(CourseProgressContext)
  if (!context) {
    throw new Error("useCourseProgress must be used within CourseProgressProvider")
  }
  return context
}
