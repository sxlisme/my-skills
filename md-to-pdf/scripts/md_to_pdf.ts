#!/usr/bin/env node

const fs = require("fs") as {
  existsSync(p: string): boolean;
  readFileSync(p: string, enc: string): string;
  writeFileSync(p: string, d: string | Buffer): void;
  mkdirSync(p: string, opts?: { recursive: boolean }): void;
};
const path = require("path") as {
  resolve(...p: string[]): string;
  join(...p: string[]): string;
  dirname(p: string): string;
  basename(p: string, ext?: string): string;
  extname(p: string): string;
};
const { Marked, parseInline } = require("marked") as {
  Marked: new () => {
    parse(md: string): string;
    use(ext: Record<string, unknown>): void;
  };
  parseInline(text: string): string;
};
const hljs = require("highlight.js") as {
  getLanguage(name: string): unknown;
  highlight(
    code: string,
    opts: { language: string; ignoreIllegals?: boolean }
  ): { value: string; language: string };
  highlightAuto(code: string): { value: string; language: string };
};

const HELP_TEXT =
  "Usage: npm run convert -- --input <file.md> [--output <file.pdf>]\n" +
  "Options:\n" +
  "  -i, --input   Input markdown file path (required)\n" +
  "  -o, --output  Output pdf file path (optional)\n" +
  "  -h, --help    Show this help message";

function parseArgs(argv: string[]): { input: string; output: string; help: boolean } {
  const args = { input: "", output: "", help: false };
  for (let i = 0; i < argv.length; i++) {
    if (argv[i] === "--help" || argv[i] === "-h") { args.help = true; continue; }
    if ((argv[i] === "--input" || argv[i] === "-i") && argv[i + 1]) { args.input = argv[++i]; continue; }
    if ((argv[i] === "--output" || argv[i] === "-o") && argv[i + 1]) { args.output = argv[++i]; continue; }
    throw new Error(`Unknown argument: ${argv[i]}`);
  }
  return args;
}

function buildHtml(md: string): string {
  const marked = new Marked();

  // Generate heading IDs to match TOC anchor links
  const headingIdMap: Record<string, number> = {};

  function headingId(text: string): string {
    // Strip inline markdown formatting for the ID
    const id = text
      .replace(/!\[[^\]]*\]\([^)]+\)/g, "")
      .replace(/\[([^\]]+)\]\([^)]+\)/g, "$1")
      .replace(/`([^`]+)`/g, "$1")
      .replace(/\*\*([^*]+)\*\*/g, "$1")
      .replace(/__([^_]+)__/g, "$1")
      .replace(/\*([^*]+)\*/g, "$1")
      .replace(/_([^_]+)_/g, "$1")
      .replace(/~~([^~]+)~~/g, "$1")
      .trim();

    if (headingIdMap[id] !== undefined) {
      headingIdMap[id]++;
      return `${id}-${headingIdMap[id]}`;
    }
    headingIdMap[id] = 0;
    return id;
  }

  // Use custom renderer with highlight.js — same pattern as md2pdf
  marked.use({
    renderer: {
      code(token: { text: string; lang?: string }): string {
        const code = token.text;
        const lang = token.lang || "";

        if (lang && hljs.getLanguage(lang)) {
          try {
            const r = hljs.highlight(code, { language: lang });
            return `<pre><code class="hljs language-${lang}">${r.value}</code></pre>`;
          } catch { /* fallthrough */ }
        }
        try {
          const r = hljs.highlightAuto(code);
          const detected = r.language || "";
          return `<pre><code class="hljs language-${detected}">${r.value}</code></pre>`;
        } catch { /* fallthrough */ }
        return `<pre><code class="hljs">${code}</code></pre>`;
      },
      heading(token: { raw: string; depth: number; text: string }): string {
        const id = headingId(token.text);
        const tag = `h${token.depth}`;
        const content = parseInline(token.text);
        return `<${tag} id="${id}">${content}</${tag}>`;
      },
    },
  });

  const html = marked.parse(md);

  // Inline CSS from npm packages
  const gmcssPath = path.resolve(__dirname, "..", "node_modules", "github-markdown-css", "github-markdown.css");
  const hljsThemePath = path.resolve(__dirname, "..", "node_modules", "highlight.js", "styles", "github.css");

  let gmcss = "";
  try { gmcss = fs.readFileSync(gmcssPath, "utf8"); } catch { /* fallback CDN */ }
  let hlcss = "";
  try { hlcss = fs.readFileSync(hljsThemePath, "utf8"); } catch { /* fallback CDN */ }

  return `<!DOCTYPE html>
