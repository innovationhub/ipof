import type { CourseModule } from "@/content/course"

export const PROGRESS_SCHEMA_VERSION = 1
export const TOOLKIT_VERSION = "0.1.0"
export const PROGRESS_STORAGE_KEY = "ipof:moderator-toolkit:v1"
export const LEGACY_PROGRESS_STORAGE_KEY = "moderator-toolkit:v1:progress"

const CONSOLIDATED_STEP_IDS: Record<string, string> = {
  PG1742983687513: "PG1717669555498",
  PG1742984226848: "PG1717576528182",
  PG1742984692829: "PG1717587036559",
  PG1742984822248: "PG1717664139170",
  PG1755094470121: "PG1709112511105",
  PG1742990073642: "PG1728310188944",
  PG1742990280761: "PG1728311557868",
  PG1742990425579: "PG1728291485527",
  PG1742990582872: "PG1717668401586",
}

const CONSOLIDATED_REFLECTION_KEYS: Record<string, string> = {
  "quiz-and-final-self-reflection:PG1696942961967:PG1696942961974":
    "topic-10-course-summary:PG1696942961967:PG1696942961974",
  "quiz-and-final-self-reflection:PG1696942961967:PG1696943263517":
    "topic-10-course-summary:PG1696942961967:PG1696943263517",
}

export type ModuleProgressStatus = "not-started" | "in-progress" | "complete"

export type QuizAttempt = {
  score: number
  total: number
  completedAt: string
}

export type QuizInProgress = {
  startedAt: string
  seed: string
  answers: Record<string, string[]>
  submittedQuestionIds: string[]
  matchSelections: Record<string, string>
  matchingAttempts: number
  matchingFinished: boolean
  lastMatchingCorrect: number
  savedAttemptAt?: string
}

export type ProgressState = {
  schemaVersion: typeof PROGRESS_SCHEMA_VERSION
  toolkitVersion: string
  completedStepIds: Record<string, string[]>
  completedTopicIds: string[]
  lastLocation?: {
    moduleSlug: string
    stepId: string
  }
  reflectionDrafts: Record<string, string>
  quizAttempt?: QuizAttempt
  quizInProgress?: QuizInProgress
  ui?: UiPreferences
}

export type StoredProgressResult = {
  progress: ProgressState
  migrated: boolean
  notice?: string
}

export type ProgressStorage = Pick<Storage, "getItem" | "setItem" | "removeItem">

export type UiPreferences = { 
  stepNavCollapsed?: boolean 
  sidebarCollapsed?: boolean 
}

export function createEmptyProgress(): ProgressState {
  return {
    schemaVersion: PROGRESS_SCHEMA_VERSION,
    toolkitVersion: TOOLKIT_VERSION,
    completedStepIds: {},
    completedTopicIds: [],
    reflectionDrafts: {},
  }
}

export const emptyProgress = createEmptyProgress()

export function setUiPreference(
  progress: ProgressState,
  patch: Partial<UiPreferences>
): ProgressState {
  return { ...progress, ui: { ...progress.ui, ...patch } }
}

function stringRecord(value: unknown): Record<string, string> {
  if (!value || typeof value !== "object" || Array.isArray(value)) return {}
  const result: Record<string, string> = {}
  for (const [key, item] of Object.entries(value)) {
    if (typeof item !== "string") continue
    const mappedKey = CONSOLIDATED_REFLECTION_KEYS[key] ?? key
    if (mappedKey in result && mappedKey !== key) continue
    result[mappedKey] = item
  }
  return result
}

function stringArrayRecord(value: unknown): Record<string, string[]> {
  if (!value || typeof value !== "object" || Array.isArray(value)) return {}
  return Object.fromEntries(
    Object.entries(value)
      .filter(([, item]) => Array.isArray(item))
      .map(([key, item]) => [
        key,
        Array.from(
          new Set(
            (item as unknown[])
              .filter((entry): entry is string => typeof entry === "string")
              .map((stepId) => CONSOLIDATED_STEP_IDS[stepId] ?? stepId)
          )
        ),
      ])
  )
}

function stringList(value: unknown): string[] {
  if (!Array.isArray(value)) return []
  return Array.from(new Set(value.filter((entry): entry is string => typeof entry === "string")))
}

