"use client"

import * as React from "react"
import { DownloadIcon, LockIcon, SaveIcon, Trash2Icon } from "lucide-react"

import { SafeHtml } from "@/components/safe-html"
import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Textarea } from "@/components/ui/textarea"
import { getModule, type CourseStep } from "@/content/course"
import { useCourseProgress } from "@/hooks/use-course-progress"
import {
  formatReflectionFile,
  reflectionDownloadFormats,
  reflectionKey,
  type ReflectionDownloadFormat,
} from "@/lib/reflections"

type PendingClear =
  | { type: "answer"; key: string; prompt: string }
  | { type: "all" }
  | null

const REFLECTION_MAX_CHARACTERS = 2000
const REFLECTION_MAX_LINES = 25

function reflectionLineCount(value: string) {
  return value ? value.split(/\r\n?|\n/).length : 0
}

function limitReflectionText(value: string) {
  return value
    .split(/\r\n?|\n/)
    .slice(0, REFLECTION_MAX_LINES)
    .join("\n")
    .slice(0, REFLECTION_MAX_CHARACTERS)
}

function downloadFile(filename: string, text: string, mimeType: string) {
  const blob = new Blob([text], { type: mimeType })
  const url = URL.createObjectURL(blob)
  const link = document.createElement("a")
  link.href = url
  link.download = filename
  link.click()
  URL.revokeObjectURL(url)
}

