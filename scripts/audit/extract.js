// In-page extractor for the existing-brand site audit.
// Runs inside a browser page (Playwright's page.evaluate, or pasted into DevTools)
// and returns what the brand looks and sounds like on that page, as plain JSON.
// Kept dependency-free so it works in any browser.
() => {
  const MAX_ELEMENTS = 8000;
  const toHex = (c) => {
    const m = c && c.match(/rgba?\(([^)]+)\)/);
    if (!m) return null;
    const [r, g, b, a = '1'] = m[1].split(/[ ,/]+/).filter(Boolean);
    if (Number(a) < 0.5) return null; // mostly transparent: ignore
    return '#' + [r, g, b].map((v) => Math.round(Number(v)).toString(16).padStart(2, '0')).join('');
  };
  const bump = (obj, key, n = 1) => { if (key != null) obj[key] = (obj[key] || 0) + n; };
  const visible = (el, cs) => {
    if (cs.display === 'none' || cs.visibility === 'hidden' || Number(cs.opacity) === 0) return false;
    const r = el.getBoundingClientRect();
    return r.width > 0 && r.height > 0;
  };
  const ownText = (el) => [...el.childNodes].filter((n) => n.nodeType === 3).map((n) => n.textContent).join(' ').replace(/\s+/g, ' ').trim();
  const firstFamily = (ff) => (ff || '').split(',')[0].replace(/["']/g, '').trim();

  // Effective background: walk up until a solid background colour is found.
  const bgCache = new Map();
  const effectiveBg = (el) => {
    let node = el;
    const path = [];
    while (node && node.nodeType === 1) {
      if (bgCache.has(node)) { const v = bgCache.get(node); path.forEach((p) => bgCache.set(p, v)); return v; }
      path.push(node);
      const cs = getComputedStyle(node);
      if (cs.backgroundImage && cs.backgroundImage !== 'none' && !cs.backgroundImage.startsWith('linear-gradient')) {
        path.forEach((p) => bgCache.set(p, 'image')); return 'image';
      }
      const hex = toHex(cs.backgroundColor);
      if (hex) { path.forEach((p) => bgCache.set(p, hex)); return hex; }
      node = node.parentElement;
    }
    path.forEach((p) => bgCache.set(p, '#ffffff'));
    return '#ffffff';
  };

  const colors = {}; // hex -> { text, background, border, fill }
  const addColor = (hex, role, n = 1) => { if (!hex) return; colors[hex] ??= { text: 0, background: 0, border: 0, fill: 0 }; colors[hex][role] += n; };
  const fonts = {};  // family -> { chars, elements, weights:{}, sizes:{}, tags:{} , stack }
  const fontSizes = {}, lineHeights = {}, spacing = {}, radii = {}, letterSpacing = {}, textTransforms = {};
  const pairs = {};  // "fg|bg|large" -> { fg, bg, large, chars, sample }
  const buttons = [];

  const els = [...document.body.querySelectorAll('*')].slice(0, MAX_ELEMENTS);
  for (const el of els) {
    if (['SCRIPT', 'STYLE', 'NOSCRIPT', 'TEMPLATE', 'META', 'LINK', 'BR'].includes(el.tagName)) continue;
    const cs = getComputedStyle(el);
    if (!visible(el, cs)) continue;
    const rect = el.getBoundingClientRect();

    const bg = toHex(cs.backgroundColor);
    // Weight backgrounds by area, capped so one full-page wrapper doesn't drown out everything else.
    if (bg) addColor(bg, 'background', Math.min(20, Math.max(1, Math.round((rect.width * rect.height) / 10000))));
    for (const side of ['Top', 'Right', 'Bottom', 'Left']) {
      if (parseFloat(cs[`border${side}Width`]) >= 1 && cs[`border${side}Style`] !== 'none') addColor(toHex(cs[`border${side}Color`]), 'border');
    }
    if (el.namespaceURI === 'http://www.w3.org/2000/svg') addColor(toHex(cs.fill), 'fill');

    for (const prop of ['paddingTop', 'paddingRight', 'paddingBottom', 'paddingLeft', 'marginTop', 'marginBottom', 'rowGap', 'columnGap']) {
      const v = parseFloat(cs[prop]);
      if (v > 0 && v < 400) bump(spacing, Math.round(v));
    }
    const rad = parseFloat(cs.borderTopLeftRadius);
    if (rad > 0) bump(radii, rad >= 999 ? 'pill' : Math.round(rad));

    const text = ownText(el);
    if (text.length > 1 && el.namespaceURI !== 'http://www.w3.org/2000/svg') {
      const fg = toHex(cs.color);
      const size = parseFloat(cs.fontSize);
      const weight = Number(cs.fontWeight) || 400;
      addColor(fg, 'text', text.length);
      const fam = firstFamily(cs.fontFamily);
      fonts[fam] ??= { chars: 0, elements: 0, weights: {}, sizes: {}, tags: {}, stack: cs.fontFamily };
      const f = fonts[fam];
      f.chars += text.length; f.elements++; bump(f.weights, weight); bump(f.sizes, Math.round(size)); bump(f.tags, el.tagName.toLowerCase());
      if (size > 0) bump(fontSizes, Math.round(size), text.length);
      if (cs.lineHeight !== 'normal') bump(lineHeights, (parseFloat(cs.lineHeight) / size).toFixed(2));
      if (cs.letterSpacing !== 'normal') bump(letterSpacing, cs.letterSpacing);
      if (cs.textTransform !== 'none') bump(textTransforms, cs.textTransform);
      const bgEff = effectiveBg(el);
      if (fg && bgEff !== 'image') {
        const large = size >= 24 || (size >= 18.66 && weight >= 700);
        const key = `${fg}|${bgEff}|${large ? 'L' : 'N'}`;
        pairs[key] ??= { fg, bg: bgEff, large, chars: 0, sample: text.slice(0, 60), selector: el.tagName.toLowerCase() + (el.className && typeof el.className === 'string' ? '.' + el.className.trim().split(/\s+/)[0] : '') };
        pairs[key].chars += text.length;
      }
      const isButton = el.matches('button, [role=button], input[type=submit], a[class*="btn"], a[class*="button"], .btn, .button');
      if (isButton && buttons.length < 40 && text.trim()) {
        buttons.push({ text: text.slice(0, 40), color: fg, background: bg || effectiveBg(el), radius: cs.borderTopLeftRadius, font: fam, size: Math.round(size), weight, transform: cs.textTransform, padding: `${cs.paddingTop} ${cs.paddingRight}` });
      }
    }
  }

  // Logo candidates: things in the header, or anything named logo, or a home link's image.
  const logos = [];
  const seen = new Set();
  const addLogo = (kind, src, extra = {}) => {
    const key = src.slice(0, 300);
    if (!src || seen.has(key)) return;
    seen.add(key);
    logos.push({ kind, src, ...extra });
  };
  const logoish = (el) => /logo|brand/i.test([el.id, typeof el.className === 'string' ? el.className : el.className?.baseVal, el.getAttribute('alt'), el.getAttribute('src'), el.getAttribute('aria-label'), el.closest('a')?.getAttribute('aria-label')].join(' '));
  const header = document.querySelector('header, [role=banner], #header, .header, #shopify-section-header');
  const homeLinks = [...document.querySelectorAll('a[href="/"], a[href="./"], a[href="' + location.origin + '"], a[href="' + location.origin + '/"]')];
  const candidates = new Set([
    ...document.querySelectorAll('img, svg'),
  ]);
  for (const el of candidates) {
    const inHeader = header && header.contains(el);
    const inHome = homeLinks.some((a) => a.contains(el));
    if (!(logoish(el) || inHome)) continue;
    if (el.tagName.toLowerCase() === 'svg' && el.closest('svg') !== el) continue;
    const r = el.getBoundingClientRect();
    if (r.width < 16 || r.height < 8) continue;
    const where = inHeader ? 'header' : el.closest('footer') ? 'footer' : 'page';
    if (el.tagName === 'IMG') addLogo('img', el.currentSrc || el.src, { alt: el.alt, width: Math.round(r.width), height: Math.round(r.height), where });
    else addLogo('svg', el.outerHTML, { width: Math.round(r.width), height: Math.round(r.height), where, label: el.getAttribute('aria-label') || '' });
  }
  for (const link of document.querySelectorAll('link[rel~="icon"], link[rel="apple-touch-icon"], link[rel="mask-icon"]')) addLogo('icon', link.href, { rel: link.rel, sizes: link.getAttribute('sizes') || '' });
  const meta = (sel) => document.querySelector(sel)?.getAttribute('content') || '';
  if (meta('meta[property="og:image"]')) addLogo('og-image', new URL(meta('meta[property="og:image"]'), location.href).href, {});

  // Copy for the voice read.
  const texts = (sel, max, min = 2) => [...document.querySelectorAll(sel)]
    .filter((el) => { const cs = getComputedStyle(el); return visible(el, cs); })
    .map((el) => el.innerText.replace(/\s+/g, ' ').trim())
    .filter((t, i, a) => t.length >= min && a.indexOf(t) === i)
    .slice(0, max);
  const copy = {
    title: document.title,
    metaDescription: meta('meta[name="description"]'),
    h1: texts('h1', 10),
    h2: texts('h2', 30),
    h3: texts('h3', 30),
    buttons: texts('button, [role=button], a[class*="btn"], a[class*="button"], input[type=submit]', 40),
    nav: texts('header nav a, nav a', 40),
    paragraphs: texts('main p, p', 40, 60),
  };

  // Root custom properties often name the site's own "tokens".
  const customProps = {};
  const fontFaces = [];
  for (const sheet of [...document.styleSheets]) {
    let rules;
    try { rules = sheet.cssRules; } catch { continue; }
    for (const rule of rules || []) {
      if (rule.constructor.name === 'CSSFontFaceRule') {
        const src = rule.style.getPropertyValue('src');
        const base = sheet.href || location.href;
        const absolute = src.replace(/url\((['"]?)([^'")]+)\1\)/g, (m, q, u) => { try { return `url("${new URL(u, base).href}")`; } catch { return m; } });
        fontFaces.push({ family: rule.style.getPropertyValue('font-family').replace(/["']/g, '').trim(), weight: rule.style.getPropertyValue('font-weight') || '400', style: rule.style.getPropertyValue('font-style') || 'normal', src: absolute });
      }
      if (rule.selectorText && /^(:root|html|body)$/.test(rule.selectorText.trim())) {
        for (const name of rule.style) if (name.startsWith('--')) customProps[name] = rule.style.getPropertyValue(name).trim();
      }
    }
  }

  const internalLinks = [...new Set([...document.querySelectorAll('a[href]')]
    .map((a) => { try { return new URL(a.getAttribute('href'), location.href); } catch { return null; } })
    .filter((u) => u && u.origin === location.origin && !u.hash && !/\.(jpg|png|pdf|zip)$/i.test(u.pathname))
    .map((u) => u.origin + u.pathname))];

  return {
    url: location.href,
    themeColor: meta('meta[name="theme-color"]'),
    colors, fonts, fontSizes, lineHeights, letterSpacing, textTransforms, spacing, radii,
    pairs: Object.values(pairs), buttons, logos, copy, customProps, fontFaces, internalLinks,
    elementsScanned: els.length,
  };
}
