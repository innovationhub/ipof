import type { Metadata } from "next"

import { FinalQuiz } from "@/components/final-quiz"

export const metadata: Metadata = {
  title: "Quiz and Feedback",
  description: "The final knowledge check for Mental Health Forum Moderator Training.",
}

export default function QuizPage() {
  return (
    <div className="quiz-layout-container mx-auto max-w-7xl px-5 py-8 lg:px-10">
      <div className="quiz-page-heading mb-8 max-w-3xl">
        <h1
          id="final-quiz-title"
          tabIndex={-1}
          className="text-3xl font-bold leading-tight outline-none focus-visible:ring-3 focus-visible:ring-ring/50 sm:text-4xl"
        >
          Quiz and Feedback
        </h1>
        <p className="mt-3 leading-7 text-muted-foreground">
          Answer ten questions to check your understanding. Score 80% or higher to receive
          a downloadable certificate of recognition.
        </p>
      </div>
      <FinalQuiz />
    </div>
  )
}
