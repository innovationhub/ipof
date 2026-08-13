import fs from "node:fs"
import path from "node:path"

const RETIRED_ASSET_PREFIX =
  "https://xerte.lancaster.ac.uk/USER-FILES/2880-pilgrims-Nottingham/"

function decodeHtmlUrl(value = "") {
  return value.replaceAll("&amp;", "&")
}

function encodeHtmlAttribute(value) {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll('"', "&quot;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
}

function sourcePathFromUrl(value) {
  const decoded = decodeHtmlUrl(value)
  if (!decoded.startsWith(RETIRED_ASSET_PREFIX)) return null
  return decodeURIComponent(decoded.slice(RETIRED_ASSET_PREFIX.length))
}

function assetFileName(sourcePath) {
  const extension = path.extname(sourcePath).toLowerCase()
  const stem = path
    .basename(sourcePath, extension)
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
  return `${stem}${extension}`
}

function isRawUrlLabel(html) {
  const text = html
    .replace(/<[^>]+>/g, "")
    .replaceAll("&amp;", "&")
    .trim()
  return !text || /^(?:https?:\/\/|www\.)/i.test(text)
}

export function loadRuntimeAssetPolicy(root) {
  const policyPath = path.join(root, "data/runtime-asset-policy.json")
  const policy = JSON.parse(fs.readFileSync(policyPath, "utf8"))
  if (
    policy.schemaVersion !== 1 ||
    !Array.isArray(policy.removedAssets) ||
    !Array.isArray(policy.downloads) ||
    !Array.isArray(policy.externalLinks) ||
    !Array.isArray(policy.stepHtmlOverrides) ||
    !Array.isArray(policy.itemHtmlOverrides ?? [])
  ) {
    throw new Error("Unsupported runtime asset policy schema")
  }
  return policy
}

export function buildRuntimeAssetResolver(policy) {
  const removed = new Map(
    policy.removedAssets.map((asset) => [asset.sourcePath, asset])
  )
  const downloadsBySource = new Map(
    policy.downloads.map((asset) => [asset.sourcePath, asset])
  )
  const downloadsByUrl = new Map(
    policy.downloads.map((asset) => [asset.url, asset])
  )
  const linksByMatch = new Map(
    policy.externalLinks.map((link) => [link.match, link])
  )
  const linksByUrl = new Map(
    policy.externalLinks.map((link) => [link.url, link])
  )
  const stepHtmlOverrides = new Map(
    policy.stepHtmlOverrides.map((override) => [override.stepId, override])
  )
  const itemHtmlOverrides = new Map(
    (policy.itemHtmlOverrides ?? []).map((override) => [override.itemId, override])
  )

  if (
    removed.size !== policy.removedAssets.length ||
    downloadsBySource.size !== policy.downloads.length ||
    linksByMatch.size !== policy.externalLinks.length ||
    stepHtmlOverrides.size !== policy.stepHtmlOverrides.length ||
    itemHtmlOverrides.size !== (policy.itemHtmlOverrides ?? []).length
  ) {
    throw new Error("Duplicate runtime asset policy entry")
  }

  function decodeProtectedLink(value) {
    const decoded = decodeHtmlUrl(value)
    try {
      const url = new URL(decoded)
      if (url.hostname.endsWith("safelinks.protection.outlook.com")) {
        return url.searchParams.get("url") ?? decoded
      }
    } catch {
      return decoded
    }
    return decoded
  }

  function resolveExternalLink(value) {
    const match = decodeProtectedLink(value)
    const link = linksByMatch.get(match) ?? linksByUrl.get(match)
    if (!link) throw new Error(`Ungoverned external link: ${match}`)
    return link
  }

  function resolveRetiredAsset(value) {
    const sourcePath = sourcePathFromUrl(value)
    if (!sourcePath) return null
    if (removed.has(sourcePath)) {
      return { action: "remove", ...removed.get(sourcePath) }
    }
    const download = downloadsBySource.get(sourcePath)
    if (download) return { action: "localise", ...download }
    return {
      action: "localise",
      sourcePath,
      url: `/course-assets/${assetFileName(sourcePath)}`,
      reviewStatus: policy.ownedAssetReviewStatus,
    }
  }

  function rewriteHtml(html = "") {
    if (!html) return html
    return html
      .replace(/<img\b[^>]*>/gi, (image) => {
        const source = image.match(/\bsrc="([^"]*)"/i)?.[1]
        if (!source) return image
        const asset = resolveRetiredAsset(source)
        if (!asset) return image
        if (asset.action === "remove") return ""
        return image.replace(
          /\bsrc="[^"]*"/i,
          `src="${encodeHtmlAttribute(asset.url)}"`
        )
      })
      .replace(
        /<a\b([^>]*)>([\s\S]*?)<\/a>/gi,
        (anchor, attributes, contents) => {
          const href = attributes.match(/\bhref="([^"]*)"/i)?.[1]
          if (!href) return contents
          const retiredAsset = resolveRetiredAsset(href)
          if (retiredAsset) {
            if (retiredAsset.action === "remove") return contents
            const title = isRawUrlLabel(contents)
              ? retiredAsset.title ?? "Download resource"
              : contents
            return `<a href="${encodeHtmlAttribute(retiredAsset.url)}" download>${title}</a>`
          }
          if (!/^https?:/i.test(decodeHtmlUrl(href))) return anchor
          const link = resolveExternalLink(href)
          const title = isRawUrlLabel(contents) ? link.title : contents
          return `<a href="${encodeHtmlAttribute(link.url)}" target="_blank" rel="noopener noreferrer">${title}</a>`
        }
      )
      .replace(/<p>\s*(?:<br\s*\/?>\s*)*(?:&nbsp;|\u00a0)?\s*<\/p>/gi, "")
      .trim()
  }

  function resolveResourceUrl(value) {
    const retiredAsset = resolveRetiredAsset(value)
    if (retiredAsset) {
      if (retiredAsset.action === "remove") {
        throw new Error(`Removed asset is still used as a resource: ${value}`)
      }
      return {
        url: retiredAsset.url,
        kind: "local-download",
        format: retiredAsset.format,
        sizeBytes: retiredAsset.sizeBytes,
        reviewStatus: retiredAsset.reviewStatus,
        accessibleSummaryHtml: retiredAsset.accessibleSummaryHtml,
        title: retiredAsset.title,
      }
    }
    const link = resolveExternalLink(value)
    return {
      url: link.url,
      kind: "external",
      reviewStatus: link.reviewStatus,
      title: link.title,
    }
  }

  function metadataForUrl(value) {
    const decoded = decodeHtmlUrl(value)
    const download = downloadsByUrl.get(decoded)
    if (download) {
      return {
        kind: "local-download",
        title: download.title,
        format: download.format,
        sizeBytes: download.sizeBytes,
        reviewStatus: download.reviewStatus,
        accessibleSummaryHtml: download.accessibleSummaryHtml,
      }
    }
    const link = linksByUrl.get(decoded)
    if (!link) throw new Error(`Generated resource is not governed: ${decoded}`)
    return {
      kind: "external",
      title: link.title,
      reviewStatus: link.reviewStatus,
    }
  }

  return {
    assetFileName,
    downloadsByUrl,
    linksByUrl,
    metadataForUrl,
    resolveExternalLink,
    resolveResourceUrl,
    resolveRetiredAsset,
    rewriteHtml,
    itemHtmlOverrides,
    stepHtmlOverrides,
  }
}
