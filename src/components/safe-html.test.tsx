import { render, screen } from "@testing-library/react"
import { describe, expect, it } from "vitest"

import { SafeHtml } from "@/components/safe-html"

describe("SafeHtml", () => {
  it("normalizes migrated blank lines and dash paragraphs", () => {
    render(
      <SafeHtml
        html={[
          "<p>A risk can be defined as:</p>",
          "<p>- The identification of a hazard</p>",
          "<p>- The likelihood of the hazard occurring</p>",
          "<p>- The impact</p>",
          "<p><br />For example, racism or bullying.<br /><br />Any posting against terms would be a concern.</p>",
          "<p>&nbsp;</p>",
        ].join("\n\n")}
      />
    )

    expect(screen.getByRole("list")).toBeVisible()
    expect(screen.getAllByRole("listitem")).toHaveLength(3)
    expect(screen.getByText("The impact")).toBeVisible()
    expect(screen.getByText(/Any posting against terms/)).toBeVisible()
    expect(document.querySelectorAll("br")).toHaveLength(0)
  })
})
