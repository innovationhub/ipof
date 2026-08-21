import { render, screen, waitFor } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { describe, expect, it } from "vitest"

import {
  EmotionWheelTextExplorer,
  LearningActivity,
} from "@/components/learning-activity"
import type { CourseStep } from "@/content/course"

const diagramStep = {
  id: "diagram",
  type: "annotatedDiagram",
  kind: "activity",
  title: "Annotated diagram",
  imageUrl: "/course-assets/example-diagram.png",
  imageAlt: "Example diagram",
  reveals: [
    { id: "fearful", title: "Fearful", html: "<p>Feeling or showing fear</p>" },
    { id: "hopeful", title: "Hopeful", html: "<p>Feeling optimism</p>" },
  ],
} as CourseStep

const emotionWheelStep = {
  id: "emotion-wheel",
  type: "annotatedDiagram",
  kind: "activity",
  title: "Emotion wheel",
  html: "<p>Emotions Wheel</p>",
  imageUrl: "/course-assets/emotions-wheel.png",
  imageAlt: "Emotions colour wheel",
  reveals: [{ id: "legacy", title: "Legacy hotspot", html: "<p>Legacy definition</p>" }],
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

    expect(screen.getByRole("img", { name: "Example diagram" })).toBeVisible()
    expect(screen.getByText("Fearful")).toBeVisible()
    expect(screen.getByText("Feeling or showing fear")).toBeVisible()
    expect(screen.getByText("Hopeful")).toBeVisible()
    expect(screen.getByText("Feeling optimism")).toBeVisible()
  })

  it("lets learners explore the emotion wheel through accessible text controls", async () => {
    const user = userEvent.setup()
    render(
      <>
        <LearningActivity step={emotionWheelStep} />
        <EmotionWheelTextExplorer stepId={emotionWheelStep.id} />
      </>
    )

    expect(screen.getByRole("img", { name: "Emotions colour wheel" })).toBeVisible()
    expect(
      screen.getByRole("heading", { name: "Explore the wheel as text" })
    ).toBeVisible()
    expect(
      screen.queryByText("Read the complete emotion wheel text list")
    ).not.toBeInTheDocument()

    await user.click(screen.getByRole("button", { name: "Angry" }))
    expect(screen.getByText("Broad feeling: Angry")).toBeVisible()
    expect(screen.getAllByText(/strong displeasure/)[0]).toBeVisible()
    expect(screen.queryByRole("button", { name: "Bad" })).not.toBeInTheDocument()
    expect(screen.getByRole("button", { name: "Let down" })).toBeVisible()

    await user.click(screen.getByRole("button", { name: "Let down" }))
    expect(screen.getByText("Angry > Let down")).toBeVisible()
    expect(screen.getAllByText(/did not meet your needs/)[0]).toBeVisible()
    expect(screen.queryByRole("button", { name: "Let down" })).not.toBeInTheDocument()
    expect(screen.getByRole("button", { name: "Resentful" })).toBeVisible()

    await user.click(screen.getByRole("button", { name: "Resentful" }))
    const result = screen.getByRole("status")
    expect(result).toHaveTextContent("Resentful")
    expect(result).toHaveTextContent(
      "Feeling angry about having to accept something or someone you dislike."
    )
    await waitFor(() => expect(result).toHaveFocus())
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
