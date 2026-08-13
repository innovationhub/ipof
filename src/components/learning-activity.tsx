"use client"

import Image from "next/image"
import Link from "next/link"
import * as React from "react"

import { SafeHtml } from "@/components/safe-html"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { Button, buttonVariants } from "@/components/ui/button"
import type { CourseStep } from "@/content/course"
import { withToolkitBasePath } from "@/lib/base-path"

function AnnotatedDiagramActivity({ step }: { step: CourseStep }) {
  const reveals = step.reveals ?? []
  if (!step.imageUrl || reveals.length === 0) return <SafeHtml html={step.html} />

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
