/* The site's own camera: the live picture with the round or square line over it.
   The whole picture is kept, together with where the line was, so the frame can still be moved in the form. */
const CAMERA = (() => {
  const FIT = .84, able = () => !!navigator.mediaDevices?.getUserMedia && 'showModal' in HTMLDialogElement.prototype && matchMedia('(pointer: coarse)').matches;
  let box, live, turn = 0, shape = 'round', done = null, pushed = false;
  const q = s => box.querySelector(s), stop = () => { turn++; live?.getTracks().forEach(t => t.stop()); live = null; };
  const line = () => { const s = shape === 'square', w = shape === 'whole'; box.dataset.shape = shape; q('.cam-line path').setAttribute('d', w ? '' : s ? 'M8 8h84v84H8z' : 'M50 8a42 42 0 1 0 0 84a42 42 0 1 0 0-84z'); q('.cam-hint').hidden = w; q(`[value=${shape}]`).checked = true; };
  const build = () => {
    box = document.createElement('dialog'); box.className = 'cam'; box.setAttribute('aria-label', T('Take a photo'));
    box.innerHTML = `<video playsinline muted autoplay></video><svg class="cam-line" viewBox="0 0 100 100" aria-hidden="true"><path/></svg><div class="cam-top"><button type="button" class="cam-x" aria-label="${T('Close')}"><svg viewBox="0 0 24 24" width="28" height="28" aria-hidden="true"><path d="M5 5l14 14M19 5L5 19" stroke="currentColor" stroke-width="2.5"/></svg></button><label class="cam-own snap">${T('Use the phone’s camera')}<input type="file" accept="image/*" capture="environment"></label><button type="button" class="cam-light" aria-pressed="false" hidden>${T('Light')}</button></div><div class="cam-low"><p class="cam-hint">${T('Fit the cover to the line.')}</p><div class="seg" role="radiogroup" aria-label="${T('Frame')}">${[['round', 'Round'], ['square', 'Square'], ['whole', 'Whole photo']].map(([v, l]) => `<label><input type="radio" name="camshape" value="${v}"><span>${T(l)}</span></label>`).join('')}</div><button type="button" class="cam-go" aria-label="${T('Take a photo')}" disabled></button></div><div class="cam-no" hidden><p role="status">${T('The camera did not open. Allow the camera for this site, or use the phone’s own camera.')}</p><label class="btn snap">${T('Use the phone’s camera')}<input type="file" accept="image/*" capture="environment"></label></div>`;
    document.body.append(box);
    box.querySelectorAll('[name=camshape]').forEach(r => r.addEventListener('change', () => { shape = r.value; line(); }));
    q('.cam-x').onclick = () => end(null); box.addEventListener('cancel', e => { e.preventDefault(); end(null); });
    q('.cam-go').onclick = shoot; box.querySelectorAll('input[type=file]').forEach(i => { i.onchange = () => { if (i.files[0]) end({ f: i.files[0] }); }; });
    q('.cam-light').onclick = async () => { const b = q('.cam-light'), on = b.getAttribute('aria-pressed') !== 'true'; try { await live.getVideoTracks()[0].applyConstraints({ advanced: [{ torch: on }] }); b.setAttribute('aria-pressed', on); } catch { b.hidden = true; } };
    document.addEventListener('visibilitychange', () => { if (!done) return; if (document.hidden) stop(); else if (!live) start(); });
    addEventListener('popstate', () => { if (done && pushed) { pushed = false; end(null); } });
  };
  const start = async () => {
    stop(); const mine = turn, video = q('video'); q('.cam-go').disabled = true; q('.cam-no').hidden = true; q('.cam-low').hidden = false; q('.cam-light').hidden = true; q('.cam-light').setAttribute('aria-pressed', 'false');
    try {
      const s = await navigator.mediaDevices.getUserMedia({ audio: false, video: { facingMode: { ideal: 'environment' }, width: { ideal: 3840 }, height: { ideal: 2160 } } });
      if (mine !== turn || !done) { s.getTracks().forEach(t => t.stop()); return; }
      live = s; video.srcObject = s; await video.play().catch(() => {});
      if (!video.videoWidth) await new Promise((ok, no) => { video.addEventListener('loadeddata', ok, { once: true }); setTimeout(no, 8000, new Error('no picture')); });
      if (mine !== turn) return; q('.cam-go').disabled = false; q('.cam-go').focus(); q('.cam-light').hidden = !s.getVideoTracks()[0].getCapabilities?.().torch;
    } catch { if (mine !== turn || !done) return; stop(); q('.cam-no').hidden = false; q('.cam-low').hidden = true; }
  };
  const shoot = async () => {
    const video = q('video'), w = video.videoWidth, h = video.videoHeight; if (!w || q('.cam-go').disabled) return; q('.cam-go').disabled = true;
    const c = document.createElement('canvas'); c.width = w; c.height = h; c.getContext('2d').drawImage(video, 0, 0); video.pause();
    // The picture covers the screen; the line's square, measured on the screen, is carried over to the picture.
    const v = video.getBoundingClientRect(), l = q('.cam-line').getBoundingClientRect(), k = Math.max(v.width / w, v.height / h);
    const view = shape === 'whole' ? { whole: true } : { x: w / 2 + (l.left + l.width / 2 - v.left - v.width / 2) / k, y: h / 2 + (l.top + l.height / 2 - v.top - v.height / 2) / k, s: l.width / k, a: 0, square: shape === 'square', w };
    c.toBlob(f => { if (f) end({ f, view }); else { video.play().catch(() => {}); q('.cam-go').disabled = false; } }, 'image/jpeg', .93);
  };
  const end = r => { if (!done) return; const ok = done; done = null; stop(); q('video').srcObject = null; box.close(); document.documentElement.classList.remove('cam-open'); ok(r); };
  // Resolves with { f, view } or null. The step it adds to the history is taken back, unless the caller leaves the page with replace.
  const open = async (first, leave) => {
    if (!box) build(); if (done) return null; shape = first || shape; line(); box.showModal(); document.documentElement.classList.add('cam-open'); history.pushState({ cam: true }, ''); pushed = true;
    const r = await new Promise(ok => { done = ok; start(); });
    if (pushed && !(r && leave)) { pushed = false; history.back(); } return r;
  };
  return { able, open };
})();
