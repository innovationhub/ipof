import assert from "node:assert/strict"
import { describe, it } from "node:test"
import { renderToStaticMarkup } from "react-dom/server"

import { SafeHtml } from "@/components/safe-html"

describe("SafeHtml", () => {
  it("normalizes migrated blank lines and dash paragraphs", () => {
    const markup = renderToStaticMarkup(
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

    assert.match(markup, /<ul><li>The identification of a hazard<\/li><li>The likelihood of the hazard occurring<\/li><li>The impact<\/li><\/ul>/)
    assert.match(markup, /<p>Any posting against terms would be a concern\.<\/p>/)
    assert.doesNotMatch(markup, /<br\b|&nbsp;/)
  })
})
