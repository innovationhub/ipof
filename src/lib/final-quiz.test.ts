import assert from "node:assert/strict"
import { describe, it } from "node:test"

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
    assert.equal(finalQuizQuestions.length, 9)
    assert.equal(finalQuizMatches.length, 3)
  })

  it("keeps feedback for every multiple-choice option", () => {
    const emptyFeedback = finalQuizQuestions.flatMap((question) =>
      question.options
        .filter((option) => option.feedback.trim().length === 0)
        .map((option) => `${question.id}:${option.id}`)
    )

    assert.deepEqual(emptyFeedback, [])
  })

  it("checks single and multiple answers as complete sets", () => {
    const single = finalQuizQuestions[0]
    const multiple = finalQuizQuestions[7]
    const singleCorrect = single.options.filter((option) => option.correct).map((option) => option.id)
    const multipleCorrect = multiple.options
      .filter((option) => option.correct)
      .map((option) => option.id)

    assert.equal(isQuestionCorrect(single, singleCorrect), true)
    assert.equal(isQuestionCorrect(single, []), false)
    assert.equal(isQuestionCorrect(multiple, multipleCorrect), true)
    assert.equal(isQuestionCorrect(multiple, multipleCorrect.slice(0, 1)), false)
  })

  it("scores the matching question in thirds", () => {
    const selections = Object.fromEntries(
      finalQuizMatches.map((match, index) => [match.id, index < 2 ? match.id : "wrong"])
    )
    assert.equal(matchingCorrectCount(finalQuizMatches, selections), 2)
    assert.ok(
      Math.abs(quizScore(
        finalQuizQuestions,
        {},
        new Set(),
        finalQuizMatches,
        selections
      ) - (2 / 3)) < 0.005
    )
    assert.equal(formatQuizScore(2 / 3), "0.67")
  })

  it("randomises without mutating or losing answer associations", () => {
    const original = finalQuizQuestions[0].options
    const reordered = shuffled(original, () => 0)

    assert.notDeepEqual(reordered.map((option) => option.id), original.map((option) => option.id))
    assert.deepEqual(new Set(reordered), new Set(original))
    assert.equal(original[0], finalQuizQuestions[0].options[0])
  })

  it("can reproduce an answer order for hydration", () => {
    assert.deepEqual(shuffled([1, 2, 3, 4], seededRandom("quiz")), shuffled([1, 2, 3, 4], seededRandom("quiz")))
  })
})