export function ReflectionBox({
  moduleSlug,
  step,
}: {
  moduleSlug: string
  step: CourseStep
}) {
  const {
    progress,
    isLoaded,
    storageStatus,
    saveReflection,
    clearReflection,
    clearAllReflections,
  } = useCourseProgress()
  const [pendingClear, setPendingClear] = React.useState<PendingClear>(null)
  const [saveMessage, setSaveMessage] = React.useState("Answers save automatically.")
  const [downloadFormat, setDownloadFormat] =
    React.useState<ReflectionDownloadFormat>("txt")
  const saveTimer = React.useRef<ReturnType<typeof setTimeout>>(undefined)
  const prompts = step.prompts ?? []
  const courseModule = getModule(moduleSlug)
  const privacyId = `reflection-privacy-${step.id}`
  const statusId = `reflection-status-${step.id}`
  const hasAnyReflection = Object.values(progress.reflectionDrafts).some(Boolean)

  React.useEffect(
    () => () => {
      if (saveTimer.current) clearTimeout(saveTimer.current)
    },
    []
  )

  if (prompts.length === 0 || !courseModule) return null
  const moduleTitle = courseModule.title

  function handleChange(key: string, value: string) {
    saveReflection(key, limitReflectionText(value))
    setSaveMessage("Saving…")
    if (saveTimer.current) clearTimeout(saveTimer.current)
    saveTimer.current = setTimeout(() => {
      setSaveMessage(
        storageStatus === "available"
          ? "Saved in this browser."
          : "Not saved. Browser storage is unavailable."
      )
    }, 500)
  }

  function downloadAnswers() {
    const format =
      reflectionDownloadFormats.find((option) => option.value === downloadFormat) ??
      reflectionDownloadFormats[0]

    downloadFile(
      `${moduleSlug}-reflection.${format.extension}`,
      formatReflectionFile(
        {
          moduleTitle,
          stepTitle: step.title,
          prompts,
          reflectionDrafts: progress.reflectionDrafts,
          moduleSlug,
          stepId: step.id,
        },
        format.value
      ),
      format.mimeType
    )
  }

  function handleDownloadFormatChange(value: string) {
    if (reflectionDownloadFormats.some((option) => option.value === value)) {
      setDownloadFormat(value as ReflectionDownloadFormat)
    }
  }

  function confirmClear() {
    if (!pendingClear) return
    if (pendingClear.type === "all") {
      clearAllReflections()
      setSaveMessage("All reflection answers cleared.")
    } else {
      clearReflection(pendingClear.key)
      setSaveMessage("Answer cleared.")
    }
    setPendingClear(null)
  }

  const statusMessage =
    storageStatus === "unavailable"
      ? "Not saved. Browser storage is unavailable."
      : !isLoaded
        ? "Loading saved answers…"
        : saveMessage
  const formatSelectId = `reflection-download-format-${step.id}`

  return (
    <section
      className="rounded-xl border bg-card p-4 sm:p-6"
      aria-labelledby={`reflection-heading-${step.id}`}
    >
      <div className="flex items-start gap-3">
        <SaveIcon aria-hidden="true" className="mt-0.5 size-5 shrink-0 text-amber-700" />
        <div>
          <h2 id={`reflection-heading-${step.id}`} className="text-lg font-semibold">
            Self-reflection
          </h2>
          <p className="mt-1 text-sm leading-6 text-muted-foreground">
            Write as much or as little as is useful. These questions are optional.
          </p>
        </div>
      </div>

      <div
        id={privacyId}
        className="mt-5 rounded-lg border border-blue-200 bg-blue-50 px-4 py-3 text-sm leading-6 text-blue-950"
      >
        <p className="flex gap-2 font-semibold">
          <LockIcon aria-hidden="true" className="mt-0.5 size-4 shrink-0" />
          Private to this browser
        </p>
        <p className="mt-1">
          Your answers stay in this browser unless you download them. Do not include
          identifiable information about forum users or other people.
        </p>
      </div>

      <div className="mt-6 space-y-8">
        {prompts.map((prompt, index) => {
          const key = reflectionKey(moduleSlug, step.id, prompt.id)
          const value = limitReflectionText(progress.reflectionDrafts[key] ?? "")
          const fieldId = `reflection-${step.id}-${prompt.id}`
          const promptHelpId = prompt.html ? `${fieldId}-help` : undefined
          const limitId = `${fieldId}-limit`
          const describedBy = [promptHelpId, privacyId, limitId, statusId]
            .filter(Boolean)
            .join(" ")
          const lineCount = reflectionLineCount(value)

          return (
            <div key={prompt.id}>
              <label htmlFor={fieldId} className="block font-semibold leading-6">
                {prompts.length > 1 ? `${index + 1}. ` : ""}
                {prompt.prompt}
              </label>
              {prompt.html ? (
                <div id={promptHelpId}>
                  <SafeHtml html={prompt.html} className="mt-2 text-sm" />
                </div>
              ) : null}
              <Textarea
                id={fieldId}
                name={key}
                autoComplete="off"
                className="mt-3 min-h-40 resize-y bg-background"
                value={value}
                maxLength={REFLECTION_MAX_CHARACTERS}
                rows={8}
                placeholder="Write your reflection here…"
                spellCheck
                aria-describedby={describedBy}
                onChange={(event) => handleChange(key, event.target.value)}
              />
              <div className="mt-2 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                <p id={limitId} className="text-sm text-muted-foreground">
                  {value.length} of {REFLECTION_MAX_CHARACTERS} characters, {lineCount} of{" "}
                  {REFLECTION_MAX_LINES} lines
                </p>
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  disabled={!value}
                  onClick={() =>
                    setPendingClear({ type: "answer", key, prompt: prompt.prompt })
                  }
                >
                  <Trash2Icon data-icon="inline-start" />
                  Clear this answer
                </Button>
              </div>
            </div>
          )
        })}
      </div>

      <p
        id={statusId}
        className="mt-5 text-sm text-muted-foreground"
        role="status"
        aria-live="polite"
      >
        {statusMessage}
      </p>

      <div className="mt-5 flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-end">
        <div className="min-w-48">
          <label htmlFor={formatSelectId} className="block text-sm font-medium">
            Download format
          </label>
          <select
            id={formatSelectId}
            value={downloadFormat}
            onChange={(event) => handleDownloadFormatChange(event.target.value)}
            className="mt-2 min-h-10 w-full rounded-lg border bg-background px-3 text-sm focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
          >
            {reflectionDownloadFormats.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        </div>
        <Button type="button" variant="resource" onClick={downloadAnswers}>
          <DownloadIcon data-icon="inline-start" />
          Download answers
        </Button>
        <Button
          type="button"
          variant="outline"
          disabled={!hasAnyReflection}
          onClick={() => setPendingClear({ type: "all" })}
        >
          <Trash2Icon data-icon="inline-start" />
          Clear all reflections
        </Button>
      </div>

      <Dialog open={pendingClear !== null} onOpenChange={(open) => !open && setPendingClear(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>
              {pendingClear?.type === "all"
                ? "Clear all reflection answers?"
                : "Clear this reflection answer?"}
            </DialogTitle>
            <DialogDescription>
              {pendingClear?.type === "all"
                ? "This permanently removes every reflection answer saved in this browser. Your course progress and quiz result will not change."
                : `This permanently removes your answer to “${pendingClear?.prompt ?? ""}”. Your other reflection answers will be kept.`}
            </DialogDescription>
          </DialogHeader>
          <DialogFooter className="sm:flex-row">
            <DialogClose render={<Button type="button" variant="outline" />}>
              Cancel
            </DialogClose>
            <Button type="button" variant="destructive" onClick={confirmClear}>
              {pendingClear?.type === "all" ? "Clear all reflections" : "Clear answer"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </section>
  )
}
