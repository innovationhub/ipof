import { verifyContentBaseline } from "./lib/content-baseline.mjs"

const baseline = verifyContentBaseline(process.cwd())

console.log(`Verified template ${baseline.templateId} baseline: ${baseline.sha256}`)
