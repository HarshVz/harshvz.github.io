---
title: "A Zero-Friction Markdown Writing Workflow"
date: 2026-12-20
description: "Drop a Markdown file into content/, push to main, and let GitHub Actions publish static HTML in seconds."
tags: [workflow, notes]
---

The best blog setup is the one that gets out of your way when you actually want to write. No bloated theme frameworks, no fragile dependency trees, and no client-side API rate limits.

Every post in this repository lives as a plain Markdown file inside `content/`. When a commit lands on `main`, GitHub Actions runs `node build.mjs`, which has no external packages,and uploads the generated `dist/` folder directly to GitHub Pages.

> Write to clarify your own thinking first. Publishing it is just a nice side effect.

### Frontmatter Format

```yaml
---
title: "Understanding HNSW Vector Search"
date: 2026-12-22
description: "Building navigable small-world graphs from scratch."
tags: [ai, search, postgres]
---
```

If you skip frontmatter altogether, the builder still works—it picks up your first `# Heading` as the title and falls back to the filename for the slug and date.