function answerRecord(value: unknown): Record<string, string[]> {
  if (!value || typeof value !== "object" || Array.isArray(value)) return {}
  return Object.fromEntries(
    Object.entries(value)
      .filter(([, item]) => Array.isArray(item))
      .map(([key, item]) => [key, stringList(item)])
  )
}

function quizInProgress(value: unknown): QuizInProgress | undefined {
  if (!value || typeof value !== "object" || Array.isArray(value)) return undefined
  const candidate = value as Partial<QuizInProgress>
  if (
    typeof candidate.startedAt !== "string" ||
    typeof candidate.seed !== "string" ||
    typeof candidate.matchingAttempts !== "number" ||
    !Number.isFinite(candidate.matchingAttempts) ||
    typeof candidate.matchingFinished !== "boolean" ||
    typeof candidate.lastMatchingCorrect !== "number" ||
    !Number.isFinite(candidate.lastMatchingCorrect)
  ) {
    return undefined
  }

  return {
    startedAt: candidate.startedAt,
    seed: candidate.seed,
    answers: answerRecord(candidate.answers),
    submittedQuestionIds: stringList(candidate.submittedQuestionIds),
    matchSelections: stringRecord(candidate.matchSelections),
    matchingAttempts: candidate.matchingAttempts,
    matchingFinished: candidate.matchingFinished,
    lastMatchingCorrect: candidate.lastMatchingCorrect,
    savedAttemptAt: typeof candidate.savedAttemptAt === "string" ? candidate.savedAttemptAt : undefined,
  }
}

function uiPreferences(value: unknown): UiPreferences | undefined {
  if (!value || typeof value !== "object" || Array.isArray(value)) return undefined
  const candidate = value as Partial<UiPreferences>
  const result: UiPreferences = {}
  if (typeof candidate.stepNavCollapsed === "boolean") {
    result.stepNavCollapsed = candidate.stepNavCollapsed
  }
  if (typeof candidate.sidebarCollapsed === "boolean") {
    result.sidebarCollapsed = candidate.sidebarCollapsed
  }
  return Object.keys(result).length > 0 ? result : undefined
}

function quizAttempt(value: unknown): QuizAttempt | undefined {
  if (!value || typeof value !== "object" || Array.isArray(value)) return undefined
  const candidate = value as Partial<QuizAttempt>
  if (
    typeof candidate.score !== "number" ||
    !Number.isFinite(candidate.score) ||
    typeof candidate.total !== "number" ||
    !Number.isFinite(candidate.total) ||
    typeof candidate.completedAt !== "string"
  ) {
    return undefined
  }
  return {
    score: candidate.score,
    total: candidate.total,
    completedAt: candidate.completedAt,
  }
}

function decodedProgress(value: string | null): StoredProgressResult {
  if (!value) return { progress: createEmptyProgress(), migrated: false }

  let parsed: unknown
  try {
    parsed = JSON.parse(value)
  } catch {
    return {
      progress: createEmptyProgress(),
      migrated: false,
      notice: "Saved progress could not be read and was safely reset.",
    }
  }

  if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
    return {
      progress: createEmptyProgress(),
      migrated: false,
      notice: "Saved progress could not be read and was safely reset.",
    }
  }

  const candidate = parsed as Record<string, unknown>
  const completedStepIds = stringArrayRecord(candidate.completedStepIds)
  const legacy = candidate.schemaVersion === undefined
  const lastLocation =
    candidate.lastLocation &&
    typeof candidate.lastLocation === "object" &&
    typeof (candidate.lastLocation as Record<string, unknown>).moduleSlug === "string" &&
    typeof (candidate.lastLocation as Record<string, unknown>).stepId === "string"
      ? {
          moduleSlug: (candidate.lastLocation as Record<string, string>).moduleSlug,
          stepId:
            CONSOLIDATED_STEP_IDS[
              (candidate.lastLocation as Record<string, string>).stepId
            ] ?? (candidate.lastLocation as Record<string, string>).stepId,
        }
      : typeof candidate.lastModuleSlug === "string" && typeof candidate.lastStepId === "string"
        ? {
            moduleSlug: candidate.lastModuleSlug,
            stepId: CONSOLIDATED_STEP_IDS[candidate.lastStepId] ?? candidate.lastStepId,
          }
        : undefined

  if (!legacy && candidate.schemaVersion !== PROGRESS_SCHEMA_VERSION) {
    return {
      progress: createEmptyProgress(),
      migrated: false,
      notice: "Saved progress used an unsupported version and was safely reset.",
    }
  }

  return {
    progress: {
      schemaVersion: PROGRESS_SCHEMA_VERSION,
      toolkitVersion:
        typeof candidate.toolkitVersion === "string" ? candidate.toolkitVersion : TOOLKIT_VERSION,
      completedStepIds,
      completedTopicIds: Array.isArray(candidate.completedTopicIds)
        ? Array.from(
            new Set(
              candidate.completedTopicIds.filter(
                (entry): entry is string => typeof entry === "string"
              )
            )
          )
        : [],
      lastLocation,
      reflectionDrafts: stringRecord(candidate.reflectionDrafts),
      quizAttempt: quizAttempt(candidate.quizAttempt),
      quizInProgress: quizInProgress(candidate.quizInProgress),
      ui: uiPreferences(candidate.ui),
    },
    migrated: legacy,
    notice: legacy ? "Saved progress was updated to the current storage format." : undefined,
  }
}

