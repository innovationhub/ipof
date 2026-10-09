import type { Metadata } from "next"

export const metadata: Metadata = {
  title: "Feedback",
  description: "Share your feedback on the Mental Health Forum Moderator Training toolkit.",
}

const FEEDBACK_FORM_URL =
  "https://forms.cloud.microsoft/Pages/ResponsePage.aspx?id=Ec2bnHqXnE6poLxzQJAWSgHNMpSq_jJLir6pI3QoaLJUQ0VRNVRURFlSTURWRFNJWVdFREJKOENVTSQlQCN0PWcu"
const FEEDBACK_EMAIL = "SHaRON@berkshire.nhs.uk"

export default function FeedbackPage() {
  return (
    <div className="mx-auto max-w-3xl px-5 py-8 lg:px-10">
      <h1 className="text-3xl font-bold leading-tight sm:text-4xl">Feedback</h1>
      <div className="course-prose mt-6 max-w-[72ch]">
        <p>
          We would love to hear any feedback you have about the moderator toolkit. Please
          complete{" "}
          <a href={FEEDBACK_FORM_URL} target="_blank" rel="noopener noreferrer">
            the feedback form here
          </a>{" "}
          or email us:{" "}
          <a href={`mailto:${FEEDBACK_EMAIL}`}>{FEEDBACK_EMAIL}</a>
        </p>
      </div>
    </div>
  )
}