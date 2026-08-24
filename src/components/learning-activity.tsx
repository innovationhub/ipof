"use client"

import Image from "next/image"
import Link from "next/link"
import { ArrowLeftIcon, RotateCcwIcon } from "lucide-react"
import * as React from "react"

import { SafeHtml } from "@/components/safe-html"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { Button, buttonVariants } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"
import type { CourseStep } from "@/content/course"
import {
  emotionWheelCategories,
  type EmotionWheelCategory,
  type EmotionWheelGroup,
  type EmotionWheelTerm,
} from "@/content/emotions-wheel"
import { withToolkitBasePath } from "@/lib/base-path"
import { cn } from "@/lib/utils"

function useFocusWhenAvailable<T extends HTMLElement>(active: boolean) {
  const ref = React.useRef<T>(null)

  React.useEffect(() => {
    if (!active) return
    window.requestAnimationFrame(() => ref.current?.focus({ preventScroll: true }))
  }, [active])

  return ref
}

function StepMarker({
  number,
  label,
  current,
  complete,
}: {
  number: number
  label: string
  current: boolean
  complete: boolean
}) {
  return (
    <li
      aria-current={current ? "step" : undefined}
      className={cn(
        "grid justify-items-center gap-1 text-center text-[0.75rem] font-bold leading-tight text-muted-foreground",
        current && "text-primary-text"
      )}
    >
      <span
        className={cn(
          "grid size-5 place-items-center rounded-full border border-input bg-background text-[0.75rem]",
          complete && "border-primary-deep bg-primary-deep text-primary-foreground",
          current && "border-primary bg-primary text-primary-foreground"
        )}
      >
        {number}
      </span>
      <span>{label}</span>
    </li>
  )
}

function EmotionChoiceButton({
  item,
  pressed,
  onClick,
}: {
  item: EmotionWheelTerm
  pressed: boolean
  onClick: () => void
}) {
  return (
    <button
      type="button"
      aria-pressed={pressed}
      onClick={onClick}
      className={cn(
        "min-h-10 rounded-md border border-input bg-card px-3 py-2 text-left text-sm font-bold text-foreground transition hover:border-primary hover:bg-primary/5 focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-ring/50",
        pressed && "border-primary bg-[#e8f2fc] text-primary-text ring-1 ring-primary"
      )}
    >
      {item.title}
    </button>
  )
}

function ChoiceGrid({ children }: { children: React.ReactNode }) {
  return <div className="grid gap-2 sm:grid-cols-2">{children}</div>
}

function EmotionDefinitionNote({ term }: { term: EmotionWheelTerm }) {
  return (
    <div className="my-3 rounded-md bg-muted/60 px-3 py-2 text-sm leading-6 text-muted-foreground">
      <p>
        <span className="font-bold text-foreground">{term.title}:</span> {term.definition}
      </p>
    </div>
  )
}

export function isEmotionWheelStep(step: CourseStep) {
  return step.type === "annotatedDiagram" && step.imageUrl === "/course-assets/emotions-wheel.png"
}

function CompleteEmotionWheelTextAlternative() {
  return (
    <section aria-labelledby="complete-emotion-wheel-text">
      <h3 id="complete-emotion-wheel-text">Complete emotion wheel text alternative</h3>
      {emotionWheelCategories.map((category) => (
        <section key={category.id} aria-labelledby={`complete-${category.id}`}>
          <h4 id={`complete-${category.id}`}>{category.title}</h4>
          <p>{category.definition}</p>
          <dl>
            {category.groups.map((group) => (
              <div key={group.id}>
                <dt>{group.title}</dt>
                <dd>
                  {group.definition}
                  <dl>
                    {group.terms.map((term) => (
                      <div key={term.id}>
                        <dt>{term.title}</dt>
                        <dd>{term.definition}</dd>
                      </div>
                    ))}
                  </dl>
                </dd>
              </div>
            ))}
          </dl>
        </section>
      ))}
    </section>
  )
}

