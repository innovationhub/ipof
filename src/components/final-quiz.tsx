"use client"

import * as React from "react"
import {
  AlertTriangleIcon,
  AwardIcon,
  CheckCircle2Icon,
  RotateCcwIcon,
  XCircleIcon,
} from "lucide-react"

import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { Button } from "@/components/ui/button"
import { CompletionCertificate } from "@/components/completion-certificate"
import { CERTIFICATE_PASS_PERCENTAGE, isPassingQuizScore, formatCertificateDate } from "@/lib/certificate"
import {
  finalQuizMatches,
  finalQuizMatchingMaxAttempts,
  finalQuizQuestions,
  formatQuizScore,
  isQuestionCorrect,
  matchingCorrectCount,
  quizScore,
  seededRandom,
  shuffled,
} from "@/lib/final-quiz"
import { useCourseProgress } from "@/hooks/use-course-progress"
import { hasOpenQuizAttempt } from "@/lib/progress"
import { RetakeQuizDialog } from "./retake-quiz-dialog"

type Answers = Record<string, string[]>
type MatchSelections = Record<string, string>

function focusAfterUpdate(getElement: () => HTMLElement | null) {
  window.requestAnimationFrame(() => getElement()?.focus())
}

function focusQuizTopAfterUpdate() {
  window.requestAnimationFrame(() => {
    document.getElementById("final-quiz-title")?.focus({ preventScroll: true })
    window.scrollTo({
      top: 0,
      behavior: "auto",
    })
  })
}

export function FinalQuiz() {
  const { isLoaded } = useCourseProgress()
  if (!isLoaded) return <div className="min-h-[24rem]" aria-busy="true" />
  return <FinalQuizContent />
}

