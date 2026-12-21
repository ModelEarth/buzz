// The talk circle's info icon (ⓘ, engine/js/talk-circle.js) opens its commands in page tabs (localsite/js/page-tabs.js):
// Weather, Voices, Locations and Music, each a README from engine/info/. WorldSeasons Spring carries those READMEs
// (src/spring.tsx), so the tabs fill in Buzz too, where the site's files aren't there to fetch. Both scripts put a README in
// its panel with window.loadMarkdown when a page has it (localsite.js); here it's this one, which renders the carried
// copy, or fetches any other README and renders that.

/** A little Markdown, as the READMEs use it: headings, paragraphs, lines ending in two spaces, lists, bold, italics, code and links. */
export function markdownHtml(md: string): string {
  const esc = (t: string) => t.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
  const inline = (t: string) => esc(t)
    .replace(/`([^`]+)`/g, "<code>$1</code>")
    .replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>")
    .replace(/(^|[^*])\*([^*\s][^*]*)\*/g, "$1<em>$2</em>")
    .replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, (_m, text, href) => /^(https?:|\/|#|\.)/.test(href) ? `<a href="${href}" target="_blank" rel="noopener">${text}</a>` : text);
  const out: string[] = [];
  let para: string[] = [], list: string[] = [];
  const flush = () => {
    if (para.length) out.push(`<p>${para.map((l, i) => inline(l.replace(/ {2,}$/, "")) + (i < para.length - 1 && / {2,}$/.test(l) ? "<br>" : "")).join(" ")}</p>`);
    if (list.length) out.push(`<ul>${list.map((l) => `<li>${inline(l)}</li>`).join("")}</ul>`);
    para = [];
    list = [];
  };
  for (const line of md.replace(/\r/g, "").split("\n")) {
    const h = line.match(/^(#{1,4})\s+(.*)$/), li = line.match(/^\s*[-*]\s+(.*)$/);
    if (!line.trim()) flush();
    else if (h) { flush(); out.push(`<h${h[1].length + 1}>${inline(h[2])}</h${h[1].length + 1}>`); }
    else if (li) { if (para.length) flush(); list.push(li[1]); }
    else { if (list.length) flush(); para.push(line); }
  }
  flush();
  return out.join("\n");
}

/** Puts window.loadMarkdown in place, unless the page has localsite's: READMEs named here (by their file name) come from
 *  the copies given, and others are fetched. */
export function useInfoReadmes(copies: Record<string, string>) {
  const w = window as unknown as { loadMarkdown?: (path: string, id: string) => void };
  if (typeof w.loadMarkdown === "function") return;
  w.loadMarkdown = (path: string, id: string) => {
    const into = (md: string) => { const el = document.getElementById(id); if (el) el.innerHTML = markdownHtml(md); };
    const name = /\/engine\/info\/([\w-]+)\.md$/.exec(path.split(/[?#]/)[0])?.[1];
    if (name && copies[name] != null) into(copies[name]);
    else fetch(path).then((r) => (r.ok ? r.text() : "")).then(into).catch(() => {});
  };
}