export function EmotionWheelTextExplorer({ stepId }: { stepId: string }) {
  const [selectedCategoryId, setSelectedCategoryId] = React.useState("")
  const [selectedGroupId, setSelectedGroupId] = React.useState("")
  const [selectedTermId, setSelectedTermId] = React.useState("")

  const selectedCategory = emotionWheelCategories.find(
    (category) => category.id === selectedCategoryId
  )
  const selectedGroup = selectedCategory?.groups.find((group) => group.id === selectedGroupId)
  const selectedTerm = selectedGroup?.terms.find((term) => term.id === selectedTermId)
  const resultRef = useFocusWhenAvailable<HTMLDivElement>(Boolean(selectedTerm))
  const explorerStep = selectedGroup ? 3 : selectedCategory ? 2 : 1

  function chooseCategory(category: EmotionWheelCategory) {
    setSelectedCategoryId(category.id)
    setSelectedGroupId("")
    setSelectedTermId("")
  }

  function chooseGroup(group: EmotionWheelGroup) {
    setSelectedGroupId(group.id)
    setSelectedTermId("")
  }

  function chooseTerm(term: EmotionWheelTerm) {
    setSelectedTermId(term.id)
  }

  function resetExplorer() {
    setSelectedCategoryId("")
    setSelectedGroupId("")
    setSelectedTermId("")
  }

  function goBack() {
    if (selectedTermId) {
      setSelectedTermId("")
      return
    }
    if (selectedGroupId) {
      setSelectedGroupId("")
      return
    }
    setSelectedCategoryId("")
  }

  return (
    <section
      aria-labelledby={`emotion-wheel-explorer-${stepId}`}
      className="min-w-0 rounded-lg border border-t-4 border-border border-t-primary bg-card p-4"
    >
      <h2
        id={`emotion-wheel-explorer-${stepId}`}
        className="text-lg font-bold leading-tight text-foreground"
      >
        Explore the wheel as text
      </h2>
      <p className="mt-2 text-sm leading-6 text-muted-foreground">
        Choose a broad feeling, then narrow it down. You can go back or start again at any
        point.
      </p>
      <p className="mt-4 bg-[#f1f6f2] px-3 py-2 text-sm leading-6 text-[#31523a]">
        Private activity: your choices are not saved or sent anywhere.
      </p>

      <ol aria-label="Emotion wheel explorer steps" className="mt-5 grid grid-cols-3 gap-3">
        <StepMarker
          number={1}
          label="Broad feeling"
          current={explorerStep === 1}
          complete={Boolean(selectedCategory)}
        />
        <StepMarker
          number={2}
          label="More specific"
          current={explorerStep === 2}
          complete={Boolean(selectedGroup)}
        />
        <StepMarker
          number={3}
          label="Closest word"
          current={explorerStep === 3}
          complete={Boolean(selectedTerm)}
        />
      </ol>

      {explorerStep === 1 ? (
        <fieldset className="mt-5 min-w-0">
          <legend className="mb-3 text-sm font-bold">What feels closest right now?</legend>
          <ChoiceGrid>
            {emotionWheelCategories.map((category) => (
              <EmotionChoiceButton
                key={category.id}
                item={category}
                pressed={selectedCategoryId === category.id}
                onClick={() => chooseCategory(category)}
              />
            ))}
          </ChoiceGrid>
        </fieldset>
      ) : null}

      {explorerStep === 2 && selectedCategory ? (
        <fieldset className="mt-5 min-w-0">
          <legend className="mb-3 text-sm font-bold">
            Can you make that more specific?
          </legend>
          <div className="mb-3 text-sm text-muted-foreground">
            Broad feeling: {selectedCategory.title}
          </div>
          <EmotionDefinitionNote term={selectedCategory} />
          <ChoiceGrid>
            {selectedCategory.groups.map((group) => (
              <EmotionChoiceButton
                key={group.id}
                item={group}
                pressed={selectedGroupId === group.id}
                onClick={() => chooseGroup(group)}
              />
            ))}
          </ChoiceGrid>
        </fieldset>
      ) : null}

      {explorerStep === 3 && selectedCategory && selectedGroup ? (
        <fieldset className="mt-5 min-w-0">
          <legend className="mb-3 text-sm font-bold">Which word feels closest?</legend>
          <div className="mb-3 text-sm text-muted-foreground">
            {selectedCategory.title} &gt; {selectedGroup.title}
          </div>
          <EmotionDefinitionNote term={selectedGroup} />
          <ChoiceGrid>
            {selectedGroup.terms.map((term) => (
              <EmotionChoiceButton
                key={term.id}
                item={term}
                pressed={selectedTermId === term.id}
                onClick={() => chooseTerm(term)}
              />
            ))}
          </ChoiceGrid>
        </fieldset>
      ) : null}

      {selectedCategory && selectedGroup && selectedTerm ? (
        <div
          ref={resultRef}
          tabIndex={-1}
          role="status"
          aria-live="polite"
          className="mt-5 border-l-4 border-primary bg-primary/10 px-4 py-3 outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
        >
          <h3 className="font-bold">{selectedTerm.title}</h3>
          <p className="mt-1 text-sm text-muted-foreground">
            {selectedCategory.title} &gt; {selectedGroup.title} &gt; {selectedTerm.title}
          </p>
          <p className="mt-2">{selectedTerm.definition}</p>
        </div>
      ) : null}

      {selectedCategory ? (
        <div className="mt-5 flex flex-col gap-2 border-t border-border pt-4 min-[420px]:flex-row">
          <Button
            type="button"
            variant="outline"
            className="w-full border-primary-deep/50! bg-background text-primary-text hover:border-primary-deep! hover:bg-primary/5 min-[420px]:w-auto"
            onClick={goBack}
          >
            <ArrowLeftIcon data-icon="inline-start" />
            Back
          </Button>
          <Button
            type="button"
            variant="outline"
            className="w-full border-primary-deep/50! bg-background text-primary-text hover:border-primary-deep! hover:bg-primary/5 min-[420px]:w-auto"
            onClick={resetExplorer}
          >
            <RotateCcwIcon data-icon="inline-start" />
            Start again
          </Button>
        </div>
      ) : null}

      <div className="sr-only">
        <CompleteEmotionWheelTextAlternative />
      </div>
    </section>
  )
}

