import { describe, expect, it } from "vitest"

import {
  finalQuizMatches,
  finalQuizQuestions,
  formatQuizScore,
  isQuestionCorrect,
  matchingCorrectCount,
  quizScore,
  seededRandom,
  shuffled,
} from "@/lib/final-quiz"

describe("final quiz", () => {
  it("keeps all canonical learner-facing questions", () => {
    expect(finalQuizQuestions).toHaveLength(9)
    expect(finalQuizMatches).toHaveLength(3)
  })

  it("keeps feedback for every multiple-choice option", () => {
    const emptyFeedback = finalQuizQuestions.flatMap((question) =>
      question.options
        .filter((option) => option.feedback.trim().length === 0)
        .map((option) => `${question.id}:${option.id}`)
    )

    expect(emptyFeedback).toEqual([])
  })

  it("checks single and multiple answers as complete sets", () => {
    const single = finalQuizQuestions[0]
    const multiple = finalQuizQuestions[7]
    const singleCorrect = single.options.filter((option) => option.correct).map((option) => option.id)
    const multipleCorrect = multiple.options
      .filter((option) => option.correct)
      .map((option) => option.id)

    expect(isQuestionCorrect(single, singleCorrect)).toBe(true)
    expect(isQuestionCorrect(single, [])).toBe(false)
    expect(isQuestionCorrect(multiple, multipleCorrect)).toBe(true)
    expect(isQuestionCorrect(multiple, multipleCorrect.slice(0, 1))).toBe(false)
  })

  it("scores the matching question in thirds", () => {
    const selections = Object.fromEntries(
      finalQuizMatches.map((match, index) => [match.id, index < 2 ? match.id : "wrong"])
    )
    expect(matchingCorrectCount(finalQuizMatches, selections)).toBe(2)
    expect(
      quizScore(
        finalQuizQuestions,
        {},
        new Set(),
        finalQuizMatches,
        selections
      )
    ).toBeCloseTo(2 / 3)
    expect(formatQuizScore(2 / 3)).toBe("0.67")
  })

  it("randomises without mutating or losing answer associations", () => {
    const original = finalQuizQuestions[0].options
    const reordered = shuffled(original, () => 0)

    expect(reordered.map((option) => option.id)).not.toEqual(
      original.map((option) => option.id)
    )
    expect(new Set(reordered)).toEqual(new Set(original))
    expect(original[0]).toBe(finalQuizQuestions[0].options[0])
  })

  it("can reproduce an answer order for hydration", () => {
    expect(shuffled([1, 2, 3, 4], seededRandom("quiz"))).toEqual(
      shuffled([1, 2, 3, 4], seededRandom("quiz"))
    )
  })
})
