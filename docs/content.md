# Content sources

The pinned Xerte template 2880 XML is the primary training source. Privately
held client materials and explicit architectural/content decisions supplement
it. Original client documents, comments and schedules are not published.

- `data/source/xerte-2880.xml`: source XML.
- `data/source/xerte-2880-baseline.json`: template metadata and checksum.
- `data/source/xerte-2880-site-map.md`: source-component map used by verification.
- `data/content-parity-overrides.json`: explicit migration dispositions.
- `data/media-manifest.json` and `data/runtime-asset-policy.json`: governed media,
  downloads and external destinations.
- `src/content/generated/course-content.json`: generated training data, validated
  by the course schema.

Regenerate and verify:

```sh
pnpm content:generate
pnpm content:verify
pnpm media:verify
```

Generation also updates captions and the current reports in `data/generated/`.
Do not edit generated course data or reports by hand. Preserve the training
structure and wording unless a content requirement explicitly changes them.
Changes to the pinned XML require a deliberate checksum update and review of
content parity, media, accessibility and the affected learning flow.

Keep media and downloads local where the runtime policy requires it, preserve
transcripts/captions and HTML alternatives, and retain training credits and
third-party attribution.
