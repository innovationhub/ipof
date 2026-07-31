import fs from "node:fs"
import http from "node:http"
import path from "node:path"

const args = process.argv.slice(2)

function option(name, fallback = "") {
  const inline = args.find((argument) => argument.startsWith(`${name}=`))
  if (inline) return inline.slice(name.length + 1)
  const index = args.indexOf(name)
  return index >= 0 ? args[index + 1] ?? fallback : fallback
}

const root = path.resolve(option("--root", "out"))
const hostname = option("--hostname", "127.0.0.1")
const port = Number(option("--port", "3000"))
const configuredBasePath = option("--base-path", "")
const basePath =
  configuredBasePath === "/" ? "" : configuredBasePath.replace(/\/+$/, "")
const hostFixturePath = option("--host-fixture")
const manifestPath = path.join(root, "ipof-hosting-manifest.json")
const manifest = fs.existsSync(manifestPath)
  ? JSON.parse(fs.readFileSync(manifestPath, "utf8"))
  : null

if (!fs.existsSync(root) || !fs.statSync(root).isDirectory()) {
  throw new Error(`Static export directory does not exist: ${root}`)
}
if (basePath && !basePath.startsWith("/")) {
  throw new Error("--base-path must be empty or begin with /")
}

const mimeTypes = new Map([
  [".css", "text/css; charset=utf-8"],
  [".html", "text/html; charset=utf-8"],
  [".ico", "image/x-icon"],
  [".jpeg", "image/jpeg"],
  [".jpg", "image/jpeg"],
  [".js", "text/javascript; charset=utf-8"],
  [".json", "application/json; charset=utf-8"],
  [".m4a", "audio/mp4"],
  [".mp4", "video/mp4"],
  [".pdf", "application/pdf"],
  [".png", "image/png"],
  [".svg", "image/svg+xml"],
  [".txt", "text/plain; charset=utf-8"],
  [".vtt", "text/vtt; charset=utf-8"],
  [".webp", "image/webp"],
])

function safeFilePath(requestPath) {
  const decoded = decodeURIComponent(requestPath)
  const relative = decoded.replace(/^\/+/, "")
  const candidate = path.resolve(root, relative)
  if (candidate !== root && !candidate.startsWith(`${root}${path.sep}`)) return null

  const attempts = [
    candidate,
    path.join(candidate, "index.html"),
    `${candidate}.html`,
  ]
  return attempts.find(
    (filePath) => fs.existsSync(filePath) && fs.statSync(filePath).isFile()
  )
}

function securityHeaders(contentType, contentSecurityPolicy) {
  const headers = {
    "Content-Type": contentType,
    "Referrer-Policy": "strict-origin-when-cross-origin",
    "X-Content-Type-Options": "nosniff",
    "X-Robots-Tag": "noindex, nofollow",
  }
  if (contentSecurityPolicy) {
    headers["Content-Security-Policy"] = contentSecurityPolicy
  }
  return headers
}

const server = http.createServer((request, response) => {
  const requestUrl = new URL(request.url ?? "/", `http://${request.headers.host}`)

  if (hostFixturePath && requestUrl.pathname === "/bhft-host/") {
    const fixture = fs
      .readFileSync(path.resolve(hostFixturePath), "utf8")
      .replaceAll("{{IPOF_BASE_PATH}}", basePath)
    response.writeHead(
      200,
      securityHeaders(
        "text/html; charset=utf-8",
        "default-src 'self'; frame-src 'self'; style-src 'unsafe-inline'; object-src 'none'; base-uri 'self'"
      )
    )
    response.end(fixture)
    return
  }

  if (basePath && requestUrl.pathname === basePath) {
    response.writeHead(308, { Location: `${basePath}/` })
    response.end()
    return
  }
  if (basePath && !requestUrl.pathname.startsWith(`${basePath}/`)) {
    response.writeHead(404, securityHeaders("text/plain; charset=utf-8"))
    response.end("Not found")
    return
  }

  const packagePath = basePath
    ? requestUrl.pathname.slice(basePath.length) || "/"
    : requestUrl.pathname
  const filePath = safeFilePath(packagePath)
  if (!filePath) {
    const fallback = path.join(root, "404.html")
    response.writeHead(404, securityHeaders("text/html; charset=utf-8"))
    response.end(fs.existsSync(fallback) ? fs.readFileSync(fallback) : "Not found")
    return
  }

  const contentType =
    mimeTypes.get(path.extname(filePath).toLowerCase()) ??
    "application/octet-stream"
  const relativeFilePath = path.relative(root, filePath).split(path.sep).join("/")
  const contentSecurityPolicy =
    manifest?.contentSecurityPolicyByHtml?.[relativeFilePath]
  response.writeHead(
    200,
    securityHeaders(contentType, contentSecurityPolicy)
  )
  fs.createReadStream(filePath).pipe(response)
})

server.listen(port, hostname, () => {
  console.log(
    `Serving ${root}${basePath ? ` at ${basePath}` : ""} on http://${hostname}:${port}`
  )
})

function close() {
  server.close(() => process.exit(0))
}

process.on("SIGINT", close)
process.on("SIGTERM", close)