export function FinalQuizContent() {
  const { progress, beginQuizRetake, saveQuizState, saveQuizAttempt } = useCourseProgress()
  const saved = progress.quizInProgress
  const quizSeed = saved?.seed ?? ""
  const [answers, setAnswers] = React.useState<Answers>(() => saved?.answers ?? {})
  const [submitted, setSubmitted] = React.useState<Set<string>>(() => new Set(saved?.submittedQuestionIds ?? []))
  const [matchSelections, setMatchSelections] = React.useState<MatchSelections>(() => saved?.matchSelections ?? {})
  const [matchingAttempts, setMatchingAttempts] = React.useState(saved?.matchingAttempts ?? 0)
  const [matchingFinished, setMatchingFinished] = React.useState(saved?.matchingFinished ?? false)
  const [lastMatchingCorrect, setLastMatchingCorrect] = React.useState(saved?.lastMatchingCorrect ?? 0)
  
  const optionOrder = React.useMemo(
    () => Object.fromEntries(
      finalQuizQuestions.map((question) => [
        question.id,
        shuffled(question.options, seededRandom(`${quizSeed}:${question.id}`)),
      ])
    ),
    [quizSeed]
  )

  const matchAnswerOrder = React.useMemo(
    () => shuffled(finalQuizMatches, seededRandom(`${quizSeed}:matches`)),
    [quizSeed]
  )
  const [retakeDialogOpen, setRetakeDialogOpen] = React.useState(false)
  const [certificateLabels, setCertificateLabels] = React.useState<{
    scoreLabel: string
    completedDate: string
  }>()
  const [reviewingCompletedAnswers, setReviewingCompletedAnswers] = React.useState(false)
  const feedbackRefs = React.useRef<Record<string, HTMLDivElement | null>>({})
  const resultRef = React.useRef<HTMLDivElement>(null)
  const certificateRef = React.useRef<HTMLElement>(null)
  const matchingFeedbackRef = React.useRef<HTMLDivElement>(null)
  const [announcement, setAnnouncement] = React.useState("")

  // Several quiz buttons remove themselves when pressed, so the screen reader has nothing
  // to read. Announce what changed, clearing first so a repeated message is read again.
  function announce(message: string) {
    setAnnouncement("")
    window.requestAnimationFrame(() => setAnnouncement(message))
  }

  function focusFirstOption(inputName: string) {
    focusAfterUpdate(() =>
      document.querySelector<HTMLInputElement>(`input[name="${inputName}"]`)
    )
  }

  const allMultipleChoiceSubmitted = finalQuizQuestions.every((question) =>
    submitted.has(question.id)
  )
  const complete = allMultipleChoiceSubmitted && matchingFinished
  const checkedQuestionCount = submitted.size + (matchingAttempts > 0 ? 1 : 0)
  const totalQuestionCount = finalQuizQuestions.length + 1
  const score = quizScore(
    finalQuizQuestions,
    answers,
    submitted,
    finalQuizMatches,
    matchSelections
  )

  React.useEffect(() => {
    if (!complete || progress.quizAttempt?.completedAt) return
    const attempt = {
      score,
      total: 10,
      completedAt: new Date().toISOString(),
    }
    saveQuizAttempt(attempt)
    if (!isPassingQuizScore(attempt.score, attempt.total)) {
      focusAfterUpdate(() => resultRef.current)
    }
  }, [complete, progress.quizAttempt?.completedAt, saveQuizAttempt, score])

    React.useEffect(() => {
      saveQuizState({
        answers,
        submittedQuestionIds: Array.from(submitted),
        matchSelections,
        matchingAttempts,
        matchingFinished,
        lastMatchingCorrect,
      })
    }, [
      answers, submitted, matchSelections, matchingAttempts,
      matchingFinished, lastMatchingCorrect, saveQuizState,
    ])
  


  function updateAnswer(questionId: string, optionId: string, multiple: boolean) {
    setAnswers((current) => {
      if (!multiple) return { ...current, [questionId]: [optionId] }
      const selected = new Set(current[questionId] ?? [])
      if (selected.has(optionId)) selected.delete(optionId)
      else selected.add(optionId)
      return { ...current, [questionId]: Array.from(selected) }
    })
  }

  function submitQuestion(questionId: string) {
    setSubmitted((current) => new Set(current).add(questionId))
    focusAfterUpdate(() => feedbackRefs.current[questionId])
  }

  function retryQuestion(questionId: string, questionNumber: number) {
    focusFirstOption(questionId)
    announce(`Question ${questionNumber} cleared. Choose your answer again.`)
    setAnswers((current) => {
      const next = { ...current }
      delete next[questionId]
      return next
    })
    setSubmitted((current) => {
      const next = new Set(current)
      next.delete(questionId)
      return next
    })
  }

  function submitMatching() {
    const nextAttempt = matchingAttempts + 1
    const correct = matchingCorrectCount(finalQuizMatches, matchSelections)
    setMatchingAttempts(nextAttempt)
    setLastMatchingCorrect(correct)
    if (correct === finalQuizMatches.length || nextAttempt >= finalQuizMatchingMaxAttempts) {
      setMatchingFinished(true)
    }
    focusAfterUpdate(() => matchingFeedbackRef.current)
  }

  function situationLetter(situationId: string) {
    return String.fromCharCode(97 + finalQuizMatches.findIndex((match) => match.id === situationId))
  }

  function chooseMatch(situationId: string, answerId: string) {
    const displacedSituationId = Object.entries(matchSelections).find(
      ([otherSituationId, selectedAnswerId]) =>
        otherSituationId !== situationId && selectedAnswerId === answerId
    )?.[0]
    setMatchSelections((current) => ({
      ...Object.fromEntries(
        Object.entries(current).filter(
          ([otherSituationId, selectedAnswerId]) =>
            otherSituationId === situationId || selectedAnswerId !== answerId
        )
      ),
      [situationId]: answerId,
    }))
    if (displacedSituationId) {
      announce(
        `This response was removed from situation ${situationLetter(displacedSituationId)}. Choose a new response for it.`
      )
    }
  }

  function retryMatching() {
    focusFirstOption(`match-${finalQuizMatches[0].id}`)
    announce(`Question ${totalQuestionCount} cleared. Choose your matches again.`)
    setMatchSelections({})
    setMatchingAttempts(0)
    setLastMatchingCorrect(0)
    setMatchingFinished(false)
  }

  function restartQuiz() {
    setAnswers({})
    setSubmitted(new Set())
    setMatchSelections({})
    setMatchingAttempts(0)
    setLastMatchingCorrect(0)
    setMatchingFinished(false)
    beginQuizRetake(crypto.randomUUID())
    setReviewingCompletedAnswers(false)
    focusQuizTopAfterUpdate()
    announce("Quiz restarted. All answers have been cleared.")
  }

  const savedPassingAttempt =
    !hasOpenQuizAttempt(progress) &&
    progress.quizAttempt &&
    isPassingQuizScore(progress.quizAttempt.score, progress.quizAttempt.total)
      ? progress.quizAttempt
      : undefined
  const passingAttempt = !reviewingCompletedAnswers ? savedPassingAttempt : undefined
  
  const retakeDialog = (
    <RetakeQuizDialog
      open={retakeDialogOpen}
      onOpenChange={setRetakeDialogOpen}
      onConfirm={restartQuiz}
      scoreLabel={certificateLabels?.scoreLabel}
      completedDate={certificateLabels?.completedDate}
    />
  )

  React.useEffect(() => {
    if (!passingAttempt) return
    focusAfterUpdate(() => certificateRef.current)
  }, [passingAttempt])

  React.useEffect(() => {
    if (progress.quizInProgress || progress.quizAttempt || passingAttempt) return
    beginQuizRetake(crypto.randomUUID())
  }, [progress.quizInProgress, progress.quizAttempt, passingAttempt, beginQuizRetake])

  const liveRegion = (
    <div aria-live="polite" aria-atomic="true" className="sr-only">
      {announcement}
    </div>
  )

  if (passingAttempt) {
    return (
      <>
        {liveRegion}
        <CompletionCertificate
          ref={certificateRef}
          attempt={passingAttempt}
          onRetake={() => {
            setCertificateLabels({
              scoreLabel: `${formatQuizScore(passingAttempt.score)} out of ${passingAttempt.total}`,
              completedDate: formatCertificateDate(passingAttempt.completedAt),
            })
            setRetakeDialogOpen(true)
          }}
          onReviewAnswers={
            complete
              ? () => {
                  setReviewingCompletedAnswers(true)
                  focusQuizTopAfterUpdate()
                  announce("Showing your answers from your last attempt.")
                }
              : undefined
          }
        />
        {retakeDialog}
      </>
    )
  }

  return (
    <div className="quiz-layout-grid gap-6">
      {liveRegion}
      <section aria-label="Quiz questions">
        <div>
          {finalQuizQuestions.map((question, index) => {
            const selectedIds = answers[question.id] ?? []
            const isSubmitted = submitted.has(question.id)
            const correct = isQuestionCorrect(question, selectedIds)
            const multiple = question.mode === "multiple"
            const missedCorrectOptions =
              multiple && !correct
                ? question.options.filter(
                    (option) => option.correct && !selectedIds.includes(option.id)
                  )
                : []
            // checks for repeated feedback messages and removes duplicates
            const feedbackMessages = Array.from(
              new Set(
                selectedIds
                  .map(
                    (optionId) =>
                      question.options.find((item) => item.id === optionId)?.feedback
                  )
                  .filter((feedback): feedback is string => Boolean(feedback))
              )
            )

            return (
              // The legend is repeated by screen readers on every option, so it stays short and
              // the question is given once through the visible heading and the description.
              <fieldset
                key={question.id}
                aria-describedby={`${question.id}-prompt ${question.id}-instruction`}
                className="border-t py-7 first:border-t-0 first:pt-0"
              >
                <legend className="sr-only">
                  Question {index + 1} of {totalQuestionCount}
                </legend>
                <h2 id={`${question.id}-prompt`} className="max-w-prose px-1 font-semibold">
                  {index + 1}. {question.prompt}
                </h2>
                <p id={`${question.id}-instruction`} className="mt-2 text-sm text-muted-foreground">
                  {multiple ? "Select all answers that apply." : "Select one answer."}
                </p>
                <div className="mt-4 divide-y border-y">
                  {(optionOrder[question.id] ?? question.options).map((option) => (
                    <label
                      key={option.id}
                      className="flex min-h-12 cursor-pointer items-start gap-3 px-3 py-3 text-sm transition-colors has-checked:bg-primary/8 hover:bg-muted/70"
                    >
                      <input
                        type={multiple ? "checkbox" : "radio"}
                        name={question.id}
                        value={option.id}
                        checked={selectedIds.includes(option.id)}
                        disabled={isSubmitted}
                        onChange={() => updateAnswer(question.id, option.id, multiple)}
                        className="mt-0.5 size-4 shrink-0 accent-primary"
                      />
                      <span>{option.label}</span>
                    </label>
                  ))}
                </div>

                {!isSubmitted ? (
                  <Button
                    type="button"
                    className="mt-4"
                    disabled={selectedIds.length === 0}
                    onClick={() => submitQuestion(question.id)}
                  >
                    Check answer
                  </Button>
                ) : (
                  <div
                    ref={(element) => {
                      feedbackRefs.current[question.id] = element
                    }}
                    tabIndex={-1}
                    role="status"
                    aria-live="polite"
                    className={`mt-4 rounded-lg border p-4 outline-none focus-visible:ring-3 focus-visible:ring-ring/50 ${
                      correct
                        ? "border-green-200 bg-green-50 text-green-950"
                        : "border-red-200 bg-red-50 text-red-950"
                    }`}
                  >
                    <h3 className="flex items-center gap-2 font-semibold">
                      {correct ? (
                        <CheckCircle2Icon aria-hidden="true" className="size-5" />
                      ) : (
                        <XCircleIcon aria-hidden="true" className="size-5" />
                      )}
                      {correct ? "Correct" : "Not quite"}
                    </h3>
                    {feedbackMessages.map((feedback) => (
                      <p key={feedback} className="mt-2 text-sm">{feedback}</p>
                    ))}
                    {missedCorrectOptions.length > 0 ? (
                      <p className="mt-2 text-sm">
                        This question needs every appropriate response. You missed{" "}
                        {missedCorrectOptions.length === 1
                          ? "one correct option"
                          : `${missedCorrectOptions.length} correct options`}
                        .
                      </p>
                    ) : null}
                    <Button
                      type="button"
                      variant="outline"
                      className="mt-3"
                      onClick={() => retryQuestion(question.id, index + 1)}
                    >
                      <RotateCcwIcon aria-hidden="true" data-icon="inline-start" />
                      Retry question
                    </Button>
                  </div>
                )}
              </fieldset>
            )
          })}

          <fieldset
            aria-describedby="final-quiz-matching-prompt final-quiz-matching-instruction"
            className="border-t py-7"
          >
            <legend className="sr-only">
              Question {totalQuestionCount} of {totalQuestionCount}
            </legend>
            <h2 id="final-quiz-matching-prompt" className="px-1 font-semibold">
              {totalQuestionCount}. Match each forum situation to the appropriate response
            </h2>
            <p id="final-quiz-matching-instruction" className="mt-2 text-sm text-muted-foreground">
              Choose one response for each situation. Each response can only be used once, so
              choosing a response already used for another situation removes it from that
              situation. You have up to three attempts.
            </p>
            <div className="mt-4 grid gap-5">
              {finalQuizMatches.map((match, index) => (
                <div
                  key={match.id}
                  className="grid gap-3"
                  data-testid={`match-situation-${index + 1}`}
                >
                  <h3 id={`${match.id}-prompt`} className="text-sm font-semibold">
                    {String.fromCharCode(97 + index)}. {match.prompt}
                  </h3>
                  <div
                    role="radiogroup"
                    aria-label={`Responses for situation ${String.fromCharCode(97 + index)}`}
                    aria-describedby={`${match.id}-prompt`}
                    className="grid gap-2"
                  >
                    {matchAnswerOrder.map((answer) => {
                      const usedForSituationId = Object.entries(matchSelections).find(
                        ([otherSituationId, selectedAnswerId]) =>
                          otherSituationId !== match.id && selectedAnswerId === answer.id
                      )?.[0]
                      return (
                        <label
                          key={answer.id}
                          className={`flex cursor-pointer items-start gap-3 rounded-lg border bg-card p-3 text-sm leading-6 transition-colors ${
                            matchSelections[match.id] === answer.id
                              ? "border-primary bg-primary/8"
                              : "hover:bg-muted/70"
                          } has-disabled:cursor-not-allowed has-disabled:opacity-55`}
                        >
                          <input
                            type="radio"
                            name={`match-${match.id}`}
                            value={answer.id}
                            checked={matchSelections[match.id] === answer.id}
                            disabled={matchingFinished}
                            onChange={() => chooseMatch(match.id, answer.id)}
                            className="mt-1 size-4 shrink-0 accent-primary"
                          />
                          <span className="min-w-0">
                            {answer.answer}
                            {usedForSituationId && !matchingFinished ? (
                              <span className="sr-only">
                                {" "}
                                (currently used for situation {situationLetter(usedForSituationId)})
                              </span>
                            ) : null}
                          </span>
                        </label>
                      )
                    })}
                  </div>
                  {matchingFinished ? (
                    <span className="rounded-md bg-muted px-3 py-2 font-normal">
                      Correct response: {match.answer}
                    </span>
                  ) : null}
                </div>
              ))}
            </div>

            {!matchingFinished ? (
              <Button
                type="button"
                className="mt-5"
                disabled={Object.keys(matchSelections).length !== finalQuizMatches.length}
                onClick={submitMatching}
              >
                Check matches
              </Button>
            ) : null}

            {matchingAttempts > 0 ? (
              <div
                ref={matchingFeedbackRef}
                tabIndex={-1}
                role="status"
                aria-live="polite"
                className="mt-4 rounded-lg border bg-muted p-4 outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
              >
                <h3 className="font-semibold">
                  {lastMatchingCorrect} of 3 matches correct
                </h3>
                <p className="mt-1 text-sm">
                  Attempt {matchingAttempts} of {finalQuizMatchingMaxAttempts}.
                  {!matchingFinished ? " Change your selections and try again." : ""}
                </p>
                {matchingFinished ? (
                  <Button type="button" variant="outline" className="mt-3" onClick={retryMatching}>
                    <RotateCcwIcon aria-hidden="true" data-icon="inline-start" />
                    Retry question 10
                  </Button>
                ) : null}
              </div>
            ) : null}
          </fieldset>
        </div>

        {complete ? (
          <Alert
            ref={resultRef}
            tabIndex={-1}
            className={`mt-6 ${
              isPassingQuizScore(score, 10)
                ? "border-green-200 bg-green-50 text-green-950"
                : "border-amber-300 bg-amber-50 text-amber-950"
            }`}
          >
            {isPassingQuizScore(score, 10) ? (
              <CheckCircle2Icon aria-hidden="true" />
            ) : (
              <AlertTriangleIcon aria-hidden="true" />
            )}
            <AlertTitle>Quiz complete</AlertTitle>
            <AlertDescription>
              You scored {formatQuizScore(score)} out of 10. A score of{" "}
              {CERTIFICATE_PASS_PERCENTAGE}% is needed for a certificate of recognition.
              Your result is stored locally in this browser, and you can retake the quiz.
            </AlertDescription>
          </Alert>
        ) : null}

        <Button type="button" variant="outline" className="mt-2" onClick={restartQuiz}>
          <RotateCcwIcon aria-hidden="true" data-icon="inline-start" />
          Restart whole quiz
        </Button>
      </section>

      <aside className="border-y py-5 lg:sticky lg:top-6 lg:self-start">
        <div>
          <h2 className="font-semibold">Progress</h2>
          <p className="mt-2 text-sm text-muted-foreground">
            {checkedQuestionCount} out of {totalQuestionCount} questions checked
          </p>
        </div>

        {progress.quizAttempt ? (
          <div className="mt-5 border-t pt-5">
            <h2 className="font-semibold">Last quiz result</h2>
            <p className="mt-2 text-sm text-muted-foreground">
              {formatQuizScore(progress.quizAttempt.score)} of {progress.quizAttempt.total}
            </p>
            {reviewingCompletedAnswers && savedPassingAttempt ? (
              <Button
                type="button"
                variant="outline"
                className="mt-3 w-full justify-start"
                onClick={() => setReviewingCompletedAnswers(false)}
              >
                <AwardIcon aria-hidden="true" data-icon="inline-start" />
                View certificate
              </Button>
            ) : null}
          </div>
        ) : null}
      </aside>
      {retakeDialog}
    </div>
  )
}
