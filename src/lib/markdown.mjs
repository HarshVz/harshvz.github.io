/**
 * Zero-dependency Markdown + YAML frontmatter parser with:
 * - Hyphen-safe SmartyPants (preserves single hyphens like line-by-line)
 * - Single-pass syntax highlighting (JS/TS, Python, CSS, HTML, Bash, JSON, YAML, SQL)
 * - Task lists, Booktabs tables, callouts (> [!NOTE]), footnotes, figures, heading anchors
 */

export function escapeHtml(str) {
  return String(str)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

export function slugify(str) {
  return String(str)
    .toLowerCase()
    .replace(/<[^>]+>/g, "")
    .replace(/&[a-z0-9#]+;/gi, "")
    .replace(/[^a-z0-9\s-]/g, "")
    .trim()
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-") || "section";
}

export function parseFrontmatter(raw) {
  const normalized = raw.replace(/\r\n?/g, "\n");
  const match = normalized.match(/^---\n([\s\S]*?)\n---(?:\n|$)/);
  if (!match) {
    return { data: {}, content: normalized };
  }

  const yaml = match[1];
  const content = normalized.slice(match[0].length);
  const data = {};

  for (const line of yaml.split("\n")) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) continue;
    const colonIdx = trimmed.indexOf(":");
    if (colonIdx === -1) continue;

    const key = trimmed.slice(0, colonIdx).trim();
    let val = trimmed.slice(colonIdx + 1).trim();

    if (val.startsWith("[") && val.endsWith("]")) {
      const inner = val.slice(1, -1).trim();
      data[key] = inner
        ? inner.split(",").map((s) => s.trim().replace(/^["']|["']$/g, "")).filter(Boolean)
        : [];
    } else if (val === "true" || val === "false") {
      data[key] = val === "true";
    } else {
      data[key] = val.replace(/^["']|["']$/g, "");
    }
  }

  return { data, content };
}

function smartyPants(text) {
  // Preserve single hyphens (e.g., Whole-Paragraph, line-by-line, 150-line).
  return text
    .replace(/---/g, "\u2014") // em dash
    .replace(/--/g, "\u2013")  // en dash
    .replace(/\.\.\./g, "\u2026") // ellipsis
    .replace(/(^|[\s(\[{\u2014\u2013])"(?=\S)/g, "$1\u201C")
    .replace(/"/g, "\u201D")
    .replace(/(^|[\s(\[{\u2014\u2013])'(?=\S)/g, "$1\u2018")
    .replace(/'/g, "\u2019");
}

function sanitizeUrl(url) {
  const clean = url.trim();
  if (/^(?:javascript|vbscript|data):/i.test(clean)) return "#";
  return escapeHtml(clean);
}

function highlightCode(code, langRaw) {
  const lang = (langRaw || "").toLowerCase().trim();
  const escaped = escapeHtml(code);

  if (!lang || lang === "text" || lang === "txt" || lang === "plain") {
    return escaped;
  }

  const kwSets = {
    js: "const|let|var|function|return|if|else|for|while|do|switch|case|break|continue|new|class|extends|import|export|from|default|async|await|try|catch|finally|throw|typeof|instanceof|in|of|true|false|null|undefined|this|void",
    ts: "const|let|var|function|return|if|else|for|while|do|switch|case|break|continue|new|class|extends|import|export|from|default|async|await|try|catch|finally|throw|typeof|instanceof|in|of|true|false|null|undefined|this|type|interface|readonly|as|keyof|enum|implements",
    py: "def|class|return|if|elif|else|for|while|break|continue|import|from|as|with|try|except|finally|raise|pass|yield|lambda|and|or|not|in|is|True|False|None|async|await|self",
    sh: "if|then|else|elif|fi|for|do|done|while|case|esac|export|local|return|echo|cd|ls|mkdir|rm|cp|mv|git|npm|npx|node|python|docker|curl",
    sql: "SELECT|FROM|WHERE|JOIN|LEFT|RIGHT|INNER|OUTER|ON|GROUP|BY|ORDER|LIMIT|INSERT|INTO|VALUES|UPDATE|SET|DELETE|CREATE|TABLE|INDEX|AS|AND|OR|NOT|NULL|DISTINCT|HAVING|WITH",
    css: "important|from|to|media|keyframes|supports|layer|import|root|var|calc|clamp|min|max",
    yaml: "true|false|null|yes|no|on|off",
    json: "true|false|null"
  };

  const alias = {
    javascript: "js", jsx: "js", mjs: "js", cjs: "js",
    typescript: "ts", tsx: "ts",
    python: "py",
    bash: "sh", shell: "sh", zsh: "sh",
    yml: "yaml",
    html: "html", xml: "html", svg: "html"
  };
  const key = alias[lang] || lang;

  if (key === "html") {
    return escaped.replace(
      /(&lt;!--[\s\S]*?--&gt;)|(&lt;\/?[a-zA-Z][\w:-]*)|(\s[a-zA-Z_:][\w:.-]*)(=)(&quot;[^&]*?&quot;|&#39;[^&]*?&#39;)/g,
      (m, comment, tag, attr, eq, val) => {
        if (comment) return `<span class="tok-comment">${comment}</span>`;
        if (tag) return `<span class="tok-keyword">${tag}</span>`;
        if (attr) return `<span class="tok-attr">${attr}</span>${eq}<span class="tok-string">${val}</span>`;
        return m;
      }
    );
  }

  const kws = kwSets[key] || kwSets.js;
  const commentPattern =
    key === "py" || key === "sh" || key === "yaml"
      ? "#[^\\n]*"
      : key === "sql"
        ? "--[^\\n]*|\\/\\*[\\s\\S]*?\\*\\/"
        : "\\/\\/[^\\n]*|\\/\\*[\\s\\S]*?\\*\\/";

  const regex = new RegExp(
    `(${commentPattern})` +
      `|(&quot;(?:\\\\.|[^\\\\&]|&(?!quot;))*?&quot;|&#39;(?:\\\\.|[^\\\\&]|&(?!#39;))*?&#39;|\`(?:\\\\.|[^\\\\\`])*?\`)` +
      `|\\b(${kws})\\b` +
      `|\\b(\\d+(?:\\.\\d+)?(?:px|rem|em|%|ms|s)?)\\b` +
      `|\\b([a-zA-Z_][a-zA-Z0-9_]*)(?=\\()`,
    key === "sql" ? "gi" : "g"
  );

  return escaped.replace(regex, (m, comment, str, kw, num, fn) => {
    if (comment) return `<span class="tok-comment">${comment}</span>`;
    if (str) return `<span class="tok-string">${str}</span>`;
    if (kw) return `<span class="tok-keyword">${kw}</span>`;
    if (num) return `<span class="tok-number">${num}</span>`;
    if (fn) return `<span class="tok-fn">${fn}</span>`;
    return m;
  });
}

function parseInline(raw, footnotesMap, fnOrder) {
  const placeholders = [];
  const stash = (html) => {
    const id = `\u0000P${placeholders.length}\u0000`;
    placeholders.push(html);
    return id;
  };

  let s = raw;

  // 1. Inline code spans (protect before SmartyPants or formatting)
  s = s.replace(/`([^`]+)`/g, (_, code) => stash(`<code>${escapeHtml(code)}</code>`));

  // 2. Images: ![alt](src "title")
  s = s.replace(/!\[([^\]]*)\]\(([^)\s]+)(?:\s+"([^"]*)")?\)/g, (_, alt, src, title) => {
    const titleAttr = title ? ` title="${escapeHtml(title)}"` : "";
    return stash(`<img src="${sanitizeUrl(src)}" alt="${escapeHtml(alt)}" loading="lazy"${titleAttr}>`);
  });

  // 3. Links: [text](href "title")
  s = s.replace(/\[([^\]]+)\]\(([^)\s]+)(?:\s+"([^"]*)")?\)/g, (_, label, href, title) => {
    const safeHref = sanitizeUrl(href);
    const isExternal = /^https?:\/\//i.test(href.trim());
    const attrs = isExternal ? ' target="_blank" rel="noopener noreferrer"' : "";
    const titleAttr = title ? ` title="${escapeHtml(title)}"` : "";
    const renderedLabel = parseInlineFormatting(escapeHtml(label));
    return stash(`<a href="${safeHref}"${attrs}${titleAttr}>${renderedLabel}</a>`);
  });

  // 4. Footnote references: [^id]
  s = s.replace(/\[\^([a-zA-Z0-9_-]+)\]/g, (_, id) => {
    if (!footnotesMap.has(id)) return `[^${id}]`;
    let idx = fnOrder.indexOf(id);
    if (idx === -1) {
      fnOrder.push(id);
      idx = fnOrder.length - 1;
    }
    const num = idx + 1;
    return stash(
      `<sup class="fn-ref" id="fnref-${escapeHtml(id)}"><a href="#fn-${escapeHtml(id)}" aria-label="Footnote ${num}">${num}</a></sup>`
    );
  });

  // 5. Escape remaining HTML, apply SmartyPants, then inline formatting
  s = escapeHtml(s);
  s = parseInlineFormatting(s);

  // 6. Restore stashed HTML
  s = s.replace(/\u0000P(\d+)\u0000/g, (_, idx) => placeholders[Number(idx)]);
  return s;
}

function parseInlineFormatting(escapedText) {
  let s = smartyPants(escapedText);
  // Bold + italic
  s = s.replace(/\*\*\*([^*]+)\*\*\*/g, "<strong><em>$1</em></strong>");
  // Bold
  s = s.replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>");
  s = s.replace(/__([^_]+)__/g, "<strong>$1</strong>");
  // Italic
  s = s.replace(/(^|[^\w])\*([^*]+)\*(?!\w)/g, "$1<em>$2</em>");
  s = s.replace(/(^|[^\w])_([^_]+)_(?!\w)/g, "$1<em>$2</em>");
  // Strikethrough
  s = s.replace(/~~([^~]+)~~/g, "<del>$1</del>");
  // Highlight ==text==
  s = s.replace(/==([^=]+)==/g, "<mark>$1</mark>");
  // Keyboard <kbd> syntax via [[key]]? Keep clean; standard markdown only.
  return s;
}

function splitTableRow(line) {
  let trimmed = line.trim();
  if (trimmed.startsWith("|")) trimmed = trimmed.slice(1);
  if (trimmed.endsWith("|")) trimmed = trimmed.slice(0, -1);
  const cells = [];
  let cur = "";
  let inCode = false;
  for (let i = 0; i < trimmed.length; i++) {
    const ch = trimmed[i];
    if (ch === "`") {
      inCode = !inCode;
      cur += ch;
    } else if (ch === "\\" && trimmed[i + 1] === "|") {
      cur += "|";
      i++;
    } else if (ch === "|" && !inCode) {
      cells.push(cur.trim());
      cur = "";
    } else {
      cur += ch;
    }
  }
  cells.push(cur.trim());
  return cells;
}

export function renderMarkdown(markdownText) {
  const lines = markdownText.replace(/\r\n?/g, "\n").split("\n");

  // Pre-scan footnote definitions: [^id]: text
  const footnotesMap = new Map();
  const bodyLines = [];
  for (let i = 0; i < lines.length; i++) {
    const fnMatch = lines[i].match(/^\[\^([a-zA-Z0-9_-]+)\]:\s*(.*)$/);
    if (fnMatch) {
      const id = fnMatch[1];
      let text = fnMatch[2];
      while (i + 1 < lines.length && /^\s{2,}\S/.test(lines[i + 1])) {
        i++;
        text += " " + lines[i].trim();
      }
      footnotesMap.set(id, text.trim());
    } else {
      bodyLines.push(lines[i]);
    }
  }

  const fnOrder = [];
  const headings = [];
  const usedIds = new Set();
  const out = [];

  const uniqueId = (text) => {
    let base = slugify(text);
    let id = base;
    let n = 2;
    while (usedIds.has(id)) {
      id = `${base}-${n++}`;
    }
    usedIds.add(id);
    return id;
  };

  let i = 0;
  while (i < bodyLines.length) {
    const line = bodyLines[i];
    const trimmed = line.trim();

    // Blank line
    if (!trimmed) {
      i++;
      continue;
    }

    // Fenced code block
    const fenceMatch = line.match(/^(`{3,}|~{3,})\s*([^\s]*)\s*$/);
    if (fenceMatch) {
      const fence = fenceMatch[1];
      const lang = fenceMatch[2] || "";
      const codeLines = [];
      i++;
      while (i < bodyLines.length && !bodyLines[i].startsWith(fence)) {
        codeLines.push(bodyLines[i]);
        i++;
      }
      if (i < bodyLines.length) i++;
      const rawCode = codeLines.join("\n");
      const highlighted = highlightCode(rawCode, lang);
      out.push(`<pre><code>${highlighted}</code></pre>`);
      continue;
    }

    // Horizontal rule
    if (/^(?:---+|___+|\*\*\*+)$/.test(trimmed)) {
      out.push("<hr>");
      i++;
      continue;
    }

    // Headings
    const hMatch = line.match(/^(#{1,6})\s+(.+?)\s*#*$/);
    if (hMatch) {
      const level = hMatch[1].length;
      const rawHeading = hMatch[2].trim();
      const id = uniqueId(rawHeading);
      const htmlHeading = parseInline(rawHeading, footnotesMap, fnOrder);
      headings.push({ level, id, text: rawHeading });
      out.push(`<h${level} id="${id}">${htmlHeading}</h${level}>`);
      i++;
      continue;
    }

    // Blockquote or GitHub-style Callout (> [!NOTE], > [!TIP], > [!WARNING])
    if (/^>\s?/.test(line)) {
      const quoteLines = [];
      while (i < bodyLines.length && /^>\s?/.test(bodyLines[i])) {
        quoteLines.push(bodyLines[i].replace(/^>\s?/, ""));
        i++;
      }
      const calloutMatch = quoteLines[0].match(/^\[!(NOTE|TIP|WARNING|IMPORTANT|CAUTION)\]\s*(.*)$/i);
      if (calloutMatch) {
        const type = calloutMatch[1].toLowerCase();
        const label = calloutMatch[2].trim() || calloutMatch[1].charAt(0).toUpperCase() + calloutMatch[1].slice(1).toLowerCase();
        const bodyMd = quoteLines.slice(1).join("\n").trim();
        const innerHtml = bodyMd ? renderBlockParagraphs(bodyMd, footnotesMap, fnOrder) : "";
        out.push(
          `<aside class="callout callout-${type}">` +
            `<div class="callout-title">${escapeHtml(label)}</div>` +
            `<div class="callout-body">${innerHtml}</div>` +
          `</aside>`
        );
      } else {
        const innerHtml = renderBlockParagraphs(quoteLines.join("\n"), footnotesMap, fnOrder);
        out.push(`<blockquote>${innerHtml}</blockquote>`);
      }
      continue;
    }

    // Table (header row + separator row)
    if (
      line.includes("|") &&
      i + 1 < bodyLines.length &&
      /^\s*\|?\s*:?-{2,}:?\s*(?:\|\s*:?-{2,}:?\s*)+\|?\s*$/.test(bodyLines[i + 1])
    ) {
      const headers = splitTableRow(line);
      const alignRow = splitTableRow(bodyLines[i + 1]);
      const aligns = alignRow.map((cell) => {
        const left = cell.startsWith(":");
        const right = cell.endsWith(":");
        if (left && right) return "center";
        if (right) return "right";
        return "left";
      });
      i += 2;
      const rows = [];
      while (i < bodyLines.length && bodyLines[i].trim() && bodyLines[i].includes("|")) {
        rows.push(splitTableRow(bodyLines[i]));
        i++;
      }
      const thead =
        "<thead><tr>" +
        headers
          .map((h, idx) => `<th style="text-align:${aligns[idx] || "left"}">${parseInline(h, footnotesMap, fnOrder)}</th>`)
          .join("") +
        "</tr></thead>";
      const tbody =
        "<tbody>" +
        rows
          .map(
            (r) =>
              "<tr>" +
              headers
                .map((_, idx) => `<td style="text-align:${aligns[idx] || "left"}">${parseInline(r[idx] || "", footnotesMap, fnOrder)}</td>`)
                .join("") +
              "</tr>"
          )
          .join("") +
        "</tbody>";
      out.push(`<div class="table-wrap"><table>${thead}${tbody}</table></div>`);
      continue;
    }

    // Task list or Unordered list
    if (/^\s*[-*+]\s+/.test(line)) {
      const items = [];
      let isTaskList = false;
      while (i < bodyLines.length && /^\s*[-*+]\s+/.test(bodyLines[i])) {
        let itemText = bodyLines[i].replace(/^\s*[-*+]\s+/, "");
        while (
          i + 1 < bodyLines.length &&
          bodyLines[i + 1].trim() &&
          !/^\s*[-*+]\s+/.test(bodyLines[i + 1]) &&
          !/^\s*\d+\.\s+/.test(bodyLines[i + 1]) &&
          !/^(#{1,6}\s|>\s?|```|~~~|---+|___+|\*\*\*+)/.test(bodyLines[i + 1].trim())
        ) {
          i++;
          itemText += " " + bodyLines[i].trim();
        }
        const taskMatch = itemText.match(/^\[([ xX])\]\s+(.*)$/);
        if (taskMatch) {
          isTaskList = true;
          const checked = taskMatch[1].toLowerCase() === "x";
          items.push({ task: true, checked, text: taskMatch[2] });
        } else {
          items.push({ task: false, text: itemText });
        }
        i++;
      }
      const ulClass = isTaskList ? ' class="task-list"' : "";
      const lis = items
        .map((it) => {
          if (it.task) {
            const checkedAttr = it.checked ? " checked" : "";
            const doneClass = it.checked ? " is-done" : "";
            return (
              `<li class="task-item${doneClass}">` +
                `<input type="checkbox" class="task-check"${checkedAttr} disabled aria-label="${it.checked ? "Completed" : "Incomplete"}">` +
                `<span class="task-label">${parseInline(it.text, footnotesMap, fnOrder)}</span>` +
              `</li>`
            );
          }
          return `<li>${parseInline(it.text, footnotesMap, fnOrder)}</li>`;
        })
        .join("");
      out.push(`<ul${ulClass}>${lis}</ul>`);
      continue;
    }

    // Ordered list
    if (/^\s*\d+\.\s+/.test(line)) {
      const items = [];
      while (i < bodyLines.length && /^\s*\d+\.\s+/.test(bodyLines[i])) {
        let itemText = bodyLines[i].replace(/^\s*\d+\.\s+/, "");
        while (
          i + 1 < bodyLines.length &&
          bodyLines[i + 1].trim() &&
          !/^\s*\d+\.\s+/.test(bodyLines[i + 1]) &&
          !/^\s*[-*+]\s+/.test(bodyLines[i + 1]) &&
          !/^(#{1,6}\s|>\s?|```|~~~|---+|___+|\*\*\*+)/.test(bodyLines[i + 1].trim())
        ) {
          i++;
          itemText += " " + bodyLines[i].trim();
        }
        items.push(`<li>${parseInline(itemText, footnotesMap, fnOrder)}</li>`);
        i++;
      }
      out.push(`<ol>${items.join("")}</ol>`);
      continue;
    }

    // Standalone image -> figure with figcaption if alt text exists
    const soleImg = trimmed.match(/^!\[([^\]]*)\]\(([^)\s]+)(?:\s+"([^"]*)")?\)$/);
    if (soleImg) {
      const alt = soleImg[1].trim();
      const src = sanitizeUrl(soleImg[2]);
      const caption = soleImg[3] || alt;
      out.push(
        `<figure>` +
          `<img src="${src}" alt="${escapeHtml(alt)}" loading="lazy">` +
          (caption ? `<figcaption>${parseInlineFormatting(escapeHtml(caption))}</figcaption>` : "") +
        `</figure>`
      );
      i++;
      continue;
    }

    // Paragraph (collect consecutive non-block lines)
    const paraLines = [];
    while (
      i < bodyLines.length &&
      bodyLines[i].trim() &&
      !/^(#{1,6}\s|>\s?|```|~~~|---+|___+|\*\*\*+|\s*[-*+]\s+|\s*\d+\.\s+)/.test(bodyLines[i])
    ) {
      if (
        bodyLines[i].includes("|") &&
        i + 1 < bodyLines.length &&
        /^\s*\|?\s*:?-{2,}:?\s*(?:\|\s*:?-{2,}:?\s*)+\|?\s*$/.test(bodyLines[i + 1])
      ) {
        break;
      }
      paraLines.push(bodyLines[i].trim());
      i++;
    }
    if (paraLines.length) {
      out.push(`<p>${parseInline(paraLines.join(" "), footnotesMap, fnOrder)}</p>`);
    }
  }

  // Append footnotes section if referenced
  if (fnOrder.length > 0) {
    const fnItems = fnOrder
      .map((id) => {
        const text = footnotesMap.get(id) || "";
        return (
          `<li id="fn-${escapeHtml(id)}">` +
            `<p>${parseInline(text, footnotesMap, fnOrder)} ` +
              `<a href="#fnref-${escapeHtml(id)}" class="fn-back" aria-label="Back to content">\u21A9</a>` +
            `</p>` +
          `</li>`
        );
      })
      .join("");
    out.push(`<section class="footnotes" aria-label="Footnotes"><hr><ol>${fnItems}</ol></section>`);
  }

  // Word count & reading time
  const plainWords = markdownText
    .replace(/```[\s\S]*?```/g, " ")
    .replace(/[#>*_`~\[\]()]/g, " ")
    .trim()
    .split(/\s+/)
    .filter(Boolean).length;
  const readingMinutes = Math.max(1, Math.round(plainWords / 220));

  return {
    html: out.join("\n"),
    headings,
    wordCount: plainWords,
    readingMinutes
  };
}

function renderBlockParagraphs(text, footnotesMap, fnOrder) {
  return text
    .split(/\n{2,}/)
    .map((chunk) => chunk.trim())
    .filter(Boolean)
    .map((chunk) => `<p>${parseInline(chunk.replace(/\n+/g, " "), footnotesMap, fnOrder)}</p>`)
    .join("");
}