function AnnotatedDiagramActivity({ step }: { step: CourseStep }) {
  const reveals = step.reveals ?? []
  if (!step.imageUrl || reveals.length === 0) return <SafeHtml html={step.html} />

  if (isEmotionWheelStep(step)) {
    return (
      <div className="grid gap-7">
        <SafeHtml html={step.html} />
        <section aria-labelledby={`emotion-wheel-image-${step.id}`} className="min-w-0">
          <h2 id={`emotion-wheel-image-${step.id}`} className="text-2xl font-bold">
            The emotion wheel
          </h2>
          <p className="mt-2 max-w-prose text-muted-foreground">
            Start at the centre and move outwards. The original course wheel remains the main
            visual reference.
          </p>
          <figure className="mt-4 rounded-lg border bg-card p-3 sm:p-5">
            <Image
              src={withToolkitBasePath(step.imageUrl)}
              alt={step.imageAlt ?? "Emotions colour wheel"}
              width={1010}
              height={1002}
              className="mx-auto h-auto w-full max-w-4xl"
              sizes="(min-width: 1280px) 48rem, (min-width: 768px) 80vw, 100vw"
              unoptimized
            />
            <figcaption className="mt-4 flex flex-col gap-3 text-sm text-muted-foreground sm:flex-row sm:items-center sm:justify-between">
              <span>Need larger text? Open the wheel at full size, or use the text explorer.</span>
              <Dialog>
                <DialogTrigger
                  render={
                    <Button
                      type="button"
                      variant="outline"
                      className="border-primary text-primary-text hover:border-primary-deep hover:bg-primary/5 hover:text-primary-text"
                    />
                  }
                >
                  View large wheel
                </DialogTrigger>
                <DialogContent className="max-h-[calc(100dvh-2rem)] w-[calc(100vw-2rem)] gap-3 overflow-hidden p-4 sm:max-w-5xl">
                  <DialogHeader className="pr-10">
                    <DialogTitle>Emotion wheel, full size</DialogTitle>
                    <DialogDescription>
                      For resizeable text, use the text explorer on the page.
                    </DialogDescription>
                  </DialogHeader>
                  <div className="grid min-h-0 place-items-center overflow-hidden">
                    <Image
                      src={withToolkitBasePath(step.imageUrl)}
                      alt={step.imageAlt ?? "Emotions colour wheel"}
                      width={1010}
                      height={1002}
                      className="h-auto max-h-[calc(100dvh-12rem)] w-auto max-w-full object-contain"
                      sizes="(min-width: 1024px) 960px, calc(100vw - 4rem)"
                      unoptimized
                    />
                  </div>
                </DialogContent>
              </Dialog>
            </figcaption>
          </figure>
        </section>
      </div>
    )
  }

  return (
    <div className="grid gap-7">
      <SafeHtml html={step.html} />
      <figure>
        <Image
          src={withToolkitBasePath(step.imageUrl)}
          alt={step.imageAlt ?? ""}
          width={1010}
          height={1002}
          className="h-auto w-full max-w-3xl"
          sizes="(min-width: 1024px) 720px, 100vw"
          unoptimized
        />
        <figcaption className="mt-2 max-w-prose text-sm text-muted-foreground">
          The definitions below are a text alternative to the labelled areas in the image.
        </figcaption>
      </figure>
      <section aria-labelledby={`activity-definitions-${step.id}`}>
        <h2 id={`activity-definitions-${step.id}`} className="text-lg font-semibold">
          Emotion definitions
        </h2>
        <dl className="mt-3 divide-y border-y">
          {reveals.map((reveal) => (
            <div key={reveal.id} className="grid gap-1 py-4 sm:grid-cols-[10rem_minmax(0,1fr)] sm:gap-5">
              <dt className="font-semibold">{reveal.title}</dt>
              <dd>
                <SafeHtml html={reveal.html} className="text-sm" />
              </dd>
            </div>
          ))}
        </dl>
      </section>
    </div>
  )
}

