"use client"

import * as React from "react"
import Image from "next/image"
import {
  AwardIcon,
  DownloadIcon,
  ListChecksIcon,
  PrinterIcon,
  RotateCcwIcon,
  ShieldCheckIcon,
} from "lucide-react"

import { Button } from "@/components/ui/button"
import {
  CERTIFICATE_COURSE_TITLE,
  certificateDownloadHtml,
  formatCertificateDate,
} from "@/lib/certificate"
import { formatQuizScore } from "@/lib/final-quiz"
import { withToolkitBasePath } from "@/lib/base-path"
import type { QuizAttempt } from "@/lib/progress"

type CompletionCertificateProps = {
  attempt: QuizAttempt
  onRetake: () => void
  onReviewAnswers?: () => void
}

export const CompletionCertificate = React.forwardRef<
  HTMLElement,
  CompletionCertificateProps
>(function CompletionCertificate({ attempt, onRetake, onReviewAnswers }, ref) {
  const completedDate = formatCertificateDate(attempt.completedAt)
  const scoreLabel = `${formatQuizScore(attempt.score)} out of ${attempt.total}`

  async function downloadCertificate() {
    let illustrationSrc: string | undefined
    try {
      const response = await fetch(withToolkitBasePath("/illustrations/2yellowhands.svg"))
      if (response.ok) {
        const illustrationBlob = await response.blob()
        illustrationSrc = await new Promise<string>((resolve, reject) => {
          const reader = new FileReader()
          reader.onload = () => resolve(String(reader.result))
          reader.onerror = () => reject(reader.error)
          reader.readAsDataURL(illustrationBlob)
        })
      }
    } catch {
      // The certificate remains usable if the decorative illustration cannot be embedded.
    }

    const html = certificateDownloadHtml({
      courseTitle: CERTIFICATE_COURSE_TITLE,
      scoreLabel,
      completedDate,
      illustrationSrc,
    })
    const url = URL.createObjectURL(new Blob([html], { type: "text/html;charset=utf-8" }))
    const link = document.createElement("a")
    link.href = url
    link.download = "mental-health-forum-moderator-training-certificate.html"
    link.click()
    window.setTimeout(() => URL.revokeObjectURL(url), 0)
  }

  return (
    <div className="certificate-page">
      <section
        ref={ref}
        tabIndex={-1}
        aria-labelledby="certificate-title"
        className="completion-certificate relative overflow-hidden rounded-xl border-2 border-primary-deep bg-card p-2 shadow-sm outline-none focus-visible:ring-3 focus-visible:ring-ring/50 sm:p-3"
      >
        <div className="relative min-h-[34rem] border border-primary/20 px-5 py-10 text-center sm:px-10 sm:py-14">
          <div className="absolute inset-x-0 top-0 h-2 bg-primary" aria-hidden="true" />
          <Image
            src={withToolkitBasePath("/illustrations/2yellowhands.svg")}
            alt=""
            width={186}
            height={55}
            className="mx-auto h-auto w-40"
            unoptimized
          />
          <div className="mx-auto mt-6 grid size-14 place-items-center rounded-full bg-primary text-primary-foreground">
            <AwardIcon aria-hidden="true" className="size-7" />
          </div>
          <p className="mt-5 text-sm font-semibold tracking-wide text-primary-text uppercase">
            Certificate of recognition
          </p>
          <h2 id="certificate-title" className="mx-auto mt-3 max-w-3xl text-3xl font-bold leading-tight sm:text-4xl">
            {CERTIFICATE_COURSE_TITLE}
          </h2>
          <p className="mx-auto mt-5 max-w-2xl text-lg leading-8">
            This certificate recognises successful completion of the knowledge check.
          </p>

          <dl className="mx-auto mt-8 grid max-w-2xl gap-5 border-y py-6 sm:grid-cols-2">
            <div>
              <dt className="text-sm text-muted-foreground">Score</dt>
              <dd className="mt-1 text-xl font-bold tabular-nums">{scoreLabel}</dd>
            </div>
            <div>
              <dt className="text-sm text-muted-foreground">Date completed</dt>
              <dd className="mt-1 text-xl font-bold">{completedDate}</dd>
            </div>
          </dl>

          <p className="mx-auto mt-7 flex max-w-2xl items-start justify-center gap-2 text-sm leading-6 text-muted-foreground">
            <ShieldCheckIcon aria-hidden="true" className="mt-0.5 size-4 shrink-0 text-primary-text" />
            <span>
              This recognises completion of the learning toolkit. It is not a formal
              qualification or accreditation.
            </span>
          </p>
        </div>
      </section>

      <div className="certificate-actions mt-5 flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:justify-center">
        <Button type="button" onClick={downloadCertificate}>
          <DownloadIcon data-icon="inline-start" />
          Download certificate
        </Button>
        <Button type="button" variant="outline" onClick={() => window.print()}>
          <PrinterIcon data-icon="inline-start" />
          Print or save as PDF
        </Button>
        {onReviewAnswers ? (
          <Button type="button" variant="outline" onClick={onReviewAnswers}>
            <ListChecksIcon data-icon="inline-start" />
            Review answers
          </Button>
        ) : null}
        <Button type="button" variant="ghost" onClick={onRetake}>
          <RotateCcwIcon data-icon="inline-start" />
          Retake quiz
        </Button>
      </div>
    </div>
  )
})