export function parseProgress(value: string | null): ProgressState {
  return decodedProgress(value).progress
}

export function readStoredProgress(storage: ProgressStorage): StoredProgressResult {
  const current = storage.getItem(PROGRESS_STORAGE_KEY)
  if (current !== null) return decodedProgress(current)

  const legacy = storage.getItem(LEGACY_PROGRESS_STORAGE_KEY)
  if (legacy === null) return { progress: createEmptyProgress(), migrated: false }

  const result = decodedProgress(legacy)
  return {
    ...result,
    migrated: true,
    notice:
      result.notice === "Saved progress could not be read and was safely reset."
        ? result.notice
        : "Saved progress was updated to the current storage format.",
  }
}

export function beginQuizAttempt(
  progress: ProgressState,
  seed: string,
  startedAt: string,
): ProgressState {
  const rest = { ...progress }
  delete rest.quizAttempt
  return {
    ...rest,
    quizInProgress: {
      startedAt,
      seed,
      answers: {},
      submittedQuestionIds: [],
      matchSelections: {},
      matchingAttempts: 0,
      matchingFinished: false,
      lastMatchingCorrect: 0,
    },
  }
}

export function saveQuizInProgress(
  progress: ProgressState,
  patch: Partial<QuizInProgress>
): ProgressState {
  if (!progress.quizInProgress) return progress
  return { ...progress, quizInProgress: { ...progress.quizInProgress, ...patch } }
}

export function hasOpenQuizAttempt(progress: ProgressState) {
  return progress.quizInProgress !== undefined && progress.quizInProgress.savedAttemptAt === undefined
}

export function writeStoredProgress(
  storage: ProgressStorage,
  progress: ProgressState,
  removeLegacy = false
) {
  storage.setItem(PROGRESS_STORAGE_KEY, serializeProgress(progress))
  if (removeLegacy) storage.removeItem(LEGACY_PROGRESS_STORAGE_KEY)
}

export function inferCompletedTopics(
  progress: ProgressState,
  modules: readonly CourseModule[]
): ProgressState {
  const moduleSlugs = new Set(modules.map((module) => module.slug))
  const inferred = modules
    .filter((module) =>
      allRequiredStepsComplete(module, completedStepSet(progress, module.slug))
    )
    .map((module) => module.slug)
  const retained = progress.completedTopicIds.filter((moduleSlug) => !moduleSlugs.has(moduleSlug))
  const completedTopicIds = Array.from(new Set([...retained, ...inferred]))
  if (
    completedTopicIds.length === progress.completedTopicIds.length &&
    completedTopicIds.every((moduleSlug, index) => moduleSlug === progress.completedTopicIds[index])
  ) {
    return progress
  }
  return {
    ...progress,
    completedTopicIds,
  }
}

export function requiredStepIds(module: CourseModule) {
  return module.steps.map((step) => step.id)
}

export function completedStepSet(progress: ProgressState, moduleSlug: string) {
  return new Set(progress.completedStepIds[moduleSlug] ?? [])
}

function allRequiredStepsComplete(module: CourseModule, completed: Set<string>) {
  const required = requiredStepIds(module)
  return required.length > 0 && required.every((id) => completed.has(id))
}

