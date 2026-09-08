"use client"

import * as React from "react"
import Link from "next/link"
import { useRouter, useSearchParams } from "next/navigation"
import {
  EmotionWheelTextExplorer,
  isEmotionWheelStep,
} from "@/components/learning-activity"
import {
  ArrowLeftIcon,
  ArrowRightIcon,
  BookOpenIcon,
  CheckIcon,
  ChevronDownIcon,
  HomeIcon,
  PanelLeftCloseIcon,
  PanelLeftOpenIcon,
  Undo2Icon,
} from "lucide-react"

import { StepRenderer } from "@/components/step-renderer"
import { Button, buttonVariants } from "@/components/ui/button"
import { Progress, ProgressIndicator, ProgressTrack } from "@/components/ui/progress"
import { Separator } from "@/components/ui/separator"
import type { CourseModule } from "@/content/course"
import { getNextModule, getPreviousModule } from "@/content/course"
import { useCourseProgress } from "@/hooks/use-course-progress"
import { completedStepSet, modulePercent, setUiPreference } from "@/lib/progress"
import { glossaryHref } from "@/lib/navigation"
import { cn } from "@/lib/utils"
import { topicColour } from "@/lib/topic-colour"

function stepNavigationTitle(stepTitle: string, moduleTitle: string) {
  if (stepTitle === moduleTitle) return "Overview"

  const withoutModule = stepTitle.startsWith(moduleTitle)
    ? stepTitle.slice(moduleTitle.length).replace(/^\s*[-–—:]\s*/, "")
    : stepTitle
  const withoutSummaryPrefix = withoutModule.replace(
    /^Summary\s*[-–—:]\s*Topic \d+\s*:\s*.+$/i,
    "Summary"
  )
  const withoutTopicPrefix = withoutSummaryPrefix.replace(/^Topic \d+\s*:\s*/i, "")
  const conciseTitle = withoutTopicPrefix.replace(/^End of Topic \d+$/i, "End of topic")

  return conciseTitle || stepTitle
}