function OpinionActivity({ step }: { step: CourseStep }) {
  const options = step.activityOptions ?? []
  const [selected, setSelected] = React.useState("")
  const [showFeedback, setShowFeedback] = React.useState(false)
  const feedbackRef = React.useRef<HTMLDivElement>(null)

  if (!step.activityPrompt || options.length === 0) return <SafeHtml html={step.html} />

  function showNextStep() {
    setShowFeedback(true)
    window.requestAnimationFrame(() => feedbackRef.current?.focus())
  }

  return (
    <div className="grid gap-6">
      <SafeHtml html={step.html} />
      <fieldset>
        <legend className="max-w-prose text-lg font-semibold">{step.activityPrompt}</legend>
        <p id={`activity-instruction-${step.id}`} className="mt-2 text-sm text-muted-foreground">
          Choose the description that best matches how you feel now. There is no right or
          wrong answer.
        </p>
        <div
          className="mt-4 divide-y border-y"
          aria-describedby={`activity-instruction-${step.id}`}
        >
          {options.map((option) => (
            <label key={option.id} className="flex cursor-pointer items-start gap-3 py-4">
              <input
                type="radio"
                name={`activity-${step.id}`}
                value={option.id}
                checked={selected === option.id}
                onChange={() => {
                  setSelected(option.id)
                  setShowFeedback(false)
                }}
                className="mt-1 size-4 shrink-0 accent-primary"
              />
              <span>{option.label}</span>
            </label>
          ))}
        </div>
        <Button
          type="button"
          className="mt-5 bg-primary text-primary-foreground hover:bg-primary/85"
          disabled={!selected}
          onClick={showNextStep}
        >
          Show next step
        </Button>
      </fieldset>
      {showFeedback ? (
        <div
          ref={feedbackRef}
          tabIndex={-1}
          role="status"
          aria-live="polite"
          className="rounded-lg border border-blue-200 bg-blue-50 px-4 py-3 text-blue-950 outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
        >
          <h2 className="font-semibold">Consider your next step</h2>
          <SafeHtml html={step.activityFeedback} className="mt-1 text-sm" />
        </div>
      ) : null}
    </div>
  )
}

function FinalQuizActivity({ step }: { step: CourseStep }) {
  return (
    <div className="grid gap-5">
      <SafeHtml html={step.html} />
      <Alert>
        <AlertTitle>Final quiz</AlertTitle>
        <AlertDescription className="mt-3">
          <p className="mb-3">
            Complete this question in the final quiz, where feedback and your overall result
            are kept together.
          </p>
          <Link href="/quiz" className={buttonVariants()}>
            Go to final quiz
          </Link>
        </AlertDescription>
      </Alert>
    </div>
  )
}

export function LearningActivity({ step }: { step: CourseStep }) {
  if (step.type === "annotatedDiagram") return <AnnotatedDiagramActivity step={step} />
  if (step.type === "opinion") return <OpinionActivity step={step} />
  if (step.type === "mcq" || step.type === "textMatch") {
    return <FinalQuizActivity step={step} />
  }
  return <SafeHtml html={step.html} />
}
