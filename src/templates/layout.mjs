import { escapeHtml as e } from "../lib/markdown.mjs";

export function layout({ config, title, description, path = "/", type = "website", body, noindex }) {
  const base = config.basePath;
  const url = config.siteUrl + base + path;
  const full = title ? `${title} · ${config.siteName}` : config.author;
  const desc = description || config.bio;
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${e(full)}</title>
<meta name="description" content="${e(desc)}">
${noindex ? '<meta name="robots" content="noindex">' : `<link rel="canonical" href="${e(url)}">`}
<meta property="og:title" content="${e(full)}">
<meta property="og:description" content="${e(desc)}">
<meta property="og:url" content="${e(url)}">
<meta property="og:type" content="${type}">
<meta name="twitter:card" content="summary">
<link rel="alternate" type="application/rss+xml" title="${e(config.siteName)}" href="${base}/rss.xml">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Geist:wght@400;500;600&family=Geist+Mono&display=swap">
<link rel="stylesheet" href="${base}/assets/style.css">
</head>
<body>
${body}
</body>
</html>
`;
}