export function ModuleReader({ module }: { module: CourseModule }) {
  const router = useRouter()
  const params = useSearchParams()
  const { progress, markStepComplete, markStepIncomplete, markLastStep, setUiPreference } = useCourseProgress()
  const parsedStep = Number(params.get("step") ?? "1")
  const requestedStep = Number.isInteger(parsedStep) ? parsedStep : 1
  const stepIndex = Math.min(Math.max(requestedStep - 1, 0), module.steps.length - 1)
  const step = module.steps[stepIndex]
  const percent = modulePercent(module, progress)
  const completed = completedStepSet(progress, module.slug)
  const stepCompleted = completed.has(step.id)
  const previousModule = getPreviousModule(module.slug)
  const nextModule = getNextModule(module.slug)
  const topicLabel = module.menuTitle.match(/^Topic \d+/)?.[0] ?? module.menuTitle
  const emotionWheelStep = isEmotionWheelStep(step)
  const stepHeadingRef = React.useRef<HTMLHeadingElement>(null)
  const previousStepIdRef = React.useRef(step.id)
  const stepNavCollapsed = progress.ui?.stepNavCollapsed ?? false

  React.useEffect(() => {
    markLastStep(module.slug, step.id)
  }, [markLastStep, module.slug, step.id])

  React.useEffect(() => {
    if (previousStepIdRef.current !== step.id) {
      stepHeadingRef.current?.focus({ preventScroll: true })
    }
    previousStepIdRef.current = step.id
  }, [step.id])

  function setStep(index: number) {
    const nextIndex = Math.min(Math.max(index, 0), module.steps.length - 1)
    const nextStep = module.steps[nextIndex]
    markLastStep(module.slug, nextStep.id)
    router.push(`/modules/${module.slug}?step=${nextIndex + 1}`)
  }

  function goNext() {
    markStepComplete(module.slug, step.id)
    if (stepIndex < module.steps.length - 1) {
      setStep(stepIndex + 1)
      return
    }
    if (nextModule) {
      router.push(`/modules/${nextModule.slug}`)
      return
    }
    router.push("/")
  }

  function toggleStepComplete() {
    if (stepCompleted) {
      markStepIncomplete(module.slug, step.id)
      return
    }
    markStepComplete(module.slug, step.id)
  }

  return (
    <div className={cn("grid min-h-dvh bg-background", !stepNavCollapsed && "xl:grid-cols-[280px_minmax(0,1fr)] 2xl:grid-cols-[320px_minmax(0,1fr)]")}>
      <aside id="module-step-nav" aria-label={`${module.title} step navigation`} className={cn("hidden border-r bg-card", !stepNavCollapsed && "xl:block")}>
        <div className="sticky top-0 flex max-h-dvh flex-col">
          <div className="relative border-b p-5">
            <Button
              type="button"
              variant="ghost"
              size="icon-sm"
              aria-expanded={true}
              aria-controls="module-step-nav"
              onClick={() => setUiPreference({ stepNavCollapsed: true })}
              className="absolute top-3 right-3"
            >
              <PanelLeftCloseIcon />
              <span className="sr-only">Hide steps</span>
            </Button>
            <Link href="/" className="text-sm font-medium text-primary-text hover:underline">
              Training home
            </Link>
            <p className="mt-4 text-xl font-bold leading-7">{module.title}</p>
            <Progress value={percent} className="mt-4" aria-label={`${module.title} progress`}>
              <ProgressTrack className="h-2">
                <ProgressIndicator style={{ backgroundColor: module.colour }} />
              </ProgressTrack>
            </Progress>
            <p className="mt-2 text-sm text-muted-foreground">
              Step {stepIndex + 1} of {module.steps.length}, {percent}% complete
            </p>
          </div>

          <nav aria-label={`${module.title} steps`} className="overflow-y-auto p-4">
            <ol className="flex flex-col gap-1">
              {module.steps.map((moduleStep, index) => {
                const active = index === stepIndex
                const done = completed.has(moduleStep.id)
                return (
                  <li key={moduleStep.id}>
                    <button
                      type="button"
                      onClick={() => setStep(index)}
                      aria-current={active ? "step" : undefined}
                      className={cn(
                        "grid w-full grid-cols-[2rem_1fr] gap-3 rounded-lg px-3 py-3 text-left text-sm transition hover:bg-muted focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-ring/50",
                        active && "bg-primary/10 text-primary-text"
                      )}
                    >
                      <span
                        className={cn(
                          "grid size-7 place-items-center rounded-full border text-xs font-semibold",
                          done && "border-green-600 bg-green-600 text-white",
                          active && !done &&
                            "border-primary-deep bg-primary text-primary-foreground"
                        )}
                      >
                        {done ? <CheckIcon aria-hidden="true" /> : index + 1}
                      </span>
                      <span>
                        <span className="sr-only">{moduleStep.title}. </span>
                        <span aria-hidden="true" className="block font-medium">
                          {stepNavigationTitle(moduleStep.title, module.title)}
                        </span>
                        <span className="sr-only">
                          {done ? "Completed" : active ? "Current step" : "Not completed"}
                        </span>
                      </span>
                    </button>
                  </li>
                )
              })}
            </ol>
          </nav>
        </div>
      </aside>

      <section className="min-w-0">
        <div className="mb-4 hidden xl:block">
          {stepNavCollapsed ? (
          <div className="mb-4 hidden px-5 pt-8 xl:block lg:px-10">
            <Button
              type="button"
              variant="outline"
              size="sm"
              aria-expanded={false}
              aria-controls="module-step-nav"
              onClick={() => setUiPreference({ stepNavCollapsed: false })}
            >
              <PanelLeftOpenIcon data-icon="inline-start" />
              Show steps
            </Button>
          </div>
        ) : null}
        </div>
        <div className="module-layout-container mx-auto max-w-6xl px-5 pt-8 pb-28 lg:px-10">
          <div className="mb-6 rounded-xl border bg-card p-4 xl:hidden">
            <Link
              href="/"
              className="inline-flex min-h-11 items-center gap-2 text-sm font-medium text-primary-text hover:underline focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
            >
              <HomeIcon aria-hidden="true" className="size-4" />
              Training home
            </Link>
            <p className="mt-2 text-sm font-medium text-primary-text">{module.title}</p>
            <Progress value={percent} className="mt-3" aria-label={`${module.title} progress`}>
              <ProgressTrack className="h-2">
                <ProgressIndicator style={{ backgroundColor: module.colour }} />
              </ProgressTrack>
            </Progress>
            <p className="mt-2 text-sm text-muted-foreground">
              Step {stepIndex + 1} of {module.steps.length}, {percent}% complete
            </p>
            <label
              htmlFor={`module-step-${module.slug}`}
              className="mt-4 block text-sm font-medium"
            >
              Topic overview
            </label>
            <select
              id={`module-step-${module.slug}`}
              name={`module-step-${module.slug}`}
              value={stepIndex + 1}
              onChange={(event) => setStep(Number(event.target.value) - 1)}
              className="mt-2 min-h-11 w-full rounded-lg border bg-background px-3 text-sm focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
            >
              {module.steps.map((moduleStep, index) => (
                <option key={moduleStep.id} value={index + 1}>
                  {index + 1}. {moduleStep.title}
                  {completed.has(moduleStep.id) ? " ✓" : ""}
                </option>
              ))}
            </select>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              className="mt-3 w-full justify-between"
              aria-expanded={!stepNavCollapsed}
              aria-controls={`module-step-list-${module.slug}`}
              onClick={() => setUiPreference({ stepNavCollapsed: !stepNavCollapsed })}
            >
              Step completion
              <ChevronDownIcon className={cn("size-4 transition-transform", stepNavCollapsed && "-rotate-90")} />
            </Button>
            <ol
              aria-label={`${module.title} step completion status`}
              className="mt-3 max-h-72 overflow-y-auto rounded-lg border bg-background p-2"
              
              hidden={stepNavCollapsed}
            >
              {module.steps.map((moduleStep, index) => {
                const active = index === stepIndex
                const done = completed.has(moduleStep.id)
                return (
                  <li key={moduleStep.id}>
                    <button
                      type="button"
                      onClick={() => setStep(index)}
                      aria-current={active ? "step" : undefined}
                      className={cn(
                        "grid min-h-11 w-full grid-cols-[2rem_1fr] items-center gap-3 rounded-md px-2 py-2 text-left text-sm transition hover:bg-muted focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-ring/50",
                        active && "bg-primary/10 text-primary-text"
                      )}
                    >
                      <span
                        className={cn(
                          "grid size-7 place-items-center rounded-full border text-xs font-semibold",
                          done && "border-green-600 bg-green-600 text-white",
                          active && !done &&
                            "border-primary-deep bg-primary text-primary-foreground"
                        )}
                      >
                        {done ? <CheckIcon aria-hidden="true" /> : index + 1}
                      </span>
                      <span className="min-w-0">
                        <span className="sr-only">{moduleStep.title}. </span>
                        <span aria-hidden="true" className="block break-words font-medium">
                          {stepNavigationTitle(moduleStep.title, module.title)}
                        </span>
                        <span className="sr-only">
                          {done ? "Completed" : active ? "Current step" : "Not completed"}
                        </span>
                      </span>
                    </button>
                  </li>
                )
              })}
            </ol>
          </div>

          <div
            className={cn(
              "module-layout-grid gap-8",
              emotionWheelStep && "module-layout-grid-emotion-wheel",
              step.kind === "title" && "module-layout-grid-title"
            )}
          >
            <article className="module-step-heading min-w-0">
              <p className="text-sm font-semibold text-primary-text">
                {topicLabel} <span aria-hidden="true">·</span>{" "}
                <span className="whitespace-nowrap">Step {stepIndex + 1} of {module.steps.length}</span>
              </p>
              <h1
                ref={stepHeadingRef}
                tabIndex={-1}
                className="mt-2 text-3xl font-bold leading-tight outline-none focus-visible:ring-3 focus-visible:ring-ring/50 sm:text-4xl"
              >
                {step.title}
              </h1>
              {topicColour(module.slug) ? (
                <Separator
                  className="my-6 !h-1.5 rounded-full border-0"
                  style={{ backgroundColor: topicColour(module.slug) }}
                />
              ) : (
                <Separator className="my-6" />
              )}
              <StepRenderer moduleSlug={module.slug} step={step} />
            </article>

            <aside aria-label="Learning tools" className="module-learning-tools self-start">
              <div className="rounded-xl border border-primary/15 bg-card p-5">
                <div className="flex items-center gap-2">
                  <span className="grid size-8 place-items-center rounded-lg bg-primary/10 text-primary-text">
                    <BookOpenIcon aria-hidden="true" className="size-4" />
                  </span>
                  <h2 className="text-base font-semibold">Learning tools</h2>
                </div>
                <p className="mt-2 text-sm leading-6 text-muted-foreground">
                  Your place and completed steps are saved on this device.
                </p>
                <div className="mt-4 flex flex-col gap-2">
                  <Link
                    className={buttonVariants({
                      variant: "outline",
                      className:
                        "w-full border-primary-deep/50! bg-background text-primary-text hover:border-primary-deep! hover:bg-primary/5",
                    })}
                    href={glossaryHref(
                      `/modules/${module.slug}?step=${stepIndex + 1}`
                    )}
                  >
                    <BookOpenIcon data-icon="inline-start" />
                    Search the glossary
                  </Link>
                  <Button
                    type="button"
                    variant={stepCompleted ? "outline" : "default"}
                    className="w-full"
                    onClick={toggleStepComplete}
                  >
                    {stepCompleted ? (
                      <Undo2Icon data-icon="inline-start" />
                    ) : (
                      <CheckIcon data-icon="inline-start" />
                    )}
                    {stepCompleted ? "Mark this step incomplete" : "Mark this step complete"}
                  </Button>
                </div>
              </div>
              {emotionWheelStep ? (
                <div className="mt-5">
                  <EmotionWheelTextExplorer stepId={step.id} />
                </div>
              ) : null}
            </aside>
          </div>
        </div>

        <div className="sticky bottom-0 border-t bg-background/95 px-5 py-4 backdrop-blur lg:px-10">
          <div className="mx-auto flex max-w-6xl flex-col gap-3 min-[480px]:flex-row min-[480px]:items-center min-[480px]:justify-between">
            {stepIndex > 0 ? (
              <Button
                type="button"
                variant="outline"
                className="w-full min-[480px]:w-auto"
                onClick={() => setStep(stepIndex - 1)}
              >
                <ArrowLeftIcon data-icon="inline-start" />
                Previous
              </Button>
            ) : previousModule ? (
              <Link
                className={buttonVariants({
                  variant: "outline",
                  className: "w-full min-[480px]:w-auto",
                })}
                href={`/modules/${previousModule.slug}`}
              >
                <ArrowLeftIcon data-icon="inline-start" />
                Previous module
              </Link>
            ) : (
              <Link
                className={buttonVariants({
                  variant: "outline",
                  className: "w-full min-[480px]:w-auto",
                })}
                href="/"
              >
                <HomeIcon data-icon="inline-start" />
                Training home
              </Link>
            )}
            <Button type="button" className="w-full min-[480px]:w-auto" onClick={goNext}>
              {stepIndex < module.steps.length - 1
                ? "Next"
                : nextModule
                  ? "Next module"
                  : "Finish and return home"}
              <ArrowRightIcon data-icon="inline-end" />
            </Button>
          </div>
        </div>
      </section>
    </div>
  )
}