export function modulePercent(module: CourseModule, progress: ProgressState) {
  if (progress.completedTopicIds.includes(module.slug)) return 100

  const required = requiredStepIds(module)
  if (required.length === 0) return 0
  const completed = completedStepSet(progress, module.slug)
  const count = required.filter((id) => completed.has(id)).length
  return Math.min(99, Math.round((count / required.length) * 100))
}

export function moduleStatus(module: CourseModule, progress: ProgressState): ModuleProgressStatus {
  if (progress.completedTopicIds.includes(module.slug)) return "complete"
  if (
    (progress.completedStepIds[module.slug]?.length ?? 0) > 0 ||
    progress.lastLocation?.moduleSlug === module.slug
  ) {
    return "in-progress"
  }
  return "not-started"
}

export function completeStep(
  progress: ProgressState,
  module: CourseModule,
  stepId: string
): ProgressState {
  const current = new Set(progress.completedStepIds[module.slug] ?? [])
  current.add(stepId)

  return {
    ...progress,
    completedStepIds: {
      ...progress.completedStepIds,
      [module.slug]: Array.from(current),
    },
    completedTopicIds: updateTopicCompletion(progress.completedTopicIds, module, current),
    lastLocation: { moduleSlug: module.slug, stepId },
  }
}

function updateTopicCompletion(
  completedTopicIds: string[],
  module: CourseModule,
  completed: Set<string>
) {
  if (allRequiredStepsComplete(module, completed)) {
    return Array.from(new Set([...completedTopicIds, module.slug]))
  }
  return completedTopicIds.filter((moduleSlug) => moduleSlug !== module.slug)
}

export function uncompleteStep(
  progress: ProgressState,
  module: CourseModule,
  stepId: string
): ProgressState {
  const current = new Set(progress.completedStepIds[module.slug] ?? [])
  current.delete(stepId)

  const completedStepIds = { ...progress.completedStepIds }
  if (current.size > 0) {
    completedStepIds[module.slug] = Array.from(current)
  } else {
    delete completedStepIds[module.slug]
  }

  return {
    ...progress,
    completedStepIds,
    completedTopicIds: updateTopicCompletion(progress.completedTopicIds, module, current),
    lastLocation: { moduleSlug: module.slug, stepId },
  }
}

export function setLastStep(
  progress: ProgressState,
  module: CourseModule,
  stepId: string
): ProgressState {
  return {
    ...progress,
    lastLocation: { moduleSlug: module.slug, stepId },
  }
}

export function setReflectionDraft(
  progress: ProgressState,
  key: string,
  value: string
): ProgressState {
  return {
    ...progress,
    reflectionDrafts: {
      ...progress.reflectionDrafts,
      [key]: value,
    },
  }
}

export function clearReflectionDraft(progress: ProgressState, key: string): ProgressState {
  const reflectionDrafts = { ...progress.reflectionDrafts }
  delete reflectionDrafts[key]
  return {
    ...progress,
    reflectionDrafts,
  }
}

export function clearAllReflectionDrafts(progress: ProgressState): ProgressState {
  return {
    ...progress,
    reflectionDrafts: {},
  }
}

export function setQuizAttempt(progress: ProgressState, attempt: QuizAttempt): ProgressState {
  return {
    ...progress,
    quizAttempt: attempt,
    quizInProgress: undefined,
  }
}

export function resetCourseProgress(progress: ProgressState): ProgressState {
  return {
    ...createEmptyProgress(),
    reflectionDrafts: progress.reflectionDrafts,
  }
}

export function serializeProgress(progress: ProgressState) {
  return JSON.stringify({
    ...progress,
    schemaVersion: PROGRESS_SCHEMA_VERSION,
    toolkitVersion: TOOLKIT_VERSION,
  })
}

export function progressSummary(modules: CourseModule[], progress: ProgressState) {
  const complete = modules.filter((module) =>
    progress.completedTopicIds.includes(module.slug)
  ).length
  const started = modules.filter((module) => moduleStatus(module, progress) !== "not-started").length
  const percentage = modules.length ? Math.round((complete / modules.length) * 100) : 0

  return {
    complete,
    started,
    total: modules.length,
    average: percentage,
    percentage,
  }
}
