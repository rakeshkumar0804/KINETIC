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
  assert.doesNotMatch(site, /font-weight:(550|650|750|850)/);
  // calm weight hierarchy: body regular, emphasis semibold, 900 only hero wordmark
  assert.match(site, /body\{[^}]*font-weight:400/);
  assert.match(site, /b,strong\{font-weight:600\}/);
  assert.match(site, /\.btn\{[^}]*font-weight:700/);
  assert.match(site, /\.kicker\{[^}]*font-weight:600/);
  assert.match(site, /h2\{[^}]*font-weight:700/);
  assert.equal((site.match(/font-weight:900/g) || []).length, 1);
  assert.match(site, /Archivo:ital,wght@0,400;0,500;0,600;0,700;0,800;1,700;1,800;1,900&family=JetBrains\+Mono:wght@400;600/);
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
test('website: how-to-play accordion at controls location, collapsed with + toggle', () => {
  // one merged section at the controls location, both anchors land on it
  assert.match(site, /<section class="controls" id="controls">/);
  assert.match(site, /#how-to-play\{scroll-margin-top:90px\}/);
  // collapsed by default: clean How to play row, + icon, tap to expand
  assert.match(site, /<h2 class="howto-head" id="how-to-play"><button class="howto-toggle" id="howtoToggle" aria-expanded="false" aria-controls="howtoPanel">/);
  assert.match(site, /<span class="howto-name">How to play NBS<\/span><span class="howto-sub">Keyboard \+ mouse controls<\/span>/);
  assert.match(site, /<span class="howto-icon" id="howtoIcon" aria-hidden="true">\+<\/span>/);
  assert.match(site, /<div class="howto-panel" id="howtoPanel" role="region" aria-labelledby="howtoToggle" hidden>/);
  assert.match(site, /\.howto-panel\{display:grid;grid-template-rows:0fr;transition:grid-template-rows \.45s ease\}/);
  assert.match(site, /\.howto-panel\.open\{grid-template-rows:1fr\}/);
  // toggle swaps + to × and flips aria-expanded; hash arrival auto-opens
  assert.match(site, /howtoIcon\.textContent = open \? "×" : "\+"/);
  assert.match(site, /setAttribute\("aria-expanded", open \? "true" : "false"\)/);
  assert.match(site, /location\.hash === "#how-to-play" \|\| location\.hash === "#controls"/);
  assert.match(site, /addEventListener\("hashchange", howtoFromHash\)/);
  // all merged content lives inside the panel, exactly once
  const panel = site.slice(site.indexOf('id="howtoPanel"'), site.indexOf('id="news"'));
  for (const inside of ['Keyboard + mouse.', 'ctrl-summary', 'The honest bit about touch',
    'Open the game', 'class="keys reveal"', 'ctrl-meta']) {
    assert.ok(panel.includes(inside), `panel missing ${inside}`);
  }
  assert.equal((site.match(/How to play NBS/g) || []).length, 1);
  assert.match(site, /Keyboard \+ mouse\.<br><em>That's the game\.<\/em>/);
  // unique how-to-play info carried over: summary + meta, no invented release date
  assert.match(site, /free tactical FPS in your browser, solo against AI/);
  assert.match(site, /4-chapter Black Signal story across 5 maps with 6 weapons and 6 modes/);
  assert.match(site, /start with Story, Chapter 01 in District 09/);
  assert.match(site, /<span>Platforms<\/span><b>Computer \(keyboard \+ mouse\)<\/b>/);
  assert.match(site, /<span>Developer<\/span><b>Rakesh Kumar<\/b>/);
  assert.match(site, /<span>Version<\/span><b>0\.28\.1<\/b>/);
  assert.match(site, /<span>Last updated<\/span><b>December 2026<\/b>/);
  assert.doesNotMatch(site, /<span>Released<\/span>/);
  assert.match(site, /"@type":"VideoGame"/);
  // touch honesty card kept
  assert.match(site, /crouch and peek are keyboard-only for now/);
  assert.match(site, /Open the game/);
  // all 12 verified keys, one presentation only (keycaps, no table)
  for (const kbd of ['W','A','S','D','Mouse','Click','Right-click','Shift','R','C','Q','E','F','1–6','U','Esc']) {
    assert.ok(site.includes(`<kbd>${kbd}</kbd>`), `missing keycap ${kbd}`);
  }
  assert.doesNotMatch(site, /<table/);
  // placement: merged section between modes and news; nothing how-to after contact
  assert.ok(site.indexOf('id="modes"') < site.indexOf('id="controls"'));
  assert.ok(site.indexOf('id="controls"') < site.indexOf('id="news"'));
  assert.ok(site.indexOf('id="contact"') < site.indexOf('<footer>'));
  assert.ok(!site.slice(site.indexOf('id="contact"')).includes('How to play'));
});
