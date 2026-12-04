import assert from "node:assert/strict"
import { createHash } from "node:crypto"
import { describe, it } from "node:test"
import { gzipSync } from "node:zlib"

import { errorPageCsp } from "./page-csp.mjs"

describe("dynamic error page CSP", () => {
  const options = { frameAncestors: "'none'", analytics: { scriptOrigins: [], connectOrigins: [] } }
  const script = "self.__next_f.push([1,'error bootstrap'])"
  const html = `<html><body><script>${script}</script></body></html>`
  const expectedHash = `'sha256-${createHash("sha256").update(script).digest("base64")}'`

  for (const compressed of [false, true]) {
    it(`allows only the rendered error bootstrap (${compressed ? "gzip" : "plain"})`, () => {
      const policy = errorPageCsp({
        body: compressed ? gzipSync(html).toString("base64") : html,
        isBase64Encoded: compressed,
        headers: compressed ? { "Content-Encoding": "gzip" } : {},
      }, options)
      const scripts = policy.split("; ").find(directive => directive.startsWith("script-src"))
      assert.equal(scripts, `script-src 'self' ${expectedHash}`)
      assert.ok(policy.includes("frame-ancestors 'none'"))
    })
  }
})
