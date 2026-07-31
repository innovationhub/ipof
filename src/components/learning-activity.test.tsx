import { render, screen, waitFor } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { describe, expect, it } from "vitest"

import { LearningActivity } from "@/components/learning-activity"
import type { CourseStep } from "@/content/course"

const diagramStep = {
  id: "diagram",
  type: "annotatedDiagram",
  kind: "activity",
  title: "Emotion wheel",
  imageUrl: "/course-assets/emotions-wheel.png",
  imageAlt: "Emotions colour wheel",
  reveals: [
    { id: "fearful", title: "Fearful", html: "<p>Feeling or showing fear</p>" },
    { id: "hopeful", title: "Hopeful", html: "<p>Feeling optimism</p>" },
  ],
} as CourseStep

const opinionStep = {
  id: "opinion",
  type: "opinion",
  kind: "activity",
  title: "Self-assessment",
  activityPrompt: "How well do you understand these challenges?",
  activityOptions: [
    { id: "good", label: "Good" },
    { id: "more", label: "I need to know more" },
  ],
  activityFeedback: "<p>Where could you find more resources?</p>",
} as CourseStep

describe("learning activities", () => {
  it("provides every hotspot definition as a visible sequential alternative", () => {
    render(<LearningActivity step={diagramStep} />)

    expect(screen.getByRole("img", { name: "Emotions colour wheel" })).toBeVisible()
    expect(screen.getByText("Fearful")).toBeVisible()
    expect(screen.getByText("Feeling or showing fear")).toBeVisible()
    expect(screen.getByText("Hopeful")).toBeVisible()
    expect(screen.getByText("Feeling optimism")).toBeVisible()
  })

  it("supports a keyboard-operable opinion choice and focuses revealed feedback", async () => {
    const user = userEvent.setup()
    render(<LearningActivity step={opinionStep} />)

    const showNextStep = screen.getByRole("button", { name: "Show next step" })
    expect(showNextStep).toBeDisabled()

    await user.click(screen.getByRole("radio", { name: "I need to know more" }))
    expect(showNextStep).toBeEnabled()
    await user.click(showNextStep)

    const feedback = screen.getByRole("status")
    expect(feedback).toHaveTextContent("Where could you find more resources?")
    await waitFor(() => expect(feedback).toHaveFocus())
  })

  it("routes final-question steps to the complete accessible quiz", () => {
    render(
      <LearningActivity
        step={{ id: "q1", type: "mcq", kind: "activity", title: "Question 1" } as CourseStep}
      />
    )

    expect(screen.getByRole("link", { name: "Go to final quiz" })).toHaveAttribute(
      "href",
      "/quiz"
    )
  })
})
