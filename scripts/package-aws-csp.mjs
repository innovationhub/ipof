import { copyFileSync, readFileSync, writeFileSync } from "node:fs"
import path from "node:path"

import { analyticsCsp, pageCsp } from "./lib/page-csp.mjs"

const prerender = JSON.parse(readFileSync(".next/prerender-manifest.json", "utf8"))
const outputFile = ".open-next/open-next.output.json"
const output = JSON.parse(readFileSync(outputFile, "utf8"))
const origin = output.origins.default

if (origin.type !== "function" || origin.handler !== "index.handler" || origin.streaming) {
  throw new Error("IPOF expects the non-streaming OpenNext Lambda handler")
}

const options = { frameAncestors: "'none'", analytics: analyticsCsp() }
const policyFor = (file) => pageCsp(readFileSync(`.next/server/app/${file}.html`, "utf8"), options)
const pages = Object.fromEntries(Object.entries(prerender.routes)
  .filter(([, entry]) => entry.routeType === "page")
  .map(([route]) => [route, policyFor(route === "/" ? "index" : route.slice(1))]))
const notFound = pages["/_not-found"]

if (!pages["/"] || !notFound) {
  throw new Error("OpenNext build is missing a pre-rendered index or 404 page")
}

writeFileSync(path.join(origin.bundle, "ipof-page-policies.json"), JSON.stringify({
  pages,
  notFound,
  fallback: pageCsp("", options),
  options,
}))
copyFileSync(new URL("./lib/aws-page-origin.mjs", import.meta.url), path.join(origin.bundle, "ipof-page-origin.mjs"))
copyFileSync(new URL("./lib/page-csp.mjs", import.meta.url), path.join(origin.bundle, "ipof-page-csp.mjs"))
origin.handler = "ipof-page-origin.handler"
writeFileSync(outputFile, JSON.stringify(output, null, 2))
console.log(`Packaged Content Security Policy for ${Object.keys(pages).length} routes`)
