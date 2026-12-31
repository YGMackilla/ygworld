/* Phone check. Loaded only when the address ends in ?test.
   It shows what this phone gives the page: the screen, the camera, how fast the paper is looked for, the sound, anything that went wrong. Copy report puts that on the clipboard, Keep picture saves one frame of what the camera sees.
   Both happen only when tapped, and nothing is sent anywhere. */
(function () {
  'use strict';
  const N = navigator, T0 = performance.now(), log = [], sec = () => ((performance.now() - T0) / 1e3).toFixed(1), note = s => { if (log.length < 80) log.push(sec() + ' s ' + s); };
  addEventListener('error', e => note('ERROR ' + (e.message ? e.message.slice(0, 160) + ' ' + String(e.filename || '').split('/').pop() + ':' + e.lineno : 'file did not load: ' + String(e.target && (e.target.src || e.target.href) || '').split('/').pop())), true);
  addEventListener('unhandledrejection', e => note('ERROR ' + String(e.reason && e.reason.message ? e.reason.name + ': ' + e.reason.message : e.reason).slice(0, 160)));
  document.addEventListener('visibilitychange', () => note(document.hidden ? 'page hidden' : 'page back'));

  // The camera as the phone gives it: the page's own question, listened to.
  let stream = null; const M = N.mediaDevices, set = () => { const t = stream && stream.getVideoTracks()[0]; return t && t.getSettings ? t.getSettings() : null; };
  if (M && M.getUserMedia) { const ask = M.getUserMedia.bind(M); M.getUserMedia = q => { note('camera asked for'); return ask(q).then(s => { stream = s; const g = set() || {}, t = s.getVideoTracks()[0]; note(`camera on ${g.width}x${g.height} ${Math.round(g.frameRate || 0)}/s ${g.facingMode || 'facing unknown'}`); t.addEventListener('ended', () => note('camera taken away')); t.addEventListener('mute', () => note('camera paused')); return s; }, e => { note('camera refused: ' + e.name + ' ' + e.message); throw e; }); }; } else note('this browser gives pages no camera');

  // Page 8 or page 09, whichever this is.
  const eye = () => (window.SW && window.SW.game && window.SW.game.air) || (window.N9 && window.N9.paper) || null, A = () => window.SW && window.SW.audio;
  let state = '', ms = null, seen = 0, pics = 0, shown = 0, since = performance.now(), rate = [0, 0], cost = null, best = null, held = 0, looked = 0, was = performance.now();
  (function each(t) {
    requestAnimationFrame(each); shown++; const e = eye(), d = Math.min(200, t - was || 0); was = t; if (!e) return;
    if (e.state !== state) { state = e.state; note({ asking: 'waiting for the camera', looking: 'camera on, looking for the page', holding: 'PAGE FOUND', refused: 'camera not allowed', none: 'no camera', off: 'camera off' }[state] || state); if (state === 'none' && e.error) note(e.error.name + ': ' + e.error.message); }
    if (state === 'holding') held += d; else if (state === 'looking') looked += d;
    if (e.ms && e.ms !== ms) { ms = e.ms; pics++; const v = [ms.grab, ms.eye, ms.ink || 0]; cost = cost ? cost.map((c, i) => c + (v[i] - c) * .1) : v; }
  })(T0);

  const box = document.createElement('div'), text = document.createElement('pre'), bar = document.createElement('div'); box.id = 'phone-check';
  box.style.cssText = 'position:fixed;left:8px;top:max(8px,env(safe-area-inset-top));z-index:99;max-width:min(330px,calc(100vw - 16px));background:rgba(11,13,14,.86);color:#E9E6DC;padding:8px;font:400 10px/1.45 "Martian Mono",ui-monospace,Menlo,monospace;pointer-events:none';
  text.style.cssText = 'margin:0;white-space:pre-wrap;overflow-wrap:anywhere;font:inherit'; bar.style.cssText = 'display:flex;gap:6px;margin-top:6px;pointer-events:auto';
  const button = (name, f) => { const b = document.createElement('button'); b.type = 'button'; b.textContent = name; b.style.cssText = 'font:inherit;min-height:40px;padding:0 10px'; b.addEventListener('click', e => { e.stopPropagation(); f(b); }); ['pointerdown', 'touchstart', 'mousedown', 'keydown'].forEach(k => b.addEventListener(k, e => e.stopPropagation())); bar.appendChild(b); return b; }, say = (b, s) => { const o = b.dataset.name || (b.dataset.name = b.textContent); b.textContent = s; setTimeout(() => { b.textContent = o; }, 2200); };

  const now = () => { const g = set(), a = A(), c = a && a.ctx, r = N.audioSession; return [
    `${location.pathname}  ${innerWidth}x${innerHeight} @${devicePixelRatio}`,
    `drawn ${rate[0]}/s  camera read ${rate[1]}/s` + (cost ? `  ${cost.map(v => v.toFixed(0)).join('+')} ms` : ''),
    g ? `camera ${g.width}x${g.height} ${g.facingMode || ''}` : 'camera not on yet',
    `state: ${state || 'not started'}  found ${(held / 1e3).toFixed(0)} s, looking ${(looked / 1e3).toFixed(0)} s` + (window.N9 && window.N9.Eye && window.N9.Eye.seen !== undefined ? `, corner marks ${window.N9.Eye.seen}` : ''),
    `sound ${c ? c.state : 'not started'}${a && a.muted ? ' (off)' : ''}  ringer rule: ${r ? r.type : 'none here'}` ].join('\n'); };
  const report = () => { let gl = ''; try { const x = document.createElement('canvas').getContext('webgl'), i = x.getExtension('WEBGL_debug_renderer_info'); gl = x.getParameter(i ? i.UNMASKED_RENDERER_WEBGL : x.RENDERER) + ', textures ' + x.getParameter(x.MAX_TEXTURE_SIZE); } catch (e) { gl = 'no 3D: ' + e.message; } return ['YG WORLD phone check', N.userAgent, gl, now(), '', ...log].join('\n'); };
  const old = s => { const t = document.createElement('textarea'); t.value = s; t.style.cssText = 'position:fixed;left:0;top:0;opacity:0'; document.body.appendChild(t); t.select(); t.setSelectionRange(0, s.length); let ok = false; try { ok = document.execCommand('copy'); } catch (e) { /* shown below */ } t.remove(); return ok; };
  button('Copy report', b => { const s = report(), done = ok => say(b, ok ? 'Copied' : 'Not copied'); if (N.clipboard && N.clipboard.writeText) N.clipboard.writeText(s).then(() => done(true), () => done(old(s))); else done(old(s)); });
  button('Keep picture', async b => {
    if (!stream || !stream.active) { say(b, 'Camera first'); return; } try {
      const v = document.createElement('video'); v.muted = v.playsInline = true; v.setAttribute('playsinline', ''); v.srcObject = stream; await v.play(); await new Promise(r => setTimeout(r, 160)); const c = document.createElement('canvas'); c.width = v.videoWidth; c.height = v.videoHeight; c.getContext('2d').drawImage(v, 0, 0); v.pause(); v.srcObject = null;
      const p = await new Promise(r => c.toBlob(r, 'image/jpeg', .95)), f = new File([p], 'what-the-camera-saw.jpg', { type: 'image/jpeg' }); note(`picture kept ${c.width}x${c.height}, state ${state}`);
      if (N.canShare && N.canShare({ files: [f] })) { try { await N.share({ files: [f] }); say(b, 'Kept'); return; } catch (e) { if (e.name === 'AbortError') return; } }
      const a = document.createElement('a'); a.href = URL.createObjectURL(p); a.download = f.name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 2e4); say(b, 'Kept');
    } catch (e) { note('picture failed: ' + e.name + ' ' + e.message); say(b, 'Did not work'); }
  });
  button('Hide', b => { const off = text.style.display !== 'none'; text.style.display = off ? 'none' : ''; [...bar.children].forEach(o => { if (o !== b) o.style.display = off ? 'none' : ''; }); b.textContent = off ? 'Show' : 'Hide'; });
  box.append(text, bar); const put = () => document.body.appendChild(box); if (document.body) put(); else addEventListener('DOMContentLoaded', put);
  setInterval(() => { const t = performance.now(), s = (t - since) / 1e3; rate = [Math.round(shown / s), Math.round(pics / s)]; shown = pics = 0; since = t; text.textContent = now() + (log.length ? '\n\n' + log.slice(-5).join('\n') : ''); }, 500);
  window.PHONE_CHECK = { report };
})();
