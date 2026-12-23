# harshvz.github.io

Drop a `.md` file in `content/`, push to `main`, done. Preview with `npm run dev` (no installs).

- Just text → a note, shown in full on the home page.
- Starts with `# Title` → a post with its own page.
- Optional frontmatter: `date`, `description`, `link` (points elsewhere), `draft: true`.

Images go in `content/assets/`. Name and intro live in `site.config.mjs`, looks in `src/assets/style.css`.
In the repo's Settings → Pages, set Source to **GitHub Actions**.
