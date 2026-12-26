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
