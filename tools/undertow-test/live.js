// Live test of Undertow against the real Audius and Internet Archive.
// Runs on a GitHub runner; writes result.json next to this file.
const { chromium } = require('playwright');
const fs = require('fs');
const URL_ = 'https://maaronfanberg-lab.github.io/poopoohead/apps/undertow.html';
const out = { when: new Date().toISOString() };

async function headers(url) {
  try {
    const r = await fetch(url, { method: 'GET', headers: { Origin: 'https://maaronfanberg-lab.github.io', Range: 'bytes=0-1' }, redirect: 'follow' });
    return { status: r.status, finalUrl: r.url, acao: r.headers.get('access-control-allow-origin'), type: r.headers.get('content-type') };
  } catch (e) { return { error: String(e) }; }
}

async function measure(page, ms) {
  // sample output and bass RMS while the track plays
  return page.evaluate(async (ms) => {
    const u = window.__ut(); const buf = new Float32Array(2048);
    const rms = an => { if (!an) return 0; an.getFloatTimeDomainData(buf); let s = 0; for (const v of buf) s += v * v; return Math.sqrt(s / buf.length); };
    let o = 0, b = 0, h = 0, n = 0; const t0 = u.au.currentTime;
    const end = performance.now() + ms;
    while (performance.now() < end) { await new Promise(r => setTimeout(r, 100)); if (!u.eng) continue; o = Math.max(o, rms(u.eng.outAn)); b = Math.max(b, rms(u.eng.bassAn)); h = Math.max(h, rms(u.eng.hiAn)); n++; }
    const db = x => x > 0 ? +(20 * Math.log10(x)).toFixed(1) : -999;
    return { engineReady: !!u.eng, ctxState: u.ctx && u.ctx.state, played_s: +(u.au.currentTime - t0).toFixed(2), audioError: u.au.error && u.au.error.code, src: u.au.currentSrc,
      out_dB: db(o), bass_dB: db(b), hi_dB: db(h), samples: n,
      title: document.getElementById('tTitle').textContent, msg: document.getElementById('msg').textContent };
  }, ms);
}

(async () => {
  // 1. wait for Pages to serve the current version
  for (let i = 0; i < 30; i++) {
    try { const t = await (await fetch(URL_ + '?t=' + Date.now())).text(); if (t.includes('__ut')) { out.page = 'live'; break; } } catch (e) {}
    await new Promise(r => setTimeout(r, 10000));
  }
  if (!out.page) out.page = 'not updated yet';

  out.skip_audius = false;
  // 2. raw CORS headers from each source
  try {
    const tr = await (await fetch('https://api.audius.co/v1/tracks/trending?limit=1&app_name=undertow')).json();
    const id = tr.data[0].id;
    out.audius_stream_headers = await headers(`https://api.audius.co/v1/tracks/${id}/stream?app_name=undertow`);
  } catch (e) { out.audius_stream_headers = { error: String(e) }; }
  try {
    const s = await (await fetch('https://archive.org/advancedsearch.php?q=' + encodeURIComponent('(Gregorian chant) AND mediatype:audio') + '&fl[]=identifier&sort[]=downloads+desc&rows=1&output=json')).json();
    const ident = s.response.docs[0].identifier;
    const m = await (await fetch('https://archive.org/metadata/' + ident)).json();
    const f = m.files.find(f => /\.mp3$/i.test(f.name));
    out.archive_item = ident;
    out.archive_download_headers = await headers('https://archive.org/download/' + ident + '/' + f.name.split('/').map(encodeURIComponent).join('/'));
  } catch (e) { out.archive_download_headers = { error: String(e) }; }

  // 3. real playback through the engine in Chromium
  const browser = await chromium.launch({ args: ['--autoplay-policy=no-user-gesture-required'] });
  const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
  const errors = []; page.on('pageerror', e => errors.push(e.message)); page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
  await page.goto(URL_ + '?t=' + Date.now());
  try {
    await page.click('#trend'); await page.waitForSelector('#list li', { timeout: 30000 });
    await page.click('#list li'); await page.waitForTimeout(4000);
    out.audius_play = await measure(page, 8000);
  } catch (e) { out.audius_play = { error: String(e) }; }
  try {
    await page.click('#play'); // pause
    await page.fill('#q', 'Gregorian chant'); await page.click('#iaB');
    await page.waitForFunction(() => /tap an item|Nothing found|did not answer/.test(document.getElementById('msg').textContent), null, { timeout: 30000 });
    out.archive_search_msg = await page.$eval('#msg', e => e.textContent);
    await page.click('#list li');
    await page.waitForFunction(() => /track/.test(document.getElementById('msg').textContent) || /no playable|Could not/.test(document.getElementById('msg').textContent), null, { timeout: 30000 });
    await page.waitForTimeout(6000);
    out.archive_play = await measure(page, 8000);
  } catch (e) { out.archive_play = { error: String(e) }; }
  out.page_errors = errors.slice(0, 20);
  await browser.close();
  fs.writeFileSync(__dirname + '/result.json', JSON.stringify(out, null, 1));
  console.log(JSON.stringify(out, null, 1));
})();
