import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, statSync } from 'node:fs';
const site = readFileSync(new URL('../dist/site/index.html', import.meta.url), 'utf8');
test('website UX: mobile play, light logos, data-saver, nav', () => {
  assert.match(site, /id="mobilePlay"/);
  assert.match(site, /media\/emblem-small\.svg/);
  assert.match(site, /media\/logo-small\.svg" alt="" loading="lazy"/);
  assert.doesNotMatch(site, /media\/(emblem|logo)\.png\.png/);
  assert.match(site, /saveData/);
  assert.match(site, /<a href="#modes">Modes<\/a>/);
  assert.ok(statSync(new URL('../dist/site/media/emblem-small.svg', import.meta.url)).size < 60000);
});
test('website UX: tabs, lightbox, fullscreen, real links', () => {
  assert.match(site, /aria-controls", "mapStage"/);
  assert.match(site, /ArrowRight/);
  assert.match(site, /id="lbPrev"/); assert.match(site, /id="lbNext"/);
  assert.match(site, /aria-modal="true"/);
  assert.match(site, /id="clipFs"/); assert.match(site, /id="mapClipFs"/);
  assert.match(site, /Play this map/); assert.doesNotMatch(site, /Scout it in the lobby/);
  assert.match(site, /mode=story/); assert.match(site, /challenge=wave/); assert.match(site, /challenge=daily/);
  assert.match(site, /mode=campaign/); assert.match(site, /map=combat/);
  assert.doesNotMatch(site, /github\.io\/NBS\/" target="_blank"/);
});
test('website UX: weapon stats from real data, controls keys', () => {
  assert.match(site, /damage:160/); assert.match(site, /rpm:923/); assert.match(site, /range:100/);
  assert.match(site, /<kbd>C<\/kbd>/); assert.match(site, /<kbd>Q<\/kbd>/); assert.match(site, /<kbd>R<\/kbd>/); assert.match(site, /<kbd>F<\/kbd>/);
});
test('website UI: two oranges, spacing tokens, one style block, no dead CSS', () => {
  assert.doesNotMatch(site, /--peach|--amber|#ffc294|#e8893c/);
  assert.match(site, /--section-pad:/); assert.match(site, /--head-gap:/);
  assert.equal((site.match(/<style>/g) || []).length, 1);
  assert.doesNotMatch(site, /\.torn|\.logo-box|\.feat-grid|\.studio-grid|\.banner-card|\.story-copy/);
  assert.doesNotMatch(site, /font-weight:(500|550|650|750|850)/);
  assert.match(site, /scrollbar-width:thin/);
  assert.match(site, /\.btn:focus-visible[^}]*drop-shadow/);
});
test('website UI: dark news, framed logo, weapon backdrop, numeral stats', () => {
  assert.doesNotMatch(site, /border-radius:14px|hero-meta/);
  assert.match(site, /\.news-card\{background:var\(--panel\)/);
  assert.match(site, /\.logo img\{[^}]*clip-path/);
  assert.match(site, /\.weapon-art\{[^}]*radial-gradient/);
  assert.match(site, /<b>0<\/b><span>Cost to play<\/span>/);
  assert.match(site, /<b>1<\/b><span>Player vs AI<\/span>/);
  assert.match(site, /Aim down sights/);
  assert.doesNotMatch(site, /class="tag"/);
});
test('website UI follow-up: WASD row, one CTA orange, CTA gap, map thumbs, weapon space', () => {
  assert.match(site, /\.key-caps\{display:flex;gap:6px;flex-wrap:nowrap\}/);
  assert.match(site, /\.key-row\{display:grid;grid-template-columns:196px 1fr/);
  assert.match(site, /--cta:#d97c33; --cta-hover:#c96a24/);
  assert.match(site, /\.btn-orange\{background:var\(--cta\)/);
  assert.match(site, /\.btn-orange:hover\{background:var\(--cta-hover\)\}/);
  assert.match(site, /\.nav-links a\.play\{color:#1c1005;background:var\(--cta\)/);
  assert.doesNotMatch(site, /linear-gradient\(180deg,var\(--orange\),var\(--orange-deep\)\)/);
  assert.match(site, /\.cta\{background:#04070b;padding:var\(--section-pad\) 0/);
  assert.match(site, /\.map-tab img\{width:128px/);
  assert.match(site, /\.weapon-art\{[^}]*min-height:260px/);
  assert.match(site, /Math\.max\(200,Math\.min\(260,Math\.round\(w\*\.48\)\)\)/);
});
test('website UI: map tab cards filled, no sparse cluster', () => {
  assert.match(site, /\.map-tab\{[^}]*padding:0;[^}]*align-items:stretch;overflow:hidden/);
  assert.match(site, /\.map-tab img\{width:128px;align-self:stretch;object-fit:cover/);
  assert.match(site, /\.map-tab \.mt-text\{flex:1;[^}]*justify-content:center/);
  assert.match(site, /class="mt-tag">' \+ m\.tags\[0\]/);
  assert.match(site, /\.map-tab \.arr\{flex:none;display:flex;align-items:center/);
  assert.match(site, /\.map-tab\[aria-selected="true"\] \.arr\{background:var\(--cta\)/);
  assert.doesNotMatch(site, /\.map-tab \.arr\{[^}]*opacity:0/);
  assert.match(site, /@media \(max-width:480px\)\{[\s\S]*?\.map-tab img\{width:48px\}/);
});
test('website: how-to-play accordion with verified controls and meta', () => {
  assert.match(site, /<section class="howto" id="how-to-play">/);
  assert.match(site, /id="howtoToggle" type="button" aria-expanded="false" aria-controls="howtoPanel"/);
  assert.match(site, /<h2 class="howto-heading">/); assert.match(site, /<span class="howto-title">How to play NBS: Nine Blocks Silent<\/span>/);
  assert.match(site, /id="howtoPanel" role="region" aria-labelledby="howtoToggle" hidden/);
  assert.match(site, /howtoToggle\.setAttribute\("aria-expanded", "true"\)/);
  for (const key of ['W A S D','Mouse','Left click','Right click','Shift','R','C','Q / E','F','1 – 6','U','Esc']) {
    assert.ok(site.includes(`<th scope="row">${key}</th>`), `missing control row ${key}`);
  }
  assert.match(site, /<span>Platforms<\/span><b>Computer \(keyboard \+ mouse\)<\/b>/);
  assert.match(site, /<span>Developer<\/span><b>Rakesh Kumar<\/b>/);
  assert.match(site, /<span>Version<\/span><b>0\.28\.1<\/b>/);
  assert.match(site, /<span>Last updated<\/span><b>December 2026<\/b>/);
  assert.doesNotMatch(site, /<span>Released<\/span>/);
  assert.match(site, /"@type":"VideoGame"/);
  // placement: after contact band, before footer
  assert.ok(site.indexOf('id="contact"') < site.indexOf('id="how-to-play"'));
  assert.ok(site.indexOf('id="how-to-play"') < site.indexOf('<footer>'));
});
