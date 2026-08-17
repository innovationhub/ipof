"use client"

import * as React from "react"
import Image from "next/image"
import {
  AwardIcon,
  DownloadIcon,
  PrinterIcon,
  RotateCcwIcon,
  ShieldCheckIcon,
} from "lucide-react"

import { Button } from "@/components/ui/button"
import {
  CERTIFICATE_AWARDING_BODY,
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
}

export const CompletionCertificate = React.forwardRef<
  HTMLElement,
  CompletionCertificateProps
>(function CompletionCertificate({ attempt, onRetake }, ref) {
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
          <div className="relative flex min-h-[34rem] flex-col border border-foreground/70 px-6 py-12 text-center sm:px-12">
          <h2
            id="certificate-title"
            className="border-y border-foreground/70 py-3 font-serif text-3xl font-normal uppercase tracking-[0.06em] sm:text-4xl"
          >
            Certificate of recognition
          </h2>
          <p className="mt-6 font-serif text-lg italic">for completing the course</p>
          <p className="mt-2 font-serif text-2xl font-bold leading-snug sm:text-3xl">
            {CERTIFICATE_COURSE_TITLE}
          </p>
          <p className="mt-2 font-serif text-lg italic">by</p>
          <p className="mt-1 font-serif text-xl font-bold">{CERTIFICATE_AWARDING_BODY}</p>

          <p className="mt-8 font-serif text-lg">
            Passed with a score of <strong className="font-bold tabular-nums">{scoreLabel}</strong>
          </p>
          <p className="mt-1 font-serif text-base italic">{completedDate}</p>

          <div className="mt-auto flex items-end justify-center gap-12 pt-10">
            <Image
              src={withToolkitBasePath("/course-assets/main-image.svg")}
              alt="Improving Peer Online Forums"
              width={160}
              height={64}
              className="h-14 w-auto"
              unoptimized
            />
            <Image
              src={withToolkitBasePath("/course-assets/lancaster-university.svg")}
              alt="Lancaster University"
              width={160}
              height={64}
              className="h-14 w-auto"
              unoptimized
            />
          </div>

          <p className="mx-auto mt-7 max-w-2xl border-t pt-4 text-sm leading-6 text-muted-foreground">
            This certificate recognises completion of the learning toolkit. It is not a formal
            qualification or accreditation.
          </p>
        </div>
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
        <Button type="button" variant="ghost" onClick={onRetake}>
          <RotateCcwIcon data-icon="inline-start" />
          Retake quiz
        </Button>
      </div>
    </div>
  )
})
