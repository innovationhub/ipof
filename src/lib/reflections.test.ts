import { describe, expect, it } from "vitest"

import {
  formatReflectionDownload,
  formatReflectionFile,
  reflectionKey,
} from "@/lib/reflections"

describe("reflection helpers", () => {
  it("uses the source prompt identifier in a stable namespaced key", () => {
    expect(reflectionKey("topic-2", "step-4", "prompt-3")).toBe(
      "topic-2:step-4:prompt-3"
    )
  })

  it("formats learner text as plain text with toolkit and topic context", () => {
    const key = reflectionKey("topic-2", "step-4", "prompt-3")
    const output = formatReflectionDownload({
      moduleTitle: "Topic 2: The Moderator Role",
      stepTitle: "Self-reflection",
      moduleSlug: "topic-2",
      stepId: "step-4",
      prompts: [
        { id: "prompt-3", prompt: "What support would help?", html: "" },
        { id: "prompt-4", prompt: "What will you do next?", html: "" },
      ],
      reflectionDrafts: { [key]: "<script>alert('private')</script>" },
    })

    expect(output).toContain("Mental Health Forum Moderator Training Toolkit")
    expect(output).toContain("Topic: Topic 2: The Moderator Role")
    expect(output).toContain("Prompt 1\nWhat support would help?")
    expect(output).toContain("<script>alert('private')</script>")
    expect(output).toContain("Prompt 2\nWhat will you do next?\n\nNot answered")
    expect(output).not.toContain("<html")
  })

  it("formats learner text as a local PDF document", () => {
    const key = reflectionKey("topic-2", "step-4", "prompt-3")
    const options = {
      moduleTitle: "Topic 2: The Moderator Role",
      stepTitle: "Self-reflection",
      moduleSlug: "topic-2",
      stepId: "step-4",
      prompts: [{ id: "prompt-3", prompt: "What support would help?", html: "" }],
      reflectionDrafts: { [key]: "<script>alert('private')</script>" },
    }

    const pdf = formatReflectionFile(options, "pdf")
    expect(pdf).toMatch(/^%PDF-1\.4/)
    expect(pdf).toContain("Mental Health Forum Moderator Training Toolkit")
    expect(pdf).toContain("What support would help?")
    expect(pdf).toContain("<script>alert\\('private'\\)</script>")
    expect(pdf).toContain("%%EOF")
  })
})
