import type { Metadata } from "next"

import { FinalQuiz } from "@/components/final-quiz"

export const metadata: Metadata = {
  title: "Final Quiz",
  description: "The final knowledge check for Mental Health Forum Moderator Training.",
}

export default function QuizPage() {
  return (
    <div className="quiz-layout-container mx-auto max-w-7xl px-5 py-8 lg:px-10">
      <div className="mb-8 max-w-3xl">
        <h1 className="text-4xl font-bold leading-tight">Final quiz</h1>
        <p className="mt-3 leading-7 text-muted-foreground">
          Answer ten questions to check your understanding. There is no pass mark.
        </p>
      </div>
      <FinalQuiz />
    </div>
  )
}
