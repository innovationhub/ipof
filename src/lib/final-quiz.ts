import { getModule, type CourseStep } from "@/content/course"

export type QuizQuestion = NonNullable<CourseStep["questions"]>[number]
export type QuizMatch = NonNullable<CourseStep["matches"]>[number]

const quizModule = getModule("quiz-and-final-self-reflection")

export const finalQuizQuestions = (quizModule?.steps ?? [])
  .filter((step) => step.type === "mcq")
  .flatMap((step) => step.questions ?? [])

const matchingStep = quizModule?.steps.find((step) => step.type === "textMatch")

export const finalQuizMatches = matchingStep?.matches ?? []
export const finalQuizMatchingMaxAttempts = matchingStep?.maxAttempts ?? 3

if (finalQuizQuestions.length !== 9 || finalQuizMatches.length !== 3) {
  throw new Error("The final quiz must contain nine multiple-choice questions and three matches")
}

export function shuffled<T>(values: readonly T[], random = Math.random): T[] {
  const result = [...values]
  for (let index = result.length - 1; index > 0; index -= 1) {
    const swapIndex = Math.floor(random() * (index + 1))
    ;[result[index], result[swapIndex]] = [result[swapIndex], result[index]]
  }
  return result
}

export function seededRandom(seed: string) {
  let state = Array.from(seed).reduce(
    (hash, character) => Math.imul(hash ^ character.charCodeAt(0), 16777619),
    2166136261
  )
  return () => {
    state += 0x6d2b79f5
    let value = state
    value = Math.imul(value ^ (value >>> 15), value | 1)
    value ^= value + Math.imul(value ^ (value >>> 7), value | 61)
    return ((value ^ (value >>> 14)) >>> 0) / 4294967296
  }
}

export function isQuestionCorrect(question: QuizQuestion, selectedIds: readonly string[]) {
  const expected = question.options.filter((option) => option.correct).map((option) => option.id)
  return (
    selectedIds.length === expected.length &&
    expected.every((optionId) => selectedIds.includes(optionId))
  )
}

export function matchingCorrectCount(
  matches: readonly QuizMatch[],
  selections: Readonly<Record<string, string>>
) {
  return matches.filter((match) => selections[match.id] === match.id).length
}

export function quizScore(
  questions: readonly QuizQuestion[],
  answers: Readonly<Record<string, readonly string[]>>,
  submittedQuestionIds: ReadonlySet<string>,
  matches: readonly QuizMatch[],
  matchSelections: Readonly<Record<string, string>>
) {
  const multipleChoiceScore = questions.filter(
    (question) =>
      submittedQuestionIds.has(question.id) &&
      isQuestionCorrect(question, answers[question.id] ?? [])
  ).length

  return multipleChoiceScore + matchingCorrectCount(matches, matchSelections) / matches.length
}

export function formatQuizScore(score: number) {
  return Number.isInteger(score) ? String(score) : score.toFixed(2)
}