<html lang="zh-CN">
<head>
<meta charset="UTF-8">
<title>Document</title>
${gmcss ? `<style>${gmcss}</style>` : '<link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/github-markdown-css/github-markdown.css">'}
${hlcss ? `<style>${hlcss}</style>` : '<link rel="stylesheet" href="https://cdn.jsdelivr.net/gh/highlightjs/cdn-release@11.9.0/build/styles/github.min.css">'}
<style>
  * { margin: 0; padding: 0; box-sizing: border-box; }
  body {
    font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Helvetica, Arial, sans-serif;
    font-size: 12px;
    line-height: 1.6;
    color: #24292e;
  }
  .markdown-body {
    max-width: 100%;
    padding: 20px 30px;
    font-size: 11px;
  }
  .markdown-body h1 { font-size: 20px !important; margin: 12px 0 10px !important; border-bottom: none !important; padding-bottom: 0 !important; font-weight: 600 !important; }
  .markdown-body h2 { font-size: 16px !important; margin: 10px 0 8px !important; }
  .markdown-body h3 { font-size: 14px !important; margin: 8px 0 6px !important; }
  .markdown-body h4 { font-size: 13px !important; margin: 6px 0 4px !important; }
  .markdown-body h5 { font-size: 12px !important; margin: 6px 0 4px !important; }
  .markdown-body h6 { font-size: 12px !important; margin: 6px 0 4px !important; color: #586069 !important; }
  .markdown-body p { margin: 4px 0 8px; }
  .markdown-body ul, .markdown-body ol { margin: 4px 0 8px 20px; }
  .markdown-body li { margin: 2px 0; }
  .markdown-body blockquote {
    margin: 6px 0; padding: 6px 14px;
    border-left: 4px solid #dfe2e5; color: #586069; background: #f6f8fa;
  }
  .markdown-body table {
    border-collapse: collapse; margin: 6px 0 10px; width: 100%; font-size: 11px;
  }
  .markdown-body table th, .markdown-body table td {
    border: 1px solid #dfe2e5; padding: 5px 10px; text-align: left;
  }
  .markdown-body table th { background: #f6f8fa; font-weight: 600; }
  .markdown-body table tr:nth-child(2n) { background: #f6f8fa; }
  .markdown-body pre {
    background: #f6f8fa; border: 1px solid #e1e4e8; border-radius: 4px;
    padding: 10px 14px; margin: 6px 0 10px; overflow-x: auto;
  }
  .markdown-body code { font-family: "SFMono-Regular", Consolas, "Liberation Mono", Menlo, Courier, monospace; font-size: 11px; }
  .markdown-body p code, .markdown-body li code {
    background: rgba(27,31,35,0.05); padding: 2px 5px; border-radius: 3px;
  }
  .markdown-body hr { border: 0 !important; background: none !important; border-top: 1px solid #d1d9e0 !important; margin: 12px 0 !important; box-shadow: none !important; height: 1px !important; padding: 0 !important; overflow: hidden !important; }
  .markdown-body a { color: #0366d6; text-decoration: none; }
  .markdown-body img { max-width: 100%; }
  .markdown-body pre code { background: none; padding: 0; border: 0; }
  @page { size: A4; margin: 15mm 12mm; }
  @media print {
    body { -webkit-print-color-adjust: exact; print-color-adjust: exact; }
  }
</style>
</head>
<body>
<div class="markdown-body">
${html}
</div>
</body>
</html>`;
}

async function convert(inputPath: string, outputPath: string): Promise<void> {
  const md = fs.readFileSync(inputPath, "utf8");
  const html = buildHtml(md);

  const outDir = path.dirname(outputPath);
  if (!fs.existsSync(outDir)) fs.mkdirSync(outDir, { recursive: true });

  const tmpHtml = path.join(outDir, ".md2pdf_tmp.html");
  fs.writeFileSync(tmpHtml, html);

  try {
    const { chromium } = require("playwright") as {
      chromium: { launch(opts?: Record<string, unknown>): Promise<{
        newPage(): Promise<{
          goto(url: string): Promise<void>;
          pdf(opts?: Record<string, unknown>): Promise<Buffer>;
          close(): Promise<void>;
        }>;
        close(): Promise<void>;
      }> };
    };

    const browser = await chromium.launch({ headless: true });
    const page = await browser.newPage();
    await page.goto(`file://${tmpHtml}`);
    await new Promise((r) => setTimeout(r, 500));

    const pdf = await page.pdf({
      format: "A4",
      printBackground: true,
      margin: { top: "15mm", right: "12mm", bottom: "15mm", left: "12mm" },
    });

    fs.writeFileSync(outputPath, pdf);
    await page.close();
    await browser.close();
  } finally {
    try { fs.writeFileSync(tmpHtml, ""); } catch { /* ignore */ }
  }
}

async function main(): Promise<void> {
  const args = parseArgs(process.argv.slice(2));
  if (args.help) { console.log(HELP_TEXT); return; }
  if (!args.input) { console.log(HELP_TEXT); throw new Error("Missing required argument: --input"); }

  const inputPath = path.resolve(process.cwd(), args.input);
  const defaultOutput = path.join(
    path.dirname(inputPath),
    `${path.basename(inputPath, path.extname(inputPath))}.pdf`
  );
  const outputPath = path.resolve(process.cwd(), args.output || defaultOutput);

  await convert(inputPath, outputPath);
  console.log(`PDF generated: ${outputPath}`);
}

main().catch((error: unknown) => {
  const msg = error instanceof Error ? error.message : String(error);
  console.error(`Failed to convert markdown to PDF: ${msg}`);
  process.exit(1);
});
