// Renders the audit as one HTML page the client can read: what the brand looks like
// online today, and where it is inconsistent.
const esc = (s = '') => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const ink = (hex) => {
  const n = parseInt(hex.slice(1), 16);
  const [r, g, b] = [n >> 16, (n >> 8) & 255, n & 255];
  return (r * 299 + g * 587 + b * 114) / 1000 > 150 ? '#111' : '#fff';
};

export function renderReport(audit, brand) {
  const a = audit.analysis;
  const home = audit.pages[0];
  const sev = { high: 'High', medium: 'Medium', low: 'Low' };
  const counts = ['high', 'medium', 'low'].map((s) => a.issues.filter((i) => i.severity === s).length);

  const issues = a.issues.map((i) => `
    <li class="issue ${i.severity}"><span class="tag">${sev[i.severity]}</span><span class="area">${esc(i.area)}</span>
      <span>${esc(i.text)}${i.detail?.pairs ? `<ul class="sub">${i.detail.pairs.map((p) => `<li>${esc(p)}</li>`).join('')}</ul>` : ''}</span></li>`).join('');

  const clusters = a.colour.clusters.filter((c) => c.share >= 0.3).slice(0, 18).map((c) => `
    <div class="cluster">
      <div class="sw" style="background:${c.hex};color:${ink(c.hex)}"><b>${c.hex}</b><span>${c.share}% of colour use</span></div>
      <div class="members">${c.members.slice(0, 8).map((m) => `<i title="${m.hex}" style="background:${m.hex}"></i>`).join('')}${c.members.length > 1 ? `<small>${c.members.length} shades</small>` : ''}</div>
      <small>${['text', 'background', 'border', 'fill'].filter((r) => c.roles[r]).map((r) => r).join(' · ')}</small>
    </div>`).join('');

  const pairs = a.contrast.pairs.filter((p) => p.chars >= 8).slice(0, 24).map((p) => `
    <tr class="${p.pass ? '' : 'fail'}"><td><span class="chip" style="color:${p.fg};background:${p.bg}">Aa ${esc(p.sample.slice(0, 26))}</span></td>
      <td>${p.fg} on ${p.bg}</td><td>${p.ratio}:1</td><td>${p.pass ? 'Pass' : `Fails (needs ${p.need}:1)`}</td><td>${p.chars}</td></tr>`).join('');

  const fonts = a.typography.families.filter((f) => !f.icon && f.chars > 20).map((f) => `
    <div class="font">
      <div class="spec" style="font-family:${esc(f.stack)}">${esc(f.family)}<br><span>The quick brown fox, 0123456789</span></div>
      <dl><dt>Share of text</dt><dd>${f.share}%</dd>
      <dt>Weights</dt><dd>${Object.keys(f.weights).sort().join(', ')}</dd>
      <dt>Sizes</dt><dd>${Object.keys(f.sizes).map(Number).sort((x, y) => x - y).join(', ')} px</dd>
      <dt>Used in</dt><dd>${Object.entries(f.tags).sort((x, y) => y[1] - x[1]).slice(0, 6).map(([t]) => t).join(', ')}</dd>
      ${f.system ? '<dt>Note</dt><dd>System or fallback font</dd>' : ''}</dl>
    </div>`).join('');

  const maxSize = Math.max(...Object.values(a.typography.sizeUse));
  const sizes = a.typography.sizes.map((s) => `<div class="bar"><span style="font-size:${Math.min(s, 64)}px">Aa</span><i style="width:${Math.max(2, (a.typography.sizeUse[s] / maxSize) * 100)}%"></i><b>${s}px</b></div>`).join('');

  const spVals = Object.entries(a.spacing.values).map(([v, n]) => [Number(v), n]).filter(([, n]) => n >= 3).sort((x, y) => x[0] - y[0]);
  const spMax = Math.max(...spVals.map(([, n]) => n));
  const spacing = spVals.map(([v, n]) => `<div class="col ${v % a.spacing.base ? 'off' : ''}" title="${v}px used ${n} times"><i style="height:${Math.max(3, (n / spMax) * 120)}px"></i><b>${v}</b></div>`).join('');

  const buttons = a.buttons.slice(0, 10).map((b) => `
    <div class="btn-sample"><span style="background:${b.background === 'image' ? '#ccc' : b.background};color:${b.color};border-radius:${b.radius};font-family:'${esc(b.font)}';font-weight:${b.weight};text-transform:${b.transform};font-size:${b.size}px">${esc(b.text || 'Button')}</span>
    <small>${b.count}× · ${b.background} · radius ${b.radius}</small></div>`).join('');

  const logos = audit.logos.filter((l) => l.file).map((l) => `
    <figure class="logo"><div class="lw"><img src="${esc(l.file)}" alt=""></div><div class="ld"><img src="${esc(l.file)}" alt=""></div>
      <figcaption>${esc(l.kind)} · ${esc(l.format || '')}${l.width ? ` · shown at ${l.width}×${l.height}` : ''}${l.where ? ` · ${l.where}` : ''}${l.sizes ? ` · ${esc(l.sizes)}` : ''}</figcaption></figure>`).join('');

  const copyBlock = (title, list) => list.length ? `<div><h4>${title}</h4><ul>${list.slice(0, 10).map((t) => `<li>${esc(t.slice(0, 160))}</li>`).join('')}</ul></div>` : '';
  const allCopy = (k) => [...new Set(audit.pages.flatMap((p) => p.copy[k]))];
  const v = a.voice;

  const shots = audit.pages.map((p) => `<figure><img src="${esc(p.screens.desktop)}" alt=""><figcaption>${esc(new URL(p.url).pathname)}</figcaption></figure>`).join('');

  // Load the site's own web fonts so the specimens show the real typefaces.
  const faces = new Map();
  for (const p of audit.pages) for (const f of p.fontFaces || []) faces.set(`${f.family}|${f.weight}|${f.style}`, f);
  const fontFaceCss = [...faces.values()].map((f) => `@font-face { font-family: "${esc(f.family)}"; font-weight: ${esc(f.weight)}; font-style: ${esc(f.style)}; src: ${f.src}; font-display: block; }`).join('\n');

  return `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><title>${esc(brand.name)}: website brand audit</title>
<style>
${fontFaceCss}
  :root { --ink:#16181d; --muted:#5d6470; --line:#e3e5e8; --bg:#fafaf9; --high:#b42318; --medium:#b54708; --low:#475467; }
  * { box-sizing:border-box } body { margin:0; font:15px/1.5 system-ui, -apple-system, 'Segoe UI', sans-serif; color:var(--ink); background:var(--bg) }
  main { max-width:1200px; margin:0 auto; padding:48px 32px 96px }
  h1 { font-size:40px; line-height:1.1; margin:0 0 8px } h2 { font-size:24px; margin:64px 0 16px; padding-top:24px; border-top:1px solid var(--line) } h4 { margin:0 0 8px; font-size:13px; text-transform:uppercase; letter-spacing:.06em; color:var(--muted) }
  .lede { color:var(--muted); max-width:760px } small { color:var(--muted); font-size:12px }
  .stats { display:flex; gap:12px; flex-wrap:wrap; margin:24px 0 } .stat { background:#fff; border:1px solid var(--line); border-radius:8px; padding:12px 16px; min-width:140px } .stat b { display:block; font-size:28px }
  .issues { list-style:none; padding:0; margin:0; display:grid; gap:8px } .issue { display:grid; grid-template-columns:80px 120px 1fr; gap:12px; background:#fff; border:1px solid var(--line); border-left:4px solid var(--low); border-radius:6px; padding:10px 14px }
  .issue.high { border-left-color:var(--high) } .issue.medium { border-left-color:var(--medium) } .tag { font-weight:600 } .high .tag { color:var(--high) } .medium .tag { color:var(--medium) } .area { color:var(--muted); text-transform:capitalize } .sub { margin:6px 0 0; padding-left:18px; font-size:13px; color:var(--muted) }
  .shots { display:grid; grid-template-columns:3fr 1fr; gap:16px; align-items:start } .shots img, .pages img { width:100%; border:1px solid var(--line); border-radius:6px; display:block }
  .pages { display:grid; grid-template-columns:repeat(3, 1fr); gap:12px } figure { margin:0 } figcaption { font-size:12px; color:var(--muted); margin-top:4px }
  .clusters { display:grid; grid-template-columns:repeat(auto-fill, minmax(170px, 1fr)); gap:12px } .cluster { background:#fff; border:1px solid var(--line); border-radius:8px; padding:8px }
  .sw { height:96px; border-radius:6px; padding:10px; display:flex; flex-direction:column; justify-content:space-between; font-size:12px; border:1px solid rgba(0,0,0,.06) } .sw b { font-size:14px }
  .members { display:flex; gap:3px; align-items:center; margin:8px 0 4px } .members i { width:18px; height:18px; border-radius:4px; border:1px solid rgba(0,0,0,.1) } .members small { margin-left:6px }
  table { border-collapse:collapse; width:100%; background:#fff; border:1px solid var(--line) } td, th { text-align:left; padding:8px 10px; border-bottom:1px solid var(--line); font-size:13px } tr.fail td { background:#fff4f2 } tr.fail td:nth-child(4) { color:var(--high); font-weight:600 }
  .chip { display:inline-block; padding:6px 10px; border-radius:4px; border:1px solid var(--line); font-size:14px; white-space:nowrap }
  .fonts { display:grid; grid-template-columns:repeat(auto-fill, minmax(340px, 1fr)); gap:12px } .font { background:#fff; border:1px solid var(--line); border-radius:8px; padding:16px } .spec { font-size:30px; line-height:1.15; margin-bottom:12px } .spec span { font-size:16px; color:var(--muted) }
  dl { display:grid; grid-template-columns:110px 1fr; gap:4px 8px; margin:0; font-size:13px } dt { color:var(--muted) } dd { margin:0 }
  .bar { display:grid; grid-template-columns:90px 1fr 60px; align-items:center; gap:12px; border-bottom:1px solid var(--line); padding:4px 0 } .bar span { line-height:1; overflow:hidden } .bar i { display:block; height:8px; background:var(--ink); border-radius:4px }
  .spacing { display:flex; align-items:flex-end; gap:6px; background:#fff; border:1px solid var(--line); border-radius:8px; padding:16px; overflow-x:auto } .col { display:flex; flex-direction:column; align-items:center; gap:4px; font-size:11px } .col i { width:18px; background:var(--ink); border-radius:3px 3px 0 0 } .col.off i { background:var(--medium) } .col.off b { color:var(--medium) }
  .btns { display:flex; flex-wrap:wrap; gap:16px } .btn-sample { display:flex; flex-direction:column; gap:6px; align-items:flex-start } .btn-sample span { padding:12px 22px; border:1px solid rgba(0,0,0,.08); display:inline-block }
  .logos { display:grid; grid-template-columns:repeat(auto-fill, minmax(260px, 1fr)); gap:12px } .logo { background:#fff; border:1px solid var(--line); border-radius:8px; overflow:hidden } .lw, .ld { height:110px; display:flex; align-items:center; justify-content:center; padding:16px } .ld { background:#16181d } .logo img { max-width:100%; max-height:78px } .logo figcaption { padding:8px 12px }
  .copy { display:grid; grid-template-columns:repeat(2, 1fr); gap:24px } .copy ul { margin:0; padding-left:18px; font-size:14px } .copy li { margin-bottom:4px }
  code { font-size:12px; background:#f0f1f3; padding:1px 4px; border-radius:3px }
</style></head>
<body><main>
  <small>Website brand audit · ${esc(audit.site)} · ${audit.auditedAt.slice(0, 10)}</small>
  <h1>${esc(brand.name)}: how the brand shows up online today</h1>
  <p class="lede">We read ${audit.pages.length} pages of the live site and pulled out every colour, font, text size, spacing value, button style, logo file and headline. This page shows what is there and where it is inconsistent. It is the evidence for the keep, fix or replace decisions in <code>AUDIT.md</code>.</p>
  <div class="stats">
    <div class="stat"><b>${a.colour.distinctColours}</b>distinct colour values</div>
    <div class="stat"><b>${a.typography.groups.filter((f) => f.share >= 1).length}</b>font families${a.typography.groups.some((g) => g.members.length > 1) ? ` (loaded as ${a.typography.families.filter((f) => !f.icon && f.share >= 1).length})` : ''}</div>
    <div class="stat"><b>${a.typography.sizes.length}</b>text sizes</div>
    <div class="stat"><b>${a.contrast.failing}</b>failing contrast pairs</div>
    <div class="stat"><b>${counts[0]} / ${counts[1]} / ${counts[2]}</b>high / medium / low issues</div>
  </div>

  <h2>What is inconsistent</h2>
  <ul class="issues">${issues || '<li>No inconsistencies found.</li>'}</ul>

  <h2>The site today</h2>
  <div class="shots"><figure><img src="${esc(home.screens.full || home.screens.desktop)}" alt=""><figcaption>Home, desktop</figcaption></figure>
  ${home.screens.mobile ? `<figure><img src="${esc(home.screens.mobile)}" alt=""><figcaption>Home, mobile</figcaption></figure>` : ''}</div>
  <h4 style="margin-top:24px">Pages audited</h4>
  <div class="pages">${shots}</div>

  <h2>Colour</h2>
  <p class="lede">Colours grouped by how close they look. A group with several shades usually means the same colour was typed in slightly differently in different places.</p>
  <div class="clusters">${clusters}</div>

  <h2>Text contrast</h2>
  <p class="lede">Every text colour on its real background, by how much text uses it. WCAG AA needs 4.5:1 for body text and 3:1 for large text.</p>
  <table><tr><th>Sample</th><th>Pair</th><th>Ratio</th><th>WCAG AA</th><th>Characters</th></tr>${pairs}</table>

  <h2>Typography</h2>
  <div class="fonts">${fonts}</div>
  <h4 style="margin-top:24px">Text sizes in use, by amount of text</h4>
  ${sizes}

  <h2>Spacing</h2>
  <p class="lede">Padding, margin and gap values across the site. ${a.spacing.onGrid}% sit on a ${a.spacing.base} px grid; off-grid values are in orange.</p>
  <div class="spacing">${spacing}</div>
  <p><small>Corner radii in use: ${Object.entries(a.spacing.radii).filter(([, n]) => n >= 3).map(([r, n]) => `${r}${r === 'pill' ? '' : 'px'} (${n})`).join(', ') || 'none'}</small></p>

  <h2>Buttons</h2>
  <div class="btns">${buttons || '<p>No buttons found.</p>'}</div>

  <h2>Logo and icon files</h2>
  <p class="lede">The files the site actually serves, on light and dark. Downloaded to <code>audit/logos/</code>.</p>
  <div class="logos">${logos}</div>

  <h2>Words</h2>
  <p class="lede">Body copy averages ${v.avgWordsPerSentence} words a sentence. "We/our" appears ${v.we} times and "you/your" ${v.you} times; ${v.exclamations} exclamation marks. Button casing: ${Object.entries(v.buttonCasing).map(([k, n]) => `${k} ${n}`).join(', ') || 'n/a'}.</p>
  <div class="copy">
    ${copyBlock('Headlines', [...allCopy('h1'), ...allCopy('h2')])}
    ${copyBlock('Buttons and calls to action', allCopy('buttons'))}
    ${copyBlock('Navigation', allCopy('nav'))}
    ${copyBlock('Body copy', allCopy('paragraphs'))}
  </div>
</main></body></html>`;
}
