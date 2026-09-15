"use client"

import * as React from "react"
import Image from "next/image"
import {
  DownloadIcon,
  ListChecksIcon,
  PrinterIcon,
  RotateCcwIcon,
} from "lucide-react"

import { Button } from "@/components/ui/button"
import {
  CERTIFICATE_AWARDING_BODY,
  CERTIFICATE_COURSE_TITLE,
  downloadCertificateFile,
  formatCertificateDate,
} from "@/lib/certificate"
import { formatQuizScore } from "@/lib/final-quiz"
import { withToolkitBasePath } from "@/lib/base-path"
import type { QuizAttempt } from "@/lib/progress"

const FEEDBACK_FORM_URL =
  "https://forms.cloud.microsoft/Pages/ResponsePage.aspx?id=Ec2bnHqXnE6poLxzQJAWSgHNMpSq_jJLir6pI3QoaLJUQ0VRNVRURFlSTURWRFNJWVdFREJKOENVTSQlQCN0PWcu"
const FEEDBACK_EMAIL = "ipof@lancaster.ac.uk"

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

  return (
    <div className="certificate-page">
      <section
        ref={ref}
        tabIndex={-1}
        aria-labelledby="certificate-title"
        className="completion-certificate relative overflow-hidden rounded-none border-[3px] border-black bg-card p-[5px] shadow-sm outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
      >
        <div className="relative min-h-[34rem] border-[3px] border-black p-[5px] text-center">
          <div className="relative flex min-h-[34rem] flex-col border-2 border-black px-6 py-12 text-center sm:px-12 sm:py-14">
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
              Passed with a score of{" "}
              <strong className="font-bold tabular-nums">{scoreLabel}</strong>
            </p>
            <p className="mt-1 font-serif text-base italic">{completedDate}</p>

            <div className="mt-auto flex flex-col items-center justify-center gap-5 pt-10 sm:flex-row sm:items-end sm:gap-12">
              <Image
                src={withToolkitBasePath("/course-assets/ipof-logo.jpg")}
                alt="Improving Peer Online Forums"
                width={500}
                height={500}
                className="size-28 object-contain"
                unoptimized
              />
              <Image
                src={withToolkitBasePath("/illustrations/lancaster-university.png")}
                alt="Lancaster University"
                width={160}
                height={64}
                className="h-12 w-auto max-w-full sm:h-14"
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

      <p className="certificate-feedback mx-auto mt-6 max-w-2xl rounded-lg border bg-muted p-4 text-center text-sm leading-6">
        We would love to hear any feedback you have about the moderator toolkit. Please complete{" "}
        <a
          href={FEEDBACK_FORM_URL}
          target="_blank"
          rel="noopener noreferrer"
          className="underline underline-offset-4"
        >
          the feedback form here
        </a>{" "}
        or email us:{" "}
        <a href={`mailto:${FEEDBACK_EMAIL}`} className="underline underline-offset-4">
          {FEEDBACK_EMAIL}
        </a>
      </p>

      <div className="certificate-actions mt-5 flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:justify-center">
        <Button
          type="button"
          onClick={() =>
            downloadCertificateFile({
              courseTitle: CERTIFICATE_COURSE_TITLE,
              scoreLabel,
              completedDate,
            })
          }
        >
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
