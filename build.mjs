import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";
import config from "./site.config.mjs";
import { escapeHtml as e, parseFrontmatter, renderMarkdown, slugify } from "./src/lib/markdown.mjs";
import { layout } from "./src/templates/layout.mjs";

const base = config.basePath;
const write = (file, text) => {
  fs.mkdirSync(path.dirname(`dist/${file}`), { recursive: true });
  fs.writeFileSync(`dist/${file}`, text);
};

// Date: frontmatter, else filename, else the day the file was first committed, else today.
function firstCommit(file) {
  try {
    const out = execFileSync("git", ["log", "--diff-filter=A", "--follow", "--format=%as", "--", file], { encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] });
    return out.trim().split("\n").pop();
  } catch { return ""; }
}

function load(name) {
  const file = `content/${name}`;
  const { data, content } = parseFrontmatter(fs.readFileSync(file, "utf8"));
  let md = content.trim();
  let title = data.title;
  const h1 = md.match(/^#\s+(.+)\n*/);
  if (h1) { title ||= h1[1].trim(); md = md.slice(h1[0].length); }
  const [, fileDate, rest] = name.replace(/\.md$/, "").match(/^(\d{4}-\d{2}-\d{2})?-?(.*)$/);
  const date = data.date || fileDate || firstCommit(file) || new Date().toISOString().slice(0, 10);
  const slug = slugify(data.slug || rest || date);
  const { html, headings } = renderMarkdown(md);
  const plain = md.replace(/[#>*_`\[\]]/g, "").replace(/\s+/g, " ").trim();
  return { title, date, slug, html, headings, link: data.link, draft: data.draft, description: data.description || plain.slice(0, 155) };
}

const day = (d, opts) => new Date(`${d}T00:00:00Z`).toLocaleDateString("en-US", { ...opts, timeZone: "UTC" });
// title -> own page. link -> goes there. no title -> a note, shown in full on the home page.
const href = (p) => p.link || (p.title ? `${base}/blog/${p.slug}/` : "");

function row(p) {
  const date = `<time class="date" datetime="${e(p.date)}">${day(p.date, { month: "short", year: "numeric" })}</time>`;
  const to = href(p);
  if (!to) return `<li id="${p.slug}" class="row"><div class="t">${p.html}</div><span class="dots"></span>${date}</li>`;
  return `<li><a class="row" href="${e(to)}"><span class="t">${e(p.title || p.link)}${p.link ? " ↗" : ""}</span><span class="dots"></span>${date}</a></li>`;
}

fs.rmSync("dist", { recursive: true, force: true });
fs.cpSync("src/assets", "dist/assets", { recursive: true });
if (fs.existsSync("content/assets")) fs.cpSync("content/assets", "dist/content/assets", { recursive: true });

fs.mkdirSync("dist/write", { recursive: true });
fs.copyFileSync("src/write.html", "dist/write/index.html");
fs.copyFileSync("src/lib/markdown.mjs", "dist/assets/markdown.js");

const posts = fs.readdirSync("content")
  .filter((f) => f.endsWith(".md") && f.toLowerCase() !== "readme.md")
  .map(load)
  .filter((p) => !p.draft)
  .sort((a, b) => b.date.localeCompare(a.date));

write("index.html", layout({ config, body: `<main>
<header><h1>${e(config.heading)}</h1><p>${e(config.bio)}</p></header>
<ul class="list">${posts.map(row).join("\n")}</ul>
<footer>${config.links.map((l) => `<a href="${e(l.href.startsWith("/") ? base + l.href : l.href)}">${e(l.label)}</a>`).join(", ")}</footer>
</main>` }));

const pages = posts.filter((p) => p.title && !p.link);
for (const p of pages) {
  const toc = p.headings.filter((h) => h.level === 2)
    .map((h) => `<li><a href="#${h.id}">${e(h.text.replace(/[`*_]/g, ""))}</a></li>`).join("");
  write(`blog/${p.slug}/index.html`, layout({
    config, title: p.title, description: p.description, path: `/blog/${p.slug}/`, type: "article",
    body: `<nav class="side"><a href="${base}/">↩ Index</a>${toc ? `<ul>${toc}</ul>` : ""}</nav>
<main>
<header><h1>${e(p.title)}</h1><p><time datetime="${e(p.date)}">${day(p.date, { month: "long", day: "numeric", year: "numeric" })}</time></p></header>
<article class="prose">
${p.html}
</article>
</main>`
  }));
}

const root = config.siteUrl + base;
write("rss.xml", `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0"><channel><title>${e(config.siteName)}</title><link>${root}/</link><description>${e(config.bio)}</description>
${posts.map((p) => {
  const link = p.link || (p.title ? `${root}/blog/${p.slug}/` : `${root}/#${p.slug}`);
  return `<item><title>${e(p.title || p.description.slice(0, 60))}</title><link>${e(link)}</link><guid>${e(link)}</guid><pubDate>${new Date(p.date).toUTCString()}</pubDate><description>${e(p.description)}</description></item>`;
}).join("\n")}
</channel></rss>
`);
write("sitemap.xml", `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
<url><loc>${root}/</loc></url>
${pages.map((p) => `<url><loc>${root}/blog/${p.slug}/</loc><lastmod>${p.date}</lastmod></url>`).join("\n")}
</urlset>
`);
write("robots.txt", `User-agent: *\nAllow: /\nSitemap: ${root}/sitemap.xml\n`);
write("404.html", layout({ config, title: "Not found", noindex: true, body: `<main><header><h1>404</h1><p>Nothing here. <a href="${base}/">Back to the index</a>.</p></header></main>` }));
write(".nojekyll", "");

console.log(`Built ${posts.length} entries, ${pages.length} pages -> dist/`);
