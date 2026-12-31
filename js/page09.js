/* Signal World: the content, the frequencies, and the height field every grain sits on. */
(function () {
  'use strict';
  const SW = window.SW = {};

  // Approved names and lore. Change wording here and it changes everywhere.
  SW.GAMES = [
    { no: '01', index: 'Kindred Realms Quest', title: 'KINDRED REALMS QUEST', lines: ['KINDRED', 'REALMS QUEST'], n: 1, m: 2, tooth: true,
      lore: 'The door that opened first — a realm stitched from every world I ever wanted to live in.' },
    { no: '02', index: 'Bloom: Rhythm of the Wild', title: 'BLOOM: RHYTHM OF THE WILD', lines: ['BLOOM: RHYTHM', 'OF THE WILD'], n: 1, m: 4, tooth: true,
      lore: 'A garden that only grows on the beat. Miss the rhythm, miss the bloom.' },
    { no: '03', index: 'The Last Lantern of Frostmere', title: 'THE LAST LANTERN OF FROSTMERE', lines: ['THE LAST LANTERN', 'OF FROSTMERE'], n: 3, m: 5, tooth: true,
      lore: 'One light left in the frost. Carry it like it matters — it does.' },
    { no: '04', index: 'Hexcat Hollow: Tower Defense', title: 'HEXCAT HOLLOW: TOWER DEFENSE', lines: ['HEXCAT HOLLOW:', 'TOWER DEFENSE'], n: 2, m: 7, tooth: true,
      lore: 'A cat, a hollow, and a hundred hexes between you and the gate.' },
    { no: '05', index: 'Pulse Doodle!', title: 'Pulse Doodle!', lines: ['Pulse Doodle!'], n: 4, m: 5 },
    { no: '06', index: 'RETRO CAT-NES', title: 'RETRO CAT-NES', lines: ['RETRO CAT-NES'], n: 3, m: 8 },
    { no: '07', index: 'Yuletide Duelist', title: 'Yuletide Duelist', lines: ['Yuletide', 'Duelist'], n: 1, m: 6 },
    { no: '08', index: 'Windkin', title: 'Windkin', lines: ['Windkin'], n: 5, m: 8,
      lore: 'Ride a flying koi through rings of smoke, and every gate drops you into a new sky.' }
  ];
  // A square plate rings at a pitch set by n² + m². Eleven hertz per unit puts the
  // four teeth on 55, 187, 374 and 583 Hz: a D major chord, finished only by all four.
  // Where each one is really played.
  ['1435337049668627', '1467241849811480', '1462656873603311', '1428001903735475', '1429338146935184', '1429311223604543', '1462677636934568', '1520685887800409'].forEach((id, i) => { SW.GAMES[i].play = `https://horizon.meta.com/world/${id}/`; });
  SW.GAMES.forEach(g => { g.hz = 11 * (g.n * g.n + g.m * g.m); });

  const S = SW.PLATE = 11;                         // every arena is a circle, eleven metres from its middle to its edge
  const SR = SW.R = [S, S, S, S, S, S, S, S, 8.5];        // the ninth is the lock, a little smaller
  // Each world's own light: the main colour, its partner, and the ground it stands in.
  SW.TINT = [['#5CE06A', '#FFC44D', '#0E3A2A'], ['#FF5FB4', '#5FF0FF', '#4A1140'], ['#6FC4FF', '#FFB14A', '#0B2A52'], ['#A05CFF', '#FF62CF', '#2A1452'], ['#37D6FF', '#FF7A2A', '#0C1C2C'], ['#FF4438', '#FFE9C2', '#4A0D10'], ['#2FD08A', '#8FE6FF', '#0B3A34'], ['#FFB23E', '#8F7CFF', '#2C1D58']]
    .map(a => a.map(h => [1, 3, 5].map(k => parseInt(h.slice(k, k + 2), 16) / 255)));
  // Plate centres and heights; index 8 is the lock at the middle of the island.
  SW.C = [[-43, 0], [-31, -30], [-30, 31], [0, 43], [30, 31], [43, 0], [0, -43], [31, -30], [0, 0]];
  SW.PH = [1.8, 3.4, 1.7, 1.3, 1.8, 2.2, 4.4, 3.1, 3.0];
  SW.NM = SW.GAMES.map(g => [g.n, g.m]).concat([[0, 0]]);
  SW.START = [-9, 22];           // where the last light waits
  // Every arena has its own compass: u points out to sea, where its gate stands; v points to the right of somebody walking towards that gate.
  SW.AX = SW.C.map(([x, z]) => { const l = Math.hypot(x, z) || 1, a = l > 1 ? x / l : -1, b = l > 1 ? z / l : 0; return { u: [a, b], v: [-b, a], yaw: Math.atan2(-a, -b) }; });
  SW.at = (i, u, v) => { const c = SW.C[i], a = SW.AX[i]; return [c[0] + a.u[0] * u + a.v[0] * v, c[1] + a.u[1] * u + a.v[1] * v]; };
  SW.local = (i, x, z) => { const c = SW.C[i], a = SW.AX[i], dx = x - c[0], dz = z - c[1]; return [dx * a.u[0] + dz * a.u[1], dx * a.v[0] + dz * a.v[1]]; };
  SW.site = (x, z, m) => { for (let i = 0; i < 9; i++) if (Math.hypot(x - SW.C[i][0], z - SW.C[i][1]) < SR[i] + (m || 0)) return i; return -1; };

  const ss = (a, b, x) => { x = Math.min(1, Math.max(0, (x - a) / (b - a))); return x * x * (3 - 2 * x); };
  const cl = SW.clamp = (x, a, b) => Math.min(b, Math.max(a, x));
  SW.smooth = ss;

  SW.island = (x, z) => {
    const a = Math.atan2(z, x), R = 60 + 3.5 * Math.sin(3 * a + .6) + 2.2 * Math.sin(5 * a + 2);
    return 1 - ss(R - 7, R + 7, Math.hypot(x, z));
  };
  // Same function as the GLSL below, without the sand ridges and the sea.
  SW.ground = (x, z) => {
    let h = 1.7 - z * .02 + 1.0 * Math.sin(x * .085 + 1.3) * Math.cos(z * .075 - .4) + .45 * Math.sin(x * .17 + z * .13);
    h = -2.2 + (h + 2.2) * SW.island(x, z);
    for (let i = 0; i < 9; i++) {
      const d = Math.hypot(x - SW.C[i][0], z - SW.C[i][1]), S = SR[i];
      if (d < S + 4.5) { h += (SW.PH[i] - h) * (1 - ss(S + .4, S + 4.5, d)); break; }
    }
    return h;
  };

  const f = v => v.toFixed(3);
  SW.GLSL = `
  #define PI 3.14159265
  uniform float uT, uAmp, uFront, uStill, uFogK, uAir; uniform vec3 uStand;
  uniform float uSettle[9], uLock[9];
  uniform vec3 uCam;
  uniform vec4 uPulse, uRing, uLamp, uWind;
  uniform float uTarget;
  uniform sampler2D uHist;
  const vec2 C[9] = vec2[9](${SW.C.map(c => `vec2(${f(c[0])},${f(c[1])})`).join(',')});
  const vec2 NM[9] = vec2[9](${SW.NM.map(c => `vec2(${f(c[0])},${f(c[1])})`).join(',')});
  const float PH[9] = float[9](${SW.PH.map(f).join(',')});
  const float SR[9] = float[9](${SR.map(f).join(',')});
  const float S = ${f(S)};
  const vec3 TA[8] = vec3[8](${SW.TINT.map(t => `vec3(${t[0].map(f).join(',')})`).join(',')});
  const vec3 TB[8] = vec3[8](${SW.TINT.map(t => `vec3(${t[1].map(f).join(',')})`).join(',')});
  const vec3 BONE = vec3(.914,.902,.863), STEEL = vec3(.40,.43,.445), GRAPH = vec3(.043,.051,.055), HAZE = vec3(.050,.066,.108), ACID = vec3(.714,1.,0.);

  float island(vec2 p){ float a=atan(p.y,p.x); float R=60.+3.5*sin(3.*a+.6)+2.2*sin(5.*a+2.); return 1.-smoothstep(R-7.,R+7.,length(p)); }
  int site(vec2 p){ for(int i=0;i<9;i++){ if(distance(p,C[i])<SR[i]+4.5) return i; } return -1; }

  // cos(n pi x)cos(m pi y) - cos(m pi x)cos(n pi y): value and slope of the standing wave.
  vec3 chl(vec2 u, vec2 k){
    vec4 c=cos(PI*vec4(k.x*u.x,k.y*u.y,k.y*u.x,k.x*u.y)), s=sin(PI*vec4(k.x*u.x,k.y*u.y,k.y*u.x,k.x*u.y));
    return vec3(c.x*c.y-c.z*c.w, PI*(-k.x*s.x*c.y+k.y*s.z*c.w), PI*(-k.y*c.x*s.y+k.x*c.z*s.w));
  }
  vec3 plate(vec2 p, int i){
    vec2 u=(p-C[i])/(2.*SR[i])+.5;
    if(i<8){ vec2 k=NM[i]; if(i==7 && uFront<0.) k+=vec2(.42,.33)*sin(uT*vec2(.31,.23))*(1.-uStill); return chl(u,k); }
    vec3 r=vec3(0.); float w=.001;
    for(int j=0;j<4;j++){ float a=.12+step(1.,uLock[j])*.88; r+=chl(u,NM[j])*a; w+=a; }
    return r/w;
  }
  float ridge(vec2 p, int i){
    float d=distance(p,C[i]);
    if(d>SR[i]) return 0.;
    vec3 c=plate(p,i); float w=abs(c.x)/(length(c.yz)+1.5);
    return exp(-w*w*900.)*(1.-smoothstep(SR[i]-.5,SR[i],d));
  }
  // The sea is a recording: each ring of water is the level of the sound a moment ago.
  float sea(float r){
    float v=texture(uHist, vec2(clamp((r-50.)/150.,0.,1.),.5)).r;
    return v*2.6*exp(-max(r-60.,0.)*.012) + .22*sin(r*.35-uT*1.1*(1.-.8*uStill));
  }
  float ground(vec2 p, int i){
    float h=1.7-p.y*.02+sin(p.x*.085+1.3)*cos(p.y*.075-.4)+.45*sin(p.x*.17+p.y*.13);
    float m=island(p); h=mix(-2.2,h,m);
    if(m<.98) h+=(1.-m)*sea(length(p));
    if(i>=0) h=mix(h,PH[i],1.-smoothstep(SR[i]+.4,SR[i]+4.5,distance(p,C[i])));
    return h;
  }
  // 1 once the hard edge has passed this point. Teeth harden their own plate; the unlock hardens the rest.
  float locked(vec2 p, int i){
    float g=smoothstep(0.,2.,uFront-length(p));
    // The eight floors keep their own colour: the hard edge runs around them, and takes only the lock.
    if(i>=0){ float d=distance(p,C[i]); if(i<8) g*=smoothstep(SR[i]-.2,SR[i]+.9,d); else if(d<SR[i]+.3) g=max(g,smoothstep(0.,1.5,uLock[i]-d)); }
    return g;
  }
  float front(vec2 p){ float d=uFront-length(p); return uFront<0.?0.:smoothstep(0.,.6,d)*(1.-smoothstep(1.,4.,d)); }
  // Dashed walkways: the ring that joins the shrines, and four spokes to the lock.
  float path(vec2 p){
    float r=length(p), a=atan(p.y,p.x), o=0.;
    if(abs(r-43.)<.55) o=step(.5,fract(a*43./2.4));
    for(int i=0;i<4;i++){ vec2 e=normalize(C[i]); float t=dot(p,e), s=abs(p.x*e.y-p.y*e.x); if(t>10.&&t<length(C[i])&&s<.45) o=step(.5,fract(t/2.4)); }
    return o;
  }
  // The light an arena throws on the sand around it, from none to one, with its colour.
  uniform float uOn[8];
  const int NEAR8[8]=int[8](5,4,3,2,0,1,6,7);
  vec4 glow(vec2 p){ int k=int(floor(atan(p.y,p.x)/(PI*.25)+.5))+8, i=NEAR8[k-(k/8)*8]; vec2 q=p-C[i]; float d=length(q)-SR[i], e=exp(-max(d,0.)*.17)*uOn[i]; return vec4(mix(TA[i],TB[i],.5+.5*sin(atan(q.y,q.x)*2.+float(i)*1.7))*e,e); }
  vec3 fog(vec3 c, float d){ return mix(HAZE, c, exp(-d*uFogK)); }
  vec3 lamp(vec3 p){ float d=distance(p,uLamp.xyz); return BONE*uLamp.w*1.5/(1.+d*d*.10); }
  `;

  // Small seeded random so the island is the same place for everyone.
  let seed = 7;
  SW.rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
})();

;
/* Signal World: every sound is made here, live. No audio files. */
(function () {
  'use strict';
  const SW = window.SW;
  const A = SW.audio = { ctx: null, muted: false, level: 0, wave: new Float32Array(1024) };
  const TONE = .05;

  A.now = () => A.ctx && A.ctx.state === 'running' ? A.ctx.currentTime : performance.now() / 1000;
  A.latency = () => A.ctx && A.ctx.state === 'running' ? Math.min(.25, A.ctx.outputLatency || A.ctx.baseLatency || 0) : 0;

  A.start = function () {
    if (A.ctx) { A.ctx.resume(); return; }
    const Ctx = window.AudioContext || window.webkitAudioContext;
    if (!Ctx) return;
    const c = A.ctx = new Ctx();
    c.resume();
    // The grain listens to "mix"; the speaker sits after it, so sound off still moves the sand.
    A.mix = c.createGain(); A.mix.gain.value = .9;
    A.an = c.createAnalyser(); A.an.fftSize = 1024; A.an.smoothingTimeConstant = .6;
    const comp = c.createDynamicsCompressor(); comp.threshold.value = -16; comp.ratio.value = 5;
    A.out = c.createGain(); A.out.gain.value = A.muted ? 0 : .9;
    A.mix.connect(A.an); A.mix.connect(comp); comp.connect(A.out); A.out.connect(c.destination);

    const len = Math.floor(c.sampleRate * 2.6), ir = c.createBuffer(2, len, c.sampleRate);
    for (let ch = 0; ch < 2; ch++) { const d = ir.getChannelData(ch); for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 3.2); }
    A.verb = c.createConvolver(); A.verb.buffer = ir;
    const vg = c.createGain(); vg.gain.value = .35; A.verb.connect(vg); vg.connect(A.mix);

    const nb = c.createBuffer(1, c.sampleRate * 2, c.sampleRate), nd = nb.getChannelData(0);
    for (let i = 0; i < nd.length; i++) nd[i] = Math.random() * 2 - 1;
    A.noise = nb;

    // Island bed: 55 Hz and its octave under slow filtered sand.
    [[55, .10], [110.2, .035]].forEach(([f, g]) => { const o = osc('sine', f), v = gain(g); o.connect(v); v.connect(A.mix); o.start(); });
    const sand = loop(), sf = c.createBiquadFilter(); sf.type = 'bandpass'; sf.frequency.value = 420; sf.Q.value = .5;
    const sg = gain(.035), lfo = osc('sine', .07), lg = gain(.018);
    sand.connect(sf); sf.connect(sg); sg.connect(A.mix); lfo.connect(lg); lg.connect(sg.gain); lfo.start(); sand.start();

    // One voice per shrine, placed where the shrine stands.
    A.voice = SW.GAMES.map((g, i) => {
      const o = osc('sine', g.hz), o2 = osc('sine', g.hz * 1.003), hard = osc('square', g.hz), hg = gain(0), v = gain(0);
      const lp = c.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = Math.min(4000, g.hz * 5);
      const p = c.createPanner(); p.panningModel = 'HRTF'; p.rolloffFactor = 0; p.refDistance = 1;
      place(p, SW.C[i][0], SW.PH[i] + 3, SW.C[i][1]);
      o.connect(v); o2.connect(v); hard.connect(lp); lp.connect(hg); hg.connect(v); v.connect(p); p.connect(A.mix); p.connect(A.verb);
      o.start(); o2.start(); hard.start();
      return { v, hg, o, o2, eq: Math.min(2.2, Math.pow(300 / g.hz, .45)) };
    });
    A.wind = gain(0); const wn = loop(), wf = c.createBiquadFilter(); wf.type = 'bandpass'; wf.frequency.value = 700; wf.Q.value = 1.1;
    wn.connect(wf); wf.connect(A.wind); A.wind.connect(A.mix); wn.start();
  };

  const osc = (t, f) => { const o = A.ctx.createOscillator(); o.type = t; o.frequency.value = f; return o; };
  const gain = g => { const v = A.ctx.createGain(); v.gain.value = g; return v; };
  const loop = () => { const s = A.ctx.createBufferSource(); s.buffer = A.noise; s.loop = true; return s; };
  function place(p, x, y, z) { if (p.positionX) { p.positionX.value = x; p.positionY.value = y; p.positionZ.value = z; } else p.setPosition(x, y, z); }

  A.mute = m => { A.muted = m; if (A.ctx) A.out.gain.setTargetAtTime(m ? 0 : .9, A.ctx.currentTime, .05); };

  // near: 0..1 per shrine. hard: how far that shrine has snapped from sine to square.
  A.update = function (near, hard, wind, cam) {
    if (!A.ctx || A.ctx.state !== 'running') { A.level *= .95; return; }
    const t = A.ctx.currentTime;
    A.voice.forEach((v, i) => {
      v.v.gain.setTargetAtTime(near[i] * TONE * v.eq, t, .12);
      v.hg.gain.setTargetAtTime(hard[i] * .16, t, .1);
      if (SW.GAMES[i].soon) { const w = 1 + .02 * Math.sin(t * 1.9) + .013 * Math.sin(t * 3.1); v.o.frequency.setTargetAtTime(SW.GAMES[i].hz * w, t, .1); }
    });
    A.wind.gain.setTargetAtTime(wind * .16, t, .15);
    const L = A.ctx.listener, e = cam.matrixWorld.elements;
    if (L.positionX) {
      L.positionX.value = e[12]; L.positionY.value = e[13]; L.positionZ.value = e[14];
      L.forwardX.value = -e[8]; L.forwardY.value = -e[9]; L.forwardZ.value = -e[10];
      L.upX.value = e[4]; L.upY.value = e[5]; L.upZ.value = e[6];
    } else if (L.setPosition) { L.setPosition(e[12], e[13], e[14]); L.setOrientation(-e[8], -e[9], -e[10], e[4], e[5], e[6]); }
    A.an.getFloatTimeDomainData(A.wave);
    let s = 0; for (let i = 0; i < A.wave.length; i++) s += A.wave[i] * A.wave[i];
    A.level += (Math.min(1, Math.sqrt(s / A.wave.length) * 3.2) - A.level) * .35;
  };

  function hit(f, g, decay, type, when) {
    if (!A.ctx) return;
    const t = Math.max(A.ctx.currentTime, when || 0), o = osc(type || 'sine', f), v = gain(0);
    v.gain.setValueAtTime(0, t); v.gain.linearRampToValueAtTime(g, t + .004); v.gain.exponentialRampToValueAtTime(.0001, t + decay);
    o.connect(v); v.connect(A.mix); v.connect(A.verb); o.start(t); o.stop(t + decay + .05);
  }
  function tick(f, q, g, decay, when) {
    if (!A.ctx) return;
    const t = Math.max(A.ctx.currentTime, when || 0), s = loop(), b = A.ctx.createBiquadFilter(), v = gain(0);
    b.type = 'bandpass'; b.frequency.value = f; b.Q.value = q;
    v.gain.setValueAtTime(g, t); v.gain.exponentialRampToValueAtTime(.0001, t + decay);
    s.connect(b); b.connect(v); v.connect(A.mix); v.connect(A.verb); s.start(t, Math.random()); s.stop(t + decay + .05);
  }
  A.strike = hz => { hit(hz, .22, 1.8); hit(hz * 2.32, .07, .9); hit(hz * 4.25, .035, .5); tick(2600, 1, .10, .06); };
  A.beat = (when, strong) => { hit(93.5, .26, .16, 'sine', when); tick(5200, 3, strong ? .16 : .08, .05, when); };
  A.good = k => { hit(187 * [1, 1.25, 1.5, 2, 2.5, 3, 4][k % 7], .16, 1.1, 'triangle'); };
  A.bad = () => { hit(70, .22, .3); tick(300, 1, .15, .2); };
  A.pop = () => tick(1400 + Math.random() * 1600, 4, .16, .09);
  A.step = hard => tick(hard ? 1900 : 700, hard ? 5 : .8, hard ? .05 : .035, hard ? .035 : .09);
  A.tooth = hz => { tick(1800, 6, .5, .07); hit(hz / 2, .3, 1.6, 'square'); hit(hz, .3, 2.6); hit(hz * 2, .12, 1.8, 'triangle'); };
  // A picture gathers: sand sweeping upward, then the plate's own note climbing through its overtones.
  A.rise = hz => {
    if (!A.ctx) return; const c = A.ctx, t = c.currentTime, s = loop(), b = c.createBiquadFilter(), v = gain(0); b.type = 'bandpass'; b.Q.value = 1.2; b.frequency.setValueAtTime(380, t); b.frequency.exponentialRampToValueAtTime(3200, t + 2.7);
    v.gain.setValueAtTime(.0001, t); v.gain.exponentialRampToValueAtTime(.36, t + 1.7); v.gain.exponentialRampToValueAtTime(.0001, t + 3); s.connect(b); b.connect(v); v.connect(A.mix); v.connect(A.verb); s.start(t, Math.random()); s.stop(t + 3.1);
    const f = hz < 120 ? hz * 2 : hz; [1, 1.5, 2, 3].forEach((k, i) => hit(f * k, .09 / (1 + i * .5), 2.2, 'triangle', t + .35 + i * .55));
  };
  // It locks. k: how loud its note is; 0 is the click alone. The one that is not out yet has a note and no click, because it never locks.
  A.set = (hz, k = 1, soon) => { const f = hz < 120 ? hz * 4 : hz * 2; if (!soon) tick(2200, 6, k < 1 ? .2 : .34, .06); if (!k) return; hit(f, .16 * k, 2.4); if (soon) return; hit(f * 1.5, .08 * k, 1.9); hit(f * 2, .035 * k, 1.4, 'triangle'); };
  A.click = hz => { tick(2600, 5, .12, .04); hit(hz < 120 ? hz * 8 : hz * 2, .03, .35); };
  A.unlock = () => {
    if (!A.ctx) return;
    const t = A.ctx.currentTime;
    hit(41, .5, 2.4); tick(160, .7, .6, .9);
    [0, 1, 2, 3].forEach(i => { const f = SW.GAMES[i].hz; tick(2200, 6, .4, .06, t + i * .42); hit(f, .24, 5, 'sine', t + i * .42); hit(f, .05, 4, 'square', t + i * .42); });
    [55, 187, 374, 583].forEach(f => hit(f, .2, 9, 'triangle', t + 1.9));
  };
})();

;
/* What a phone adds to the sound.
   The ringer: an iPhone mutes a page's own sound together with its ringer switch. This piece is made of sound and starts it only after a tap, so it asks to be treated like a film. Muted here, it hands the speaker back.
   The knock: where a phone lets a page move it (Android), what strikes the plate is felt in the hand. A low note pushes longer than a high one, as on a drum. Calm mode and Sound off keep it still. */
(function () {
  'use strict';
  // ?test at the end of the address opens the phone check (test.js). Nobody else loads it.
  if (/[?&]test\b/.test(location.search)) { const s = document.createElement('script'); s.src = document.currentScript.src.replace(/[^/]*$/, 'test.js'); document.head.appendChild(s); }
  const A = window.SW && window.SW.audio, N = navigator; if (!A) return;
  const speaker = () => { try { if (N.audioSession) N.audioSession.type = A.muted ? 'ambient' : 'playback'; } catch (e) { /* an older phone keeps its own rule */ } };
  // A film's sound may go on in a pocket. This one stops when you look away, on every screen of the piece, and comes back with you.
  let was = false; document.addEventListener('visibilitychange', () => { if (!A.ctx) return; if (document.hidden) { was = !/suspended|closed/.test(A.ctx.state); A.ctx.suspend(); } else if (was) { was = false; A.ctx.resume(); } });
  // A camera question, a call or an alarm can stop it as well. Then it picks itself up.
  setInterval(() => { if (A.ctx && !document.hidden && A.ctx.state !== 'running' && A.ctx.state !== 'closed') { const p = A.ctx.resume(); if (p && p.catch) p.catch(() => { }); } }, 1000);

  const can = typeof N.vibrate === 'function' && window.matchMedia('(pointer: coarse)').matches; let last = -1e4, held = 0;
  const still = () => A.muted || document.hidden || !A.ctx || A.ctx.state !== 'running' || (window.SW.game && window.SW.game.calm) || (window.N9 && window.N9.page && window.N9.page.calm);
  // One push, or a pattern. Blows of one chord arrive together: the longest is the one that is felt.
  A.push = p => { if (!can || still()) return; const t = performance.now(), n = Array.isArray(p) ? 1e3 : p; if (t - last < 30 && n <= held) return; last = t; held = n; try { N.vibrate(p); } catch (e) { /* not allowed here */ } };
  const ms = hz => Math.round(Math.max(16, Math.min(60, 60 * Math.pow(55 / hz, .45))));
  // hz, how hard, and when on the sound's own clock.
  A.felt = (hz, g = 1, when = 0) => { if (!can || !A.ctx) return; const d = Math.round(ms(hz) * Math.min(1.2, .5 + .6 * g)), w = (when - A.ctx.currentTime) * 1e3; if (w > 12) setTimeout(A.push, w, d); else A.push(d); };

  const also = (name, f) => { const old = A[name]; if (old) A[name] = (...a) => { old(...a); f(...a); }; };
  also('mute', m => { speaker(); if (m && can) try { N.vibrate(0); } catch (e) { /* nothing to stop */ } }); speaker();
  also('tooth', hz => A.felt(hz, 1.2)); also('strike', hz => A.felt(hz, .8)); also('pop', () => A.push(11)); also('good', () => A.push(16)); also('bad', () => A.push(45));
  also('set', (hz, k, soon) => { if (!soon) A.push(18); }); also('land', (hard, fell = 1) => A.push(Math.round(Math.min(48, 12 + 9 * fell)))); also('dash', () => A.push(24));
  // Falling into the page: small pushes that grow until the ground is there.
  also('dive', s => { const p = []; for (let i = 0, n = Math.round(s * 12); i < n; i++) { const on = Math.round(5 + 13 * i / n); p.push(on, 83 - on); } A.push(p); });
  // Four teeth, then the whole lock.
  also('unlock', () => A.push([60, 360, 40, 380, 30, 390, 25, 615, 260]));
})();

;
/* Signal World courier, part 1: the body.
   Stacked slices over a dark continuous core, on a real skeleton, with the cover key on its back.
   Metres, Y up, faces +Z, character's left is +X. Every bone's bind rotation is identity. */
(function () {
  'use strict';
  const T = window.THREE, SW = window.SW = window.SW || {}, K = SW.courier = SW.courier || {};

  /* ---------- Skeleton: name, parent, bind position ---------- */
  const side = (s, x) => [
    ['clav' + s, 'chest', x * .05, 1.46, 0], ['upArm' + s, 'clav' + s, x * .235, 1.46, 0], ['upArmTwist' + s, 'upArm' + s, x * .235, 1.46, 0],
    ['fore' + s, 'upArm' + s, x * .235, 1.175, 0], ['foreTwist' + s, 'fore' + s, x * .235, 1.045, 0], ['hand' + s, 'fore' + s, x * .235, .915, 0],
    ['thigh' + s, 'hips', x * .10, .93, 0], ['thighTwist' + s, 'thigh' + s, x * .10, .93, 0], ['shin' + s, 'thigh' + s, x * .10, .50, 0],
    ['foot' + s, 'shin' + s, x * .10, .085, 0], ['toe' + s, 'foot' + s, x * .10, .035, .13]];
  const BONES = K.BONES = [['root', null, 0, 0, 0], ['hips', 'root', 0, .96, 0], ['spine1', 'hips', 0, 1.08, 0], ['spine2', 'spine1', 0, 1.20, 0], ['chest', 'spine2', 0, 1.33, 0],
    ['neck', 'chest', 0, 1.53, 0], ['head', 'neck', 0, 1.62, 0], ...side('L', 1), ...side('R', -1), ['keyMount', 'chest', 0, 1.30, -.13], ['key', 'keyMount', 0, 1.30, -.225]];
  const IX = K.IX = {}; BONES.forEach((b, i) => { IX[b[0]] = i; });
  K.LEG = { thigh: .43, shin: .415, ankle: .085, ball: [0, -.05, .13], sole: .035 };

  const sm = (a, b, x) => { x = Math.min(1, Math.max(0, (x - a) / (b - a))); return x * x * (3 - 2 * x); }, lerp = (a, b, k) => a + (b - a) * k;
  // Weights down a chain of joints. ch = [[bone, y where it hands over to the next], ...] from top to bottom.
  const chain = (ch, d) => y => {
    let i = 0; while (i < ch.length - 1 && y < ch[i][1] - d) i++;
    if (i < ch.length - 1 && y < ch[i][1] + d) { const k = sm(ch[i][1] + d, ch[i][1] - d, y); return [[ch[i][0], 1 - k], [ch[i + 1][0], k]]; }
    return [[ch[i][0], 1]];
  };
  const spineW = chain([['chest', 1.33], ['spine2', 1.20], ['spine1', 1.08], ['hips', -9]], .045);
  // Twist bones: the shoulder and hip ends stay still while the far end rolls; the forearm rolls towards the wrist.
  const armW = s => y => y > 1.215 ? (k => [['upArmTwist' + s, 1 - k], ['upArm' + s, k]])(sm(1.46, 1.23, y)) : y > 1.135 ? (k => [['upArm' + s, 1 - k], ['fore' + s, k]])(sm(1.215, 1.135, y)) : (k => [['fore' + s, 1 - k], ['foreTwist' + s, k]])(sm(1.12, .94, y));
  const legW = s => y => y > .545 ? (k => [['thighTwist' + s, 1 - k], ['thigh' + s, k]])(sm(.93, .57, y)) : (k => [['thigh' + s, 1 - k], ['shin' + s, k]])(sm(.545, .455, y));

  // Tones: 1 bone, .45 steel, .12 graphite core, 0 key black.
  const BONE = 1, STEEL = .45, CORE = .12, BLACK = 0;

  /* ---------- Geometry collector: one per body part ---------- */
  let sliceId = 0;
  function Part(name) {
    const P = [], N = [], SI = [], SWt = [], A = [], C = [], U = [], I = []; let n = 0;
    const o = {
      name, slices: [],
      // rim: 1 on a slice's edge, 0 on its faces. u, v: where on the edge, for the halftone.
      v(p, nn, w, id, tone, rim, c, u, vv) {
        P.push(p[0], p[1], p[2]); N.push(nn[0], nn[1], nn[2]); const b = [0, 0, 0, 0], q = [0, 0, 0, 0]; w.slice(0, 4).forEach((e, i) => { b[i] = IX[e[0]]; q[i] = e[1]; });
        SI.push(...b); SWt.push(...q); A.push(id, tone, rim, 0); C.push(c[0], c[1], c[2], c[3]); U.push(u || 0, vv || 0); return n++;
      },
      // A rounded disc: superellipse outline, small bevels, flat faces. axis 'y' unless told otherwise.
      slice(cx, cy, cz, rx, rz, t, w, tone, q) {
        q = q || {}; const id = ++sliceId, seg = q.seg || K._seg, pw = 2 / (q.pow || 2.6), bv = Math.min(t * .28, .007), rad = q.still ? 0 : 1, rot = q.rot, W = typeof w === 'function' ? w(cy) : w;
        const rings = K._seg > 14 ? [[-t / 2, 1 - bv / rx, 0], [-t / 2 + bv, 1, 1], [t / 2 - bv, 1, 1], [t / 2, 1 - bv / rx, 0]] : [[-t / 2, 1, 1], [t / 2, 1, 1]];
        const c = [cx, cy, cz, rad], cells = Math.max(6, Math.round(Math.PI * (rx + rz) / (t * 1.15)));
        const put = (x, y, z, nx, ny, nz, rim, u, v) => { let p = [x, y, z], m = [nx, ny, nz]; if (rot) { p = rot(p); m = rot(m); } const g = [cx + p[0], cy + p[1], cz + p[2]]; return o.v(g, m, q.perVertex ? w(g[1]) : W, id, tone, rim, c, u, v); };
        const pt = a => { const ca = Math.cos(a), sa = Math.sin(a); return [Math.sign(ca) * Math.pow(Math.abs(ca), pw) * rx, Math.sign(sa) * Math.pow(Math.abs(sa), pw) * rz]; };
        const nr = a => { const ca = Math.cos(a) / rx, sa = Math.sin(a) / rz, l = Math.hypot(ca, sa); return [ca / l, sa / l]; };
        const R = rings.map(([y, k, side2], ri) => { const row = []; for (let i = 0; i <= seg; i++) { const a = i / seg * Math.PI * 2, [x, z] = pt(a), [nx, nz] = nr(a), ny = side2 ? 0 : (y < 0 ? -.8 : .8), l = Math.hypot(1, ny); row.push(put(x * k, y, z * k, nx / l, ny / l, nz / l, 1, i / seg * cells, ri / (rings.length - 1))); } return row; });
        for (let r = 0; r < R.length - 1; r++) for (let i = 0; i < seg; i++) I.push(R[r][i], R[r + 1][i], R[r + 1][i + 1], R[r][i], R[r + 1][i + 1], R[r][i + 1]);
        [[0, -1], [rings.length - 1, 1]].forEach(([ri, s]) => { const [y, k] = rings[ri], m = put(0, y, 0, 0, s, 0, 0), row = []; for (let i = 0; i <= seg; i++) { const [x, z] = pt(i / seg * Math.PI * 2); row.push(put(x * k, y, z * k, 0, s, 0, 0)); } for (let i = 0; i < seg; i++) s > 0 ? I.push(m, row[i + 1], row[i]) : I.push(m, row[i], row[i + 1]); });
        o.slices.push({ id, c: [cx, cy, cz], rx, rz, t, w: W }); return o;
      },
      // A flat band round the slices already in this part, tipped by `tilt`. It rides on the widest slices under it, so none of them can cut through.
      band(y, tilt, half, thick, gap, w, tone) {
        const id = ++sliceId, seg = K._seg > 14 ? 56 : 24, c = Math.cos(tilt), n = Math.sin(tilt), under = o.slices.slice(), r = [], TAU = Math.PI * 2;
        const hit = (x, yy, z) => under.some(q => Math.abs(yy - q.c[1]) < q.t * .7 && Math.pow(Math.abs(x) / q.rx, 2.9) + Math.pow(Math.abs(z - q.c[2]) / q.rz, 2.9) <= 1);
        const at = (R, a, s) => { const u = Math.cos(a) * R; return [u * c - s * n, y + u * n + s * c, Math.sin(a) * R]; };
        for (let i = 0; i < seg; i++) { let R = .06; for (let k = -4; k <= 4; k++) for (let q = .34; q > R; q -= .001) if (hit(...at(q, i / seg * TAU, k / 4 * (half + .004)))) { R = q; break; } r.push(R); }
        const m = r.map((_, i) => Math.max(...[-2, -1, 0, 1, 2].map(k => r[(i + k + seg) % seg]))), g = m.map((_, i) => gap + (m[(i + seg - 1) % seg] + m[i] * 2 + m[(i + 1) % seg]) / 4);
        const ring = (d, s, side) => { const row = []; for (let i = 0; i <= seg; i++) { const a = i / seg * TAU, R = g[i % seg], e = (g[(i + 1) % seg] - g[(i + seg - 1) % seg]) / (2 * TAU / seg), l = Math.hypot(R, e), nu = (R * Math.cos(a) + e * Math.sin(a)) / l, nz = (R * Math.sin(a) - e * Math.cos(a)) / l, P = at(R, a, s), V = [P[0] + nu * c * d, P[1] + nu * n * d, P[2] + nz * d]; row.push(o.v(V, side ? [-n * side, c * side, 0] : d ? [nu * c, nu * n, nz] : [-nu * c, -nu * n, -nz], w(V[1]), id, tone, 1, [0, y, 0, 1], i / seg, 0)); } return row; };
        const join = (A, B) => { for (let i = 0; i < seg; i++) I.push(A[i], B[i], B[i + 1], A[i], B[i + 1], A[i + 1]); };
        join(ring(thick, -half, 0), ring(thick, half, 0)); join(ring(thick, half, 1), ring(0, half, 1)); join(ring(0, half, 0), ring(0, -half, 0)); join(ring(0, -half, -1), ring(thick, -half, -1));
        o.slices.push({ id, c: [0, y, 0], rx: Math.max(...g), rz: Math.max(...g), t: half * 2, w: w(y), band: true }); return o;
      },
      // The core: a closed tube through every slice, bending smoothly at each joint.
      tube(pts, w, tone) {
        const id = 0, seg = K._seg > 14 ? 14 : 9, rows = pts.map(([x, y, z, rx, rz]) => { const r = []; for (let i = 0; i <= seg; i++) { const a = i / seg * Math.PI * 2; r.push(o.v([x + Math.cos(a) * rx, y, z + Math.sin(a) * (rz || rx)], [Math.cos(a), 0, Math.sin(a)], w(y), id, tone, 0, [x, y, z, 0])); } return r; });
        const dn = pts[0][1] > pts[1][1];
        for (let r = 0; r < rows.length - 1; r++) for (let i = 0; i < seg; i++) { const a = rows[r][i], b = rows[r + 1][i], c = rows[r + 1][i + 1], d = rows[r][i + 1]; dn ? I.push(a, c, b, a, d, c) : I.push(a, b, c, a, c, d); }
        [0, rows.length - 1].forEach((r, e) => { const [x, y, z] = pts[r], up = (e === 0) === dn, m = o.v([x, y, z], [0, up ? 1 : -1, 0], w(y), id, tone, 0, [x, y, z, 0]); for (let i = 0; i < seg; i++) up ? I.push(m, rows[r][i + 1], rows[r][i]) : I.push(m, rows[r][i], rows[r][i + 1]); }); return o;
      },
      ball(x, y, z, r, bone, tone, sy) {
        const a = K._seg > 14 ? 14 : 9, b = a >> 1, rows = []; for (let j = 0; j <= b; j++) { const t = j / b * Math.PI, row = []; for (let i = 0; i <= a; i++) { const f = i / a * Math.PI * 2, d = [Math.sin(t) * Math.cos(f), Math.cos(t), Math.sin(t) * Math.sin(f)]; row.push(o.v([x + d[0] * r, y + d[1] * r * (sy || 1), z + d[2] * r], d, [[bone, 1]], 0, tone, 0, [x, y, z, 0])); } rows.push(row); }
        for (let j = 0; j < b; j++) for (let i = 0; i < a; i++) I.push(rows[j][i], rows[j + 1][i + 1], rows[j + 1][i], rows[j][i], rows[j][i + 1], rows[j + 1][i + 1]); return o;
      },
      raw(geo, bone, tone, id) { const p = geo.attributes.position, nn = geo.attributes.normal, base = n; for (let i = 0; i < p.count; i++) o.v([p.getX(i), p.getY(i), p.getZ(i)], [nn.getX(i), nn.getY(i), nn.getZ(i)], [[bone, 1]], id || 0, tone, id ? -1 : 0, [0, 0, 0, 0]); if (geo.index) for (let i = 0; i < geo.index.count; i++) I.push(base + geo.index.getX(i)); else for (let i = 0; i < p.count; i++) I.push(base + i); return o; },
      done() {
        const g = new T.BufferGeometry(), f = (a, k) => new T.BufferAttribute(new Float32Array(a), k);
        g.setAttribute('position', f(P, 3)); g.setAttribute('normal', f(N, 3)); g.setAttribute('skinIndex', new T.BufferAttribute(new Uint16Array(SI), 4)); g.setAttribute('skinWeight', f(SWt, 4));
        g.setAttribute('aS', f(A, 4)); g.setAttribute('aC', f(C, 4)); g.setAttribute('uv', f(U, 2)); g.setIndex(I); o.geometry = g; return o;
      }
    }; return o;
  }

  /* ---------- The key: ring, collar and blade measured from the zine cover (2.62 mm per printed pixel).
     The teeth are the four locks' patterns read out as bars: 1-2, 1-4, 3-5, 2-7. ---------- */
  const PX = .00262;
  function keyShape(d) {
    const R = 90 * PX + d, r = 42 * PX - d, bw = 32 * PX, top = .335, end = -.60, sh = [], n = 44;       // along: +y up the blade, ring centre at y = top
    const L = [[top, end, bw]], Rr = [[top, end, bw]], c0 = top - 108 * PX, c1 = top - 134 * PX;
    [L, Rr].forEach(a => a.push([c0, c1, 46 * PX]));
    [1, 2, 1, 4, 3, 5, 2, 7].forEach((k, i) => { const y0 = -.235 - i * .043; Rr.push([y0, y0 - .043, bw + k * .028]); });
    const prof = a => { const e = a.map(([y0, y1, w]) => [y0 + d, y1 - d, w + d]), ys = [...new Set(e.flatMap(q => [q[0], q[1]]).map(v => +v.toFixed(5)))].sort((p, q) => q - p), out = []; for (let i = 0; i < ys.length - 1; i++) { const m = (ys[i] + ys[i + 1]) / 2, w = Math.max(0, ...e.filter(q => m < q[0] && m > q[1]).map(q => q[2])); if (w > 0) { const l = out[out.length - 1]; if (l && Math.abs(l[2] - w) < 1e-6) l[1] = ys[i + 1]; else out.push([ys[i], ys[i + 1], w]); } } return out; };
    const wB = bw + d, a0 = Math.asin(wB / R), jy = top - Math.sqrt(R * R - wB * wB), rightS = prof(Rr), leftS = prof(L);
    for (let i = 0; i <= n; i++) { const a = -Math.PI / 2 + a0 + (Math.PI * 2 - 2 * a0) * i / n; sh.push([Math.cos(a) * R, top + Math.sin(a) * R]); }
    const down = leftS.map(([y0, y1, w]) => [Math.min(y0, jy), y1, w]).filter(q => q[0] > q[1]), up = rightS.map(([y0, y1, w]) => [Math.min(y0, jy), y1, w]).filter(q => q[0] > q[1]).reverse();
    down.forEach(([y0, y1, w]) => sh.push([-w, y0], [-w, y1]));
    sh.push([0, end - bw - d * .5]);
    up.forEach(([y0, y1, w]) => sh.push([w, y1], [w, y0]));
    const pts = sh.filter((p, i) => { const q = sh[(i + 1) % sh.length]; return Math.hypot(p[0] - q[0], p[1] - q[1]) > 1e-5; });
    const s = new T.Shape(pts.map(p => new T.Vector2(p[0], p[1]))), h = new T.Path(); for (let i = 0; i < 32; i++) { const a = -i / 32 * Math.PI * 2; i ? h.lineTo(Math.cos(a) * r, top + Math.sin(a) * r) : h.moveTo(r, top); } s.holes.push(h); K.keyOutline = K.keyOutline || pts; return s;
  }
  // Built to be read from behind: teeth fall on the courier's right, away from the swing of the left hand.
  function keyGeo(d, thick, tilt, dx, dy) {
    const g = new T.ExtrudeGeometry(keyShape(d), { depth: thick, bevelEnabled: false, curveSegments: 1 }); g.translate(0, 0, -thick / 2); g.rotateY(Math.PI); g.rotateZ(tilt); const b = BONES[IX.key]; g.translate(b[2] + (dx || 0), b[3] + (dy || 0), b[4]); return g;
  }

  /* ---------- The parts ---------- */
  function parts() {
    sliceId = 0; const out = [], part = n => { const p = Part(n); out.push(p); return p; };
    // The silhouette is a waveform: neighbouring slices alternate, and the swing grows and dies along each limb.
    const wave = (i, n, amp) => 1 + amp * (i % 2 ? 1 : -.55) * Math.sin(Math.PI * (i + .7) / (n + .4));
    const stack = (p, y0, y1, n, prof, w, x, q) => { const t = (y0 - y1) / n; for (let i = 0; i < n; i++) { const y = y0 - t * (i + .5), [rx, rz, cz] = prof((i + .5) / n), k = wave(i, n, (q && q.amp) || .10), tn = q && q.tone ? q.tone(i, n) : (i % 5 === 3 ? STEEL : BONE); p.slice(x || 0, y, cz || 0, rx * k, rz * k, t * .80, w, tn, q); } };
    const curve = pts => u => { let i = 0; while (i < pts.length - 2 && u > pts[i + 1][0]) i++; const a = pts[i], b = pts[i + 1], k = sm(a[0], b[0], u); return [lerp(a[1], b[1], k), lerp(a[2], b[2], k), lerp(a[3] || 0, b[3] || 0, k)]; };

    let p = part('torso');
    stack(p, 1.515, 1.05, 13, curve([[0, .125, .088], [.17, .222, .126], [.42, .206, .138, .008], [.82, .118, .092], [1, .124, .096]]), spineW, 0, { amp: .10, pow: 2.9 });
    p.tube([[0, 1.53, 0, .062], [0, 1.50, 0, .115, .07], [0, 1.44, 0, .165, .09], [0, 1.36, 0, .16, .10], [0, 1.27, 0, .13, .09], [0, 1.18, 0, .10, .078], [0, 1.10, 0, .098, .078], [0, 1.02, 0, .10, .08], [0, .97, 0, .06]], spineW, CORE);
    [1, -1].forEach(s => p.ball(s * .115, 1.455, 0, .078, s > 0 ? 'clavL' : 'clavR', CORE));
    // The strap that carries the key: one black band, tipped across the chest and lying just clear of the slices all the way round.
    p.band(1.305, .62, .021, .009, .008, spineW, BLACK);
    // The bracket behind the shoulders.
    for (let i = 0; i < 3; i++) p.slice(0, 1.30, -.125 - i * .032, .055 - i * .006, .055 - i * .006, .024, [['keyMount', 1]], i === 1 ? BONE : STEEL, { still: true, rot: v => [v[0], v[2], v[1]].map((q, j) => j === 2 ? -q : q) });
    p = part('pelvis'); stack(p, 1.07, .885, 5, curve([[0, .128, .098], [.5, .158, .112], [1, .118, .098]]), spineW, 0, { amp: .09, pow: 2.8 });
    p.ball(0, .955, 0, .112, 'hips', CORE, .8); [1, -1].forEach(s => p.ball(s * .10, .93, 0, .083, 'hips', CORE));

    p = part('neck'); const nw = y => (k => [['chest', 1 - k], ['neck', k]])(sm(1.50, 1.55, y)), nw2 = y => y < 1.575 ? nw(y) : (k => [['neck', 1 - k], ['head', k]])(sm(1.575, 1.64, y));
    p.tube([[0, 1.46, 0, .060], [0, 1.52, 0, .056], [0, 1.58, 0, .052], [0, 1.64, 0, .052], [0, 1.70, 0, .05]], nw2, CORE);
    [1.545, 1.578, 1.611].forEach((y, i) => p.slice(0, y, 0, .066 - i * .002, .066 - i * .002, .022, nw2, i === 1 ? BONE : STEEL, {}));

    // Head: ten slices, one dark band to look out of, a courier's peak, and a speaker on each side.
    p = part('head'); const hw = [['head', 1]];
    [[1.650, .088, .100, .012, 1], [1.681, .116, .124, .010, 1], [1.712, .128, .136, .008, 1], [1.7455, .108, .116, .004, 0], [1.779, .131, .139, .006, 1], [1.810, .150, .205, .062, 1], [1.841, .127, .134, 0, 1], [1.872, .120, .126, -.004, .45], [1.903, .104, .110, -.006, 1], [1.932, .070, .074, -.008, 1]].forEach(([y, rx, rz, cz, tn], i) => p.slice(0, y, cz, rx, rz, i === 3 ? .040 : .0262, hw, tn, { pow: i === 5 ? 2.3 : 2.7 }));
    p.tube([[0, 1.64, 0, .07], [0, 1.69, 0, .092], [0, 1.80, 0, .105], [0, 1.88, 0, .095], [0, 1.93, 0, .05]], () => hw, CORE);
    [1, -1].forEach(s => { const r = v => [v[1] * s, v[0], v[2]]; [[.132, .058, .026, .45], [.152, .046, .020, 1], [.166, .022, .016, 0]].forEach(([x, q, t, tn]) => p.slice(s * x, 1.7455, .004, q, q, t, hw, tn, { still: true, pow: 2, rot: s > 0 ? v => [v[1], -v[0], v[2]] : v => [-v[1], v[0], v[2]] })); });

    [['L', 1], ['R', -1]].forEach(([s, x]) => {
      const X = x * .235, L = x * .10, aw = armW(s), lw = legW(s);
      p = part('upperArm' + s); [[1.520, .066], [1.492, .092], [1.464, .099], [1.436, .087]].forEach(([y, r], i) => p.slice(X, y, 0, r, r * 1.04, .0235, [['upArmTwist' + s, 1]], i === 2 ? STEEL : BONE, {}));
      stack(p, 1.418, 1.196, 7, curve([[0, .060, .066], [.45, .062, .068], [1, .048, .052]]), aw, X, { amp: .17 });
      p.ball(X, 1.46, 0, .072, 'upArm' + s, CORE); p.tube([[X, 1.46, 0, .055], [X, 1.38, 0, .048], [X, 1.30, 0, .046], [X, 1.24, 0, .042], [X, 1.20, 0, .040], [X, 1.175, 0, .040], [X, 1.15, 0, .040], [X, 1.11, 0, .040], [X, 1.04, 0, .036], [X, .96, 0, .030], [X, .90, 0, .028]], aw, CORE);
      p = part('forearm' + s); p.ball(X, 1.175, 0, .051, 'fore' + s, STEEL); stack(p, 1.150, .945, 7, curve([[0, .046, .050], [.45, .062, .070], [1, .054, .060]]), aw, X, { amp: .18 });
      p = part('hand' + s); const hd = [['hand' + s, 1]]; p.ball(X, .915, 0, .038, 'hand' + s, CORE); p.slice(X, .926, 0, .050, .056, .020, hd, STEEL, {});
      [[.901, .040, .058], [.878, .044, .066], [.855, .044, .067], [.832, .040, .060], [.810, .032, .048]].forEach(([y, a, b]) => p.slice(X, y, .004, a, b, .0195, hd, BONE, { pow: 2.8 })); p.tube([[X, .92, 0, .022, .034], [X, .81, .004, .020, .030]], () => hd, CORE);
      p.slice(X - x * .006, .872, .060, .018, .026, .046, hd, BONE, { rot: v => [v[0], v[1] * .9 - v[2] * .42, v[2] * .9 + v[1] * .42] });

      p = part('thigh' + s); stack(p, .955, .548, 11, curve([[0, .078, .094], [.25, .092, .108], [1, .061, .068]]), lw, L, { amp: .13 });
      p.ball(L, .93, 0, .080, 'thigh' + s, CORE); p.tube([[L, .95, 0, .072], [L, .84, 0, .068], [L, .72, 0, .060], [L, .60, 0, .052], [L, .55, 0, .050], [L, .52, 0, .050], [L, .50, 0, .050], [L, .48, 0, .050], [L, .45, 0, .050], [L, .38, 0, .050], [L, .25, 0, .042], [L, .10, 0, .034]], lw, CORE);
      p = part('shin' + s); p.ball(L, .50, .004, .063, 'shin' + s, STEEL); stack(p, .462, .112, 10, curve([[0, .056, .062], [.30, .066, .080, -.012], [.72, .052, .060], [1, .062, .070]]), lw, L, { amp: .15 });
      p = part('foot' + s); const fw = [['foot' + s, 1]], tw = [['toe' + s, 1]]; p.ball(L, .085, 0, .050, 'foot' + s, CORE); p.slice(L, .106, .002, .064, .072, .022, fw, STEEL, {});
      [[.082, .064, .088, .018, 1], [.056, .068, .110, .036, 1], [.031, .071, .121, .043, 1], [.0085, .076, .128, .043, 0]].forEach(([y, a, b, z, tn], i) => p.slice(L, y, z, a, b, i === 3 ? .017 : .0215, fw, tn, { pow: 3, still: true }));
      p.ball(L, .036, .13, .034, 'toe' + s, CORE); [[.054, .057, .056, .150, 1], [.031, .067, .072, .160, 1], [.0085, .072, .078, .162, 0]].forEach(([y, a, b, z, tn], i) => p.slice(L, y, z, a, b, i === 2 ? .017 : .0215, tw, tn, { pow: 2.7, still: true }));
    });

    // Black key, with the cover's misregistered bone plate showing all round it so it never sinks into the graphite.
    p = part('key'); p.raw(keyGeo(0, .052, K.KEY_TILT), 'key', BLACK, 0); p.raw(keyGeo(.030, .020, K.KEY_TILT, -.010, -.012), 'key', BONE, -1);
    return out.map(q => q.done());
  }
  K.KEY_TILT = -.20;

  /* ---------- Material: same light, haze and lamp as the world, plus a printed halftone on each slice edge ---------- */
  const VS = `
  #include <skinning_pars_vertex>
  attribute vec4 aS, aC;
  uniform vec4 uGlitch; uniform vec3 uTrail; uniform float uSeed, uFat;
  varying vec3 vN, vP; varying float vTone, vRim, vD; varying vec2 vU;
  float h1(float n){ return fract(sin(n*12.9898+uSeed*78.233)*43758.5453); }
  void main(){
    vec3 p=position; p.xz=mix(p.xz,aC.xz+(p.xz-aC.xz)*uFat,aC.w);
    vec3 objectNormal=normal, transformed=p;
    #include <skinbase_vertex>
    #include <skinnormal_vertex>
    #include <skinning_vertex>
    vec4 w=modelMatrix*vec4(transformed,1.);
    // Slices slide out of line together with their neighbours in twos and threes, then snap back.
    if(aS.x>.5){
      float a=h1(floor(aS.x/2.)), b=h1(aS.x+31.), wv=.5+.5*sin(aS.x*.74+uSeed*9.);
      w.xyz+=uGlitch.xyz*uGlitch.w*(a>.42?(a-.42)*3.44*sign(b-.5):0.)+uTrail*(wv*wv*.42+step(.86,a)*.30);
    }
    if(aS.x<-.5) w.xyz+=uGlitch.xyz*uGlitch.w*.35;
    vN=normalize(mat3(modelMatrix)*objectNormal); vP=w.xyz; vTone=aS.y; vRim=aS.z; vU=uv;
    vec4 mv=viewMatrix*w; vD=-mv.z; gl_Position=projectionMatrix*mv;
  }`;
  const FS = `
  precision highp float;
  uniform float uFogK, uFade; uniform vec4 uLamp;
  varying vec3 vN, vP; varying float vTone, vRim, vD; varying vec2 vU;
  void main(){
    if(uFade<1.){ vec2 q=mod(floor(gl_FragCoord.xy),4.); float b=mod(q.x*5.+q.y*9.+q.x*q.y*3.,16.)/16.; if(b>=uFade) discard; }
    vec3 n=normalize(vN), L=normalize(vec3(-.62,.62,-.35)), V=normalize(cameraPosition-vP);
    float l=.46+.66*max(0.,dot(n,L)), back=pow(1.-max(0.,dot(n,V)),3.);
    l+=.14*max(0.,dot(n,normalize(vec3(.7,.1,.6))));
    vec3 c=mix(vec3(.060,.070,.075),vec3(.914,.902,.863),vTone)*l;  c+=vec3(.40,.43,.445)*back*.35*step(.05,vTone);
    // Shade is printed, not painted: one row of dots per slice, fatter as the light falls off.
    float aa=max(fwidth(vU.x),fwidth(vU.y)), k=vRim*step(.4,vTone)*clamp(1.6-aa*3.2,0.,1.);
    vec2 q=fract(vU)-.5; float r=.46*sqrt(clamp(.93-l,0.,1.)); float dt=smoothstep(r+aa,r-aa,length(q));
    c=mix(c,mix(vec3(.914,.902,.863)*vTone*min(1.,l*1.15+.22),vec3(.045,.054,.058),dt),k*.85);
    float dl=distance(vP,uLamp.xyz); c+=vec3(.914,.902,.863)*vTone*uLamp.w*1.2/(1.+dl*dl*.1)*max(.15,dot(n,normalize(uLamp.xyz-vP+1e-4)));
    if(vTone<.01) c=vec3(.008,.009,.010);
    if(vRim<-.5) c=vec3(.914,.902,.863)*(.88+.12*max(0.,dot(n,L)));
    gl_FragColor=vec4(mix(vec3(.070,.082,.088),c,exp(-vD*uFogK)),1.);
  }`;

  /* ---------- Assemble ---------- */
  K.build = function (o) {
    o = o || {}; K._seg = o.detail === 0 ? 10 : 20; const shared = o.uniforms || {};
    const u = { uGlitch: { value: new T.Vector4(1, 0, 0, 0) }, uTrail: { value: new T.Vector3() }, uSeed: { value: 0 }, uFat: { value: 1 }, uFade: { value: 1 }, uFogK: shared.uFogK || { value: .009 }, uLamp: shared.uLamp || { value: new T.Vector4(0, 0, 0, 0) } };
    const bones = BONES.map(([n]) => { const b = new T.Bone(); b.name = n; return b; });
    BONES.forEach(([n, par, x, y, z], i) => { if (par == null) { bones[i].position.set(x, y, z); return; } const q = BONES[IX[par]]; bones[IX[par]].add(bones[i]); bones[i].position.set(x - q[2], y - q[3], z - q[4]); });
    const group = new T.Group(); group.name = 'courier'; group.add(bones[0]); group.updateMatrixWorld(true);
    const skeleton = new T.Skeleton(bones), mat = new T.ShaderMaterial({ uniforms: u, vertexShader: VS, fragmentShader: FS }), list = parts(); let tris = 0;
    const meshes = list.map(p => { const m = new T.SkinnedMesh(p.geometry, mat); m.name = p.name; m.frustumCulled = false; m.renderOrder = 2; m.bind(skeleton, new T.Matrix4()); group.add(m); tris += p.geometry.index.count / 3; return m; });
    return { group, skeleton, bones, u, meshes, parts: list, mat, tris, bone: n => bones[IX[n]] };
  };
})();

;
/* Signal World courier, part 2: movement and animation.
   Everything that decides where the courier is runs at a fixed 120 steps a second, so 30, 60 and 120 fps play identically.
   A planted foot is a point in the world. The leg is solved to reach it, so it cannot slide. */
(function () {
  'use strict';
  const T = window.THREE, SW = window.SW, K = SW.courier, H = K.STEP = 1 / 120, PI = Math.PI, TAU = PI * 2;
  const cl = (x, a, b) => x < a ? a : x > b ? b : x, lerp = (a, b, k) => a + (b - a) * k, ss = (a, b, x) => { x = cl((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); };
  const wrap = a => { a = (a + PI) % TAU; return (a < 0 ? a + TAU : a) - PI; }, ease = (rate, h) => 1 - Math.exp(-rate * h);

  /* Tuning. Metres, seconds, radians. */
  const C = K.TUNE = { walk: 1.7, run: 5.8, accel: 15, brake: 20, turnMax: 11, turnRun: 6.5, radius: .34, gravity: 20, fallGravity: 27, jump: 7.1, coyote: .11, buffer: .14, stepUp: .46, drop: .34,
    dash: 21, dashTime: .24, dashWait: .75, lean: .34 };
  const SLIDE = [.2, -.2, .45, -.45, .7, -.7, .95, -.95, 1.2, -1.2, 1.4, -1.4, 1.57, -1.57];
  const strideOf = v => v < 1.7 ? .52 + .46 * v : 1.302 + (v - 1.7) * .427;          // metres per full left-right cycle
  const dutyOf = v => lerp(.62, .34, cl((v - 1.7) / 4.1, 0, 1));                       // share of the cycle a foot is down
  // How far through a swing the foot has travelled: gathers over the first share a, settles over the last share b, steady between.
  const glide = (w, a, b) => { const V = 1 / (1 - (a + b) / 2); return w <= 0 ? 0 : w >= 1 ? 1 : w < a ? V * w * w / (2 * a) : w < 1 - b ? V * (w - a / 2) : 1 - V * (1 - w) * (1 - w) / (2 * b); };
  const LEG_MAX = 10.4, AHEAD = .04, LANDING = .10, FOOT_MAX = 10.2, FOOT_REL = 6.0;                                // seconds a landing foot takes to gather; fastest a foot may travel in the world and against the body, m/s
  const runK = v => cl((v - 1.7) / 4.1, 0, 1);

  /* ---------- Things to bump into, stand on, and keep the camera out of ---------- */
  K.Solids = function () {
    const cell = 1, map = new Map(), tri = [], key = (x, y, z) => (x + 512) * 1048576 + (y + 512) * 1024 + (z + 512), f = v => Math.floor(v / cell); let stamp = 0; const seen = [];
    const o = {
      get count() { return tri.length; },
      add(mesh) {
        mesh.updateWorldMatrix(true, false); const p = mesh.geometry.attributes.position, ix = mesh.geometry.index, n = ix ? ix.count : p.count, q = [new T.Vector3(), new T.Vector3(), new T.Vector3()];
        for (let i = 0; i < n; i += 3) { for (let j = 0; j < 3; j++) q[j].fromBufferAttribute(p, ix ? ix.getX(i + j) : i + j).applyMatrix4(mesh.matrixWorld); o.tri(q[0].toArray(), q[1].toArray(), q[2].toArray()); } return o;
      },
      tri(a, b, c) {
        const u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], v = [c[0] - a[0], c[1] - a[1], c[2] - a[2]], n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]], l = Math.hypot(...n); if (l < 1e-9) return;
        const id = tri.length; tri.push([a, b, c, n.map(x => x / l)]); seen.push(0);
        const lo = [0, 1, 2].map(i => f(Math.min(a[i], b[i], c[i]))), hi = [0, 1, 2].map(i => f(Math.max(a[i], b[i], c[i])));
        for (let x = lo[0]; x <= hi[0]; x++) for (let y = lo[1]; y <= hi[1]; y++) for (let z = lo[2]; z <= hi[2]; z++) { const k = key(x, y, z); let s = map.get(k); if (!s) map.set(k, s = []); s.push(id); }
      },
      // Nearest surface within R of a point: distance (R if none) and the point itself in o.hit.
      hit: [0, 0, 0],
      near(x, y, z, R) {
        let best = R * R; stamp++;
        for (let i = f(x - R); i <= f(x + R); i++) for (let j = f(y - R); j <= f(y + R); j++) for (let k = f(z - R); k <= f(z + R); k++) {
          const s = map.get(key(i, j, k)); if (!s) continue;
          for (const id of s) { if (seen[id] === stamp) continue; seen[id] = stamp; const t = tri[id], pl = (x - t[0][0]) * t[3][0] + (y - t[0][1]) * t[3][1] + (z - t[0][2]) * t[3][2]; if (pl * pl >= best) continue; closest(x, y, z, t[0], t[1], t[2]); const d = (q[0] - x) ** 2 + (q[1] - y) ** 2 + (q[2] - z) ** 2; if (d < best) { best = d; o.hit[0] = q[0]; o.hit[1] = q[1]; o.hit[2] = q[2]; } }
        }
        return Math.sqrt(best);
      },
      // Highest upward face between y-.6 and y+up under this point.
      top(x, z, y, up) {
        let h = -1e9; stamp++; const i = f(x), k = f(z);
        for (let j = f(y - .6); j <= f(y + up); j++) { const s = map.get(key(i, j, k)); if (!s) continue; for (const id of s) { if (seen[id] === stamp) continue; seen[id] = stamp; const [a, b, c, n] = tri[id]; if (n[1] < .7) continue; const d1 = (b[0] - a[0]) * (z - a[2]) - (b[2] - a[2]) * (x - a[0]), d2 = (c[0] - b[0]) * (z - b[2]) - (c[2] - b[2]) * (x - b[0]), d3 = (a[0] - c[0]) * (z - c[2]) - (a[2] - c[2]) * (x - c[0]); if ((d1 > 0 || d2 > 0 || d3 > 0) && (d1 < 0 || d2 < 0 || d3 < 0)) continue; const yy = a[1] - ((x - a[0]) * n[0] + (z - a[2]) * n[2]) / n[1]; if (yy <= y + up && yy > h) h = yy; } }
        return h;
      }
    }; const q = [0, 0, 0];
    function closest(px, py, pz, a, b, c) {
      const abx = b[0] - a[0], aby = b[1] - a[1], abz = b[2] - a[2], acx = c[0] - a[0], acy = c[1] - a[1], acz = c[2] - a[2], apx = px - a[0], apy = py - a[1], apz = pz - a[2], set = (p, u, r, v, s) => { q[0] = p[0] + u * (r ? r[0] - p[0] : 0) + v * (s ? s[0] - p[0] : 0); q[1] = p[1] + u * (r ? r[1] - p[1] : 0) + v * (s ? s[1] - p[1] : 0); q[2] = p[2] + u * (r ? r[2] - p[2] : 0) + v * (s ? s[2] - p[2] : 0); };
      const d1 = abx * apx + aby * apy + abz * apz, d2 = acx * apx + acy * apy + acz * apz; if (d1 <= 0 && d2 <= 0) return set(a, 0, null, 0, null);
      const bpx = px - b[0], bpy = py - b[1], bpz = pz - b[2], d3 = abx * bpx + aby * bpy + abz * bpz, d4 = acx * bpx + acy * bpy + acz * bpz; if (d3 >= 0 && d4 <= d3) return set(b, 0, null, 0, null);
      const vc = d1 * d4 - d3 * d2; if (vc <= 0 && d1 >= 0 && d3 <= 0) return set(a, d1 / (d1 - d3), b, 0, null);
      const cpx = px - c[0], cpy = py - c[1], cpz = pz - c[2], d5 = abx * cpx + aby * cpy + abz * cpz, d6 = acx * cpx + acy * cpy + acz * cpz; if (d6 >= 0 && d5 <= d6) return set(c, 0, null, 0, null);
      const vb = d5 * d2 - d1 * d6; if (vb <= 0 && d2 >= 0 && d6 <= 0) return set(a, 0, null, d2 / (d2 - d6), c);
      const va = d3 * d6 - d5 * d4; if (va <= 0 && d4 - d3 >= 0 && d5 - d6 >= 0) return set(b, (d4 - d3) / ((d4 - d3) + (d5 - d6)), c, 0, null);
      const dn = 1 / (va + vb + vc); set(a, vb * dn, b, vc * dn, c);
    }
    return o;
  };

  /* ---------- State: only plain numbers, so any two moments can be blended ---------- */
  const foot = () => ({ x: 0, y: 0, z: 0, yaw: 0, pitch: 0, toe: 0, dn: 1 });
  const FK = ['x', 'y', 'z', 'yaw', 'pitch', 'toe', 'dn'];
  const POSED = {}, fresh = () => Object.assign({}, POSED, { x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, yaw: 0, yawV: 0, sp: 0, sm: 0, acc: 0, lean: 0, phase: 0, swing: 0, give: 0, hip: 0, step: 0, air: 0, land: 9, landA: 0, breath: 0, look: 0, glT: 9, glA: 0, dashT: 9, dirX: 0, dirZ: 1,
    wIdle: 1, wWalk: 0, wRun: 0, wTurn: 0, wJump: 0, wFall: 0, wLand: 0, wDash: 0, held: 0, fid: 0, kx: 0, kz: 0, kxv: 0, kzv: 0, L: foot(), R: foot() });
  const W = ['wIdle', 'wWalk', 'wRun', 'wTurn', 'wJump', 'wFall', 'wLand', 'wDash'];
  ['px', 'py', 'pz', 'hy', 'hz', 'cy', 'cz', 'nx', 'ny', 'nz', 'aLx', 'aLz', 'aLy', 'aRx', 'aRz', 'aRy', 'eL', 'eR', 'wL', 'wR', 'fL', 'fR', 'sL', 'sR'].forEach(c => { POSED['c_' + c] = 0; });
  K.copy = (a, b) => { for (const k in a) if (typeof a[k] === 'number') b[k] = a[k]; for (const s of ['L', 'R']) for (const k of FK) b[s][k] = a[s][k]; return b; };
  K.mix = (a, b, t, o) => { for (const k in a) if (typeof a[k] === 'number') o[k] = a[k] + (b[k] - a[k]) * t; for (const s of ['L', 'R']) for (const k of FK) o[s][k] = a[s][k] + (b[s][k] - a[s][k]) * t; return o; };

  /* ---------- The mover ---------- */
  K.Mover = function (o) {
    const ground = o.ground, circles = o.colliders || [], solids = o.solids || null, inside = o.bounds || (() => true);
    const s = fresh(), m = { s, mode: 'idle', grounded: true, time: 0, events: [], stats: { lands: 0, steps: 0 } };
    const F = { L: { s: s.L, side: 1, off: 0, down: true, u: 1, u0: 0, gather: 0, armed: true, from: [0, 0, 0], ft: 0, fy: 0, slow: false, since: 9 }, R: { s: s.R, side: -1, off: .5, down: true, u: 1, u0: 0, gather: 0, armed: true, from: [0, 0, 0], ft: 0, fy: 0, slow: false, since: 9 } }; m.feet = F;
    let sinceGround = 0, jumpBuf = 9, jumped = false, cut = false, apex = 0, dashWait = 9, airDash = true, idleT = 0, fidT = 0, glN = 0, bigLand = 0, ghost = 0, pinched = 0, lastX = 0, lastY = 0, lastZ = 0, phase0 = 0;
    const floor = m.floor = (x, z, y) => { const g = ground(x, z); return solids ? Math.max(g, solids.top(x, z, y, C.stepUp)) : g; };
    // The body can ride a smoother line than the feet: over blocks the feet take each step and the hips do not.
    const under = o.ride ? (x, z, y) => { const g = o.ride(x, z); return solids ? Math.max(g, solids.top(x, z, y, C.stepUp)) : g; } : floor; m.under = under;
    const emit = (type, p) => { const e = Object.assign({ type, t: m.time, x: s.x, y: s.y, z: s.z, speed: s.sp }, p); m.events.push(e); return e; };
    m.glitch = a => { s.glT = 0; s.glA = a * (o.reduced ? .4 : 1); glN++; m.seed = glN; emit('glitch', { strength: a }); };
    m.place = (x, z, yaw) => { const y = under(x, z, ground(x, z) + .3); Object.assign(s, { x, y, z, vx: 0, vy: 0, vz: 0, sp: 0, sm: 0, yaw: yaw == null ? s.yaw : yaw, yawV: 0, step: 0, hip: 0 }); m.grounded = true; m.ride = null; apex = y; lastX = x; lastY = y; lastZ = z; ['L', 'R'].forEach(k => { const f = F[k], h = home(f); f.s.x = h[0]; f.s.z = h[1]; f.s.y = floor(h[0], h[1], y); f.s.yaw = s.yaw; f.s.pitch = f.s.toe = 0; f.down = true; f.u = 1; }); };
    // Thrown up by something in the world, or carried by it. hover: the climb it is held at while in the air. glide: how much faster the air lets it go.
    // ride: a function that takes over completely, for sitting on something that flies. It moves s and is told where the stick points.
    m.ride = null; m.hover = null; m.glide = 1; m.launch = (v, dx, dz) => { jumped = false; cut = true; m.grounded = false; s.vy = v; s.air = 0; apex = s.y; airDash = true; s.dashT = 9; if (dx || dz) { s.vx = dx; s.vz = dz; } ['L', 'R'].forEach(k => lift(F[k])); emit('launch', { v }); };
    const fw = () => [Math.sin(s.yaw), Math.cos(s.yaw)], home = (f, fz, w) => { const [a, b] = fw(), l = f.side * (w == null ? .115 : w); fz = fz || 0; return [s.x + a * fz + b * l, s.z + b * fz - a * l]; };

    /* One step of 1/120 s. In: x,y stick (-1..1), cam yaw, walk, jump pressed/held, dash pressed. */
    m.step = function (inp) {
      const h = H; m.time += h; let mx = inp.x || 0, my = inp.y || 0, mag = Math.hypot(mx, my); if (mag < .08) mag = mx = my = 0; if (mag > 1) { mx /= mag; my /= mag; mag = 1; }
      const cy = inp.yaw || 0, wx = Math.sin(cy) * my - Math.cos(cy) * mx, wz = Math.cos(cy) * my + Math.sin(cy) * mx, want = mag > 0;
      if (inp.jump) jumpBuf = 0; else jumpBuf += h; dashWait += h; s.dashT = Math.min(9, s.dashT + h); s.land = Math.min(9, s.land + h); s.glT = Math.min(9, s.glT + h); bigLand = Math.max(0, bigLand - h);
      if (m.ride) {
        const px = s.x, py = s.y, pz = s.z; m.ride(h, { x: wx, z: wz, want, mag, jump: !!inp.jump, held: !!inp.held }, s); s.vx = (s.x - px) / h; s.vy = (s.y - py) / h; s.vz = (s.z - pz) / h; const v = s.sp = Math.hypot(s.vx, s.vz); s.sm += (Math.min(v, C.run * 1.05) - s.sm) * ease(12, h); s.dashT = 9; jumpBuf = 9; jumped = false; m.grounded = false; sinceGround = 9; s.air += h; apex = s.y; s.yawV = s.step = 0; s.lean *= Math.exp(-8 * h); s.acc *= Math.exp(-6 * h); s.breath += h / 3.8; idleT = fidT = 0; s.fid *= Math.exp(-10 * h);
        W.forEach(k => { s[k] += ((k === 'wFall' ? 1 : 0) - s[k]) * ease(12, h); }); ['L', 'R'].forEach(k => { const f = F[k], q = home(f); f.down = false; f.s.dn = 0; f.s.x = q[0]; f.s.z = q[1]; f.s.y = s.y; f.s.yaw = s.yaw; f.s.pitch = f.s.toe = 0; }); s.kxv += (-s.kx * 190 - s.kxv * 15) * h; s.kx += s.kxv * h; s.kzv += (-s.kz * 150 - s.kzv * 11) * h; s.kz += s.kzv * h; lastX = s.x; lastY = s.y; lastZ = s.z; m.mode = 'ride'; return;
      }
      let [fx, fz] = fw(); const desYaw = want ? s.yaw + wrap(Math.atan2(wx, wz) - s.yaw) : s.yaw, off = desYaw - s.yaw, dashing = s.dashT < C.dashTime;

      /* turn */
      const tMax = m.grounded ? lerp(C.turnMax, C.turnRun, cl(s.sp / C.run, 0, 1)) : 5; if (dashing) s.yawV = 0; else { const w = 15; s.yawV = cl(s.yawV + (w * w * off - 2 * w * s.yawV) * h, -tMax, tMax); if (!want) s.yawV *= Math.exp(-10 * h); s.yaw += s.yawV * h; }
      [fx, fz] = fw();

      /* speed */
      const slow = inp.walk ? C.walk * mag : mag < .55 ? C.walk * mag / .55 : lerp(C.walk, C.run, ss(.55, .95, mag)), face = want ? Math.max(0, Math.cos(off)) : 0; let goal = slow * Math.pow(face, 1.5) * (bigLand > 0 ? .3 : 1);
      if (dashing) { s.vx = s.dirX * C.dash; s.vz = s.dirZ * C.dash; s.vy = 0; }
      else if (m.grounded) { let u = s.vx * fx + s.vz * fz; const dv = goal - u; u += cl(dv, -C.brake * h, C.accel * h); const lx = s.vx - fx * (s.vx * fx + s.vz * fz), lz = s.vz - fz * (s.vx * fx + s.vz * fz), k = Math.exp(-14 * h); s.vx = fx * u + lx * k; s.vz = fz * u + lz * k; }
      else if (want) { const k = ease(3.2, h), q = slow * m.glide / mag; s.vx += (wx * q - s.vx) * k; s.vz += (wz * q - s.vz) * k; }

      /* dash */
      if (inp.dash && dashWait > C.dashWait && (m.grounded || airDash)) { dashWait = 0; airDash = m.grounded; s.dashT = 0; const a = want ? desYaw : s.yaw; s.dirX = Math.sin(a); s.dirZ = Math.cos(a); s.L.yaw += a - s.yaw; s.R.yaw += a - s.yaw; s.yaw = a; s.yawV = 0; s.vy = 0; m.dashGround = m.grounded; m.glitch(1); emit('dash', { dx: s.dirX, dz: s.dirZ }); ['L', 'R'].forEach(k => lift(F[k])); }
      else if (s.dashT >= C.dashTime && s.dashT - h < C.dashTime) { const v = want ? Math.max(goal, 3) : 1.2; s.vx = s.dirX * v; s.vz = s.dirZ * v; m.glitch(.5); }

      /* jump: a press just before landing still counts, and so does one just after a ledge */
      if (jumpBuf < C.buffer && !dashing && (m.grounded || (sinceGround < C.coyote && !jumped))) { jumpBuf = 9; jumped = true; cut = false; m.grounded = false; s.vy = C.jump; s.air = 0; apex = s.y; emit('jump', {}); ['L', 'R'].forEach(k => lift(F[k])); }
      if (jumped && !inp.held && s.vy > 2.5 && !cut) { s.vy = Math.max(2.5, s.vy * .55); cut = true; }

      /* move, then get pushed out of whatever that hit */
      const ox = s.x, oz = s.z; s.x += s.vx * h; s.z += s.vz * h;
      // Two walls pushing opposite ways is a trap, not a wall: after a quarter second the smaller stonework lets go for a moment.
      let hx = 0, hz = 0, pinch = false; const push = (dx, dz) => { const l = Math.hypot(dx, dz); if (l < 1e-6) return; dx /= l; dz /= l; if (hx || hz) { if (dx * hx + dz * hz < -.2) pinch = true; } else { hx = dx; hz = dz; } };
      for (let pass = 0; pass < 2; pass++) {
        for (const c of circles) { const dx = s.x - c[0], dz = s.z - c[1], r = c[2] + C.radius, d = Math.hypot(dx, dz); if (d < r) { if (d < 1e-5) { s.x += r; continue; } s.x = c[0] + dx / d * r; s.z = c[1] + dz / d * r; push(dx, dz); } }
        if (solids && ghost <= 0) for (const up of [.80, 1.35]) { const d = solids.near(s.x, s.y + up, s.z, C.radius); if (d < C.radius) { let dx = s.x - solids.hit[0], dz = s.z - solids.hit[2], l = Math.hypot(dx, dz); if (l < 1e-4) { dx = ox - s.x; dz = oz - s.z; l = Math.hypot(dx, dz) || 1; } const p = C.radius - d; s.x += dx / l * p; s.z += dz / l * p; push(dx, dz); } }
      }
      if (m.grounded && solids && ghost <= 0) { const g = floor(s.x, s.z, s.y + 2) ; if (g > s.y + C.stepUp && solids.near(s.x, s.y + .5, s.z, .12) < .12) { s.x = ox; s.z = oz; pinch = true; } }
      ghost = Math.max(0, ghost - h); pinched = pinch && want ? pinched + h : Math.max(0, pinched - h * .5); if (pinched > .25) { ghost = .5; pinched = 0; }
      // The shore: turn the step along the edge instead of stopping dead.
      if (!inside(s.x, s.z)) { const dx = s.x - ox, dz = s.z - oz; let ok = false; for (const a of SLIDE) { const c = Math.cos(a), n = Math.sin(a), k = Math.max(.25, c), x = ox + (dx * c + dz * n) * k, z = oz + (dz * c - dx * n) * k; if (inside(x, z)) { s.x = x; s.z = z; ok = true; break; } } if (!ok) { s.x = ox; s.z = oz; if (!inside(ox, oz)) { const d = Math.hypot(ox, oz) || 1; s.x -= ox / d * 3 * h; s.z -= oz / d * 3 * h; } } }
      const real = Math.hypot(s.x - ox, s.z - oz) / h; s.sp = real; if (!dashing && real < Math.hypot(s.vx, s.vz) - .01) { s.vx = (s.x - ox) / h; s.vz = (s.z - oz) / h; }
      const smo = s.sm; s.sm += (Math.min(real, C.run * 1.05) - s.sm) * ease(12, h); s.acc += (cl((s.sm - smo) / h / 12, -1, 1) - s.acc) * ease(9, h);

      /* up and down */
      const g = under(s.x, s.z, s.y);
      if (dashing && m.dashGround) { const d = g - s.y; s.y = Math.abs(d) < .6 ? g : s.y; s.step += Math.abs(d) < .6 && Math.abs(d) > .06 ? -d : 0; if (d < -.6) m.dashGround = false; m.grounded = m.dashGround; sinceGround = 0; }
      else if (dashing) { if (s.y < g) s.y = g; apex = s.y; }
      else if (m.grounded) { const d = g - s.y; if (d < -C.drop) { m.grounded = false; jumped = false; apex = s.y; s.vy = 0; s.air = 0; sinceGround = 0; ['L', 'R'].forEach(k => lift(F[k])); emit('fall', {}); } else { if (Math.abs(d) > .06) s.step -= d; s.y = g; s.vy = 0; } }
      if (!m.grounded && !dashing) {
        s.air += h; sinceGround += h; if (m.hover != null) s.vy += (m.hover - s.vy) * ease(5, h); else s.vy -= (s.vy > 0 ? C.gravity : C.fallGravity) * h; s.vy = Math.max(s.vy, -30); s.y += s.vy * h; apex = Math.max(apex, s.y);
        if (s.y <= g && s.vy <= 0) touchdown(g);
      }
      if (m.grounded) { sinceGround = 0; airDash = true; s.air = Math.max(0, s.air - h * 6); }
      // Standing on uneven blocks, the body settles to the height of its feet.
      const even = m.grounded && F.L.down && F.R.down ? cl((F.L.s.y + F.R.s.y) / 2 - g, -.35, .35) * (1 - ss(.1, 1.2, s.sm)) * ss(.03, .06, Math.abs((F.L.s.y + F.R.s.y) / 2 - g)) * (o.ride ? 1 : 0) : 0; s.step = even + (s.step - even) * Math.exp((even ? -6 : -13) * h);

      /* which clips are playing: every weight eases, and they always add up to one */
      const air = !m.grounded && !dashing, mv = m.grounded && !dashing, v = s.sm, landing = mv && s.land < .16 + s.landA * .9 && !(v > 1 && s.land > .16), pivot = mv && v < 1.2 && Math.abs(s.yawV) > 1.6;
      const tgt = { wIdle: 0, wWalk: 0, wRun: 0, wTurn: 0, wJump: 0, wFall: 0, wLand: 0, wDash: 0 }; let rest = 1;
      if (dashing) { tgt.wDash = 1; rest = 0; } else if (air) { const k = ss(2.2, -2.2, s.vy); tgt.wJump = 1 - k; tgt.wFall = k; rest = 0; } else if (landing) { tgt.wLand = v > 1 ? .55 : .9; rest = 1 - tgt.wLand; }
      if (rest) { if (pivot) { tgt.wTurn = rest * .8; rest *= .2; } const go = want ? Math.max(ss(.05, .7, v), .35) : ss(.1, .9, v), r = ss(2.0, 4.6, v); tgt.wIdle = rest * (1 - go); tgt.wWalk = rest * go * (1 - r); tgt.wRun = rest * go * r; }
      const rate = dashing ? 34 : landing && s.land < .1 ? 40 : air ? 16 : want ? 15 : 9; let sum = 0; W.forEach(k => { s[k] += (tgt[k] - s[k]) * ease(rate, h); sum += s[k]; }); W.forEach(k => { s[k] /= sum; });
      m.mode = dashing ? 'dash' : air ? (s.vy > 0 ? 'jump' : 'fall') : landing ? 'land' : pivot ? 'turn' : v > 3.2 ? 'run' : v > .15 || want ? 'walk' : 'idle';

      /* idle life, dropped the moment you move */
      s.breath += h / 3.8; if (m.mode === 'idle') idleT += h; else { idleT = 0; fidT = 0; } if (idleT > 6) { fidT = h; idleT = 0; if (!o.reduced) m.glitch(.45); }
      if (fidT) { fidT += h; if (fidT > 2.6 || want) fidT = 0; } s.fid += ((fidT > .1 && fidT < 2.1 ? 1 : 0) - s.fid) * ease(want ? 26 : 6, h); s.look = Math.sin(s.breath * TAU * .21) * .5 + Math.sin(s.breath * TAU * .13 + 1) * .5;

      /* lean into the turn */
      const aL = v * s.yawV, lt = m.grounded || dashing ? cl(Math.atan(aL / 9.8) * .62, -C.lean, C.lean) : s.lean * .5; s.lean += (lt - s.lean) * ease(9, h);

      feet(h, want, dashing, air); K.hold(s, h, dashing);

      /* the key hangs from its bracket and trails what the body does */
      const kt = cl(-s.acc * .10 - (air ? s.vy * .012 : 0) + s.landA * .3 * Math.exp(-s.land * 7) * Math.cos(s.land * 22), -.05, .13), kr = cl(s.yawV * .028, -.16, .16); s.kxv += ((kt - s.kx) * 190 - s.kxv * 15) * h; s.kx = cl(s.kx + s.kxv * h, -.05, .14); s.kzv += ((kr - s.kz) * 150 - s.kzv * 11) * h; s.kz = cl(s.kz + s.kzv * h, -.2, .2);
    };

    function touchdown(g) {
      const fell = Math.max(0, apex - g), v = Math.hypot(s.vx, s.vz); s.y = g; s.vy = 0; m.grounded = true; jumped = false; s.land = 0; s.landA = K.squashFor(fell); m.stats.lands++; if (fell > 4.5) bigLand = .28; apex = g;
      const [fx, fz] = fw(), run = v > 1.6, bt = dutyOf(s.sm); if (run) s.phase = Math.ceil(s.phase) + .10 * bt;
      ['L', 'R'].forEach(k => { const f = F[k]; if (!run || k === 'L') plant(f, false); else { lift(f); f.u = f.u0 = cl((.5 + .10 * bt - bt) / (1 - bt), .05, .9); f.gather = LANDING; } });     // joins the stride part way through, but leaves from where the foot is
      emit('land', { fell, squash: s.landA }); ring(s.x, s.z, .55 + Math.min(1, fell / 4) * .75, 1.3 + Math.min(3.2, fell * .8), .20 + Math.min(.2, fell * .04)); if (fell > 2.4) m.glitch(cl(fell / 8, .4, 1));
    }
    const ring = (x, z, strength, radius, width) => emit('ring', { x, z, y: ground(x, z), strength, radius, width });
    function lift(f) { f.down = false; f.slow = false; f.u = f.u0 = 0; f.gather = 0; f.from = [f.s.x, f.s.y, f.s.z]; f.fp = f.s.pitch; f.ft = f.s.toe; f.armed = false; f.since = 0; }
    // Moves a foot towards a point, never faster than a leg can. Returns how much is left to go.
    function reachFor(q, x, y, z, h, rel) {
      const bx = s.x - lastX, by = s.y + s.step - lastY, bz = s.z - lastZ; let dx = x - q.x, dy = y - q.y, dz = z - q.z; const want = Math.hypot(dx, dy, dz);
      let k = Math.hypot(dx - bx, dy - by, dz - bz) / ((rel || FOOT_REL) * h); if (k > 1) { dx = bx + (dx - bx) / k; dy = by + (dy - by) / k; dz = bz + (dz - bz) / k; }
      const top = Math.max(FOOT_MAX, Math.hypot(bx, by, bz) / h * 1.02) * h; k = Math.hypot(dx, dy, dz) / top; if (k > 1) { dx /= k; dy /= k; dz /= k; }
      q.x += dx; q.y += dy; q.z += dz; return want < 1e-9 ? 0 : Math.hypot(x - q.x, y - q.y, z - q.z);
    }
    function plant(f, walkRing) {
      f.down = true; f.u = 1; f.armed = false; f.since = 0; f.s.y = floor(f.s.x, f.s.z, s.y); f.base = f.s.y; m.stats.steps++;
      if (walkRing) { const k = runK(s.sm); emit('step', { foot: f === F.L ? 'L' : 'R', x: f.s.x, y: f.s.y, z: f.s.z, run: s.sm > 3.2, strength: lerp(.34, .8, k) }); ring(f.s.x, f.s.z, lerp(.34, .8, k), lerp(.75, 1.9, k), lerp(.09, .17, k)); }
    }
    function feet(h, want, dashing, air) {
      const v = s.sm, k = runK(v), bt = dutyOf(v), S = strideOf(v), going = s.sp > .22 && m.grounded && !dashing, [fx, fz] = fw(), width = lerp(.105, .06, k), centre = lerp(.05, -.10, k), td = centre + bt * S / 2, hyp = Math.hypot(s.vx, s.vz);
      if (going) { if (!m.was) { const back = ['L', 'R'].sort((a, b) => rel(F[a]) - rel(F[b]))[0]; if (F.L.down && F.R.down) { s.phase = Math.floor(s.phase) + 1 + bt - F[back].off; F[back].armed = true; F[back === 'L' ? 'R' : 'L'].armed = true; } } s.phase += s.sp * h / S; } m.was = going; // The arms keep their own clock: when the stride restarts they catch up instead of jumping.
      { const d = s.phase - phase0; if (Math.abs(d) < .12) s.swing += d; let o = (s.phase - s.swing) % 1; o = o > .5 ? o - 1 : o < -.5 ? o + 1 : o; s.swing += cl(o * ease(9, h), -2.2 * h, 2.2 * h); phase0 = s.phase; }
      const other = f => f === F.L ? F.R : F.L;
      ['L', 'R'].forEach(n => {
        const f = F[n], q = f.s, p = (s.phase + f.off) % 1; f.since += h;
        if (dashing || air) {     // feet ride with the body, posed, and reach for the ground before it arrives
          let L; if (dashing) L = f.side > 0 ? [.10, .30, .34] : [-.10, .24, -.52]; else { const soon = s.vy < 0 ? ss(.17, .03, (s.y - floor(s.x, s.z, s.y)) / Math.max(1, -s.vy)) : 0, j = ss(2.5, -3, s.vy), a = f.side > 0 ? [.10, .40, .20] : [-.11, .13, -.26], b = f.side > 0 ? [.13, .10, .13] : [-.14, .20, -.13], c = hyp > 1.6 ? (f.side > 0 ? [.08, 0, .26] : [-.08, .12, -.24]) : [f.side * .15, 0, f.side * .05]; L = a.map((x, i) => lerp(lerp(x, b[i], j), c[i], soon)); L.push(soon); }
          const gx = s.x + fx * L[2] + fz * L[0], gz = s.z + fz * L[2] - fx * L[0], gy = lerp(s.y, floor(gx, gz, s.y), L[3] || 0) + L[1], e = ease(dashing ? 30 : 17 + 40 * (L[3] || 0), h); const ax = q.x + (s.x - lastX) + (gx - q.x - (s.x - lastX)) * e, az = q.z + (s.z - lastZ) + (gz - q.z - (s.z - lastZ)) * e, ay = Math.max(q.y + (gy - q.y) * Math.min(1, e + .10), floor(ax, az, s.y)); if (dashing) { q.x = ax; q.y = ay; q.z = az; } else reachFor(q, ax, ay, az, h, 5.6); q.yaw += (s.yaw - q.yaw) * ease(20, h);
          const pt = dashing ? (f.side > 0 ? .2 : 1.1) : lerp(f.side > 0 ? .55 : .95, .05, L[3] || 0); q.pitch += (pt - q.pitch) * ease(16, h); q.toe += (0 - q.toe) * ease(20, h); f.down = false; f.u = f.u0 = Math.min(f.u, .5); f.from = [q.x, q.y, q.z]; f.fp = q.pitch; f.ft = q.toe; f.slow = true; return;
        }
        if (f.down) {
          if (p < bt * .8) f.armed = true; const r = rel(f), lat = Math.abs((q.x - s.x) * fz - (q.z - s.z) * fx), o2 = other(f);
          if (going) { if ((f.armed && p >= bt) || r < -(bt * S / 2 - centre) - .06 || Math.abs(r) > .74 || (p > .03 && short(q, r, f.side) > .06) || (lat > .36 && o2.down)) { lift(f); f.u = 0; } }
          else { const hm = home(f, f.side * .03), far = Math.hypot(q.x - hm[0], q.z - hm[1]), tw = Math.abs(s.yaw + f.side * .16 - q.yaw); if (o2.down && o2.since > .04 && (far > .13 || tw > .42) && !(other(f).down && score(o2) > score(f))) { lift(f); f.slow = true; } }
          // heel peels off as the body passes over the ball of the foot
          const lo = going ? ss(centre * .4 - .06, -(bt * S / 2 - centre), r) * lerp(.85, 1.15, k) : 0; if (f.down) { const flat = lo; q.pitch += cl(flat - q.pitch, -16 * h, 13 * h); q.toe = Math.max(0, q.pitch) * .96; }
        }
        if (!f.down) {
          const T1 = going && !f.slow ? s.sp * h / S / (1 - bt) : h / .23, du = Math.max(T1, h / .42), was = f.u; f.u = Math.min(1, was + du); const left = (1 - f.u) / du * h, sp = 1 - f.u0, w0 = (was - f.u0) / sp, w = (f.u - f.u0) / sp;
          const g = going ? home(f, td, width) : home(f, f.side * .03), gx = g[0] + (going ? s.vx * left : 0), gz = g[1] + (going ? s.vz * left : 0);
          // Each step covers its share of what is left, so the foot never leaves its own path when the aim moves, the player stops or the swing starts late.
          const end = lerp(.33, .14, k), a = Math.max(end, Math.min(.45, f.gather * du / h / sp)), p0 = glide(w0, a, end), e = w >= 1 ? 1 : (glide(w, a, end) - p0) / (1 - p0), nx = q.x + (gx - q.x) * e, nz = q.z + (gz - q.z) * e, hgt = going ? lerp(.075, .27, k) * (1 - Math.min(.7, K.squashAt(s.land, s.landA) * 3)) : .05 + .05 * Math.min(1, Math.hypot(gx - f.from[0], gz - f.from[2]) * 2);
          const gy = floor(nx, nz, s.y), ny = Math.max(lerp(f.from[1], gy, ss(0, .7, w)), gy) + hgt * Math.sin(PI * Math.pow(w, lerp(.9, .72, k))), late = reachFor(q, nx, Math.max(gy, Math.min(ny, s.y + .40 - s.give - K.squashAt(s.land, s.landA) * .7)), nz, h); if (w >= 1 && late > .02 && f.since < .7) f.u = 1 - 1e-4; const u = f.u;
          q.yaw += (s.yaw + (going ? 0 : f.side * .16) - q.yaw) * ease(16, h); const kick = going ? lerp(.95, 1.5, k) : .35, up = going ? -.16 : 0; let pt = w < .35 ? lerp(f.fp || 0, kick, ss(0, .35, w)) : lerp(kick, up, ss(.35, .88, w)); if (w > .93) pt = lerp(pt, 0, ss(.93, 1, w) * .6); q.pitch += cl(pt - q.pitch, -13 * h, 13 * h); q.toe = f.ft * (1 - ss(0, .3, w));
          if (u >= 1) plant(f, true);
        }
      });
      lastX = s.x; lastY = s.y + s.step; lastZ = s.z; s.L.dn = F.L.down ? 1 : 0; s.R.dn = F.R.down ? 1 : 0;
      // The hips give a little for a planted foot, and come back up gently once it has gone.
      let need = 0; for (const n of ['L', 'R']) if (F[n].down) need = Math.max(need, Math.min(.12, short(F[n].s, rel(F[n]) - s.sp * AHEAD, F[n].side))); s.give = need > s.give ? Math.min(need, s.give + 2.6 * h) : Math.max(need, s.give - 1.0 * h);
      // Height of the hips: a bob from the stride, a squash from the landing, and never higher than the planted legs can reach.
      const ph = s.swing, bob = going || v > .3 ? lerp(.014, -.034, k) * Math.cos(2 * TAU * (ph - bt / 2)) * ss(.2, 1.4, v) : 0, base = -.022 - .028 * ss(.3, 1.7, v) - .030 * k - Math.abs(s.lean) * .10, sq = K.squashAt(s.land, s.landA); let hipT = dashing ? -.26 : air ? -.02 : base + bob;
      s.hip += (hipT - s.hip) * ease(dashing ? 30 : 24, h); m.squash = sq;
    }
    // On a slope a foot behind runs out of leg sooner than on the flat. This is how far the hips would have to drop to reach it; past 7 cm the foot lets go instead.
    const short = (q, r, side) => {
      const a = r < 0 ? Math.min(1.35, q.pitch + .5) : q.pitch, y = q.y - s.y - s.step + K.LEG.sole + .05 * Math.cos(a) + .13 * Math.sin(a), o = .05 * Math.sin(a) - .13 * Math.cos(a), turn = q.yaw - s.yaw, z = r + o * Math.cos(turn), L = (K.LEG.thigh + K.LEG.shin) * .9985, sq = K.squashAt(s.land, s.landA);
      const flat = L * L - (z - .02 + sq * .3) ** 2 - ((q.x - s.x) * fw()[1] - (q.z - s.z) * fw()[0] + o * Math.sin(turn) - Math.sin(s.lean) * .62 - side * .10) ** 2; return flat <= .04 ? 1 : (.96 + s.hip - sq) * (1 - Math.abs(s.lean) * .05) - .03 - y - Math.sqrt(flat);
    };
    const rel = f => { const [a, b] = fw(); return (f.s.x - s.x) * a + (f.s.z - s.z) * b; }, score = f => { const hm = home(f, f.side * .03); return Math.hypot(f.s.x - hm[0], f.s.z - hm[1]) + .25 * Math.abs(s.yaw + f.side * .16 - f.s.yaw); };
    m.place(o.x || 0, o.z || 0, o.yaw || 0); return m;
  };
  // Squash: how far the hips drop for a fall of h metres, and how that plays out over time.
  K.squashFor = h => .035 + .37 * (1 - Math.exp(-h / 2.6));
  K.squashAt = (t, A) => { if (t > 1.4 || !A) return 0; const dn = .055 + A * .12, up = .20 + A * .75; return t < dn ? A * Math.sin(t / dn * PI / 2) : A * (1 - ss(0, 1, (t - dn) / up)); };

  /* ---------- Clips: each one is a pose of the upper body. Legs always come from the feet. ---------- */
  const CH = ['px', 'py', 'pz', 'hy', 'hz', 'cy', 'cz', 'nx', 'ny', 'nz', 'aLx', 'aLz', 'aLy', 'aRx', 'aRz', 'aRy', 'eL', 'eR', 'wL', 'wR', 'fL', 'fR', 'sL', 'sR'];
  // px spine forward, py/pz spine yaw/roll, h hips, c chest, n head; a = arm forward/out/twist, e elbow, w wrist twist, f wrist bend, s shoulder lift
  const clips = K.CLIPS = {
    wIdle(s, p) { const b = Math.sin(s.breath * TAU), sw = Math.sin(s.breath * TAU * .43); p.px = .02 - .022 * b; p.pz = .025 * sw; p.hz = -.03 * sw; p.cy = .03 * sw; p.nx = .02 + .02 * b; p.ny = s.look * .26 + s.fid * .75; p.nz = -.05 * s.fid; p.aLx = .03 + .02 * b; p.aRx = -.02 + .02 * b; p.aLz = .15 + .012 * b; p.aRz = .15 + .012 * b; p.eL = .24; p.eR = .28; p.wL = .35; p.wR = .35; p.fL = p.fR = .08; p.sL = p.sR = .030 * b + .04 * s.fid; p.aRz += .10 * s.fid; p.eR += .25 * s.fid; },
    wWalk(s, p) { const a = s.swing * TAU, c = Math.cos(a - .15), n = Math.sin(a); p.px = .045; p.hy = -.10 * c; p.cy = .13 * c; p.hz = .045 * n; p.pz = -.03 * n; p.cz = -.02 * n; p.nx = .01; p.ny = -.03 * c; p.aLx = -.40 * c + .02; p.aRx = .40 * c + .02; p.aLz = p.aRz = .14; p.eL = .30 - .16 * c; p.eR = .30 + .16 * c; p.wL = p.wR = .45; p.fL = -.10 * c + .1; p.fR = .10 * c + .1; },
    wRun(s, p) { const a = s.swing * TAU, c = Math.cos(a - .2), n = Math.sin(a), d = Math.cos(2 * a); p.px = .24 + .02 * d; p.hy = -.17 * c; p.cy = .24 * c; p.hz = .06 * n; p.pz = -.05 * n; p.cz = -.03 * n; p.nx = -.17 - .02 * d; p.ny = -.06 * c; p.aLx = -.86 * c - .10; p.aRx = .86 * c - .10; p.aLz = p.aRz = .20; p.aLy = p.aRy = .18; p.eL = 1.45 - .28 * c; p.eR = 1.45 + .28 * c; p.wL = p.wR = .55; p.fL = p.fR = .05; p.sL = -.05 * c; p.sR = .05 * c; },
    wTurn(s, p) { const d = cl(s.yawV / 7, -1, 1); p.px = .07; p.cy = .24 * d; p.hy = -.06 * d; p.ny = .42 * d; p.pz = -.07 * d; p.aLx = .22 * d; p.aRx = -.22 * d; p.aLz = .24 + .10 * Math.abs(d); p.aRz = .24 + .10 * Math.abs(d); p.eL = p.eR = .48; p.wL = p.wR = .35; },
    wJump(s, p) { const k = ss(0, .22, s.air); p.px = lerp(.20, -.07, k); p.cy = .12; p.nx = lerp(-.05, -.12, k); p.aLx = lerp(-.4, -.55, k); p.aRx = lerp(-.3, 1.25, k); p.aLz = .42; p.aRz = .30; p.eL = .75; p.eR = .85; p.wL = p.wR = .3; p.sL = .05; p.sR = .12; },
    wFall(s, p) { const f = Math.sin(s.air * 13) * .05; p.px = .12; p.nx = .20; p.aLx = .30 + f; p.aRx = .22 - f; p.aLz = 1.05 + f; p.aRz = 1.12 - f; p.aLy = p.aRy = -.35; p.eL = .55; p.eR = .62; p.wL = p.wR = -.2; p.sL = p.sR = .16; p.fL = p.fR = -.25; },
    wLand(s, p) { const q = s.landA * Math.exp(-s.land * 3); p.px = .16 + 1.25 * q; p.nx = -.05 - .55 * q; p.aLx = .15 - .5 * q; p.aRx = .30 + .9 * q; p.aLz = .35 + .9 * q; p.aRz = .28 + .25 * q; p.eL = .5 + .5 * q; p.eR = .55 + .7 * q; p.wL = p.wR = .2; p.sL = p.sR = -.05; p.fL = -.3; p.fR = -.2; },
    wDash(s, p) { p.px = .52; p.nx = -.42; p.cy = .30; p.hy = -.12; p.ny = -.18; p.aLx = -.95; p.aRx = -1.05; p.aLz = .34; p.aRz = .34; p.eL = .25; p.eR = .20; p.wL = p.wR = .2; p.fL = p.fR = -.2; }
  };
  const tmp = {}, acc = {}, Q = T.Quaternion, V = T.Vector3, qa = new Q(), qb = new Q(), qc = new Q(), va = new V(), vb = new V(), vc = new V(), qd = new Q(), qe = new Q(), DOWN = new V(0, -1, 0), ax = new V(1, 0, 0), ay = new V(0, 1, 0), az = new V(0, 0, 1), M = new T.Matrix4();
  K.HIP_ROLL = 68 / 180 * PI;       // the thigh never rolls further than this about its own length
  K.blend = s => { CH.forEach(c => { acc[c] = 0; }); for (const w of W) { const k = s[w]; if (k < 1e-4) continue; CH.forEach(c => { tmp[c] = 0; }); clips[w](s, tmp); for (const c of CH) acc[c] += tmp[c] * k; } return acc; };
  // The pose the body really holds. It chases the clips, but no joint turns faster than its limit (radians a second), so a landing cannot throw an arm across in one frame.
  const RATE = { px: 3, nx: 5, ny: 6, wL: 8, wR: 8 }, HAND = 5.0, set = (s, k, v) => { s['c_' + k] = v; };
  K.hold = (s, h, free) => {
    const p = K.blend(s), at = c => p[c] - s['c_' + c]; if (!s.held || free) { for (const c of CH) set(s, c, p[c]); s.held = 1; return; }
    for (const c of CH) if (c[0] !== 'a' && c[0] !== 'e') { const m = (RATE[c] || 4) * h; set(s, c, s['c_' + c] + cl(at(c), -m, m)); }
    // Shoulder and elbow share one allowance: how fast the hand may travel, in metres a second. Less just after a landing, while the hips are dropping too.
    const pace = HAND * (1 - .96 * ss(.22, .10, s.land));
    for (const d of ['L', 'R']) { const a = ['a' + d + 'x', 'a' + d + 'z', 'a' + d + 'y', 'e' + d], v = a.map(at), arm = .29 + .30 * Math.abs(Math.cos(s['c_e' + d] * .5)), hand = Math.hypot(v[0], v[1]) * arm + Math.abs(v[2]) * .15 + Math.abs(v[3]) * .28, k = Math.min(1, pace * h / Math.max(1e-9, hand)); a.forEach((c, i) => set(s, c, s['c_' + c] + v[i] * k)); }
  };
  const held = s => { for (const c of CH) acc[c] = s['c_' + c]; return acc; };
  const untwist = (q, out) => { const l = Math.hypot(q.y, q.w) || 1; return out.set(0, -q.y / l, 0, q.w / l); };   // removes the roll about the limb's own length

  /* Turn a state into bones. gnd(x,z,y) tilts the soles to the slope. */
  K.pose = function (body, s, gnd, opt) {
    const B = body.bone, p = s.held ? held(s) : K.blend(s), g = body.group; opt = opt || {}; const sq = opt.squash == null ? K.squashAt(s.land, s.landA) : opt.squash, spr = s.vy > 0 && s.wJump > .01 ? Math.min(.05, s.vy * .008) * s.wJump : 0;
    g.position.set(s.x, s.y + s.step, s.z); g.rotation.set(0, s.yaw, 0); B('root').rotation.set(0, 0, 0);
    const lean = s.lean, hipY = .96 + s.hip - s.give - sq * (1 - s.wDash), hips = B('hips'), sx = Math.sin(lean) * .62;
    hips.position.set(sx, hipY * (1 - Math.abs(lean) * .05), s.wRun * .02 - sq * .30 + s.wDash * -.02 + s.acc * .05); hips.quaternion.setFromEuler(new T.Euler(p.px * .32 + s.acc * .06, p.hy, p.hz - lean * .55, 'YXZ'));
    // How far each foot must be reached, in the body's own space. The hips give way before a planted foot does.
    const c = Math.cos(s.yaw), n = Math.sin(s.yaw), legs = ['L', 'R'].map(k => {
      const f = s[k], dx = f.x - s.x, dz = f.z - s.z, x = dx * c - dz * n, z = dx * n + dz * c, y = f.y - s.y - s.step; let slope = 0, bank = 0;
      const flat = 1 - ss(0, .9, s.wJump + s.wFall + s.wDash); if (gnd && flat > 0) { const e = .12, a = Math.sin(f.yaw), b = Math.cos(f.yaw), y0 = f.y + .1; slope = flat * cl(Math.atan2(gnd(f.x + a * e, f.z + b * e, y0) - gnd(f.x - a * e, f.z - b * e, y0), 2 * e), -.45, .45); bank = flat * cl(Math.atan2(gnd(f.x + b * e, f.z - a * e, y0) - gnd(f.x - b * e, f.z + a * e, y0), 2 * e), -.35, .35); }
      return { k, f, x, y, z, slope, bank, yaw: f.yaw - s.yaw };
    });
    const Lm = (K.LEG.thigh + K.LEG.shin) * .9985, solve = (l, pitch) => { l.q = l.q || new Q(); l.q.setFromEuler(new T.Euler(pitch - l.slope, l.yaw, l.bank, 'YXZ')); vb.set(0, -.05, .13).applyQuaternion(l.q); l.a = [l.x - vb.x, l.y + K.LEG.sole - vb.y, l.z - vb.z]; };
    let give = .055;
    for (const l of legs) {
      l.pitch = l.f.pitch; solve(l, l.pitch); const hp = [], sd = l.k === 'L' ? 1 : -1; const at = () => { va.set(sd * .10, -.03, 0).applyQuaternion(hips.quaternion).add(hips.position); hp[0] = va.x; hp[1] = va.y; hp[2] = va.z; return Math.hypot(hp[0] - l.a[0], hp[1] - l.a[1], hp[2] - l.a[2]); };
      if (at() > Lm && l.f.dn > .5 && l.z < hips.position.z) for (let i = 0; i < 12 && at() > Lm && l.pitch < 1.35; i++) { l.pitch += .06; solve(l, l.pitch); }       // peel the heel first
      if (at() > Lm && l.f.dn > .5) { const hor = Math.hypot(hp[0] - l.a[0], hp[2] - l.a[2]); const d = hor < Lm ? hp[1] - (l.a[1] + Math.sqrt(Lm * Lm - hor * hor)) : 1; hips.position.y -= Math.min(give, d); give -= Math.min(give, d); }  // then drop the hips, and only so far
    }
    // A foot in the air is carried by its leg: past full stretch the ankle comes along instead of pulling the body down.
    for (const l of legs) { const sd = l.k === 'L' ? 1 : -1; va.set(sd * .10, -.03, 0).applyQuaternion(hips.quaternion).add(hips.position); const dx = l.a[0] - va.x, dy = l.a[1] - va.y, dz = l.a[2] - va.z, L = Math.hypot(dx, dy, dz); if (L > Lm) { const k = Lm / L; l.a = [va.x + dx * k, va.y + dy * k, va.z + dz * k]; } }
    // Spine, head
    const e3 = new T.Euler(), rot = (b, x, y, z) => B(b).quaternion.setFromEuler(e3.set(x, y, z, 'YXZ')), pl = s.acc * .10;
    rot('spine1', p.px * .24 + pl * .4, p.py * .3 - p.hy * .5 + p.cy * .25, p.pz * .4 - p.hz * .4 + lean * .10); rot('spine2', p.px * .24 + pl * .3, p.py * .3 - p.hy * .25 + p.cy * .35, p.pz * .3 - p.hz * .3 + lean * .08); rot('chest', p.px * .20, p.py * .4 + p.cy * .4, p.pz * .3 + p.cz + lean * .07);
    rot('neck', p.nx * .4 - p.px * .25, p.ny * .4 - p.cy * .3, p.nz * .4 + lean * .15); rot('head', p.nx * .6 - p.px * .25, p.ny * .6 - p.cy * .4, p.nz * .6 + lean * .18);
    const cmp = sq * .10; B('spine1').position.y = .12 - cmp * .5 + spr * .5; B('spine2').position.y = .12 - cmp * .5 + spr * .5;
    // Arms: swing first, then roll about the bone, so the twist bones can take the roll back out near the shoulder.
    for (const [k, d] of [['L', 1], ['R', -1]]) {
      rot('clav' + k, 0, -d * p['a' + k + 'x'] * .10, d * (p['s' + k] + Math.max(0, p['a' + k + 'z'] - .5) * .25)); const u = B('upArm' + k); qa.setFromAxisAngle(ax, -p['a' + k + 'x']); qb.setFromAxisAngle(az, d * p['a' + k + 'z']); u.quaternion.copy(qa).multiply(qb).multiply(qc.setFromAxisAngle(ay, -d * (p['a' + k + 'y'] + .12))); untwist(u.quaternion, B('upArmTwist' + k).quaternion);
      B('fore' + k).quaternion.setFromAxisAngle(ax, -Math.max(.06, p['e' + k])); const tw = -d * p['w' + k]; qa.setFromAxisAngle(ay, tw); B('foreTwist' + k).quaternion.copy(qa); B('hand' + k).quaternion.copy(qa).multiply(qb.setFromAxisAngle(ax, -p['f' + k]));
    }
    // Legs: two bones to the ankle, knee always ahead of the foot.
    const hq = hips.quaternion, hi = qc.copy(hq).invert().clone(); body.reach = 0;
    for (const l of legs) {
      const d = l.k === 'L' ? 1 : -1, th = B('thigh' + l.k), sh = B('shin' + l.k), ft = B('foot' + l.k); va.set(d * .10, -.03, 0).applyQuaternion(hq).add(hips.position); vb.set(l.a[0], l.a[1], l.a[2]).sub(va); let D = vb.length(); body.reach = Math.max(body.reach, D - (K.LEG.thigh + K.LEG.shin)); D = cl(D, .16, (K.LEG.thigh + K.LEG.shin) * .9999); vb.normalize();
      const a = K.LEG.thigh, b = K.LEG.shin, A1 = Math.acos(cl((a * a + D * D - b * b) / (2 * a * D), -1, 1)), kn = PI - Math.acos(cl((a * a + b * b - D * D) / (2 * a * b), -1, 1));
      // The knee: swing the thigh from straight down to the ankle by the shortest way, then roll it towards the toes. Nothing here can flip, however far the leg trails.
      vb.applyQuaternion(hi); qd.setFromUnitVectors(DOWN, vb); let roll = cl(l.yaw * .7 + d * .07 - 2 * Math.atan2(hq.y, hq.w), -K.HIP_ROLL, K.HIP_ROLL); qb.setFromAxisAngle(ax, -A1);
      for (let i = 0; i < 4; i++) { qa.copy(qd).multiply(qe.setFromAxisAngle(ay, roll)).multiply(qb); let t = 2 * Math.atan2(qa.y, qa.w); t = wrap(t); const o = t - cl(t, -K.HIP_ROLL, K.HIP_ROLL); if (Math.abs(o) < 1e-4) break; roll -= o; }
      qa.premultiply(hq);
      th.quaternion.copy(hi).multiply(qa); sh.quaternion.setFromAxisAngle(ax, kn); qa.multiply(sh.quaternion).invert(); ft.quaternion.copy(qa).multiply(l.q);
      steady(body, l.k, d, hips, th.quaternion, sh.quaternion, ft.quaternion, opt.time, s.dashT < C.dashTime + .05); untwist(th.quaternion, B('thighTwist' + l.k).quaternion); B('toe' + l.k).quaternion.setFromAxisAngle(ax, -Math.max(0, l.f.toe + (l.pitch - l.f.pitch)));
    }
    B('keyMount').quaternion.identity(); B('key').quaternion.setFromEuler(e3.set(-.03 + s.kx, 0, s.kz, 'YXZ'));
    // Slices: breathing, squash and stretch, and the glitch, held in hard steps of 1/24 s and then exactly zero.
    const U = body.u, fr = Math.floor(s.glT * 24 + 1e-4), GL = [1, -.75, .5, -.25], amt = s.wDash > .3 ? .28 : fr < 4 ? GL[fr] : 0; U.uFat.value = 1 + .018 * Math.sin(s.breath * TAU) * s.wIdle + sq * .35 - spr * .8;
    U.uGlitch.value.set(c, 0, -n, amt * s.glA * .16); U.uSeed.value = (opt.seed || 0) + (s.wDash > .3 ? Math.floor(s.dashT * 24) : Math.min(fr, 4)) * .37; const tr = s.dashT < C.dashTime + .05 ? Math.sin(PI * cl(s.dashT / (C.dashTime + .05), 0, 1)) : 0; U.uTrail.value.set(-s.dirX * tr * (opt.reduced ? .25 : 1.0), 0, -s.dirZ * tr * (opt.reduced ? .25 : 1.0)); body.glitch = Math.abs(amt * s.glA) + tr;
    body.posed = opt.time; g.updateMatrixWorld(true);
  };
  // The last word on a leg: knee, ankle, toe and heel may only travel so far between two pictures. It is idle on open sand and catches the odd stride that clips a step or the corner of a block.
  const MARKS = [0, 1, 2, 3], pm = [0, 1, 2, 3].map(() => new V()), q1 = new Q(), q2 = new Q();
  function marks(hips, d, a, b, c, out) {
    out[0].set(d * .10, -.03, 0).applyQuaternion(hips.quaternion).add(hips.position); q1.copy(hips.quaternion).multiply(a); q2.copy(q1).multiply(b);
    out[0].add(va.set(0, -K.LEG.thigh, 0).applyQuaternion(q1)); out[1].copy(out[0]).add(va.set(0, -K.LEG.shin, 0).applyQuaternion(q2)); q2.multiply(c); out[2].copy(out[1]).add(va.set(0, -K.LEG.ankle, .20).applyQuaternion(q2)); out[3].copy(out[1]).add(va.set(0, -K.LEG.ankle, -.08).applyQuaternion(q2)); return out;
  }
  function steady(body, k, d, hips, a, b, c, time, free) {
    const all = body.legs || (body.legs = {}), w = all[k], dt = time == null || body.posed == null ? 1 : time - body.posed;
    if (w && !free && dt > 0 && dt < .1) {
      const lim = Math.max(.10, LEG_MAX * dt); for (let i = 0; i < 3; i++) { marks(hips, d, a, b, c, pm); let m = 0; for (const j of MARKS) m = Math.max(m, pm[j].distanceTo(w.p[j])); if (m <= lim) break; const t = 1 - lim / m; a.slerp(w.a, t); b.slerp(w.b, t); c.slerp(w.c, t); }
    }
    const o = w || (all[k] = { a: new Q(), b: new Q(), c: new Q(), p: MARKS.map(() => new V()) }); o.a.copy(a); o.b.copy(b); o.c.copy(c); marks(hips, d, a, b, c, o.p);
  }
})();

;
/* Signal World courier, part 3: the chase camera.
   Eases behind the player. It is walked outwards from the player's head each step, so it can never end up under the sand or inside a shrine. */
(function () {
  'use strict';
  const SW = window.SW, K = SW.courier, cl = (x, a, b) => x < a ? a : x > b ? b : x, ease = (r, h) => 1 - Math.exp(-r * h), PI = Math.PI, wrap = a => Math.atan2(Math.sin(a), Math.cos(a));
  const N = K.CAM = { dist: 3.8, runDist: 4.5, height: 1.48, floor: .40, clear: .30, air: .55, rise: 12, sink: 1.8, pitch: .22, min: -.30, max: 1.15, fov: 50, runFov: 55 };
  K.Camera = function (o) {
    const ground = o.ground, solids = o.solids, circles = o.colliders || [], s = { yaw: 0, pitch: N.pitch, px: 0, py: 0, pz: 0, dist: N.dist, lift: 0, up: 0, fov: N.fov, roll: 0 }, c = { s, idle: 9, x: 0, y: 0, z: 0, qx: 0, qy: 0, qz: 0 };
    const WH = [[.14, .15], [-.14, .15], [.30, .5], [-.30, .5], [.52, 1.3], [-.52, 1.3]]; let tick = 0, ahead = 9;
    // Open air around a point: distance to the nearest shrine face or collider, and height over the sand.
    const room = (x, y, z) => { let d = solids ? solids.near(x, y, z, 1) : 1; for (const k of circles) d = Math.min(d, Math.hypot(x - k[0], z - k[1]) - k[2]); return d; };
    const low = (x, z) => { const e = .3; return Math.max(ground(x, z), ground(x + e, z), ground(x - e, z), ground(x, z + e), ground(x, z - e)); };
    // What the blocks add on top of the land: the hop they make while a plate locks, and the ring a strike sends out.
    const hop = (x, z) => {
      const U = SW.world && SW.world.U; if (!U || !SW.C) return 0; let k = cl((U.uFront.value - Math.hypot(x, z)) / 2, 0, 1), a = k * k * (3 - 2 * k);
      if (SW.site(x, z, -.2) >= 0 && SW.site(x, z, -.2) < 8) return 0;
      if (a <= 0) return 0; const p = U.uPulse.value, w = Math.hypot(x - p.x, z - p.y) - p.z; return (a < 1 ? Math.sin(a * PI) * .9 : 0) + Math.exp(-w * w * 1.2) * p.w * .35;
    };
    // The lowest the lens may ever be here: clear of the land, and clear of any block that is hopping.
    const least = (x, z) => { const e = .3; let y = low(x, z) + N.floor * .75; for (const [i, j] of [[0, 0], [e, 0], [-e, 0], [0, e], [0, -e]]) { const b = hop(x + i, z + j); if (b > 0) y = Math.max(y, ground(x + i, z + j) + b + .12); } return y; };
    // The height the land around the lens asks for: right under it, and on two rings, so a rise is felt before the lens is over it. Land counts for less the further out it is; a hopping block counts in full.
    const RING = []; for (const r of [.7, 1.4]) for (let i = 0; i < 8; i++) RING.push([Math.sin(i * PI / 4) * r, Math.cos(i * PI / 4) * r, r * .8]);
    const around = (x, z) => { let y = low(x, z) + hop(x, z); for (const q of RING) { const b = hop(x + q[0], z + q[1]); y = Math.max(y, ground(x + q[0], z + q[1]) + b - q[2] * (1 - Math.min(1, b / .3))); } return y + N.air; };
    // Walk from a safe point towards a wanted one in steps no longer than the open air around us.
    function reach(ax, ay, az, bx, by, bz, clear, high) {
      const dx = bx - ax, dy = by - ay, dz = bz - az, L = Math.hypot(dx, dy, dz); if (L < 1e-6) return 0; let t = 0, ok = 0;
      for (let i = 0; i < 90; i++) { const k = t / L, x = ax + dx * k, y = ay + dy * k, z = az + dz * k, r = room(x, y, z); if (r < clear || y < low(x, z) + high) return ok; ok = t; if (t >= L) return L; t = Math.min(L, t + Math.max(.03, Math.min(.22, r - clear))); } return ok;
    }
    c.reach = reach; c.room = room; c.low = low;
    c.look = (dx, dy, prev) => { s.yaw += dx; s.pitch = cl(s.pitch + dy, N.min, N.max); if (prev) { prev.yaw += dx; prev.pitch = cl(prev.pitch + dy, N.min, N.max); } if (dx || dy) c.idle = 0; };
    c.snap = p => { s.yaw = p.yaw; s.pitch = N.pitch; s.px = p.x; s.py = p.y + N.height; s.pz = p.z; s.lift = 0; s.up = 0; s.dist = N.dist; c.idle = 9; for (let i = 0; i < 60; i++) c.step(p, K.STEP); };
    c.step = function (p, h) {
      c.idle += h; const v = p.sm, run = cl((v - 2) / 3.8, 0, 1);
      // Drift back behind the player once they have stopped looking around. Never when they run at the lens.
      if (c.idle > .8 && v > .5) { const d = wrap(p.yaw - s.yaw), k = Math.cos(d / 2); s.yaw += Math.sin(d) * k * ease(1.7 * Math.min(1, v / 3) * Math.min(1, (c.idle - .8) * 1.5), h) * 1.25; s.pitch += (N.pitch - s.pitch) * ease(.5, h); }
      // The pivot trails the player: quick across, slower up and down so steps and jumps stay calm.
      const kx = ease(p.dashT < .3 ? 7 : 13, h), ty = p.y + p.step + N.height; s.px += (p.x - s.px) * kx; s.pz += (p.z - s.pz) * kx; s.py += (ty - s.py) * ease(p.y + N.height < s.py - .8 ? 14 : 8, h); s.py = cl(s.py, ty - 1.2, ty + 1.2);
      const hx = p.x, hy = p.y + 1.35, hz = p.z, dp = Math.hypot(s.px - hx, s.py - hy, s.pz - hz); if (dp > .01) { const r = reach(hx, hy, hz, s.px, s.py, s.pz, N.clear * .8, .25) / dp; if (r < 1) { s.px = hx + (s.px - hx) * r; s.py = hy + (s.py - hy) * r; s.pz = hz + (s.pz - hz) * r; } }
      const want = N.dist + (N.runDist - N.dist) * run, fx = Math.sin(s.yaw), fz = Math.cos(s.yaw);
      // Hills lift the camera before they can touch it.
      let need = s.pitch; for (const k of [.45, .7, 1]) { const d = want * k, cp = Math.cos(s.pitch), g = low(s.px - fx * cp * d, s.pz - fz * cp * d) + N.floor + .22; need = Math.max(need, Math.asin(cl((g - s.py) / d, -1, .95))); }
      s.lift += (need - s.pitch - s.lift) * ease(need - s.pitch > s.lift ? 9 : 2.6, h);
      const pt = Math.min(1.35, s.pitch + s.lift), cp = Math.cos(pt), sp = Math.sin(pt), at = d => [s.px - fx * cp * d, s.py + sp * d, s.pz - fz * cp * d], e = at(want);
      const soft = reach(s.px, s.py, s.pz, e[0], e[1], e[2], N.clear * 2, N.floor * .9), hard = reach(s.px, s.py, s.pz, e[0], e[1], e[2], N.clear, N.floor * .8);
      // Whiskers either side feel a pillar coming, so the camera is already easing in when it arrives.
      if (tick++ % 4 === 0) { ahead = want; for (const [w, slack] of WH) { const a = s.yaw + w, r = reach(s.px, s.py, s.pz, s.px - Math.sin(a) * cp * want, e[1], s.pz - Math.cos(a) * cp * want, N.clear, N.floor * .8); if (r < want - .01) ahead = Math.min(ahead, r + slack); } }
      const goal = Math.max(Math.min(want, soft, ahead), Math.min(hard, 1.5)); s.dist += (goal - s.dist) * ease(goal < s.dist ? 11 : 2.6, h); if (s.dist > hard) s.dist = Math.max(hard, s.dist - 16 * h);
      // Land near the lens lifts it: up fast, down slower, and never less than the ground right under it asks for.
      const l = at(s.dist), near = Math.max(0, around(l[0], l[2]) - l[1]); s.up = Math.max(s.up + (near - s.up) * ease(near > s.up ? N.rise : N.sink, h), least(l[0], l[2]) - l[1]);
      s.fov += ((o.reduced ? N.fov : N.fov + (N.runFov - N.fov) * run + (p.dashT < .24 ? 6 : 0)) - s.fov) * ease(6, h);
    };
    // Where the lens is for a (blended) state. Checked once more, because the player may have looked since the last step.
    c.place = function (st) {
      const pt = Math.min(1.35, st.pitch + st.lift), cp = Math.cos(pt), fx = Math.sin(st.yaw), fz = Math.cos(st.yaw), ex = st.px - fx * cp * st.dist, ey = st.py + Math.sin(pt) * st.dist, ez = st.pz - fz * cp * st.dist, up = Math.max(st.up, least(ex, ez) - ey);
      c.x = ex; c.y = ey + up; c.z = ez; c.qx = st.px + fx * .9; c.qy = st.py + .04; c.qz = st.pz + fz * .9; c.gap = st.dist; return c;
    };
    return c;
  };
})();

;
/* Signal World courier, part 5: the one call the world makes.
     const player = SW.courier.create({ scene, camera, ground: SW.ground, colliders: W.col, solids: meshes, uniforms: W.U, renderer, input: canvas });
     player.update(dt) every frame. See README.md for the rest. */
(function () {
  'use strict';
  const T = window.THREE, SW = window.SW, K = SW.courier, RINGS = K.RINGS = 10, cl = (x, a, b) => x < a ? a : x > b ? b : x;

  /* ---------- Rings: added to the sand's own shader, so the grains themselves jump ---------- */
  K.RING_GLSL = `
  uniform vec4 uStep[${RINGS}]; uniform vec2 uStepW[${RINGS}];
  // x, z, age, strength; widest radius, thickness.
  // Returns the crest, and the hollow the grains leave behind it.
  vec2 stepRing(vec2 p){ vec2 f=vec2(0.); for(int k=0;k<${RINGS};k++){ vec4 s=uStep[k]; if(s.w<=0.) continue; vec2 w=uStepW[k]; float l=length(p-s.xy), r=w.x*(1.-exp(-s.z*4.6)), d=(l-r)/w.y, e=s.w*exp(-s.z*3.0)*smoothstep(.0,.05,s.z); f+=vec2(exp(-d*d),smoothstep(r+w.y*.2,r-w.y*1.6,l)*(.35+.65*smoothstep(r-w.y*7.,r-w.y*1.6,l)))*e; } return f; }
  `;
  // Hooks the rings into the world's grain and block materials by their existing lines. Call before the first render. Returns how many took.
  K.installRings = function (world, u) {
    let n = 0; const patch = (m, a, b, c, d) => { const mt = m && m.material; if (!mt || mt.userData.rings) return; let v = mt.vertexShader; if (!v.includes(a) || !v.includes(c) || !v.includes('void main(){')) return; v = v.replace('void main(){', K.RING_GLSL + 'void main(){').replace(a, a + b).replace(c, c + d); mt.vertexShader = v; Object.assign(mt.uniforms, u); mt.userData.rings = true; mt.needsUpdate = true; n++; };
    [world.near, world.far, world.plates].forEach(m => patch(m, 'h+=bl*.28;', ' vec2 sr=stepRing(p); h+=sr.x*.30*(.35+aR.x);', 'col=mix(col,ACID,front(p)*.9);', ' col*=1.-min(.88,sr.y*1.35); rad*=1.-min(.6,sr.y*.8); col=mix(col,BONE,clamp(sr.x*1.7,0.,1.)); rad*=1.+min(sr.x,1.)*1.2;'));
    patch(world.blocks, 'vTone+=bl*.5;', ' vTone+=stepRing(c).x*.45;', 'vG=front(c);', ''); return n;
  };

  /* ---------- Shadow: a soft round disc laid over the ground ---------- */
  function Shadow(ground, slope) {
    const RN = 7, SN = 24, g = new T.BufferGeometry(), p = new Float32Array((RN * SN + 1) * 3), d = new Float32Array(RN * SN + 1), ix = []; for (let r = 1; r <= RN; r++) for (let i = 0; i < SN; i++) d[1 + (r - 1) * SN + i] = r / RN;
    for (let i = 0; i < SN; i++) ix.push(0, 1 + (i + 1) % SN, 1 + i); for (let r = 0; r < RN - 1; r++) for (let i = 0; i < SN; i++) { const a = 1 + r * SN + i, b = 1 + r * SN + (i + 1) % SN; ix.push(a, b, b + SN, a, b + SN, a + SN); }
    g.setAttribute('position', new T.BufferAttribute(p, 3)); g.setAttribute('aD', new T.BufferAttribute(d, 1)); g.setIndex(ix); const u = { uA: { value: .8 } };
    // Drawn after the sand and before the courier, pulled a little towards the lens so grains cannot poke through.
    const m = new T.Mesh(g, new T.ShaderMaterial({ uniforms: u, vertexShader: 'attribute float aD; varying float vD; void main(){ vD=aD; vec4 v=viewMatrix*vec4(position,1.); v.xyz*=1.-min(.45,.5*-v.z)/max(.5,-v.z); gl_Position=projectionMatrix*v; }', fragmentShader: 'varying float vD; uniform float uA; void main(){ float a=1.-smoothstep(.12,1.,vD); gl_FragColor=vec4(vec3(1.-uA*a),1.); }', blending: T.CustomBlending, blendEquation: T.AddEquation, blendSrc: T.ZeroFactor, blendDst: T.SrcColorFactor, depthWrite: false, side: T.DoubleSide }));
    m.frustumCulled = false; m.renderOrder = 1; m.name = 'courier-shadow'; m.userData.set = (x, y, z, high, lift) => { const k = 1 / (1 + high * .55), R = .80 * k; m.userData.radius = R; u.uA.value = .86 * Math.pow(k, .8); p[0] = x; p[2] = z; p[1] = ground(x, z, y) + .03 + (lift || 0); const h0 = slope(x, z); for (let r = 1; r <= RN; r++) for (let i = 0; i < SN; i++) { const a = i / SN * Math.PI * 2, q = R * r / RN, n = (1 + (r - 1) * SN + i) * 3; p[n] = x + Math.cos(a) * q; p[n + 2] = z + Math.sin(a) * q; p[n + 1] = p[1] + Math.max(-.35, Math.min(.35, slope(p[n], p[n + 2]) - h0)); } g.attributes.position.needsUpdate = true; }; return m;
  }

  K.create = function (o) {
    const reduced = o.reduced != null ? o.reduced : !!(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches), solids = o.solids ? (o.solids.near ? o.solids : (S => { [].concat(o.solids).forEach(m => m.traverse ? m.traverse(q => { if (q.isMesh) S.add(q); }) : S.add(m)); return S; })(K.Solids())) : null;
    const ground = o.ground || SW.ground, bounds = o.bounds || (SW.island ? (x, z) => SW.island(x, z) > .55 : () => true), body = K.build({ detail: o.detail, uniforms: o.uniforms }), start = o.start || SW.START || [0, 0];
    const mo = { ground, ride: o.ride, colliders: o.colliders, solids, bounds, reduced, x: start[0], z: start[1], yaw: o.yaw || 0 }, co = { ground: (x, z) => Math.max(ground(x, z), -1.9), solids: null, colliders: [], reduced }, mv = K.Mover(mo), cam = K.Camera(co), shadow = Shadow((x, z, y) => mv.under(x, z, y), o.ride || ground); // the disc tilts with the land but ignores ledges, so its edge stays round
    const ru = { uStep: { value: Array.from({ length: RINGS }, () => new T.Vector4()) }, uStepW: { value: Array.from({ length: RINGS }, () => new T.Vector2(1, .1)) } }, rings = [], on = {}, S0 = K.copy(mv.s, clone(mv.s)), S = clone(mv.s), C0 = Object.assign({}, cam.s), C = Object.assign({}, cam.s); let acc = 0, zoom = 1, ri = 0;
    function clone(s) { return Object.assign({}, s, { L: Object.assign({}, s.L), R: Object.assign({}, s.R) }); }
    o.scene.add(shadow, body.group); if (o.world) K.installRings(o.world, ru);
    const base = [K.CAM.dist, K.CAM.runDist];
    const p = {
      body, mover: mv, chase: cam, shadow, rings: ru, solids, reduced, input: { x: 0, y: 0, jump: false, held: false, dash: false, walk: false, camYaw: null }, state: { x: 0, y: 0, z: 0, yaw: 0, speed: 0, grounded: true, mode: 'idle' }, frozen: false, driveCamera: o.driveCamera !== false,
      on(t, f) { (on[t] = on[t] || []).push(f); return p; },
      setReduced(v) { p.reduced = mo.reduced = co.reduced = !!v; },
      look(dx, dy) { cam.look(dx, dy, C0); }, zoom(d) { zoom = cl(zoom + d, .55, 1.7); K.CAM.dist = base[0] * zoom; K.CAM.runDist = base[1] * zoom; },
      floor: mv.floor, canStand: (x, z) => bounds(x, z) && !(o.colliders || []).some(c => Math.hypot(x - c[0], z - c[1]) < c[2] + K.TUNE.radius) && (!solids || solids.near(x, mv.floor(x, z, ground(x, z) + .3) + .8, z, .4) >= .34),
      teleport(x, z, yaw) { mv.place(x, z, yaw); K.copy(mv.s, S0); body.posed = null; cam.snap(mv.s); Object.assign(C0, cam.s); acc = 0; mv.glitch(1); },
      glitch: a => mv.glitch(a == null ? 1 : a), installRings: w => K.installRings(w, ru),
      update(dt) {
        if (p.controls) p.controls.poll(dt); if (p.xr) p.xr.poll(); acc += cl(dt, 0, .1); const i = p.input; let n = 0;
        while (acc >= K.STEP - 1e-9) {
          acc -= K.STEP; n++; K.copy(mv.s, S0); Object.assign(C0, cam.s); const fz = p.frozen; mv.step({ x: fz ? 0 : i.x, y: fz ? 0 : i.y, yaw: i.camYaw != null ? i.camYaw : cam.s.yaw, jump: !fz && i.jump, held: i.held, dash: !fz && i.dash, walk: i.walk }); i.jump = i.dash = false; cam.step(mv.s, K.STEP);
          for (const e of mv.events) { if (e.type === 'ring') { rings[ri] = e; ru.uStepW.value[ri].set(e.radius, e.width); ri = (ri + 1) % RINGS; } (on[e.type] || []).concat(on['*'] || []).forEach(f => f(e)); } mv.events.length = 0;
        }
        const k = cl(acc / K.STEP, 0, 1), now = mv.time - K.STEP + k * K.STEP; K.mix(S0, mv.s, k, S); for (const q in C) C[q] = C0[q] + (cam.s[q] - C0[q]) * k;
        for (let j = 0; j < RINGS; j++) { const e = rings[j], v = ru.uStep.value[j], a = e ? now - e.t : 9; if (e && a < 1.6) v.set(e.x, e.z, Math.max(0, a), e.strength); else v.w = 0; }
        K.pose(body, S, mv.floor, { seed: mv.seed || 0, reduced: p.reduced, time: now }); const fl = mv.under(S.x, S.z, S.y); shadow.userData.set(S.x, S.y, S.z, Math.max(0, S.y - fl), Math.max(0, S.step || 0));
        const q = p.state; q.x = S.x; q.y = S.y; q.z = S.z; q.yaw = S.yaw; q.speed = mv.s.sp; q.grounded = mv.grounded; q.mode = mv.mode;
        cam.place(C); body.u.uFade.value = cl((Math.hypot(cam.x - S.x, cam.y - S.y - 1.2, cam.z - S.z) - .75) / .75, .12, 1);
        if (p.xr && p.xr.active) p.xr.follow(S); else if (p.driveCamera && o.camera) { const c = o.camera; c.position.set(cam.x, cam.y, cam.z); c.up.set(0, 1, 0); c.lookAt(cam.qx, cam.qy, cam.qz); if (Math.abs(c.fov - C.fov) > .01) { c.fov = C.fov; c.updateProjectionMatrix(); } c.updateMatrixWorld(); }
        return p;
      }
    };
    cam.snap(mv.s); Object.assign(C0, cam.s);
    if (o.input) p.controls = K.Input(p, o.input === true ? document.body : o.input, o.inputOptions); if (o.renderer && o.renderer.xr && o.xr) p.xr = K.XR(p, o.renderer, o.scene, o.camera);
    p.update(0); return p;
  };
})();

;
/* Page 09, part 1: how a drawn shape rings.
   Any closed line is a metal plate with free edges. Its standing waves are the eigenvectors of the Laplacian on that shape,
   worked out here on a small grid: band Cholesky, then Lanczos on the inverse. No tables, no samples: a shape nobody has drawn before gets its own answer.
   Draw a square and you get back the zine's own patterns: tone = 11 Hz x (n2 + m2). */
(function modes() {
  'use strict';
  const N9 = (typeof window !== 'undefined' ? window : globalThis).N9 = (typeof window !== 'undefined' ? window : globalThis).N9 || {};
  (N9.src = N9.src || []).push('(' + modes + ')()');   // the page hands this same file to its worker, from a site or straight from a disk

  // Eigenvalues and vectors of a symmetric tridiagonal matrix (d: diagonal, e: below it). z comes back row-major, one column per eigenvector.
  function tridiag(d, e, n) {
    const z = new Float64Array(n * n); for (let i = 0; i < n; i++) z[i * n + i] = 1;
    for (let l = 0; l < n; l++) {
      for (let it = 0; it < 60; it++) {
        let m = l; for (; m < n - 1; m++) { const dd = Math.abs(d[m]) + Math.abs(d[m + 1]); if (Math.abs(e[m]) <= 1e-15 * dd) break; }
        if (m === l) break;
        let g = (d[l + 1] - d[l]) / (2 * e[l]), r = Math.hypot(g, 1); g = d[m] - d[l] + e[l] / (g + (g >= 0 ? r : -r));
        let s = 1, c = 1, p = 0, i = m - 1;
        for (; i >= l; i--) {
          let f = s * e[i]; const b = c * e[i]; r = Math.hypot(f, g); e[i + 1] = r; if (r === 0) { d[i + 1] -= p; e[m] = 0; break; }
          s = f / r; c = g / r; g = d[i + 1] - p; r = (d[i] - g) * s + 2 * c * b; p = s * r; d[i + 1] = g + p; g = c * r - b;
          for (let k = 0; k < n; k++) { f = z[k * n + i + 1]; z[k * n + i + 1] = s * z[k * n + i] + c * f; z[k * n + i] = c * z[k * n + i] - s * f; }
        }
        if (r === 0 && i >= l) continue; d[l] -= p; e[l] = g; e[m] = 0;
      }
    }
    return z;
  }

  /* mask: w x h bytes, 1 inside. Returns { k, lam: Float64Array, phi: [Float32Array(w*h)], n }.
     lam is in 1/cell squared; phi has mean square 1 inside the shape and is carried a few cells past the edge so it can be sampled smoothly. */
  N9.modes = function (mask, w, h, K) {
    K = K || 24;
    // Number the cells across the short side, so the band stays narrow.
    const id = new Int32Array(w * h).fill(-1), at = []; const tall = h > w;
    if (tall) { for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (mask[y * w + x]) { id[y * w + x] = at.length; at.push(y * w + x); } }
    else for (let x = 0; x < w; x++) for (let y = 0; y < h; y++) if (mask[y * w + x]) { id[y * w + x] = at.length; at.push(y * w + x); }
    const n = at.length; if (n < 12) return null; K = Math.min(K, n >> 2);
    const nb = i => { const c = at[i], x = c % w, y = (c / w) | 0; return [x > 0 ? id[c - 1] : -1, x < w - 1 ? id[c + 1] : -1, y > 0 ? id[c - w] : -1, y < h - 1 ? id[c + w] : -1]; };
    let b = 1; for (let i = 0; i < n; i++) for (const j of nb(i)) if (j >= 0) b = Math.max(b, Math.abs(i - j));
    const B = b + 1, L = new Float64Array(n * B), L0 = Math.max(w, h), sig = .35 * (Math.PI / L0) ** 2;
    // Matrix: free edges, plus a whisper of a tilt so twin waves (a square has pairs) settle into the same crossed pair the zine draws.
    for (let i = 0; i < n; i++) {
      let deg = 0; for (const j of nb(i)) if (j >= 0) { deg++; if (j < i) L[i * B + j - i + b] = -1; }
      const c = at[i], u = (c % w) / w - .5, v = ((c / w) | 0) / h - .5; L[i * B + b] = deg + sig * (1 + .02 * u * v);
    }
    for (let i = 0; i < n; i++) {                                    // band Cholesky, in place
      const ri = i * B + b - i, j0 = Math.max(0, i - b);
      for (let j = j0; j <= i; j++) {
        const rj = j * B + b - j; let s = L[ri + j];
        for (let k = Math.max(j0, j - b); k < j; k++) s -= L[ri + k] * L[rj + k];
        L[ri + j] = i === j ? Math.sqrt(s) : s / L[rj + j];
      }
    }
    const solve = x => {
      for (let i = 0; i < n; i++) { const r = i * B + b - i; let s = x[i]; for (let k = Math.max(0, i - b); k < i; k++) s -= L[r + k] * x[k]; x[i] = s / L[r + i]; }
      for (let i = n - 1; i >= 0; i--) { const r = i * B + b - i, s = x[i] /= L[r + i]; for (let k = Math.max(0, i - b); k < i; k++) x[k] -= L[r + k] * s; }
    };
    const M = Math.min(n - 1, Math.max(3 * K + 14, 40)), V = [], al = new Float64Array(M), be = new Float64Array(M);
    const flat = x => { let s = 0; for (let i = 0; i < n; i++) s += x[i]; s /= n; for (let i = 0; i < n; i++) x[i] -= s; };        // the plate moving as a whole makes no sound
    const dot = (a, c) => { let s = 0; for (let i = 0; i < n; i++) s += a[i] * c[i]; return s; };
    let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647 - .5;
    let q = new Float64Array(n); for (let i = 0; i < n; i++) q[i] = rnd(); flat(q); let nr = Math.sqrt(dot(q, q)); for (let i = 0; i < n; i++) q[i] /= nr;
    let m = 0;
    for (; m < M; m++) {
      V.push(q); const x = Float64Array.from(q); solve(x); flat(x); al[m] = dot(x, q);
      for (let pass = 0; pass < 2; pass++) for (let j = 0; j <= m; j++) { const v = V[j], s = dot(x, v); for (let i = 0; i < n; i++) x[i] -= s * v[i]; }
      nr = Math.sqrt(dot(x, x)); be[m] = nr; if (nr < 1e-12) { m++; break; } for (let i = 0; i < n; i++) x[i] /= nr; q = x;
    }
    const d = al.slice(0, m), e = new Float64Array(m); for (let i = 0; i < m - 1; i++) e[i] = be[i]; const z = tridiag(d, e, m);
    const order = Array.from(d.keys()).sort((p, r) => d[r] - d[p]).slice(0, K), lam = new Float64Array(order.length), phi = [];
    order.forEach((c, k) => {
      lam[k] = Math.max(0, 1 / d[c] - sig); const f = new Float32Array(w * h), t = new Float64Array(n);
      for (let j = 0; j < m; j++) { const s = z[j * m + c], v = V[j]; for (let i = 0; i < n; i++) t[i] += s * v[i]; }
      let big = 0, at0 = 0; const g = Math.sqrt(n); for (let i = 0; i < n; i++) { const v = t[i] * g; f[at[i]] = v; if (Math.abs(v) > big) { big = Math.abs(v); at0 = v; } }
      if (at0 < 0) for (let i = 0; i < n; i++) f[at[i]] = -f[at[i]];
      phi.push(f);
    });
    // Carry the waves past the edge: each ring outside takes the average of its neighbours inside.
    let ring = Uint8Array.from(mask);
    for (let r = 0; r < 4; r++) {
      const nx = Uint8Array.from(ring), add = [];
      for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const c = y * w + x; if (ring[c]) continue; const l = [];
        for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) { const X = x + dx, Y = y + dy; if (X >= 0 && Y >= 0 && X < w && Y < h && ring[Y * w + X]) l.push(Y * w + X); } if (l.length) add.push([c, l]); nx[c] = l.length ? 1 : 0; }
      for (const f of phi) for (const [c, l] of add) { let s = 0; for (const j of l) s += f[j]; f[c] = s / l.length; }
      ring = nx;
    }
    return { k: order.length, lam, phi, n, w, h };
  };

  /* How many fields the still lines cut the plate into. With the number of the wave, that is the shape's MODE: 9,5 is its ninth wave, in five fields. */
  N9.fields = function (f, mask, w, h) {
    const seen = new Uint8Array(w * h), st = new Int32Array(w * h); let count = 0, big = 0; for (let c = 0; c < w * h; c++) if (mask[c]) big = Math.max(big, Math.abs(f[c])); const lim = big * .04;
    for (let c0 = 0; c0 < w * h; c0++) {
      if (!mask[c0] || seen[c0] || Math.abs(f[c0]) < lim) continue; const s = Math.sign(f[c0]); let sp = 0, size = 0; st[sp++] = c0; seen[c0] = 1;
      while (sp) { const c = st[--sp], x = c % w, y = (c / w) | 0; size++; for (const [X, Y] of [[x - 1, y], [x + 1, y], [x, y - 1], [x, y + 1]]) { if (X < 0 || Y < 0 || X >= w || Y >= h) continue; const j = Y * w + X; if (mask[j] && !seen[j] && Math.sign(f[j]) === s && Math.abs(f[j]) >= lim) { seen[j] = 1; st[sp++] = j; } } }
      if (size > 3) count++;
    }
    return count;
  };
})();

;
/* Page 09, part 2: reading ink.
   In goes a small black and white picture of the sheet, from a finger or from a camera. Out come plates and strings.
   A line that closes is a plate. A line that stays open is a string. A filled-in blob is a plate too. Small gaps from a quick hand count as closed. */
(function ink() {
  'use strict';
  const G = typeof window !== 'undefined' ? window : globalThis, N9 = G.N9 = G.N9 || {}, INF = 1e9;
  (N9.src = N9.src || []).push('(' + ink + ')()');   // the page hands this same file to its worker, from a site or straight from a disk

  // Distance from every cell to the nearest marked one (exact, squared inside), and which one that is.
  N9.near = function (m, w, h, from) {
    const D = new Float32Array(w * h), F = new Int32Array(w * h), f = new Float64Array(Math.max(w, h)), v = new Int32Array(Math.max(w, h)), z = new Float64Array(Math.max(w, h) + 1), nx = new Int32Array(Math.max(w, h)), g = new Float32Array(w * h);
    for (let x = 0; x < w; x++) {
      let last = -1; for (let y = 0; y < h; y++) { if (m[y * w + x]) last = y; g[y * w + x] = last < 0 ? INF : y - last; F[y * w + x] = last; }
      last = -1; for (let y = h - 1; y >= 0; y--) { if (m[y * w + x]) last = y; if (last >= 0 && last - y < g[y * w + x]) { g[y * w + x] = last - y; F[y * w + x] = last; } }
    }
    for (let y = 0; y < h; y++) {
      const o = y * w; let k = -1; for (let x = 0; x < w; x++) { f[x] = g[o + x] >= INF ? INF * 4 : g[o + x] * g[o + x]; nx[x] = F[o + x]; }
      for (let q = 0; q < w; q++) {
        if (f[q] >= INF * 4) continue; let s = -Infinity;
        while (k >= 0) { const p = v[k]; s = (f[q] + q * q - f[p] - p * p) / (2 * q - 2 * p); if (s <= z[k]) k--; else break; }
        if (k < 0) s = -Infinity; k++; v[k] = q; z[k] = s; z[k + 1] = Infinity;
      }
      if (k < 0) { for (let x = 0; x < w; x++) { D[o + x] = INF; F[o + x] = -1; } continue; }
      let j = 0; for (let x = 0; x < w; x++) { while (z[j + 1] < x) j++; const p = v[j]; D[o + x] = Math.sqrt((x - p) * (x - p) + f[p]); F[o + x] = nx[p] * w + p; }
    }
    return from ? { D, F } : D;
  };

  // Joined-up areas of a mask. Returns labels (0 = none) and sizes.
  function areas(m, w, h, eight) {
    const L = new Int32Array(w * h), st = new Int32Array(w * h), size = [0]; let n = 0;
    for (let c0 = 0; c0 < w * h; c0++) {
      if (!m[c0] || L[c0]) continue; n++; let sp = 0, s = 0; st[sp++] = c0; L[c0] = n;
      while (sp) {
        const c = st[--sp], x = c % w, y = (c / w) | 0; s++;
        for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) { if (!dx && !dy || !eight && dx && dy) continue; const X = x + dx, Y = y + dy; if (X < 0 || Y < 0 || X >= w || Y >= h) continue; const j = Y * w + X; if (m[j] && !L[j]) { L[j] = n; st[sp++] = j; } }
      }
      size.push(s);
    }
    return { L, n, size };
  }

  function blur(a, w, h, passes) {
    const b = new Float32Array(w * h); let s = a, d = b;
    for (let p = 0; p < passes; p++) {
      for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const o = y * w + x; d[o] = (s[y * w + Math.max(0, x - 1)] + 2 * s[o] + s[y * w + Math.min(w - 1, x + 1)]) * .25; } [s, d] = [d, s];
      for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const o = y * w + x; d[o] = (s[Math.max(0, y - 1) * w + x] + 2 * s[o] + s[Math.min(h - 1, y + 1) * w + x]) * .25; } [s, d] = [d, s];
    }
    return s;
  }

  // The outline of a soft mask at one half, as closed loops. Outer edges run one way, holes the other.
  function loops(f, w, h) {
    const next = new Map(), key = (x, y, v) => (y * w + x) * 2 + v, at = (x, y) => f[y * w + x], seg = (a, b) => next.set(a, b), P = new Map();
    const hx = (x, y) => { const k = key(x, y, 0); if (!P.has(k)) { const a = at(x, y), b = at(x + 1, y); P.set(k, [x + (.5 - a) / (b - a), y]); } return k; }, vy = (x, y) => { const k = key(x, y, 1); if (!P.has(k)) { const a = at(x, y), b = at(x, y + 1); P.set(k, [x, y + (.5 - a) / (b - a)]); } return k; };
    for (let y = 0; y < h - 1; y++) for (let x = 0; x < w - 1; x++) {
      const a = at(x, y) > .5, b = at(x + 1, y) > .5, c = at(x + 1, y + 1) > .5, d = at(x, y + 1) > .5, s = a | b << 1 | c << 2 | d << 3; if (!s || s === 15) continue;
      const T = () => hx(x, y), R = () => vy(x + 1, y), B = () => hx(x, y + 1), Le = () => vy(x, y);
      switch (s) {
        case 1: seg(Le(), T()); break; case 2: seg(T(), R()); break; case 3: seg(Le(), R()); break; case 4: seg(R(), B()); break;
        case 5: seg(Le(), T()); seg(R(), B()); break; case 6: seg(T(), B()); break; case 7: seg(Le(), B()); break; case 8: seg(B(), Le()); break;
        case 9: seg(B(), T()); break; case 10: seg(T(), R()); seg(B(), Le()); break; case 11: seg(B(), R()); break; case 12: seg(R(), Le()); break; case 13: seg(R(), T()); break; case 14: seg(T(), Le()); break;
      }
    }
    const out = [];
    while (next.size) { const [s] = next.keys(); let k = s; const l = []; while (next.has(k)) { l.push(P.get(k)); const n = next.get(k); next.delete(k); k = n; } if (l.length > 5) out.push(l); }
    return out;
  }
  const areaOf = l => { let s = 0; for (let i = 0; i < l.length; i++) { const a = l[i], b = l[(i + 1) % l.length]; s += a[0] * b[1] - b[0] * a[1]; } return s / 2; };
  N9.areaOf = areaOf;
  const lengthOf = (l, open) => { let s = 0; for (let i = 0; i < l.length - (open ? 1 : 0); i++) { const a = l[i], b = l[(i + 1) % l.length]; s += Math.hypot(b[0] - a[0], b[1] - a[1]); } return s; };
  // Even steps along a line, then a touch of smoothing that does not shrink it: the hand shows, the jitter does not.
  function even(l, step, open, soft) {
    const T = lengthOf(l, open), n = Math.max(open ? 2 : 8, Math.round(T / step)), out = []; let i = 0, acc = 0;
    for (let k = 0; k < n; k++) {
      const want = T * k / (open ? n - 1 : n);
      for (;;) { const a = l[i % l.length], b = l[(i + 1) % l.length], d = Math.hypot(b[0] - a[0], b[1] - a[1]); if (acc + d >= want - 1e-6 || i >= l.length - (open ? 2 : 1)) { const t = d ? Math.min(1, (want - acc) / d) : 0; out.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]); break; } acc += d; i++; }
    }
    for (let p = 0; p < (soft || 0); p++) for (const s of [.5, -.53]) { const c = out.map(q => q.slice()); for (let k = 0; k < out.length; k++) { if (open && (k === 0 || k === out.length - 1)) continue; const a = c[(k + out.length - 1) % out.length], b = c[(k + 1) % out.length]; for (let j = 0; j < 2; j++) out[k][j] = c[k][j] + s * ((a[j] + b[j]) / 2 - c[k][j]); } }
    return out;
  }
  N9.even = even;

  // One-cell-wide centre line of a blob (Zhang and Suen), then the longest way through it.
  function spine(m, w, h) {
    const a = Uint8Array.from(m); let go = true;
    const nb = c => [a[c - w], a[c - w + 1], a[c + 1], a[c + w + 1], a[c + w], a[c + w - 1], a[c - 1], a[c - w - 1]];
    while (go) { go = false; for (let s = 0; s < 2; s++) { const cut = []; for (let y = 1; y < h - 1; y++) for (let x = 1; x < w - 1; x++) { const c = y * w + x; if (!a[c]) continue; const p = nb(c), B = p.reduce((q, v) => q + v, 0); if (B < 2 || B > 6) continue; let A = 0; for (let i = 0; i < 8; i++) if (!p[i] && p[(i + 1) % 8]) A++; if (A !== 1) continue;
      if (s ? p[0] * p[2] * p[6] || p[0] * p[4] * p[6] : p[0] * p[2] * p[4] || p[2] * p[4] * p[6]) continue; cut.push(c); } for (const c of cut) a[c] = 0; if (cut.length) go = true; } }
    let s0 = -1; for (let c = 0; c < w * h; c++) if (a[c]) { s0 = c; break; } if (s0 < 0) return null;
    const far = s => { const pr = new Map([[s, -1]]), dist = new Map([[s, 0]]), q = [s]; let best = s; for (let i = 0; i < q.length; i++) { const c = q[i]; if (dist.get(c) > dist.get(best)) best = c; const x = c % w, y = (c / w) | 0; for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) { const X = x + dx, Y = y + dy, j = Y * w + X; if ((dx || dy) && X >= 0 && Y >= 0 && X < w && Y < h && a[j] && !pr.has(j)) { pr.set(j, c); dist.set(j, dist.get(c) + Math.hypot(dx, dy)); q.push(j); } } } return { best, pr }; };
    const e = far(s0).best, r = far(e), l = []; for (let c = r.best; c >= 0; c = r.pr.get(c)) l.push([c % w, (c / w) | 0]); return l;
  }

  /* ink: w x h bytes, 1 = ink. mm: size of a cell on paper.
     Returns { plates: [{ x, y, area, loops, mask, w, h, ox, oy, solid }], strings: [{ pts, len, x, y }], pen } in millimetres. */
  N9.read = function (ink, w, h, mm, o) {
    o = Object.assign({ gap: 1.5, least: 45, seam: .9, string: 14, most: 24 }, o);
    let count = 0, rim = 0; for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const c = y * w + x; if (!ink[c]) continue; count++; if (x === 0 || !ink[c - 1]) rim++; if (x === w - 1 || !ink[c + 1]) rim++; if (y === 0 || !ink[c - w]) rim++; if (y === h - 1 || !ink[c + w]) rim++; }
    const out = { plates: [], strings: [], pen: 0 }; if (!count) return out;
    const pen = out.pen = Math.min(6 / mm, Math.max(1, o.pen ? o.pen / mm : 2.35 * count / rim)), g = o.gap / mm;
    const D = N9.near(ink, w, h), shut = new Uint8Array(w * h); for (let c = 0; c < w * h; c++) shut[c] = D[c] <= g ? 1 : 0;
    // Water poured in from the edge of the sheet finds everything that is not closed off.
    const st = new Int32Array(w * h * 2), wet = new Uint8Array(w * h); let sp = 0; const pour = c => { if (!shut[c] && !wet[c]) { wet[c] = 1; st[sp++] = c; } };
    for (let x = 0; x < w; x++) { pour(x); pour((h - 1) * w + x); } for (let y = 0; y < h; y++) { pour(y * w); pour(y * w + w - 1); }
    while (sp) { const c = st[--sp], x = c % w, y = (c / w) | 0; if (x > 0) pour(c - 1); if (x < w - 1) pour(c + 1); if (y > 0) pour(c - w); if (y < h - 1) pour(c + w); }
    const dry = new Uint8Array(w * h); for (let c = 0; c < w * h; c++) dry[c] = !shut[c] && !wet[c] ? 1 : 0;
    const A = areas(dry, w, h), keep = new Map(); let n = 0; const seed = new Uint8Array(w * h), lab = new Int32Array(w * h); const least = o.least / (mm * mm);
    for (let i = 1; i <= A.n; i++) { if (A.size[i] + 1.8 * g * Math.sqrt(A.size[i]) * 2 > least * .7) keep.set(i, ++n); }
    for (let c = 0; c < w * h; c++) { const k = keep.get(A.L[c]); if (k) { seed[c] = 1; lab[c] = k; } }
    // Solid blobs: ink much thicker than the line, counting the pinholes a quick scribble leaves.
    const inv = new Uint8Array(w * h); for (let c = 0; c < w * h; c++) inv[c] = ink[c] ? 0 : 1; const V = areas(inv, w, h), open = new Uint8Array(V.n + 1); for (let c = 0; c < w * h; c++) if (wet[c] || lab[c]) open[V.L[c]] = 1; let full = ink; for (let c = 0; c < w * h; c++) if (inv[c] && !open[V.L[c]]) { if (full === ink) full = Uint8Array.from(ink); full[c] = 1; inv[c] = 0; }
    const thick = N9.near(inv, w, h), core = new Uint8Array(w * h); let fat = 0; const lim = Math.max(pen * .75, 1.6 / mm); for (let c = 0; c < w * h; c++) if (full[c] && thick[c] > lim) { core[c] = 1; fat++; }
    let solidFrom = n + 1; if (fat) { const F = areas(core, w, h); for (let i = 1; i <= F.n; i++) if (F.size[i] * mm * mm > 1.2) { n++; for (let c = 0; c < w * h; c++) if (F.L[c] === i) { seed[c] = 1; lab[c] = n; } } }
    const own = new Int32Array(w * h);
    // Closing small gaps also blunted the sharp corners: walk back into every tip the line really makes, but never out through a gap.
    if (n) { const O = N9.near(wet, w, h), wall = g + pen * .62; sp = 0; for (let c = 0; c < w * h; c++) if (lab[c] && lab[c] < solidFrom) st[sp++] = c;
      const step = (c, k) => { if (!lab[c] && !ink[c] && O[c] > wall) { lab[c] = k; seed[c] = 1; st[sp++] = c; } };
      while (sp) { const c = st[--sp], x = c % w, y = (c / w) | 0, k = lab[c]; if (x > 0) step(c - 1, k); if (x < w - 1) step(c + 1, k); if (y > 0) step(c - w, k); if (y < h - 1) step(c + w, k); } }
    if (n) { const R = N9.near(seed, w, h, true), grow = 1 + pen / 2 - o.seam / 2 / mm, fatGrow = lim + .5; for (let c = 0; c < w * h; c++) { const k = lab[R.F[c]]; if (k < solidFrom ? R.D[c] <= grow && !(core[c]) : R.D[c] <= fatGrow && full[c]) own[c] = k; } }
    for (let k = 1; k <= n; k++) {
      let x0 = w, x1 = 0, y0 = h, y1 = 0, s = 0, sx = 0, sy = 0; for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (own[y * w + x] === k) { s++; sx += x; sy += y; if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
      if (s < least) continue; const pad = 5, W = x1 - x0 + 1 + pad * 2, H = y1 - y0 + 1 + pad * 2, m = new Float32Array(W * H); for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) if (own[y * w + x] === k) m[(y - y0 + pad) * W + x - x0 + pad] = 1;
      const soft = blur(m, W, H, 2); let L = loops(soft, W, H).filter(l => Math.abs(areaOf(l)) * mm * mm > 6).map(l => even(l, Math.max(1.1 / mm, 1), false, 3).map(p => [(p[0] + x0 - pad + .5) * mm, (p[1] + y0 - pad + .5) * mm])); if (!L.length) continue;
      L.sort((a, b) => Math.abs(areaOf(b)) - Math.abs(areaOf(a))); const s0 = Math.sign(areaOf(L[0])); L = L.filter((l, i) => !i || Math.sign(areaOf(l)) !== s0);
      out.plates.push({ x: (sx / s + .5) * mm, y: (sy / s + .5) * mm, area: s * mm * mm, loops: L, mask: soft, w: W, h: H, ox: (x0 - pad) * mm, oy: (y0 - pad) * mm, mm, solid: k >= solidFrom });
    }
    out.plates.sort((a, b) => b.area - a.area); out.plates.length = Math.min(out.plates.length, o.most); out.plates.sort((a, b) => a.x - b.x);
    // What is left over is string.
    const used = new Uint8Array(w * h); for (let c = 0; c < w * h; c++) used[c] = own[c] ? 1 : 0; const U = N9.near(used, w, h), rest = new Uint8Array(w * h); for (let c = 0; c < w * h; c++) rest[c] = ink[c] && U[c] > pen * .9 + 1 / mm ? 1 : 0;
    const S = areas(rest, w, h, true); for (let i = 1; i <= S.n; i++) {
      if (S.size[i] * mm * mm < o.string * pen * mm * .5) continue; let x0 = w, x1 = 0, y0 = h, y1 = 0; for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (S.L[y * w + x] === i) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
      const W = x1 - x0 + 3, H = y1 - y0 + 3, m = new Uint8Array(W * H); for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) if (S.L[y * w + x] === i) m[(y - y0 + 1) * W + x - x0 + 1] = 1;
      let l = spine(m, W, H); if (!l || l.length < 3) continue; l = l.map(p => [(p[0] + x0 - 1 + .5) * mm, (p[1] + y0 - 1 + .5) * mm]); const len = lengthOf(l, true) * .96; if (len < o.string) continue; if (l[0][0] > l[l.length - 1][0]) l.reverse(); l = even(l, 1.6, true, 5);
      out.strings.push({ pts: l, len, x: l.reduce((q, p) => q + p[0], 0) / l.length, y: l.reduce((q, p) => q + p[1], 0) / l.length });
    }
    out.strings.sort((a, b) => a.x - b.x); return out;
  };

  /* The plate on a small grid for the wave maths: same box, square cells. */
  N9.grid = function (p, N) {
    const W = p.w * p.mm, H = p.h * p.mm, cell = Math.max(W, H) / N, w = Math.max(8, Math.ceil(W / cell)), h = Math.max(8, Math.ceil(H / cell)), m = new Uint8Array(w * h);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { let s = 0; for (const [a, b] of [[.25, .25], [.75, .25], [.25, .75], [.75, .75]]) { const X = (x + a) * cell / p.mm - .5, Y = (y + b) * cell / p.mm - .5, i = Math.max(0, Math.min(p.w - 2, Math.floor(X))), j = Math.max(0, Math.min(p.h - 2, Math.floor(Y))), u = Math.max(0, Math.min(1, X - i)), v = Math.max(0, Math.min(1, Y - j)), o = j * p.w + i, f = p.mask; if ((f[o] * (1 - u) + f[o + 1] * u) * (1 - v) + (f[o + p.w] * (1 - u) + f[o + p.w + 1] * u) * v > .5) s++; } m[y * w + x] = s >= 2 ? 1 : 0; }
    // Keep the largest joined piece: a one-cell bridge can break when the grid is coarse.
    const A = areas(m, w, h); let b = 1; for (let i = 2; i <= A.n; i++) if (A.size[i] > A.size[b]) b = i; for (let c = 0; c < w * h; c++) m[c] = A.L[c] === b && A.n ? 1 : 0;
    return { m, w, h, cell };
  };
})();

;
/* Page 09, part 3: the note of a shape.
   Every partial is one of the plate's own standing waves, struck where you struck it: a wave that is still at that point stays silent, as on real metal.
   Each plate is then filed to the nearest note of one scale, the way a founder tunes a bell, so any drawing plays in tune with itself. */
(function sound() {
  'use strict';
  const G = typeof window !== 'undefined' ? window : globalThis, N9 = G.N9 = G.N9 || {}, P2 = Math.PI * 2;
  (N9.src = N9.src || []).push('(' + sound + ')()');   // the page hands this same file to its worker, from a site or straight from a disk
  const SCALE = [0, 2, 4, 7, 9], ROOT = 73.416;                       // D major, five notes: the scale the four teeth of the key are cut in
  N9.snap = f => { let best = f, d = 9; for (let o = -1; o < 6; o++) for (const s of SCALE) { const q = ROOT * Math.pow(2, o + s / 12), e = Math.abs(Math.log2(f / q)); if (e < d) { d = e; best = q; } } return best; };
  N9.LAW = 11 * 240 * 240 / (Math.PI * Math.PI);                      // the zine's law, tone = 11 Hz x (n2 + m2), for a square plate as wide as the sheet. A drawn shape is cut from that same plate, so it is smaller and rings higher.

  /* p: a plate with .M (modes), .cell (mm). Sets p.f (partials in Hz), p.note, p.main. */
  N9.tune = function (p) {
    const M = p.M, raw = Array.from(M.lam, l => N9.LAW * l / (p.cell * p.cell)); let main = 0, best = 0;
    // The ear takes the strongest low wave as the note: weigh the first six by how much of the plate each one moves.
    for (let k = 0; k < Math.min(6, M.k); k++) { let s = 0, c = 0; for (let i = 0; i < M.w * M.h; i++) if (p.grid[i]) { s += Math.abs(M.phi[k][i]); c++; } const w = s / c / (1 + .22 * k); if (w > best) { best = w; main = k; } }
    const f = raw[main]; p.note = N9.snap(Math.max(ROOT, Math.min(2640, f))); p.main = main; p.f = raw.map(v => v * p.note / f); return p;
  };
  N9.at = function (M, k, x, y) { x = Math.max(0, Math.min(M.w - 1.001, x - .5)); y = Math.max(0, Math.min(M.h - 1.001, y - .5)); const i = x | 0, j = y | 0, u = x - i, v = y - j, o = j * M.w + i, f = M.phi[k]; return (f[o] * (1 - u) + f[o + 1] * u) * (1 - v) + (f[o + M.w] * (1 - u) + f[o + M.w + 1] * u) * v; };

  // One dying sine, added to a buffer. On its own so a browser keeps it fast.
  N9.tone = function (buf, g, w, d, n) { const c = 2 * d * Math.cos(w), dd = d * d; let y1 = 0, y0 = Math.sin(w) * d; for (let i = 0; i < n; i++) { buf[i] += g * y1; const y2 = c * y0 - dd * y1; y1 = y0; y0 = y2; } };

  /* Two channels of a strike at grid point (x, y). hard: 0 felt, 1 steel. */
  N9.strike = function (p, x, y, rate, sec, hard) {
    const n = Math.floor(rate * sec), L = new Float32Array(n), R = new Float32Array(n), M = p.M, soft = 900 + 5200 * (hard === undefined ? .35 : hard); let sum = 0; const parts = [];
    for (let k = 0; k < M.k; k++) { const f = p.f[k]; if (f > 9000 || f < 30) continue; let a = N9.at(M, k, x, y) * Math.exp(-((f / soft) ** 1.4)) / Math.pow(1 + f / p.note, .55); if (k !== p.main && Math.abs(f / p.f[p.main] - 1) < .11) a *= .3; parts.push([f, a, k]); sum += Math.abs(a); }
    for (const [f, a, k] of parts) {
      const T = Math.max(.22, Math.min(5.2, 3.3 * Math.pow(220 / f, .62))), d = Math.exp(-6.9 / (T * rate)), g = a / (sum || 1), m = Math.min(n, Math.ceil(T * rate * 1.9));                 // past that it is 114 dB down
      for (const [buf, cents, pan] of [[L, -1.6, k & 1 ? .62 : 1], [R, 1.6, k & 1 ? 1 : .62]]) N9.tone(buf, g * pan, P2 * f * Math.pow(2, cents / 1200) / rate, d, m);
    }
    // The mallet itself: a very short tick, then the hiss of sand let go.
    let s = 11; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647 * 2 - 1; let lp = 0, hp = 0; const at = Math.floor(rate * .0025);
    for (let i = 0; i < Math.min(n, rate * .5); i++) { const t = i / rate, v = rnd(); lp += (v - lp) * .5; hp += (lp - hp) * .22; const q = (lp - hp) * (.10 * Math.exp(-t * 190) + .012 * Math.exp(-t * 9) * Math.min(1, t * 30)); L[i] += q; R[i] += q * .9; }
    for (let i = 0; i < at; i++) { L[i] *= i / at; R[i] *= i / at; } const fade = Math.floor(rate * .06); for (let i = 0; i < fade; i++) { L[n - 1 - i] *= i / fade; R[n - 1 - i] *= i / fade; }
    return [L, R];
  };
  /* A string, len in mm, plucked near one end. */
  N9.tuneString = s => { s.note = N9.snap(Math.max(110, Math.min(1100, 24000 / s.len))); return s; };
  N9.pluck = function (s, rate, sec) {
    const n = Math.floor(rate * sec), L = new Float32Array(n), R = new Float32Array(n);
    for (let k = 1; k < 18; k++) { const f = s.note * k * Math.sqrt(1 + 9e-5 * k * k); if (f > 9000) break; const a = Math.sin(k * Math.PI * .17) / Math.pow(k, 1.25) * .5, T = 2.6 / (1 + k * .32), d = Math.exp(-6.9 / (T * rate)), m = Math.min(n, Math.ceil(T * rate * 1.9)); for (const [b, c] of [[L, -2.2], [R, 2.2]]) N9.tone(b, a, P2 * f * Math.pow(2, c / 1200) / rate, d, m); }
    const at = Math.floor(rate * .0015), fade = Math.floor(rate * .05); for (let i = 0; i < at; i++) { L[i] *= i / at; R[i] *= i / at; } for (let i = 0; i < fade; i++) { L[n - 1 - i] *= i / fade; R[n - 1 - i] *= i / fade; } return [L, R];
  };
  const NAMES = ['A', 'A#', 'B', 'C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#'];
  N9.name = f => { const m = Math.round(12 * Math.log2(f / 440)); return NAMES[((m % 12) + 12) % 12] + (4 + Math.floor((m + 9) / 12)); };

  /* Everything a drawn plate needs, in one call. */
  N9.make = function (p, N) {
    const long = Math.max(p.w, p.h) * p.mm, g = N9.grid(p, Math.min(N || 44, Math.max(22, Math.round(long * 1.2)))); p.grid = g.m; p.cell = g.cell; p.gw = g.w; p.gh = g.h; p.M = N9.modes(g.m, g.w, g.h, 24); if (!p.M) return null; N9.tune(p);
    p.fields = p.M.phi.map(f => N9.fields(f, g.m, g.w, g.h)); return p;
  };
})();

;
/* Page 09, part 4: the bench. Everything slow happens here, off the page: reading the drawing, cutting and tuning a plate,
   strewing its sand, laying the rows of dots around it, and rendering its sound. It runs in a worker, or on the page if a browser will not start one.
   In: strokes or a picture of ink, in millimetres from the middle of the sheet. Out: 'cut', then one 'plate' or 'string' each, then 'halo'. */
(function bench() {
  'use strict';
  const G = typeof window !== 'undefined' ? window : globalThis, N9 = G.N9 = G.N9 || {};
  (N9.src = N9.src || []).push('(' + bench + ')()');
  const PEN = N9.PEN = 1.6, RATE = N9.RATE = 44100, PLATES = N9.PLATES = 24, STRINGS = N9.STRINGS = 7, AREA = N9.AREA = 19800;
  const f32 = new Float32Array(1), u32 = new Uint32Array(f32.buffer);
  const half = v => { f32[0] = v; const x = u32[0], s = x >> 16 & 0x8000, e = (x >> 23 & 255) - 112; return e <= 0 ? s : e > 30 ? s | 0x7bff : s | e << 10 | x >> 13 & 1023; };
  const clamp = (x, a, b) => x < a ? a : x > b ? b : x;

  N9.bench = function (post) {
    // The law is the one in the notes; the steel is a thinner gauge, so a shape drawn by hand has a rich figure at a note you would want to hear.
    N9.LAW = 4.6 * AREA * .55 / (Math.PI * Math.PI);
    let list = [], strs = [], dots = null, sd = 5; const rnd = () => (sd = (sd * 16807) % 2147483647) / 2147483647;

    /* ---------- ink ---------- */
    function raster(strokes, w, h, mm) {
      const m = new Uint8Array(w * h), r = PEN / 2 / mm, X = v => v / mm + w / 2, Y = v => v / mm + h / 2;
      for (const s of strokes) for (let i = 0; i < Math.max(2, s.length) - 2; i += 2) {
        const ax = X(s[i]), ay = Y(s[i + 1]), bx = X(s[i + 2]), by = Y(s[i + 3]), dx = bx - ax, dy = by - ay, L = dx * dx + dy * dy || 1e-9;
        const x0 = Math.max(0, Math.floor(Math.min(ax, bx) - r - 1)), x1 = Math.min(w - 1, Math.ceil(Math.max(ax, bx) + r + 1)), y0 = Math.max(0, Math.floor(Math.min(ay, by) - r - 1)), y1 = Math.min(h - 1, Math.ceil(Math.max(ay, by) + r + 1));
        for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) { const t = clamp(((x + .5 - ax) * dx + (y + .5 - ay) * dy) / L, 0, 1); if (Math.hypot(x + .5 - ax - dx * t, y + .5 - ay - dy * t) <= r) m[y * w + x] = 1; }
      }
      return m;
    }

    function read(q) {
      const mm = q.mm, ink = q.ink || raster(q.strokes, q.w, q.h, mm), R = N9.read(ink, q.w, q.h, mm, q.ink ? {} : { pen: PEN }), sx = -q.w * mm / 2, sy = -q.h * mm / 2, was = list, wasS = strs, kept = new Set(), fresh = [], gone = [];
      for (const p of R.plates) { p.x += sx; p.y += sy; p.ox += sx; p.oy += sy; for (const l of p.loops) for (const v of l) { v[0] += sx; v[1] += sy; } }
      // A hand-drawn line never moves, so only a real change counts. A camera shakes: there, near enough is the same plate.
      const same = (a, p) => !kept.has(a) && (q.loose ? Math.hypot(a.x - p.x, a.y - p.y) < 3 && Math.abs(a.area / p.area - 1) < .12 : Math.hypot(a.x - p.x, a.y - p.y) < .1 && Math.abs(a.area - p.area) < .6 && a.loops.length === p.loops.length);
      list = R.plates.map(p => { const a = was.find(a => same(a, p)); if (a) { kept.add(a); return a; } fresh.push(p); return p; });
      for (const a of was) if (!kept.has(a)) gone.push(a);
      const free = new Set(Array.from({ length: PLATES }, (_, i) => i)); list.forEach(p => { if (p.slot != null) free.delete(p.slot); });
      // A plate that only got a new hole keeps its place, so it does not jump out of the paper a second time.
      for (const p of fresh) { const o = gone.find(a => !a.took && free.has(a.slot) && Math.hypot(a.x - p.x, a.y - p.y) < 9 && Math.abs(a.area / p.area - 1) < .4); if (o) { o.took = true; p.slot = o.slot; p.recut = true; free.delete(o.slot); } }
      for (const p of fresh) if (p.slot == null) { const i = [...free][0]; free.delete(i); p.slot = i; }
      // Strings: the same two rules.
      const keptS = new Set(), freshS = []; R.strings.length = Math.min(R.strings.length, STRINGS);
      strs = R.strings.map(s => { s.x += sx; s.y += sy; for (const v of s.pts) { v[0] += sx; v[1] += sy; } const e = q.loose ? 3 : .1, a = wasS.find(a => !keptS.has(a) && Math.hypot(a.x - s.x, a.y - s.y) < e && Math.abs(a.len / s.len - 1) < (q.loose ? .12 : .004)); if (a) { keptS.add(a); return a; } freshS.push(s); return s; });
      const goneS = wasS.filter(a => !keptS.has(a)), freeS = new Set(Array.from({ length: STRINGS }, (_, i) => PLATES + i)); strs.forEach(s => { if (s.slot != null) freeS.delete(s.slot); }); for (const s of freshS) { s.slot = [...freeS][0]; freeS.delete(s.slot); }
      const re = fresh.filter(p => p.recut).map(p => p.slot);
      post({ t: 'cut', seq: q.seq, gone: [...gone.map(p => p.slot).filter(s => !re.includes(s)), ...goneS.map(s => s.slot)], fresh: fresh.map(p => p.slot), recut: re, strings: freshS.map(s => s.slot), plates: list.length, total: list.length + strs.length });
      fresh.sort((a, b) => (a.recut ? 1 : 0) - (b.recut ? 1 : 0)); for (const p of fresh.slice()) if (!plate(p, q)) { list = list.filter(a => a !== p); post({ t: 'none', slot: p.slot, seq: q.seq }); }
      for (const s of freshS) string(s, q);
      if (q.halo) halo(q, [...gone, ...fresh], [...goneS, ...freshS]);
    }

    /* ---------- one plate ---------- */
    function plate(p, q) {
      if (!N9.make(p)) return false; const M = p.M, gw = p.gw, gh = p.gh, K = M.k, mm = p.mm; p.raw = Array.from(M.lam, l => N9.LAW * l / (p.cell * p.cell));
      const big = [], pick = [];
      for (let k = 0; k < K; k++) { let b = 0, at = 0; const f = M.phi[k]; for (let c = 0; c < gw * gh; c++) if (p.grid[c] && Math.abs(f[c]) > b) { b = Math.abs(f[c]); at = c; } big.push(b); pick.push([at % gw + .5, (at / gw | 0) + .5]); }
      // Which waves this plate shows, in turn: the ones an ear likes, richest first.
      const ks = []; for (let k = 0; k < Math.min(K, 16); k++) if (p.raw[k] >= 118 && (p.raw[k] <= 2100 || ks.length < 4)) ks.push(k); if (!ks.length) ks.push(0);
      let first = 0, best = -1; ks.forEach((k, i) => { const s = Math.min(p.fields[k], 8) - Math.max(0, Math.log2(p.raw[k] / 520)) * 2.7 - (k > 11 ? 1 : 0); if (s > best) { best = s; first = i; } });
      p.ks = ks; p.pick = pick;
      const wave = new Uint16Array(gw * gh * 6 * 4); for (let k = 0; k < Math.min(24, K); k++) { const f = M.phi[k], o = (k >> 2) * gw * gh * 4 + (k & 3); for (let c = 0; c < gw * gh; c++) wave[o + c * 4] = half(f[c]); }
      // Distance to the edge, for shadows and for standing on: minus inside, plus outside.
      const pad = 13, c = .85, W = Math.ceil((p.w * mm + pad * 2) / c), H = Math.ceil((p.h * mm + pad * 2) / c), x0 = p.ox - pad, y0 = p.oy - pad, a = new Uint8Array(W * H), b = new Uint8Array(W * H);
      for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const i = Math.floor(((x + .5) * c - pad) / mm), j = Math.floor(((y + .5) * c - pad) / mm), v = i >= 0 && j >= 0 && i < p.w && j < p.h && p.mask[j * p.w + i] > .5 ? 1 : 0; a[y * W + x] = v; b[y * W + x] = 1 - v; }
      const A = N9.near(a, W, H), B = N9.near(b, W, H), dist = new Float32Array(W * H), dh = new Uint16Array(W * H); let deep = 0; for (let i = 0; i < W * H; i++) { dist[i] = (A[i] > 0 ? A[i] - .5 : .5 - B[i]) * c; dh[i] = half(dist[i]); if (dist[i] < dist[deep]) deep = i; }
      p.edge = { x0, y0, W, H, c, dist };
      // Sand: strewn evenly over the plate, in grid cells.
      const n = Math.round(clamp(p.area * 11, 2200, 30000)), sand = new Float32Array(n * 5); for (let i = 0, t = 0; i < n && t < n * 30; t++) { const x = rnd() * gw, y = rnd() * gh; if (!p.grid[(y | 0) * gw + (x | 0)]) continue; sand.set([x, y, rnd(), rnd(), rnd()], i++ * 5); }
      // The sheets of dots that lift off it: one even net in the shape of the plate.
      const st = clamp(Math.sqrt(p.area / 520), .95, 2.7) / p.cell, net = []; for (let j = 0, y = st * .5; y < gh; y += st * .866, j++) for (let x = st * (j & 1 ? .75 : .25); x < gw; x += st) { if (p.grid[(y | 0) * gw + (x | 0)] && at(p.edge, p.ox + x * p.cell, p.oy + y * p.cell) < -.35) net.push(x, y); }
      const k = ks[first], snd = ring(p, k, pick[k][0], pick[k][1], .5), o = {
        t: 'plate', seq: q.seq, slot: p.slot, recut: !!p.recut, x: p.x, y: p.y, area: p.area, ox: p.ox, oy: p.oy, cell: p.cell, gw, gh, K: Math.min(24, K), loops: p.loops.map(l => Float32Array.from(l.flat())), raw: p.raw, note: p.note, fields: p.fields, big, ks, first,
        wave, edge: { x0, y0, W, H, c, dist, tex: dh }, deep: [x0 + (deep % W + .5) * c, y0 + ((deep / W | 0) + .5) * c], sand, net: Float32Array.from(net), st: st * p.cell, k, hz: snd.hz, L: snd.L, R: snd.R
      };
      p.edge = { x0, y0, W, H, c, dist: dist.slice() }; post(o, [wave.buffer, dist.buffer, dh.buffer, sand.buffer, o.net.buffer, snd.L.buffer, snd.R.buffer]); return true;
    }
    const at = (e, x, y) => { const u = clamp((x - e.x0) / e.c - .5, 0, e.W - 1.01), v = clamp((y - e.y0) / e.c - .5, 0, e.H - 1.01), i = u | 0, j = v | 0, a = u - i, b = v - j, o = j * e.W + i, d = e.dist; return (d[o] * (1 - a) + d[o + 1] * a) * (1 - b) + (d[o + e.W] * (1 - a) + d[o + e.W + 1] * a) * b; };

    /* The sound of a plate with the sand on wave k: all its waves, struck at (x, y), with the one you see also the one you hear most.
       Every figure is filed to the nearest note of the scale, so the tones of one plate, and of two plates, belong together. */
    function ring(p, k, x, y, hard) {
      const hz = N9.snap(clamp(p.raw[k], 110, 3000)), z = Object.create(p); z.main = k; z.note = hz; z.f = p.raw.map(v => v * hz / p.raw[k]); const sec = clamp(1.6 + 900 / hz, 2, 4.2), [L, R] = N9.strike(z, x, y, RATE, sec, hard), T = clamp(3.3 * Math.pow(220 / hz, .62), .6, 4.6), d = Math.exp(-6.9 / (T * RATE)), g = .42 * (.55 + .45 * Math.min(1, Math.abs(N9.at(p.M, k, x, y)) / 1.6)), n = L.length;
      for (const b of [L, R]) for (let i = 0; i < n; i++) b[i] *= .62;
      const m = Math.min(n, Math.ceil(T * RATE * 1.9)); for (const [b, c] of [[L, -1.6], [R, 1.6]]) { N9.tone(b, g, 2 * Math.PI * hz * Math.pow(2, c / 1200) / RATE, d, m); const a = RATE * .003, f = RATE * .06; for (let i = 0; i < a; i++) b[i] *= i / a; for (let i = 0; i < f; i++) b[n - 1 - i] *= i / f; }
      return { hz, L, R };
    }

    function string(s, q) { N9.tuneString(s); const [L, R] = N9.pluck(s, RATE, 2.8); post({ t: 'string', seq: q.seq, slot: s.slot, x: s.x, y: s.y, len: s.len, pts: Float32Array.from(s.pts.flat()), hz: s.note, L, R }, [L.buffer, R.buffer]); }

    /* ---------- the paper: rows of dots at even steps from every outline, as on the cover ----------
       Six numbers a dot: x, y, distance to the nearest plate, which plate, size, distance to what just changed. */
    function halo(q, moved, movedS) {
      const c = 1.3, far = 170, w = Math.ceil((q.sheet[0] + far * 2) / c), h = Math.ceil((q.sheet[1] + far * 2) / c), ax = -w * c / 2, ay = -h * c / 2;
      const seeds = (ps, ss) => { const m = new Uint8Array(w * h); let any = false; const mark = (x, y, v) => { const i = Math.floor((x - ax) / c), j = Math.floor((y - ay) / c); if (i >= 0 && j >= 0 && i < w && j < h) { m[j * w + i] = v; any = true; } }; for (const p of ps) for (let y = 0; y < p.h; y++) for (let x = 0; x < p.w; x++) if (p.mask[y * p.w + x] > .5) mark(p.ox + (x + .5) * p.mm, p.oy + (y + .5) * p.mm, p.slot + 1); for (const s of ss) for (const v of s.pts) mark(v[0], v[1], s.slot + 1); return any ? m : null; };
      const M = seeds(list, strs), out = [];
      if (M) {
        const { D, F } = N9.near(M, w, h, true), lev = [1.9]; for (let s = 1.9; lev[lev.length - 1] < far + 60; s *= 1.036) lev.push(lev[lev.length - 1] + s);
        for (let i = 0; i < w * h; i++) D[i] = D[i] * c - .3;
        rows(D, w, h, lev, (k, l, open) => {
          const s = 1.9 * Math.pow(1.036, k); if (l.length < 2) return; let len = 0; for (let i = 1; i < l.length; i++) len += Math.hypot(l[i][0] - l[i - 1][0], l[i][1] - l[i - 1][1]); if (len * c < s * (open ? 2.4 : 7)) { if (len * c > s) l = open ? [l[l.length >> 1]] : [l.reduce((a, v) => [a[0] + v[0] / l.length, a[1] + v[1] / l.length], [0, 0])]; else return; } for (const v of l.length < 2 ? l : N9.even(l, s / c, open, k < 3 ? 1 : 0)) { const i = clamp(Math.round(v[0]), 0, w - 1), j = clamp(Math.round(v[1]), 0, h - 1), id = M[F[j * w + i]] - 1; out.push(ax + (v[0] + .5) * c, ay + (v[1] + .5) * c, lev[k], id, .235 * Math.exp(-lev[k] / 42) + .125 + .0011 * lev[k], 0); }
        });
      } else {
        // Nothing drawn yet: a calm field of rows, like the last lines on the cover.
        const X = q.sheet[0] / 2 + 60, Y = q.sheet[1] / 2 + 60; for (let j = 0, y = -Y; y <= Y; y += 3.3, j++) for (let x = -X + (j & 1) * 1.65; x <= X; x += 3.3) out.push(x, y, 999, -1, .165, 0);
      }
      const N = seeds(moved, movedS), now = Float32Array.from(out); let old = null;
      const sinceOf = N ? (D => (x, y) => { const i = clamp(Math.floor((x - ax) / c), 0, w - 1), j = clamp(Math.floor((y - ay) / c), 0, h - 1); return D[j * w + i] * c; })(N9.near(N, w, h)) : () => 0;
      for (let i = 0; i < now.length; i += 6) now[i + 5] = sinceOf(now[i], now[i + 1]);
      if (dots) { old = new Float32Array(dots.length / 6); for (let i = 0; i < old.length; i++) old[i] = sinceOf(dots[i * 6], dots[i * 6 + 1]); }
      dots = now.slice(); post({ t: 'halo', seq: q.seq, now, old }, old ? [now.buffer, old.buffer] : [now.buffer]);
    }
    // All the lines of equal distance in one walk over the field.
    function rows(D, w, h, lev, each) {
      const next = lev.map(() => new Map()), P = new Map(), low = v => { let a = 0, b = lev.length; while (a < b) { const m = a + b >> 1; lev[m] < v ? a = m + 1 : b = m; } return a; }, L = lev.length;
      for (let y = 0; y < h - 1; y++) for (let x = 0; x < w - 1; x++) {
        const o = y * w + x, a = D[o], b = D[o + 1], c = D[o + w + 1], d = D[o + w], lo = Math.min(a, b, c, d), hi = Math.max(a, b, c, d); for (let k = low(lo); k < L && lev[k] < hi; k++) {
          const t = lev[k], m = (a > t ? 1 : 0) | (b > t ? 2 : 0) | (c > t ? 4 : 0) | (d > t ? 8 : 0); if (!m || m === 15) continue;
          const hx = (i, X, Y, p, q) => { const id = (i * 2) * L + k; if (!P.has(id)) P.set(id, [X + (t - p) / (q - p), Y]); return id; }, vy = (i, X, Y, p, q) => { const id = (i * 2 + 1) * L + k; if (!P.has(id)) P.set(id, [X, Y + (t - p) / (q - p)]); return id; };
          const T = () => hx(o, x, y, a, b), R = () => vy(o + 1, x + 1, y, b, c), B = () => hx(o + w, x, y + 1, d, c), E = () => vy(o, x, y, a, d), g = (p, q) => next[k].set(p, q);
          switch (m) { case 1: g(E(), T()); break; case 2: g(T(), R()); break; case 3: g(E(), R()); break; case 4: g(R(), B()); break; case 5: g(E(), T()); g(R(), B()); break; case 6: g(T(), B()); break; case 7: g(E(), B()); break; case 8: g(B(), E()); break; case 9: g(B(), T()); break; case 10: g(T(), R()); g(B(), E()); break; case 11: g(B(), R()); break; case 12: g(R(), E()); break; case 13: g(R(), T()); break; case 14: g(T(), E()); }
        }
      }
      next.forEach((m, k) => { const into = new Set(m.values()), walk = s => { const l = [P.get(s)]; let q = s; while (m.has(q)) { const n = m.get(q); m.delete(q); q = n; if (q === s) return each(k, l, false); l.push(P.get(q)); } each(k, l, true); }; for (const s of [...m.keys()]) if (m.has(s) && !into.has(s)) walk(s); while (m.size) walk(m.keys().next().value); });
    }

    return function (q) {
      if (q.t === 'ink') return read(q);
      if (q.t === 'halo') return halo(q, [], []);
      if (q.t === 'strike') { const p = list.find(p => p.slot === q.slot); if (!p || !p.M) return; const c = q.at ? [clamp((q.at[0] - p.ox) / p.cell, .5, p.gw - .5), clamp((q.at[1] - p.oy) / p.cell, .5, p.gh - .5)] : p.pick[q.k], s = ring(p, q.k, c[0], c[1], q.hard == null ? .5 : q.hard); post({ t: 'sound', slot: q.slot, k: q.k, id: q.id, hz: s.hz, L: s.L, R: s.R }, [s.L.buffer, s.R.buffer]); }
    };
  };

  /* Opens a bench: in a worker built from these very files, or here if that fails. say(message), hear(answer). */
  N9.open = function (hear) {
    const B = { worker: false, busy: 0, ms: 0 }; let w = null; const local = () => { const run = N9.bench(m => { hear(m); }); let q = Promise.resolve(); w = null; B.worker = false; B.say = m => { q = q.then(() => new Promise(r => setTimeout(() => { run(m); r(); }, 0))); }; return B; };
    try {
      if (N9.noWorker || typeof Worker === 'undefined') return local();
      const go = 'var h=N9.bench(function(m,t){postMessage(m,t||[])});onmessage=function(e){h(e.data)};postMessage({t:"up"});', url = URL.createObjectURL(new Blob([N9.src.join(';\n') + ';\n' + go], { type: 'text/javascript' })); w = new Worker(url); const wait = []; let up = false;
      B.say = (m, t) => { wait.push(m); w.postMessage(m, t || []); }; w.onmessage = e => { if (e.data.t === 'up') { up = B.worker = true; wait.length = 0; return; } if (up) wait.length = 0; hear(e.data); };
      const fall = () => { if (up) return; const todo = wait.slice(); try { w.terminate(); } catch (e) { /* gone already */ } local(); todo.forEach(m => B.say(m)); }; w.onerror = e => { if (!up) { e.preventDefault && e.preventDefault(); fall(); } else console.error('bench: ' + e.message); }; setTimeout(fall, 2500);
      return B;
    } catch (e) { return local(); }
  };
})();

;
/* Page 09, part 5: how it looks. Paper, dots, ink, steel, sand, sheets, strings, sea.
   One scene for everything. 1 mm of paper is 0.2 m; x right, z down the page, y up out of it. Nothing here decides anything: 09.js moves the numbers. */
(function () {
  'use strict';
  const T = window.THREE, N9 = window.N9, S = N9.MM = .2, V4 = T.Vector4, clamp = (x, a, b) => x < a ? a : x > b ? b : x;
  const PLATES = N9.PLATES, SLOTS = 32;

  const HEAD = `
  #define TAU 6.2831853
  const vec3 BONE=vec3(.914,.902,.863), INK=vec3(.043,.051,.055), HAZE=vec3(.070,.082,.088), ACID=vec3(.714,1.,0.);
  uniform float uT, uFogK, uPx, uSeaY, uSea, uLens;
  uniform vec4 uWipe, uLock;
  // On real paper: uAir 1, uLit the light of the room (white paper here / bone), uPage the printed sheet in mm: x0, y0, x1, y1.
  uniform float uAir; uniform vec3 uLit; uniform vec4 uPage, uBlank;
  // 1 where the paper has turned to black water.
  float water(vec2 p){ return uSea<=0.?0.:smoothstep(uWipe.z+.6,uWipe.z-.6,distance(p,uWipe.xy)+1.4*sin(atan(p.y-uWipe.y,p.x-uWipe.x)*9.)); }
  float hard(vec2 p){ return uLock.w<=0.?0.:smoothstep(uLock.z,uLock.z-2.,distance(p,uLock.xy)); }
  vec3 fog(vec3 c,float d,float w){ return mix(mix(BONE,HAZE,w),c,exp(-d*uFogK)); }
  float h21(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }
  float vn(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y); }
  `;
  // A round grain of radius r metres at p.
  const DOT = `
  varying float vPx, vK, vD;
  void grain(vec3 p,float r){ vec4 mv=viewMatrix*vec4(p,1.); gl_Position=projectionMatrix*mv; vD=max(-mv.z,.05); float px=r*uPx*projectionMatrix[1][1]/vD; vPx=clamp(px,1.3,64.); vK=clamp(px*px/1.69,0.,1.); gl_PointSize=vPx+1.; if(px<.12||-mv.z<.25) gl_Position=vec4(2.,2.,2.,1.); }`;
  // The same, printed flat on the ground: from the side it is an ellipse, and it never sinks into the paper.
  const FLAT = `
  varying vec3 vF;
  void flat_(vec3 p,float r){ grain(p,r); vec4 mv=viewMatrix*vec4(p,1.); vec3 u=(viewMatrix*vec4(0.,1.,0.,0.)).xyz; float k=abs(dot(u,normalize(mv.xyz))), l=length(u.xy); vF=vec3(l>.001?u.xy/l:vec2(0.,1.),max(k,min(1.,.8/vPx*2.))); if(gl_Position.x!=2.||gl_Position.w!=1.){ vec4 q=projectionMatrix*(mv+vec4(0.,0.,r*2.+.04,0.)); gl_Position.z=q.z/q.w*gl_Position.w; } }`;
  // Waves of a plate: four to a texel, six tiles down.
  const WAVE = `
  uniform sampler2D uWave; uniform vec2 uGrid;
  float wv(float k,vec2 g){ float t=floor(k/4.+.01); vec2 u=vec2(clamp(g.x,.5,uGrid.x-.5),clamp(g.y,.5,uGrid.y-.5)+t*uGrid.y)/vec2(uGrid.x,uGrid.y*6.); vec4 s=texture2D(uWave,u); k-=t*4.; return k<.5?s.x:k<1.5?s.y:k<2.5?s.z:s.w; }
  vec2 slope(float k,vec2 g){ return vec2(wv(k,g+vec2(.5,0.))-wv(k,g-vec2(.5,0.)),wv(k,g+vec2(0.,.5))-wv(k,g-vec2(0.,.5))); }`;
  const RING = window.SW && SW.courier && SW.courier.RING_GLSL || 'vec2 stepRing(vec2 p){ return vec2(0.); }';

  N9.Look = function (canvas) {
    const renderer = new T.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' }); renderer.outputColorSpace = T.LinearSRGBColorSpace; renderer.autoClear = false; renderer.setClearColor(0, 0);
    const scene = new T.Scene(), camera = new T.PerspectiveCamera(26, 1, .3, 900); scene.add(camera);
    const vec = (n, f) => Array.from({ length: n }, f), U = {
      uT: { value: 0 }, uFogK: { value: 0 }, uPx: { value: 900 }, uLens: { value: 2 }, uSeaY: { value: 0 }, uSea: { value: 0 }, uWipe: { value: new V4() }, uLock: { value: new V4() }, uAir: { value: 0 }, uLit: { value: new T.Vector3(1, 1, 1) }, uPage: { value: new V4(-96, -134.222, 96, 105.778) }, uArt: { value: null }, uHand: { value: null }, uBlank: { value: new V4(-85.333, -57.778, 170.667, 115.556) }, uHit: { value: vec(SLOTS, () => new V4(99, 0, 5, 90)) }, uDrop: { value: new V4(0, 0, 99, 0) },
      uBar: { value: new V4(0, 0, 0, 0) }, uFront: { value: 9999 }, uQuiet: { value: 0 }, uTilt: { value: 0 }, uWalk: { value: 0 }, uStill: { value: 0 }, uBoil: { value: 0 }, uTop: { value: 1 }, uLamp: { value: new V4() }, uStep: { value: vec(10, () => new V4()) }, uStepW: { value: vec(10, () => new T.Vector2(1, .1)) }
    };
    const mat = (vs, fs, u, o) => new T.ShaderMaterial(Object.assign({ uniforms: Object.assign({}, U, u), vertexShader: HEAD + vs, fragmentShader: HEAD + fs }, o));
    const attr = (g, n, a, k) => g.setAttribute(n, new T.BufferAttribute(a, k)), bare = m => { m.frustumCulled = false; return m; };
    const L = { renderer, scene, camera, U, plates: new Map(), strings: new Map(), sheet: true };
    const paperOnly = new T.Group(); scene.add(paperOnly);

    /* ---------- paper, and the black sea it turns into ---------- */
    {
      const g = new T.BufferGeometry(), R = [0, 9, 18, 28, 40, 55, 75, 100, 140, 200, 300, 450, 800], N = 64, P = [], I = []; R.forEach((r, j) => { for (let i = 0; i <= N; i++) { const a = i / N * 6.2831853 + .013; P.push(Math.cos(a) * r, 0, Math.sin(a) * r); if (j && i) { const b = j * (N + 1) + i, c = b - N - 1; I.push(c - 1, c, b, c - 1, b, b - 1); } } }); attr(g, 'position', new Float32Array(P), 3); g.setIndex(I);
      const m = bare(new T.Mesh(g, mat('varying vec3 vP; varying float vD,vM; void main(){ vP=position+vec3(0.,uSeaY,0.); vec4 mv=viewMatrix*vec4(vP,1.); vD=-mv.z; vM=4./(uPx*projectionMatrix[1][1]); gl_Position=projectionMatrix*mv; }', `
        varying vec3 vP; varying float vD,vM; uniform float uWalk;
        void main(){
          vec2 p=vP.xz; float w=water(p), px=vD*vM;
          // Uncoated stock: light from the upper left, a little tooth when you are close.
          float tooth=(vn(p*22.)*.5+vn(p*vec2(9.,47.))*.5-.5)*clamp(.12/px-.2,0.,1.);
          vec3 c=BONE*(1.006-.0011*(p.x+p.y)*smoothstep(60.,0.,length(p))-.0022*max(0.,length(p)-16.)*smoothstep(80.,20.,length(p))+tooth*.05);
          float edge=smoothstep(.9,.0,abs(distance(p,uWipe.xy)-uWipe.z+1.4*sin(atan(p.y-uWipe.y,p.x-uWipe.x)*9.)))*step(.001,uSea);
          c=mix(c,INK*.62,w); c=mix(c,INK,edge*.8);
          if(uAir>.5){ gl_FragColor=vec4(fog(mix(INK,INK*.62,w),vD,1.),max(w,edge*.72)); return; } gl_FragColor=vec4(fog(c,vD,w),1.);
        }`))); m.renderOrder = -10; paperOnly.add(m); L.plane = m;
    }

    /* ---------- the rows of dots ----------
       Two nets at most: the one that was, and the one that is. The first ring of a strike carries the change across the sheet. */
    const DOTS_VS = DOT + FLAT + `
      attribute vec4 aA; attribute vec2 aB; uniform float uFront,uKeep,uQuiet,uStill,uWalk; uniform vec4 uHit[${SLOTS}], uDrop; varying float vW,vL,vO; uniform sampler2D uArt,uHand;
      void main(){
        vec2 p=aA.xy; float d=aA.z, w=0., e=0., s=aB.x, id=aA.w; vO=0.;
        float on=uKeep>.5?smoothstep(aB.y-2.,aB.y+1.,uFront):1.-smoothstep(aB.y-5.,aB.y-2.,uFront);
        if(id>-.5){
          vec4 h=uHit[int(id+.5)]; float q=h.x*h.w-d;                       // how far the front has run past this dot
          e=h.y*smoothstep(0.,h.z*.35,q)*exp(-max(q,0.)/(h.z*4.6))*exp(-d*.0075); w=e*cos(q/h.z*TAU+3.6);
        }
        float t=uT*(1.-uStill);
        // At rest it breathes: long slow swells, never in step.
        float sw=sin(p.x*.045+p.y*.02+t*.33)*sin(p.y*.058-p.x*.013-t*.21); s*=1.+.42*sw;
        if(id<-.5) p.y+=1.5*sin(p.x*.05+t*.4)+.8*sin(p.x*.021-t*.27+p.y*.05);
        float dq=length(p*${S}-uDrop.xy), dr=uDrop.z*7.-dq, dw=uDrop.w*smoothstep(0.,.8,dr)*exp(-max(dr,0.)*.42)*exp(-uDrop.z*.8)*cos(dr*2.6);
        w+=dw; s*=1.-.35*uQuiet*(1.-uWalk);
        s+=max(0.,w)*(.52+.0022*d)*(1.-.4*uWalk); s*=1.+min(0.,w)*.62;
        vec3 P=vec3(p.x*${S},uSeaY+.02,p.y*${S}); vW=water(P.xz); float hd=hard(P.xz);
        float up=w*(.10+.34*vW)+vW*.10*sw; P.y+=mix(up,floor(up/.16+.5)*.16,hd); vL=clamp(.5+w*.9+sw*.18,0.,1.)*exp(-d*.0032);
        s*=mix(1.,1.32,vW);
        if(uAir>.5){ vec2 q=clamp(p,uPage.xy,uPage.zw); float off=distance(p,q), pr=off>0.?9.:texture2D(uArt,(p-uPage.xy)/(uPage.zw-uPage.xy)).r*16.; vO=step(.01,off); s*=mix((1.-smoothstep(6.,78.,off))*smoothstep(.5,2.8,pr)*smoothstep(0.,1.6,mix(9.,off,vO))*1.12*(1.-.97*smoothstep(.25,.75,texture2D(uHand,(p-uBlank.xy)/uBlank.zw).r*step(abs((p.x-uBlank.x)/uBlank.z-.5),.5)*step(abs((p.y-uBlank.y)/uBlank.w-.5),.5))),1.,vW); }
        flat_(P,s*${S}*on);
      }`;
    const DOTS_FS = `varying float vPx,vK,vD,vW,vL,vO; varying vec3 vF; void main(){ vec2 q=gl_PointCoord*2.-1.; q.y=-q.y; q=vec2(dot(q,vec2(-vF.y,vF.x)),dot(q,vF.xy)/vF.z); float a=clamp((1.-length(q)*(vPx+1.)/vPx)*vPx*.5+.5,0.,1.)*vK; vec3 c=mix(mix(INK,BONE*.92,vO),mix(vec3(.30,.32,.33),BONE,vL),vW); gl_FragColor=vec4(mix(mix(BONE,HAZE,vW),c,exp(-vD*uFogK*.8))*uLit,a); }`;
    const net = keep => { const g = new T.BufferGeometry(); attr(g, 'position', new Float32Array(3), 3); const m = bare(new T.Points(g, mat(DOTS_VS, DOTS_FS, { uKeep: { value: keep } }, { transparent: true, depthWrite: false }))); m.renderOrder = -8; m.visible = false; paperOnly.add(m); return m; };
    const oldNet = net(0), newNet = net(1); let raw = null;
    const fill = (m, a, since) => { const n = a.length / 6, A = new Float32Array(n * 4), B = new Float32Array(n * 2), g = new T.BufferGeometry(); for (let i = 0; i < n; i++) { A[i * 4] = a[i * 6]; A[i * 4 + 1] = a[i * 6 + 1]; A[i * 4 + 2] = a[i * 6 + 2]; A[i * 4 + 3] = a[i * 6 + 3]; B[i * 2] = a[i * 6 + 4]; B[i * 2 + 1] = since ? since[i] : a[i * 6 + 5]; } attr(g, 'position', new Float32Array(n * 3), 3); attr(g, 'aA', A, 4); attr(g, 'aB', B, 2); m.geometry.dispose(); m.geometry = g; m.visible = n > 0; };
    L.halo = q => { if (raw && q.old && q.old.length === raw.length / 6) fill(oldNet, raw, q.old); else oldNet.visible = false; fill(newNet, q.now); raw = q.now; U.uFront.value = 0; };
    L.settled = () => { if (U.uFront.value > 700) oldNet.visible = false; };

    /* ---------- ink: a ribbon with round ends that never sits quite still ---------- */
    const INK_VS = `attribute vec3 aP; attribute vec4 aN; varying vec3 vI; varying float vD,vW; uniform float uBoil,uPen;
      void main(){ float b=uBoil; vec2 j=(vec2(vn(vec2(aN.z*.16,b*7.1)),vn(vec2(aN.z*.16+40.,b*5.3)))-.5)*.16; float w=.8*(1.+.22*(vn(vec2(aN.z*.21,b*3.7))-.5))*uPen; vec2 p=aP.xy+aN.xy*w+j; vec3 P=vec3(p.x*${S},uSeaY+.03,p.y*${S}); vI=vec3(aN.zw,aP.z); vW=water(P.xz); vec4 mv=viewMatrix*vec4(P,1.); vD=-mv.z; gl_Position=projectionMatrix*mv; }`;
    const INK_FS = `varying vec3 vI; varying float vD,vW; uniform float uDash; void main(){ float a=mix(.96,.11,vI.z); if(uDash>.5){ vec2 q=vec2((fract(vI.x/2.3)-.5)*2.3,vI.y*.8); float r=length(q),f=fwidth(r); a*=smoothstep(.62+f,.62-f,r); } a*=1.-vW; if(a<.01) discard; gl_FragColor=vec4(INK,a); }`;
    const inkMesh = dash => { const m = bare(new T.Mesh(new T.BufferGeometry(), mat(INK_VS, INK_FS, { uDash: { value: dash }, uPen: { value: 1 } }, { transparent: true, depthWrite: false, side: T.DoubleSide }))); m.renderOrder = -5; m.visible = false; paperOnly.add(m); return m; };
    // list: [{ p: flat x, y in mm, used: how much of each point has become steel }]
    function ribbon(m, list) {
      const P = [], N = [], I = []; let n = 0; const put = (x, y, u, nx, ny, s, v) => { P.push(x, y, u); N.push(nx, ny, s, v); return n++; };
      for (const { p, used } of list) {
        const c = p.length / 2; if (c < 1) continue; let s = 0, prev = null; const dir = i => { const a = Math.max(0, i - 1) * 2, b = Math.min(c - 1, i + 1) * 2, x = p[b] - p[a], y = p[b + 1] - p[a + 1], l = Math.hypot(x, y); return l < 1e-6 ? [1, 0] : [x / l, y / l]; };
        const cap = (i, sg, s) => { const [dx, dy] = dir(i), u = used ? used[i] : 0, m = put(p[i * 2], p[i * 2 + 1], u, 0, 0, s, 0); let q = -1; for (let k = 0; k <= 8; k++) { const a = Math.PI * (k / 8 - .5), ca = Math.cos(a) * sg, sa = Math.sin(a), e = put(p[i * 2], p[i * 2 + 1], u, dx * ca - dy * sa, dy * ca + dx * sa, s + ca * .8, sa); if (q >= 0) I.push(m, q, e); q = e; } };
        cap(0, -1, 0); for (let i = 0; i < c; i++) { if (i) s += Math.hypot(p[i * 2] - p[i * 2 - 2], p[i * 2 + 1] - p[i * 2 - 1]); const [dx, dy] = dir(i), u = used ? used[i] : 0, a = put(p[i * 2], p[i * 2 + 1], u, -dy, dx, s, 1), b = put(p[i * 2], p[i * 2 + 1], u, dy, -dx, s, -1); if (prev != null) I.push(prev, prev + 1, a, prev + 1, b, a); prev = a; } cap(c - 1, 1, s);
      }
      m.geometry.dispose(); const g = m.geometry = new T.BufferGeometry(); attr(g, 'position', new Float32Array(n * 3), 3); attr(g, 'aP', new Float32Array(P), 3); attr(g, 'aN', new Float32Array(N), 4); g.setIndex(I); m.visible = n > 0;
    }
    const inkAll = inkMesh(0), inkNow = inkMesh(0), inkGhost = inkMesh(1); L.ink = l => ribbon(inkAll, l); L.inkNow = p => p ? ribbon(inkNow, [{ p }]) : (inkNow.visible = false); L.inkGhost = p => p ? ribbon(inkGhost, [{ p }]) : (inkGhost.visible = false);

    /* ---------- the bar: a thin line of light lying on the paper; the steel picks it up in its own shader ---------- */
    const bar = bare(new T.Mesh(new T.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), mat(`uniform vec4 uBar; varying float vX,vZ; void main(){ vX=position.x*2.; vZ=position.z; vec3 P=vec3(uBar.x+position.x*uBar.z,uSeaY+.035,position.z*uBar.w); gl_Position=projectionMatrix*viewMatrix*vec4(P,1.); }`, `uniform vec4 uBar; varying float vX,vZ; void main(){ gl_FragColor=vec4(ACID*.93*mix(vec3(1.),uLit,.5),uBar.y*(1.-water(vec2(uBar.x,vZ*uBar.w)))); }`, null, { transparent: true, depthWrite: false }))); bar.renderOrder = -3; paperOnly.add(bar);

    /* ---------- steel ---------- */
    const STEEL_VS = `attribute vec2 aE; varying vec3 vP,vN; varying vec2 vE,vG,vQ; varying float vD; uniform vec3 uOrg; uniform float uSize;
      void main(){ vec4 w=modelMatrix*vec4(position,1.); vP=w.xyz; vN=normalize(mat3(modelMatrix)*normal); vE=aE; vG=(position.xz-uOrg.xy)/uOrg.z; vQ=position.xz/uSize; vec4 mv=viewMatrix*w; vD=-mv.z; gl_Position=projectionMatrix*mv; }`;
    const STEEL_FS = WAVE + `
      varying vec3 vP,vN; varying vec2 vE,vG,vQ; varying float vD; uniform vec4 uS,uBar; uniform vec3 uFig; uniform float uFlash,uWalk,uBare,uTurn;
      void main(){
        vec3 V=normalize(cameraPosition-vP), Ld=normalize(vec3(-.62,.62,-.35)), n=normalize(vN); vec3 c; float w=water(vP.xz);
        if(vE.y<.5){
          // The face: near black, brushed one way, with one soft light lying across it. While it rings, the light bends with the wave.
          float ph=cos(uS.x*13.)*exp(-uS.x*1.5)*uS.y; vec2 g=uBare>.5?vec2(0.):slope(uFig.y,vG); n=normalize(n+vec3(-g.x,0.,-g.y)*ph*.5);
          vec3 R=reflect(-V,n); vec2 a=vec2(.80,.60); float t=dot(vQ,a)*mix(.62,.20,uWalk)+dot(R.xz,a)*mix(1.9,1.35,uWalk)+uTurn;
          float px=fwidth(vP.z)+1e-4, br=vn(vec2(vP.x*.9,vP.z*34.))*.6+vn(vec2(vP.x*2.7,vP.z*90.))*.4; br=mix(.5,br,clamp(.05/px-.15,0.,1.));
          float s=exp(-pow((t-.16)/.27,2.))*.36+exp(-pow((t+.62)/.15,2.))*.12; s*=.62+.76*br;
          c=vec3(.040,.047,.051)+vec3(.66,.70,.71)*s*mix(1.,.85,uWalk)+vec3(.02)*(br-.5);
          c+=vec3(.12)*uFlash*exp(-uS.x*9.);
        } else if(vE.y<1.5){
          float l=max(0.,dot(n,Ld)), rim=smoothstep(.60,.70,vE.x);
          c=mix(vec3(.10,.115,.12)+vec3(.70,.73,.73)*pow(l,1.6), BONE*(.80+.28*l), rim);
        } else {
          float l=max(0.,dot(n,normalize(vec3(-.6,.25,.75)))); c=vec3(.030,.035,.038)+vec3(.15,.165,.17)*l*(1.-vE.x*.75)+vec3(.05)*step(.94,vE.x);
          c=mix(c,BONE*.8,step(vE.x,.05));
        }
        float hd=hard(vP.xz); if(vE.y<.5) c=mix(c,c*.7,hd);
        if(uBar.y>0.){ float b=abs(vP.x-uBar.x), f=fwidth(vP.x)*.7+1e-4; c=mix(c,ACID,smoothstep(uBar.z*.5+f,uBar.z*.5-f,b)*uBar.y*(vE.y>1.5?.55:1.)); }
        gl_FragColor=vec4(fog(c,vD,w)*uLit,1.);
      }`;
    // A slab cut to the outline: flat face, hard chamfer with a bone hairline on its outer edge, straight wall.
    function slab(loops, cx, cy, ch, th) {
      const P = [], N = [], E = [], I = [], hole = []; let n = 0; const put = (x, y, z, a, b, c, e, t) => { P.push(x * S, y, z * S); N.push(a, b, c); E.push(e, t); return n++; }, rings = [];
      const sg = Math.sign(N9.areaOf(loops[0])) || 1;
      for (const l of loops) { const c = l.length; rings.push(l.map((p, i) => { const a = l[(i + c - 1) % c], b = l[(i + 1) % c]; let dx = b[0] - a[0], dy = b[1] - a[1]; const m = Math.hypot(dx, dy) || 1; dx /= m; dy /= m; return { x: p[0] - cx, y: p[1] - cy, ox: dy * sg, oy: -dx * sg }; })); }
      const tops = []; for (const r of rings) tops.push(r.map(v => put(v.x - v.ox * ch, 0, v.y - v.oy * ch, 0, 1, 0, 0, 0)));
      const flat = rings.map(r => r.map(v => new T.Vector2(v.x - v.ox * ch, v.y - v.oy * ch))), ids = [].concat(...tops); let f = []; try { f = T.ShapeUtils.triangulateShape(flat[0], flat.slice(1)); } catch (e) { f = []; } for (const t of f) I.push(ids[t[0]], ids[t[1]], ids[t[2]]);
      const band = (r, y0, i0, y1, i1, up, ty) => { const a = [], b = []; for (const v of r) { const l = Math.hypot(1, up); a.push(put(v.x - v.ox * i0, y0, v.y - v.oy * i0, v.ox / l, up / l, v.oy / l, 0, ty)); b.push(put(v.x - v.ox * i1, y1, v.y - v.oy * i1, v.ox / l, up / l, v.oy / l, 1, ty)); } for (let i = 0; i < r.length; i++) { const j = (i + 1) % r.length; I.push(a[i], b[i], b[j], a[i], b[j], a[j]); } };
      for (const r of rings) { band(r, 0, ch, -ch * S, 0, 1, 1); band(r, -ch * S, 0, -th, 0, 0, 2); }
      const g = new T.BufferGeometry(); attr(g, 'position', new Float32Array(P), 3); attr(g, 'normal', new Float32Array(N), 3); attr(g, 'aE', new Float32Array(E), 2); g.setIndex(I);
      // What is left in the paper: the same outline, filled with dark.
      const h = new T.BufferGeometry(), hp = []; for (const r of rings) for (const v of r) hp.push(v.x * S, 0, v.y * S); attr(h, 'position', new Float32Array(hp), 3); h.setIndex(f.flat()); return { g, h, rings };
    }
    const HOLE = [`varying vec2 vX,vC; varying vec3 vR; void main(){ vec4 w=modelMatrix*vec4(position,1.); w.y=uSeaY+.026; vX=w.xz; vC=(modelMatrix*vec4(0.,0.,0.,1.)).xz; vR=w.xyz-cameraPosition; gl_Position=projectionMatrix*viewMatrix*w; }`,
      WAVE + `varying vec2 vX,vC; varying vec3 vR; uniform sampler2D uEdge; uniform vec4 uBox,uS; uniform vec3 uOrg,uFig; uniform float uBigB,uStill;
      float rim(vec2 p){ return -texture2D(uEdge,clamp((p/${S}-uBox.xy)/uBox.zw,.003,.997)).r*${S}; }
      void main(){
        const float DEEP=3.6; vec3 d=normalize(vR); float down=max(.04,-d.y), side=max(length(d.xz),1e-4), end=DEEP/down, t=0., hit=0., was=-9.; // a wall counts only when the look is closing in on it, so the near rim stays clean
        for(int i=0;i<16;i++){ float e=rim(vX+d.xz*t); if(e<.014&&e<was){ hit=1.; break; } was=e; t+=max(e,.018)/side; if(t>end){ t=end; break; } }
        vec2 q=vX+d.xz*t; float y=down*t, far=length(vR)+t; vec3 c;
        if(hit>.5&&t<end){
          vec2 g=vec2(rim(q+vec2(.16,0.))-rim(q-vec2(.16,0.)),rim(q+vec2(0.,.16))-rim(q-vec2(0.,.16))); float l=max(0.,dot(normalize(g+1e-5),normalize(vec2(-.62,-.35))));
          // The edge of the sheet, then the layers of the issue, going dark.
          float px=far*2./(uPx*projectionMatrix_1), k=y/.30, ln=1.-smoothstep(0.,.10+px*3.4,abs(fract(k)-.5)*.6); ln*=clamp(.10/px,0.,1.);
          c=mix(vec3(.034,.040,.043),vec3(.13,.145,.15),l*exp(-y*.7)); c+=BONE*ln*.34*exp(-y*.62)*(.45+.55*l); c=mix(BONE*(.70+.34*l),c,smoothstep(.055,.085,y));
        } else {
          // The water under the paper. The wave of this plate goes on down there, in dots.
          c=INK*.42; vec2 gp=((q-vC)-uOrg.xy)/uOrg.z; float v=wv(uFig.y,gp)/max(uBigB,.001), sp=.40; vec2 h=vec2(q.x/sp,q.y/(sp*.866)); float r0=floor(h.y); h.x+=mod(r0,2.)*.5; vec2 f=fract(h)-.5; f.y*=.866;
          float beat=1.+(1.-uStill)*(.28*sin(uT*1.7+q.x*.9+q.y*.6)+.9*uS.y*exp(-uS.x*1.4)*cos(uS.x*9.)), rr=clamp((.05+.30*abs(v))*beat,.02,.42), aa=far*2./(uPx*projectionMatrix_1)/sp; float a=smoothstep(rr+aa,rr-aa,length(f));
          c=mix(c,BONE*(.20+.62*abs(v)),a*smoothstep(0.,.35,rim(q)));
        }
        gl_FragColor=vec4(c*uLit,1.-water(vX));
      }`.replace(/projectionMatrix_1/g, 'uLens')];

    /* ---------- sand: every grain walks down the slope of the wave to where the steel is still ---------- */
    const SAND_VS = DOT + WAVE + RING + `
      attribute vec4 aG; uniform sampler2D uEdge; uniform vec4 uBox; uniform vec3 uOrg, uFig; uniform vec4 uS, uAt; uniform float uBigA,uBigB,uWalk,uStill,uGrain; varying float vT,vSq;
      vec2 walk(vec2 g,float k,float big){ for(int s=0;s<6;s++){ float v=wv(k,g); vec2 d=slope(k,g), q=v*d/(dot(d,d)+big*big*.0012); float l=length(q); if(l>1.6) q*=1.6/l; g-=q; } return g; }
      float rimAt(vec2 p){ return texture2D(uEdge,(p-uBox.xy)/uBox.zw).r; }
      void main(){
        vec2 g0=position.xy; float r1=position.z, r2=aG.x, r3=aG.y, age=uS.x, loose=step(r1,.05); vec2 jit=(aG.xy-.5)*.95, B=mix(walk(g0,uFig.y,uBigB),g0,loose), A=B;
        if(uFig.z<1.) A=uFig.x<-.5?g0:mix(walk(g0,uFig.x,uBigA),g0,loose);
        float ta=age*(.8+.5*r2), run=smoothstep(.05,1.15,ta), th=uAt.w*smoothstep(0.,.10,age); if(uStill>.5){ run=smoothstep(0.,.5,age); th=0.; }
        vec2 F=mix(A,g0+(vec2(r3,r1)-.5)*3.,th); vec2 g=mix(F,B,uFig.z<1.||uAt.w>0.?run:1.)+jit;
        // Nothing lies past the edge: a grain that would is put back on the steel.
        vec2 lo=vec2(uOrg.x+g.x*uOrg.z,uOrg.y+g.y*uOrg.z), mid=(modelMatrix*vec4(0.,0.,0.,1.)).xz; for(int i=0;i<2;i++){ vec2 m=(lo+mid)/${S}; float d=rimAt(m)+.75+.9*r2; if(d>0.){ vec2 gr=vec2(rimAt(m+vec2(.9,0.))-rimAt(m-vec2(.9,0.)),rimAt(m+vec2(0.,.9))-rimAt(m-vec2(0.,.9))); lo-=gr/max(length(gr),.05)*d*${S}; } }
        vec3 P=(modelMatrix*vec4(lo.x,0.,lo.y,1.)).xyz;
        // Thrown up where the plate moves most, more under the hammer, and each grain lands in its own time.
        float loud=min(1.,abs(wv(uFig.y,g))/uBigB+.25), near=exp(-dot(P.xz-uAt.xy,P.xz-uAt.xy)*uAt.z), hop=uS.y*exp(-age*2.7)*abs(sin(age*(6.+5.*r3)+r2*1.5))*(.15+.85*r1)*loud*(.40+1.1*near)*(1.-uStill);
        float rad=${S}*(.10+.15*r3)*uGrain; vec2 sr=uWalk>.5?stepRing(P.xz):vec2(0.); hop+=sr.x*.26*(.3+r1)*(1.-uStill);
        float hd=hard(P.xz); vSq=hd; if(hd>0.){ vec2 q=floor(P.xz/.30+.5)*.30; float line=1.-smoothstep(.10,.26,abs(wv(uFig.y,g))/uBigB); P.xz=mix(P.xz,q,hd); rad=mix(rad,.135*line,hd); hop*=1.-hd; }
        P.y+=rad*.7+hop+uWalk*(1.-hd)*r3*r3*r2*.11*(1.-smoothstep(.0,.30,abs(wv(uFig.y,g))/uBigB)); vT=.80+.28*r2+sr.x*.5; grain(P,rad*(1.-.55*sr.y));
      }`;
    const GRAIN_FS = `varying float vPx,vK,vD,vT,vSq; uniform vec4 uBar;
      void main(){ vec2 q=gl_PointCoord*2.-1.; q*=(vPx+1.)/vPx; float r=mix(length(q),max(abs(q.x),abs(q.y)),step(.5,vSq)), a=clamp((1.-r)*vPx*.5+.5,0.,1.); if(a<.05) discard;
        float z=sqrt(max(0.,1.-dot(q,q))), l=vPx>3.5?mix(.52+.55*clamp(-q.x*.45-q.y*.55+z*.62,0.,1.2),1.,step(.5,vSq)):.94;
        vec3 c=BONE*min(1.04,vT)*l; gl_FragColor=vec4(mix(HAZE,c,exp(-vD*uFogK))*mix(.72,1.,vK)*uLit,a); }`;

    /* ---------- the sound, taken apart: six sheets, one to a partial, lowest at the bottom ---------- */
    const LAYER = WAVE + `uniform vec3 uOrg; uniform vec4 uLy[6]; uniform vec4 uUp; attribute vec3 aQ; varying float vW,vA;
      uniform float uTop; float under(vec3 P){ vec4 c=projectionMatrix*viewMatrix*vec4(P,1.); return 1.-smoothstep(uTop-.20,uTop,c.y/max(c.w,.01)); }
      vec3 lay(out float amp,out float life){ vec4 y=uLy[int(aQ.z+.5)]; float v=wv(y.x,aQ.xy); life=y.z; amp=v*y.w; vec3 P=(modelMatrix*vec4(uOrg.x+aQ.x*uOrg.z,0.,uOrg.y+aQ.y*uOrg.z,1.)).xyz; vW=max(water(P.xz),uUp.w); P.y+=uUp.x+(aQ.z+.35)*uUp.y+amp*y.y*uUp.z; return P; }`;
    const NET_VS = DOT + LAYER + `uniform float uStep1; void main(){ float a,l; vec3 P=lay(a,l); vA=abs(a); float r=uStep1*(.085+.25*smoothstep(0.,1.,abs(a)))*smoothstep(0.,.16,l), z=max(-(viewMatrix*vec4(P,1.)).z,.05); grain(P,vW>.5?min(r,.0052*z/projectionMatrix[1][1]*(1.+1.2*vA))*under(P):r); }`;
    const NET_FS = `varying float vPx,vK,vD,vW,vA; void main(){ vec2 q=gl_PointCoord*2.-1.; float a=clamp((1.-length(q)*(vPx+1.)/vPx)*vPx*.5+.5,0.,1.)*vK; if(a<.05) discard; vec3 c=mix(INK,BONE*(.55+.45*vA),vW); gl_FragColor=vec4(mix(mix(BONE,HAZE,vW),c,exp(-vD*uFogK*.7)),a); }`;
    const WIRE_VS = LAYER + `varying float vD,vL; void main(){ float a,l; vec3 P=lay(a,l); vL=vW>.5?l*under(P):l; vA=1.; if(aQ.z<-.5) P.y=0.; vec4 mv=viewMatrix*vec4(P,1.); vD=-mv.z; gl_Position=projectionMatrix*mv; }`;
    const WIRE_FS = `varying float vD,vL,vW,vA; uniform float uWire; void main(){ float a=smoothstep(0.,.3,vL)*uWire; if(a<.02) discard; gl_FragColor=vec4(mix(INK,BONE*.8,vW),a*exp(-vD*uFogK)); }`;

    /* ---------- the spark: once round the outline ---------- */
    const SPARK = [`attribute vec4 aL; uniform float uRun; varying float vA; void main(){ float d=uRun-aL.z; vA=d<0.?0.:exp(-d*5.5)*step(0.,1.25-uRun)*smoothstep(0.,.012,d); vec3 p=position+vec3(aL.x,0.,aL.y)*aL.w*(.012+.085*vA); gl_Position=projectionMatrix*viewMatrix*modelMatrix*vec4(p,1.); }`, `varying float vA; void main(){ if(vA<.03) discard; gl_FragColor=vec4(mix(ACID*.8,ACID,vA),1.); }`];
    // The first spark does not wait for the cut: it runs along the ink the moment the line closes.
    const flash = bare(new T.Mesh(new T.BufferGeometry(), mat(SPARK[0], SPARK[1], { uRun: { value: 9 } }, { side: T.DoubleSide }))); flash.visible = false; flash.renderOrder = 2; paperOnly.add(flash);
    L.flash = p => { const n = p.length / 2, P = [], Q = [], I = []; let sum = 0, t = 0; for (let i = 1; i < n; i++) sum += Math.hypot(p[i * 2] - p[i * 2 - 2], p[i * 2 + 1] - p[i * 2 - 1]); for (let i = 0; i < n; i++) { const a = Math.max(0, i - 1) * 2, b = Math.min(n - 1, i + 1) * 2, x = p[b] - p[a], y = p[b + 1] - p[a + 1], l = Math.hypot(x, y) || 1; if (i) { t += Math.hypot(p[i * 2] - p[i * 2 - 2], p[i * 2 + 1] - p[i * 2 - 1]); I.push(i * 2 - 2, i * 2 - 1, i * 2, i * 2 - 1, i * 2 + 1, i * 2); } for (const s of [1, -1]) { P.push(p[i * 2] * S, .06, p[i * 2 + 1] * S); Q.push(-y / l, x / l, t / sum, s * 1.5); } } flash.geometry.dispose(); const g = flash.geometry = new T.BufferGeometry(); attr(g, 'position', new Float32Array(P), 3); attr(g, 'aL', new Float32Array(Q), 4); g.setIndex(I); };
    L.flashRun = v => { flash.material.uniforms.uRun.value = v; flash.visible = v < 1.3 && !!flash.geometry.index; };
    /* ---------- shadow on the paper: softer and further off the higher the plate ---------- */
    const SHADE = [`uniform vec4 uBox; uniform vec2 uHi; varying vec2 vM; void main(){ vM=uBox.xy+(position.xz+.5)*uBox.zw; vec3 P=vec3(vM.x*${S},uSeaY+.030,vM.y*${S}); gl_Position=projectionMatrix*viewMatrix*vec4(P,1.); }`,
      `uniform sampler2D uEdge; uniform vec4 uBox; uniform vec2 uHi; varying vec2 vM; float at(vec2 p){ vec2 u=(p-uBox.xy)/uBox.zw; vec2 c=clamp(u,.004,.996); return texture2D(uEdge,c).r+length((u-c)*uBox.zw); }
      void main(){ float h=max(uHi.x,0.)/${S}; vec2 o=vec2(.60,.42)*h; float b=.55+h*.42, a=.60*(1.-smoothstep(-b,b,at(vM-o)))/(1.+h*.03); a=max(a,.34*(1.-smoothstep(-1.,1.2+h*.2,at(vM)))/(1.+h*.12)); vec2 e=abs((vM-uBox.xy)/uBox.zw-.5); a*=smoothstep(.5,.46,max(e.x,e.y))*uHi.y; gl_FragColor=vec4(INK*.6,a*(1.-water(vM*${S}))); }`];
    const quad = new T.PlaneGeometry(1, 1); quad.rotateX(-Math.PI / 2);
    const tex = (d, w, h, f, near) => { const t = new T.DataTexture(d, w, h, f, T.HalfFloatType); t.minFilter = t.magFilter = near ? T.NearestFilter : T.LinearFilter; t.wrapS = t.wrapT = T.ClampToEdgeWrapping; t.needsUpdate = true; return t; };

    /* q: a 'plate' from the bench. Returns the thing 09.js moves. */
    L.addPlate = function (q) {
      const group = new T.Group(), loops = q.loops.map(l => { const o = []; for (let i = 0; i < l.length; i += 2) o.push([l[i], l[i + 1]]); return o; }), { g, h, rings } = slab(loops, q.x, q.y, .42, .55);
      const wave = tex(q.wave, q.gw, q.gh * 6, T.RGBAFormat), edge = tex(q.edge.tex, q.edge.W, q.edge.H, T.RedFormat), size = Math.sqrt(q.area) * S * .62;
      const u = { uWave: { value: wave }, uGrid: { value: new T.Vector2(q.gw, q.gh) }, uOrg: { value: new T.Vector3((q.ox - q.x) * S, (q.oy - q.y) * S, q.cell * S) }, uSize: { value: size }, uS: { value: new V4(99, 0, 0, 0) }, uFig: { value: new T.Vector3(-1, q.k, 0) }, uAt: { value: new V4(0, 0, .5, 0) }, uBigA: { value: 1 }, uBigB: { value: q.big[q.k] }, uFlash: { value: 0 }, uBare: { value: 0 }, uTurn: { value: ((q.slot * 7) % 5 - 2) * .05 }, uGrain: { value: 1 },
        uLy: { value: vec(6, () => new V4(0, 0, 0, 0)) }, uUp: { value: new V4(.3, .8, .2, 0) }, uStep1: { value: q.st * S }, uWire: { value: 0 }, uRun: { value: 9 }, uEdge: { value: edge }, uBox: { value: new V4(q.edge.x0, q.edge.y0, q.edge.W * q.edge.c, q.edge.H * q.edge.c) }, uHi: { value: new T.Vector2(0, 1) } };
      const steel = bare(new T.Mesh(g, mat(STEEL_VS, STEEL_FS, u, { side: T.DoubleSide }))); group.add(steel);
      const hole = bare(new T.Mesh(h, mat(HOLE[0], HOLE[1], u, { transparent: true, depthWrite: false, side: T.DoubleSide }))); hole.position.set(q.x * S, 0, q.y * S); hole.renderOrder = -7;
      const n = q.sand.length / 5, sp = new Float32Array(n * 3), sg = new Float32Array(n * 4); for (let i = 0; i < n; i++) { sp[i * 3] = q.sand[i * 5]; sp[i * 3 + 1] = q.sand[i * 5 + 1]; sp[i * 3 + 2] = q.sand[i * 5 + 2]; sg[i * 4] = q.sand[i * 5 + 3]; sg[i * 4 + 1] = q.sand[i * 5 + 4]; }
      const sgx = new T.BufferGeometry(); attr(sgx, 'position', sp, 3); attr(sgx, 'aG', sg, 4); const sand = bare(new T.Points(sgx, mat(SAND_VS, GRAIN_FS, u, { alphaToCoverage: true }))); group.add(sand);
      const m = q.net.length / 2, nq = new Float32Array(m * 18); for (let k = 0; k < 6; k++) for (let i = 0; i < m; i++) nq.set([q.net[i * 2], q.net[i * 2 + 1], k], (k * m + i) * 3);
      const ng = new T.BufferGeometry(); attr(ng, 'position', nq, 3); attr(ng, 'aQ', nq, 3); const net = bare(new T.Points(ng, mat(NET_VS, NET_FS, u, { alphaToCoverage: true }))); net.renderOrder = 3; group.add(net);
      // Wire: the outline of every sheet, and four straight lines through them all, as in an exploded drawing.
      const wq = [], cell = (p) => [(p[0] - q.ox) / q.cell, (p[1] - q.oy) / q.cell]; for (let k = 0; k < 6; k++) for (const l of loops) for (let i = 0; i < l.length; i++) wq.push(...cell(l[i]), k, ...cell(l[(i + 1) % l.length]), k);
      const far = [[1, 0], [-1, 0], [0, 1], [0, -1]].map(([a, b]) => loops[0].reduce((m, p) => p[0] * a + p[1] * b > m[0] * a + m[1] * b ? p : m)); for (const p of far) for (let k = 0; k < 6; k++) wq.push(...cell(p), k ? k - 1 : 0, ...cell(p), k);
      const wg = new T.BufferGeometry(), wa = new Float32Array(wq); attr(wg, 'position', wa, 3); attr(wg, 'aQ', wa, 3); const wire = bare(new T.LineSegments(wg, mat(WIRE_VS, WIRE_FS, u, { transparent: true, depthWrite: false }))); wire.renderOrder = 4; group.add(wire);
      const lp = [], ll = [], li = []; { const r = rings[0], c = r.length; let t = 0; const len = r.map((v, i) => { const w = r[(i + 1) % c]; return Math.hypot(w.x - v.x, w.y - v.y); }), sum = len.reduce((a, b) => a + b, 0); for (let i = 0; i <= c; i++) { const v = r[i % c]; for (const s of [1, -1]) { lp.push(v.x * S, -.01, v.y * S); ll.push(v.ox, v.oy, t / sum, s); } if (i) li.push(i * 2 - 2, i * 2 - 1, i * 2, i * 2 - 1, i * 2 + 1, i * 2); t += len[i % c]; } }
      const kg = new T.BufferGeometry(); attr(kg, 'position', new Float32Array(lp), 3); attr(kg, 'aL', new Float32Array(ll), 4); kg.setIndex(li); const spark = bare(new T.Mesh(kg, mat(SPARK[0], SPARK[1], u, { side: T.DoubleSide }))); spark.renderOrder = 2; group.add(spark);
      const shade = bare(new T.Mesh(quad, mat(SHADE[0], SHADE[1], u, { transparent: true, depthWrite: false }))); shade.renderOrder = -6;
      group.position.set(q.x * S, 0, q.y * S); scene.add(group, hole, shade);
      const o = { group, steel, hole, sand, net, wire, spark, shade, u, grains: n, free() { scene.remove(group, hole, shade); [g, h, sgx, ng, wg, kg].forEach(x => x.dispose()); [steel, hole, sand, net, wire, spark, shade].forEach(x => x.material.dispose()); wave.dispose(); edge.dispose(); } }; return o;
    };

    /* ---------- strings: a strip that swings in one standing wave, with the last few moments left behind it ---------- */
    const STR_VS = `attribute vec4 aP; attribute vec3 aK; uniform vec4 uS; uniform vec3 uY; uniform float uWalk,uStill,uLong; varying float vV,vD,vE,vW,vS,vM;
      void main(){ float s=aK.x, e=aK.z, w=sin(TAU*.5*uY.z*s), a=uS.y*exp(-uS.x*1.15)*cos(max(0.,uS.x*13.-e*.62)); if(uStill>.5) a=0.; float sw=w*a, wd=mix(.80,1.75,uWalk);
        vec2 p=aP.xy+aP.zw*(sw*3.4*(1.-uWalk)+aK.y*wd*(e>.5?.42*(1.-uWalk)*min(1.,abs(a)*4.):1.)); float y=mix(uY.x,uY.y,smoothstep(0.,1.,s))+sw*.16*uWalk-e*.012; if(e<-.5){ p+=vec2(.60,.42)*y/${S}; y=uSeaY+.032; }
        if(e>.5&&e<2.5&&uWalk>0.){ float sd=e<1.5?1.:-1.; p=mix(p,aP.xy+aP.zw*(sw*3.4*(1.-uWalk)+sd*wd),uWalk); y=mix(y,mix(uY.x,uY.y,smoothstep(0.,1.,s))+sw*.16-(aK.y<0.?.22:0.),uWalk); }
        vec3 P=vec3(p.x*${S},y,p.y*${S}); vV=aK.y; vE=e; vS=s; vM=s*uLong; vW=water(P.xz); vec4 mv=viewMatrix*vec4(P,1.); vD=-mv.z; gl_Position=projectionMatrix*mv; }`;
    const STR_FS = `varying float vV,vD,vE,vW,vS,vM; uniform vec4 uS; uniform float uWalk; void main(){ if(vE<-.5){ gl_FragColor=vec4(INK,.26*(1.-smoothstep(.35,1.,abs(vV)))*(1.-vW)); return; }
        float f=fwidth(vV), r=smoothstep(.80-f,.80+f,abs(vV)), m=smoothstep(.10+f,.10-f,abs(vV)); vec3 c=vE>.5?mix(BONE,INK,.62-.13*vE):mix(vec3(.050,.058,.062),BONE*.86,max(r*mix(.35,1.,uWalk),m*uWalk*(.35+.65*exp(-uS.x*1.2)*uS.y))); { float q=abs(fract(vM/.17)-.5), g=fwidth(vM)/.17, k=clamp(1.6-g*2.2,0.,1.), ln=smoothstep(.36-g,.36+g,q)*k, ring=.35+.65*exp(-uS.x*1.2)*uS.y; vec3 d; if(vE>.5) d=mix(vec3(.075,.086,.09),BONE*.80,step(.72,vV))*(1.-.45*ln);
          else { float round_=1.-vV*vV; d=mix(vec3(.050,.058,.062),vec3(.34,.37,.375),round_*(.35+.65*exp(-pow((vV+.35)/.30,2.)))); d=mix(d,vec3(.018,.021,.023),ln*.9); d=mix(d,BONE*.95,r*mix(.35,1.,uWalk)); d=mix(d,BONE,(1.-ln)*ring*.30*smoothstep(.5,.0,abs(vV))); } c=mix(c,d,max(vE>.5?0.:1.,smoothstep(.35,.8,uWalk))); }
          gl_FragColor=vec4(fog(c,vD,vW)*uLit,1.); }`;
    L.addString = function (q) {
      const n = q.pts.length / 2, P = [], K = [], I = []; for (const e of [-1, 0, 1, 2, 3, 4]) { const b = P.length / 4; for (let i = 0; i < n; i++) { const a = Math.max(0, i - 1) * 2, c = Math.min(n - 1, i + 1) * 2, x = q.pts[c] - q.pts[a], y = q.pts[c + 1] - q.pts[a + 1], l = Math.hypot(x, y) || 1; for (const s of [1, -1]) { P.push(q.pts[i * 2], q.pts[i * 2 + 1], -y / l, x / l); K.push(i / (n - 1), s, e); } if (i) { const o = b + i * 2; I.push(o - 2, o - 1, o, o - 1, o + 1, o); } } }
      const g = new T.BufferGeometry(); attr(g, 'position', new Float32Array(P.length / 4 * 3), 3); attr(g, 'aP', new Float32Array(P), 4); attr(g, 'aK', new Float32Array(K), 3); g.setIndex(I); const u = { uS: { value: new V4(99, 0, 0, 0) }, uY: { value: new T.Vector3(.3, .3, 1) }, uLong: { value: q.len * S } }, m = bare(new T.Mesh(g, mat(STR_VS, STR_FS, u, { side: T.DoubleSide, transparent: true }))); m.renderOrder = -2; scene.add(m);
      return { mesh: m, u, free() { scene.remove(m); g.dispose(); m.material.dispose(); } };
    };

    /* ---------- stepping stones, where a gap is wider than a jump ---------- */
    L.addStone = function (x, z, y) {
      const loop = Array.from({ length: 28 }, (_, i) => [Math.cos(i / 28 * 6.2832) * 3.1, Math.sin(i / 28 * 6.2832) * 3.1]), { g } = slab([loop], 0, 0, .4, .3), m = bare(new T.Mesh(g, mat(STEEL_VS, STEEL_FS, { uWave: { value: null }, uGrid: { value: new T.Vector2(1, 1) }, uOrg: { value: new T.Vector3(0, 0, 1) }, uSize: { value: .8 }, uS: { value: new V4(99, 0, 0, 0) }, uFig: { value: new T.Vector3() }, uFlash: { value: 0 }, uBare: { value: 1 }, uTurn: { value: 0 } }, { side: T.DoubleSide }))); m.position.set(x, y, z); scene.add(m); return { mesh: m, free() { scene.remove(m); g.dispose(); m.material.dispose(); } };
    };

    /* ---------- one frame ---------- */
    // Soft dot edges leave holes in the picture's own alpha; one last triangle closes them, unless the page behind is meant to show.
    const seal = new T.Mesh(new T.PlaneGeometry(2, 2), new T.ShaderMaterial({ vertexShader: 'void main(){ gl_Position=vec4(position.xy,0.,1.); }', fragmentShader: 'void main(){ gl_FragColor=vec4(1.); }', depthTest: false, depthWrite: false, transparent: true, blending: T.CustomBlending, blendSrc: T.ZeroFactor, blendDst: T.OneFactor, blendSrcAlpha: T.OneFactor, blendDstAlpha: T.ZeroFactor })); seal.frustumCulled = false; const sealScene = new T.Scene(); sealScene.add(seal); const flat = new T.Camera(), sky = new T.Color(), bone = new T.Color(.914, .902, .863), haze = new T.Color(.070, .082, .088);
    L.size = (w, h, pr) => { renderer.setPixelRatio(pr); renderer.setSize(w, h, false); U.uPx.value = h * pr; L.w = w; L.h = h; };
    L.paper = on => { L.sheet = on; U.uAir.value = on ? 0 : 1; L.plane.material.transparent = !on; inkAll.visible = on && inkAll.visible; if (!on && !U.uArt.value) { U.uArt.value = art(); L.print = print(); } if (L.print) L.print.group.visible = !on; };
    // Where a hand is, in 3 mm patches: the rows of dots step aside for it and come back slowly.
    let hand = null, hv = null; L.hand = (h, dt) => {
      if (!h) return; const n = h.w * h.h; if (!hand) { hv = new Float32Array(n); hand = U.uHand.value = new T.DataTexture(new Uint8Array(n), h.w, h.h, T.RedFormat, T.UnsignedByteType); hand.unpackAlignment = 1; hand.minFilter = hand.magFilter = T.LinearFilter; }
      const d = hand.image.data; for (let i = 0; i < n; i++) { hv[i] += (h.v[i] - hv[i]) * Math.min(1, dt * (h.v[i] ? 9 : 2.2)); d[i] = hv[i] * 255; } hand.needsUpdate = true;
    };
    // The printed page fills itself in: the question marks become the wave you are hearing, and the empty plate beside them shows it moving.
    function print() {
      const P = window.N9_PAGE, k = P.w / 1080, X = v => (v * k - P.draw.x - P.draw.w / 2) * S, Z = v => (v * k - P.draw.y - P.draw.h / 2) * S, group = new T.Group(), c = document.createElement('canvas'); c.width = 512; c.height = 160; const x = c.getContext('2d'), tx = new T.CanvasTexture(c); tx.generateMipmaps = true; tx.minFilter = T.LinearMipmapLinearFilter; tx.anisotropy = 4;
      const u = { uTx: { value: tx }, uWhite: { value: new T.Vector3(.9, .9, .88) }, uOn: { value: 0 } }, g = new T.PlaneGeometry(144 * k * S, 45 * k * S); g.rotateX(-Math.PI / 2); const m = bare(new T.Mesh(g, mat('varying vec2 vU,vX; void main(){ vU=uv; vec4 w=modelMatrix*vec4(position,1.); vX=w.xz; gl_Position=projectionMatrix*viewMatrix*w; }', 'varying vec2 vU,vX; uniform sampler2D uTx; uniform vec3 uWhite; uniform float uOn; void main(){ vec2 e=smoothstep(vec2(0.),vec2(.07,.14),vU)*smoothstep(vec2(0.),vec2(.07,.14),1.-vU); float a=texture2D(uTx,vU).r; gl_FragColor=vec4(mix(uWhite,INK*uLit*1.6,a),e.x*e.y*uOn*(1.-water(vX))); }', u, { transparent: true, depthWrite: false }))); m.position.set(X(246), .02, Z(363)); m.renderOrder = -9; group.add(m);
      const N = 41, pg = new T.BufferGeometry(), pos = new Float32Array(N * 3); for (let i = 0; i < N; i++) pos.set([X(60 + 96 * (i + .5) / N), .03, Z(348)], i * 3); attr(pg, 'position', pos, 3); const w = { uW: { value: Array.from({ length: 6 }, () => new V4()) } };
      const pts = bare(new T.Points(pg, mat(DOT + 'uniform vec4 uW[6]; void main(){ vec3 P=position; float s=(P.x-(' + X(60).toFixed(4) + '))/' + (96 * k * S).toFixed(4) + ', a=0.; for(int i=0;i<6;i++) a+=uW[i].y*sin(s*uW[i].x+uW[i].z); a*=sin(s*3.14159); P.z+=clamp(a,-1.,1.)*' + (40 * k * S).toFixed(4) + '; grain(P,.11*(1.-water(P.xz))); }', 'varying float vPx,vK,vD; void main(){ vec2 q=gl_PointCoord*2.-1.; float a=clamp((1.-length(q)*(vPx+1.)/vPx)*vPx*.5+.5,0.,1.)*vK; gl_FragColor=vec4(BONE*uLit,a); }', w, { transparent: true, depthWrite: false }))); pts.renderOrder = -9; group.add(pts); scene.add(group);
      let was = ''; return { group, show(txt, waves, white, fade) { if (txt !== was && txt) { was = txt; x.fillStyle = '#000'; x.fillRect(0, 0, 512, 160); x.fillStyle = '#fff'; x.font = '400 ' + (34.2 * 512 / 144).toFixed(0) + 'px "Martian Mono",ui-monospace,Menlo,monospace'; x.textBaseline = 'alphabetic'; x.fillText(txt, (181 - 174) * 512 / 144, (376 - 340.5) * 160 / 45); tx.needsUpdate = true; } if (white) u.uWhite.value.fromArray(white); u.uOn.value += ((txt ? 1 : 0) - u.uOn.value) * .2; group.visible = fade > .01; waves.forEach((q, i) => w.uW.value[i].set(q[0], q[1] * fade, q[2], 0)); for (let i = waves.length; i < 6; i++) w.uW.value[i].set(0, 0, 0, 0); } };
    }
    // How far each spot of the printed sheet is from anything printed on it, so the rows of dots flow around the type.
    function art() {
      const P = window.N9_PAGE, w = P.aw, h = P.ah, d = new Uint8Array(w * h).fill(255), t = new T.DataTexture(d, w, h, T.RedFormat, T.UnsignedByteType); t.unpackAlignment = 1; t.minFilter = t.magFilter = T.LinearFilter; t.needsUpdate = true; const im = new Image();
      im.onload = () => { const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d'); x.drawImage(im, 0, 0, w, h); const p = x.getImageData(0, 0, w, h).data, m = new Uint8Array(w * h), k = P.w / w; for (let i = 0; i < w * h; i++) m[i] = p[i * 4] < 196 ? 1 : 0; for (let y = Math.floor((P.qr.y - 8) / k); y < (P.qr.y + P.qr.size + 8) / k; y++) for (let X = Math.floor((P.qr.x - 8) / k); X < (P.qr.x + P.qr.size + 8) / k; X++) if (y >= 0 && X >= 0 && X < w) m[y * w + X] = 1; const D = N9.near(m, w, h); for (let i = 0; i < w * h; i++) d[i] = Math.min(255, D[i] * k / 16 * 255); t.needsUpdate = true; }; im.src = P.art; return t;
    }
    L.draw = (skyK, eye) => {
      if (L.sheet) renderer.setClearColor(sky.copy(bone).lerp(haze, skyK), 1); else renderer.setClearColor(haze, skyK); L.plane.visible = L.sheet || U.uSea.value > 0; renderer.clear(); if (!L.sheet && !eye && !U.uSea.value) return;
      if (eye) { camera.matrixAutoUpdate = false; camera.matrixWorldAutoUpdate = false; camera.matrixWorldInverse.fromArray(eye.view); camera.matrixWorld.copy(camera.matrixWorldInverse).invert(); camera.matrix.copy(camera.matrixWorld); camera.projectionMatrix.fromArray(eye.proj); camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert(); L.eyed = true; }
      else if (L.eyed) { camera.matrixAutoUpdate = camera.matrixWorldAutoUpdate = true; camera.updateProjectionMatrix(); L.eyed = false; }
      U.uLens.value = camera.projectionMatrix.elements[5]; renderer.render(scene, camera); if (L.sheet || skyK > .98) renderer.render(sealScene, flat);
    };
    return L;
  };
})();

;
/* Page 09, part 4: the eye. Finds the printed page in a camera picture and says exactly where it lies, in 3D.
   No library and no server: the picture never leaves the phone.
   1. find: the three square eyes of the QR code by their 1:1:3:1:1 stripes, then every one of its 841 cells has to agree. The code that opened the page is the anchor.
   2. hold: about fifty small patches of the page's own artwork are looked up again in every frame, and the pose that explains them best wins. A hand over part of the page only hides some.
   3. ink: the blank area is straightened out, evened out for shadow, and whatever is darker than the paper around it is ink.
   Page: millimetres, x right, y down. Camera: x right, y down, z away. A pose is [R (9, row by row), t (3)] with p_cam = R p_page + t. */
(function () {
  'use strict';
  const G = typeof window !== 'undefined' ? window : globalThis, N9 = G.N9 = G.N9 || {}, E = N9.Eye = {};

  /* ---------- Small maths ---------- */
  const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], norm = a => { const l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
  const mul = (A, B) => { const C = new Array(9); for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) C[i * 3 + j] = A[i * 3] * B[j] + A[i * 3 + 1] * B[3 + j] + A[i * 3 + 2] * B[6 + j]; return C; };
  // Rotation from a small turn vector.
  const turn = w => { const a = Math.hypot(w[0], w[1], w[2]); if (a < 1e-12) return [1, -w[2], w[1], w[2], 1, -w[0], -w[1], w[0], 1]; const k = [w[0] / a, w[1] / a, w[2] / a], s = Math.sin(a), c = Math.cos(a), t = 1 - c; return [c + k[0] * k[0] * t, k[0] * k[1] * t - k[2] * s, k[0] * k[2] * t + k[1] * s, k[1] * k[0] * t + k[2] * s, c + k[1] * k[1] * t, k[1] * k[2] * t - k[0] * s, k[2] * k[0] * t - k[1] * s, k[2] * k[1] * t + k[0] * s, c + k[2] * k[2] * t]; };
  // Solve A x = b, n small, symmetric positive. A is overwritten.
  const chol = (A, b, n) => { for (let i = 0; i < n; i++) for (let j = 0; j <= i; j++) { let s = A[i * n + j]; for (let k = 0; k < j; k++) s -= A[i * n + k] * A[j * n + k]; if (i === j) { if (s <= 1e-12) return null; A[i * n + i] = Math.sqrt(s); } else A[i * n + j] = s / A[j * n + j]; } const x = b.slice(); for (let i = 0; i < n; i++) { for (let k = 0; k < i; k++) x[i] -= A[i * n + k] * x[k]; x[i] /= A[i * n + i]; } for (let i = n - 1; i >= 0; i--) { for (let k = i + 1; k < n; k++) x[i] -= A[k * n + i] * x[k]; x[i] /= A[i * n + i]; } return x; };
  // Flat-to-flat mapping through four or more point pairs.
  E.homography = (src, dst) => {
    const n = src.length; let mx = 0, my = 0, ms = 0; for (const p of src) { mx += p[0] / n; my += p[1] / n; } for (const p of src) ms += Math.hypot(p[0] - mx, p[1] - my) / n; let ux = 0, uy = 0, us = 0; for (const p of dst) { ux += p[0] / n; uy += p[1] / n; } for (const p of dst) us += Math.hypot(p[0] - ux, p[1] - uy) / n;
    const A = new Array(64).fill(0), b = new Array(8).fill(0); for (let i = 0; i < n; i++) { const X = (src[i][0] - mx) / ms, Y = (src[i][1] - my) / ms, u = (dst[i][0] - ux) / us, v = (dst[i][1] - uy) / us; for (const [r, y] of [[[X, Y, 1, 0, 0, 0, -u * X, -u * Y], u], [[0, 0, 0, X, Y, 1, -v * X, -v * Y], v]]) for (let j = 0; j < 8; j++) { b[j] += r[j] * y; for (let k = 0; k <= j; k++) A[j * 8 + k] += r[j] * r[k]; } }
    for (let j = 0; j < 8; j++) A[j * 8 + j] += 1e-9; const h = chol(A, b, 8); if (!h) return null; const N = [h[0], h[1], h[2], h[3], h[4], h[5], h[6], h[7], 1], D = [us, 0, ux, 0, us, uy, 0, 0, 1], S = [1 / ms, 0, -mx / ms, 0, 1 / ms, -my / ms, 0, 0, 1], H = mul(mul(D, N), S), k = 1 / H[8]; return H.map(v => v * k);
  };
  // The same, dropping points that do not go along with the rest.
  E.fitH = (X, U) => { let a = X, b = U, H = null, err = 0; for (let i = 0; i < 5; i++) { H = E.homography(a, b); if (!H) return null; const e = X.map((p, k) => { const m = E.map(H, p[0], p[1]); return Math.hypot(m[0] - U[k][0], m[1] - U[k][1]); }); err = e.slice().sort((x, y) => x - y)[e.length >> 1]; const lim = Math.max(.7, 3.2 * err), keep = e.map(v => v < lim); a = X.filter((_, k) => keep[k]); b = U.filter((_, k) => keep[k]); if (a.length < 8) return null; } return { H, X: a, U: b, err }; };
  E.map = (H, x, y) => { const w = H[6] * x + H[7] * y + H[8]; return [(H[0] * x + H[1] * y + H[2]) / w, (H[3] * x + H[4] * y + H[5]) / w]; };
  // The mapping a pose makes of the page, in pixels. c: { f, cx, cy }.
  E.pageH = (P, c) => { const R = P.R, t = P.t; return [c.f * R[0] + c.cx * R[6], c.f * R[1] + c.cx * R[7], c.f * t[0] + c.cx * t[2], c.f * R[3] + c.cy * R[6], c.f * R[4] + c.cy * R[7], c.f * t[1] + c.cy * t[2], R[6], R[7], t[2]]; };
  E.poseOf = (H, c) => {
    const a = [(H[0] - c.cx * H[6]) / c.f, (H[3] - c.cy * H[6]) / c.f, H[6]], b = [(H[1] - c.cx * H[7]) / c.f, (H[4] - c.cy * H[7]) / c.f, H[7]], d = [(H[2] - c.cx * H[8]) / c.f, (H[5] - c.cy * H[8]) / c.f, H[8]];
    let s = 2 / (Math.hypot(...a) + Math.hypot(...b)); if (d[2] < 0) s = -s; const r1 = a.map(v => v * s), r2 = b.map(v => v * s), n = norm(cross(r1, r2)), m = norm([r1[0] + r2[0], r1[1] + r2[1], r1[2] + r2[2]]), q = norm(cross(n, m)), h = Math.SQRT1_2, x = [h * (m[0] - q[0]), h * (m[1] - q[1]), h * (m[2] - q[2])], y = [h * (m[0] + q[0]), h * (m[1] + q[1]), h * (m[2] + q[2])];
    return { R: [x[0], y[0], n[0], x[1], y[1], n[1], x[2], y[2], n[2]], t: d.map(v => v * s) };
  };
  // Best pose for page points X and where they were seen U. wide: how far off (px) a point may be at the start, 0 = trust them all. Outliers fade out. Returns { P, err (px, typical), good }.
  E.solve = (P, X, U, c, its, wide) => {
    const n = X.length, e = new Float64Array(n), A = new Float64Array(36), J = new Float64Array(12); let R = P.R.slice(), t = P.t.slice(), s = 1, lam = 1e-4, good = 0;
    const at = (R, t, i) => { const x = X[i][0], y = X[i][1], a = R[0] * x + R[1] * y, b = R[3] * x + R[4] * y, d = R[6] * x + R[7] * y, z = d + t[2]; return [a, b, d, z, U[i][0] - (c.f * (a + t[0]) / z + c.cx), U[i][1] - (c.f * (b + t[1]) / z + c.cy)]; };
    const measure = (R, t) => { for (let i = 0; i < n; i++) { const q = at(R, t, i); e[i] = q[3] > 0 ? Math.hypot(q[4], q[5]) : 1e4; } }, cost = lim => { let k = 0; for (let i = 0; i < n; i++) if (!wide) k += e[i] * e[i]; else { const v = Math.min(1, e[i] / lim), w = 1 - v * v; k += 1 - w * w * w; } return k; }, mid = () => Float64Array.from(e).sort()[n >> 1];
    measure(R, t);
    for (let it = 0; it < its; it++) {
      if (it < 3 || it % 2 === 0) s = Math.max(.35, Math.min(it < 2 && wide ? wide : 1e9, 1.48 * mid())); const lim = 3.6 * s, g = new Array(6).fill(0), k0 = cost(lim); A.fill(0); good = 0;
      for (let i = 0; i < n; i++) {
        if (wide && e[i] > lim) continue; good++; const v0 = 1 - (e[i] / lim) ** 2, w = wide ? v0 * v0 : 1, [a, b, d, z, ex, ey] = at(R, t, i), k = c.f / z, u = (a + t[0]) / z, v = (b + t[1]) / z;
        J[0] = -u * b * k; J[1] = (d + u * a) * k; J[2] = -b * k; J[3] = k; J[4] = 0; J[5] = -u * k; J[6] = (-d - v * b) * k; J[7] = v * a * k; J[8] = a * k; J[9] = 0; J[10] = k; J[11] = -v * k;
        for (let j = 0; j < 6; j++) { g[j] += w * (J[j] * ex + J[6 + j] * ey); for (let l = 0; l <= j; l++) A[j * 6 + l] += w * (J[j] * J[l] + J[6 + j] * J[6 + l]); }
      }
      if (good < 4) return null; let done = false, went = false;
      for (let tr = 0; tr < 6; tr++) { const B = Float64Array.from(A); for (let j = 0; j < 6; j++) B[j * 7] *= 1 + lam; const d = chol(B, g, 6); if (!d) { lam = Math.max(1e-6, lam * 10); continue; } const R1 = mul(turn(d), R), t1 = [t[0] + d[3], t[1] + d[4], t[2] + d[5]]; if (t1[2] > 0) { measure(R1, t1); if (cost(lim) <= k0) { R = R1; t = t1; lam = Math.max(1e-7, lam * .2); went = true; done = Math.hypot(d[0], d[1], d[2]) < 2e-5 && Math.hypot(d[3], d[4], d[5]) < 2e-5 * t[2]; break; } } lam = Math.max(1e-6, lam * 10); }
      if (!went) { measure(R, t); break; } if (done && it > 2) break;
    }
    measure(R, t); const err = mid(); good = 0; for (let i = 0; i < n; i++) if (e[i] < Math.max(1.6, 5.3 * err)) good++;
    const o = norm([R[0], R[3], R[6]]), y0 = [R[1], R[4], R[7]], k = dot(o, y0), y1 = norm([y0[0] - k * o[0], y0[1] - k * o[1], y0[2] - k * o[2]]), z1 = cross(o, y1);
    return { P: { R: [o[0], y1[0], z1[0], o[1], y1[1], z1[1], o[2], y1[2], z1[2]], t }, err, good, e };
  };
  // A flat page seen from far away has a twin that tilts the other way and looks almost the same.
  E.twin = P => { const n = [P.R[2], P.R[5], P.R[8]], v = norm(P.t), k = 2 * dot(v, n), m = [k * v[0] - n[0], k * v[1] - n[1], k * v[2] - n[2]], ax = cross(n, m), s = Math.hypot(...ax), a = Math.atan2(s, dot(n, m)); return s < 1e-6 ? P : { R: mul(turn(ax.map(q => q / s * a)), P.R), t: P.t.slice() }; };

  /* ---------- Pictures ---------- */
  E.half = (g, w, h, o) => { const W = w >> 1, H = h >> 1, d = o && o.length === W * H ? o : new Uint8Array(W * H); for (let y = 0, k = 0; y < H; y++) for (let x = 0, i = y * 2 * w; x < W; x++, k++, i += 2) d[k] = (g[i] + g[i + 1] + g[i + w] + g[i + w + 1] + 2) >> 2; return d; };
  // From camera colours to one grey: mostly green, where black on lime and black on paper both stand out.
  E.grey = (rgba, n, o) => { const g = o && o.length === n ? o : new Uint8Array(n); for (let i = 0, j = 0; i < n; i++, j += 4) g[i] = (rgba[j] * 3 + rgba[j + 1] * 12 + rgba[j + 2]) >> 4; return g; };
  const smp = (g, w, h, x, y) => { if (!(x >= 0 && y >= 0 && x < w - 1 && y < h - 1)) return -1; const i = x | 0, j = y | 0, u = x - i, v = y - j, o = j * w + i; return (g[o] * (1 - u) + g[o + 1] * u) * (1 - v) + (g[o + w] * (1 - u) + g[o + w + 1] * u) * v; };

  /* ---------- 1. Find ---------- */
  E.finders = function (g, w, h) {
    // Halfway between the darkest and the brightest nearby, in 16 px tiles.
    const B = 16, bw = Math.ceil(w / B), bh = Math.ceil(h / B), lo = new Uint8Array(bw * bh).fill(255), hi = new Uint8Array(bw * bh), mid = new Uint8Array(bw * bh);
    for (let y = 0; y < h; y += 2) { const r = ((y / B) | 0) * bw, o = y * w; for (let x = 0; x < w; x += 2) { const b = r + ((x / B) | 0), v = g[o + x]; if (v < lo[b]) lo[b] = v; if (v > hi[b]) hi[b] = v; } }
    for (let y = 0; y < bh; y++) for (let x = 0; x < bw; x++) { let a = 255, b = 0; for (let j = Math.max(0, y - 2); j <= Math.min(bh - 1, y + 2); j++) for (let i = Math.max(0, x - 2); i <= Math.min(bw - 1, x + 2); i++) { const o = j * bw + i; if (lo[o] < a) a = lo[o]; if (hi[o] > b) b = hi[o]; } mid[y * bw + x] = b - a < 34 ? 0 : (a + b) >> 1; }
    E.finders.mid = mid; E.finders.bw = bw; const dark = (x, y) => g[y * w + x] < mid[((y / B) | 0) * bw + ((x / B) | 0)], C = [], run = new Int32Array(5);
    const fits = r => { const m = (r[0] + r[1] + r[2] + r[3] + r[4]) / 7, t = m < 3 ? .5 + m * .5 : m * .6; return m > 1.1 && Math.abs(r[0] - m) < t && Math.abs(r[1] - m) < t && Math.abs(r[2] - 3 * m) < 2.2 * t && Math.abs(r[3] - m) < t && Math.abs(r[4] - m) < t ? m : 0; };
    // Walk out from a middle along one direction and read the five stripes.
    const probe = (x, y, dx, dy, far) => { const r = [0, 0, 0, 0, 0]; const walk = s => { let X = x, Y = y, k = 2, n = 0, i = 0; for (;;) { X += dx * s; Y += dy * s; if (X < 0 || Y < 0 || X >= w || Y >= h || ++i > far) return k === (s > 0 ? 4 : 0) ? n : -1; const d = dark(X, Y), want = k % 2 === 0; if (d !== want) { if (k === (s > 0 ? 4 : 0)) return n; k += s > 0 ? 1 : -1; } r[k]++; n++; } }; if (!dark(x, y)) return null; r[2] = 1; const a = walk(1), b = walk(-1); if (a < 0 || b < 0) return null; const m = fits(r); if (!m) return null; return { m, c: ((a - r[4] - r[3]) - (b - r[0] - r[1])) / 2 }; };
    for (let y = 2; y < h; y += 2) {
      let k = 0, n = 0, was = dark(0, y); run.fill(0);
      for (let x = 0; x <= w; x++) {
        const d = x < w && dark(x, y); if (d === was && x < w) { n++; continue; }
        run[0] = run[1]; run[1] = run[2]; run[2] = run[3]; run[3] = run[4]; run[4] = n; k++;
        if (was && k > 4 && fits(run)) {
          let cx = Math.round(x - run[4] - run[3] - run[2] / 2 - .5), cy = y; const far = n * 14 + 20, v = probe(cx, cy, 0, 1, far); if (v) { cy = Math.round(cy + v.c); const q = cy >= 0 && cy < h && probe(cx, cy, 1, 0, far); if (q) { const X = cx + q.c, m = (v.m + q.m) / 2; { let near = null; for (const c of C) if (Math.hypot(c.x - X, c.y - cy) < 2.5 * Math.max(m, c.m)) near = c; if (near) { near.x = (near.x * near.n + X) / (near.n + 1); near.y = (near.y * near.n + cy) / (near.n + 1); near.m = (near.m * near.n + m) / (near.n + 1); near.v = (near.v * near.n + v.m) / (near.n + 1); near.n++; } else C.push({ x: X, y: cy, m, v: v.m, n: 1 }); } } }
        }
        was = d; n = 1;
      }
    }
    const sure = c => Math.min(1, c.n / Math.max(1, 1.3 * c.v)) + .02 * c.m; return C.sort((a, b) => sure(b) - sure(a)).slice(0, 36);
  };
  // How many of the code's cells agree. H maps cells to pixels.
  E.agree = function (g, w, h, H, M) {
    const S = M.length, v = new Float32Array(S * S); let a = 0, an = 0, b = 0, bn = 0; for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) { const p = E.map(H, x + .5, y + .5), q = smp(g, w, h, p[0] - .5, p[1] - .5); if (q < 0) return 0; v[y * S + x] = q; if (M[y][x]) { a += q; an++; } else { b += q; bn++; } }
    a /= an; b /= bn; if (b - a < 16) return 0; const mid = (a + b) / 2; let ok = 0; for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) if ((v[y * S + x] < mid) === !!M[y][x]) ok++; return ok / (S * S);
  };
  // codes: [{ M }]. Returns { code, H (cells to pixels), score } or null.
  E.find = function (g, w, h, codes) {
    const C = E.finders(g, w, h); let best = null; E.seen = C.length; const F = E.finders, mid = p => F.mid[((p[1] / 16) | 0) * F.bw + ((p[0] / 16) | 0)];
    for (let i = 0; i < C.length; i++) for (let j = 0; j < C.length; j++) for (let k = j + 1; k < C.length; k++) {
      if (i === j || i === k) continue; const A = C[i]; let B = C[j], D = C[k]; const m = (A.m + B.m + D.m) / 3; if (Math.max(A.m, B.m, D.m) > 1.9 * Math.min(A.m, B.m, D.m)) continue;
      let ax = B.x - A.x, ay = B.y - A.y, bx = D.x - A.x, by = D.y - A.y, cr = ax * by - ay * bx; if (cr < 0) { [B, D] = [D, B];[ax, ay, bx, by] = [bx, by, ax, ay]; cr = -cr; }
      const la = Math.hypot(ax, ay), lb = Math.hypot(bx, by), sn = cr / (la * lb); if (sn < .4 || la > 3.4 * lb || lb > 3.4 * la) continue;
      for (let ci = 0; ci < codes.length; ci++) {
        const M = codes[ci].M, S = M.length, q = S - 7; if (la / q < m * .35 || la / q > m * 2.2) continue;
        // From close by and at a slant the far side of the code is smaller than the near side. How much smaller each eye looks says how much further away it is; second try: a flat view.
        const wb = Math.pow(A.m / B.m, 2 / 3), wd = Math.pow(A.m / D.m, 2 / 3); for (const [Wb, Wd] of Math.abs(wb - 1) + Math.abs(wd - 1) > .04 ? [[wb, wd], [1, 1]] : [[1, 1]]) {
        const at = (u, v) => { u /= q; v /= q; const z = 1 + (Wb - 1) * u + (Wd - 1) * v; return [(A.x + (Wb * B.x - A.x) * u + (Wd * D.x - A.x) * v) / z, (A.y + (Wb * B.y - A.y) * u + (Wd * D.y - A.y) * v) / z]; };
        // Cheap test first: do all three eyes look like eyes along these directions?
        let ok = 0; for (const [U, V] of [[0, 0], [q, 0], [0, q]]) for (let v = -3; v <= 3; v++) for (let u = -3; u <= 3; u++) { const p = at(U + u, V + v), z = smp(g, w, h, p[0], p[1]), k = Math.max(Math.abs(u), Math.abs(v)); if (z >= 0 && (z < mid(p)) === (k !== 2)) ok++; } if (ok < 112) continue;
        // Flat guess for the small fourth square, then look for it: black, white ring, black ring.
        const a0 = S - 6.5 - 3.5; let top = -1, P = null; const R = 5, st = .34;
        for (let y = -R; y <= R; y += st) for (let x = -R; x <= R; x += st) { let s = 0, n = 0; for (let v = -2; v <= 2; v++) for (let u = -2; u <= 2; u++) { const p = at(a0 + x + u, a0 + y + v), z = smp(g, w, h, p[0], p[1]); if (z < 0) { n = 0; break; } const dk = Math.max(Math.abs(u), Math.abs(v)) !== 1; s += dk ? -z / 17 : z / 8; n++; } if (n && s > top) { top = s; P = at(a0 + x, a0 + y); } }
        const src = [[3.5, 3.5], [S - 3.5, 3.5], [3.5, S - 3.5]], dst = [[A.x + .5, A.y + .5], [B.x + .5, B.y + .5], [D.x + .5, D.y + .5]], far = at(q, q), tries = [E.homography([...src, [S - 3.5, S - 3.5]], [...dst, [far[0] + .5, far[1] + .5]])]; if (P) tries.unshift(E.homography([...src, [S - 6.5, S - 6.5]], [...dst, [P[0] + .5, P[1] + .5]]));
        for (const H of tries) { if (!H) continue; const s = E.agree(g, w, h, H, M); if (s > (best ? best.score : .8)) best = { code: ci, H, score: s }; }
        if (best && best.score > .96) break; }
      }
      if (best && best.score > .96) return best;
    }
    return best;
  };

  /* ---------- 2. Hold ---------- */
  /* page: { w, h (mm), art: Uint8Array grey, aw, ah, qr: { x, y, size, M }, draw: { x, y, w, h } }. Picks the patches worth looking for: corners in the artwork, spread out. */
  E.prepare = function (page, want) {
    const A = page.art, w = page.aw, h = page.ah, s = w / page.w, c = [], r = Math.round(2.6 * s); page.s = s;
    const gx = new Float32Array(w * h), gy = new Float32Array(w * h); for (let y = 1; y < h - 1; y++) for (let x = 1; x < w - 1; x++) { const o = y * w + x; gx[o] = A[o + 1] - A[o - 1]; gy[o] = A[o + w] - A[o - w]; }
    for (let y = r + 2; y < h - r - 2; y += 2) for (let x = r + 2; x < w - r - 2; x += 2) { const X = x / s, Y = y / s, d = page.draw; if (d && X > d.x - 3 && X < d.x + d.w + 3 && Y > d.y - 3 && Y < d.y + d.h + 3) continue; let a = 0, b = 0, e = 0; for (let j = -r; j <= r; j += 2) for (let i = -r; i <= r; i += 2) { const o = (y + j) * w + x + i; a += gx[o] * gx[o]; b += gy[o] * gy[o]; e += gx[o] * gy[o]; } const q = (a + b) / 2 - Math.hypot((a - b) / 2, e); if (q > 0) c.push([q, X, Y]); }
    c.sort((a, b) => b[0] - a[0]); const out = [], max = c.length ? c[0][0] : 0; want = want || 56;
    for (let gap = 26; gap >= 6 && out.length < want; gap *= .72) for (const p of c) { if (out.length >= want) break; if (p[0] < max * .02) break; if (out.every(q => Math.hypot(q[0] - p[1], q[1] - p[2]) >= gap)) out.push([p[1], p[2]]); }
    page.spots = out; const q = page.qr; page.inner = []; for (let y = 0; y < 6; y++) for (let x = 0; x < 6; x++) page.inner.push([q.x + q.size * (x + .5) / 6, q.y + q.size * (y + .5) / 6]); return page;
  };
  const K = 5, NP = (2 * K + 1) ** 2, tp = new Float32Array(NP);
  // Look for one patch near where the pose says it should be. Returns [u, v, likeness] or null. lv: picture size, 1 or .5.
  function look(g, w, h, page, H, X, Y, lv, rad) {
    const o = E.map(H, X, Y), e = .5, a = E.map(H, X + e, Y), b = E.map(H, X, Y + e), ax = (a[0] - o[0]) / e * lv, ay = (a[1] - o[1]) / e * lv, bx = (b[0] - o[0]) / e * lv, by = (b[1] - o[1]) / e * lv, det = ax * by - ay * bx; if (Math.abs(det) < .02) return null;
    const ux = o[0] * lv - .5, uy = o[1] * lv - .5, cx = Math.round(ux), cy = Math.round(uy); if (cx < K + rad + 1 || cy < K + rad + 1 || cx > w - K - rad - 2 || cy > h - K - rad - 2) return null;
    const A = page.art, aw = page.aw, ah = page.ah, s = page.s, ia = by / det, ib = -bx / det, ic = -ay / det, id = ax / det, fx = cx - ux, fy = cy - uy; let k = 0, m = 0, q = 0;
    // One camera pixel can cover several artwork pixels: average a few.
    const foot = Math.max(Math.hypot(ia, ic), Math.hypot(ib, id)) * s, ns = foot > 1.7 ? 2 : 1;
    for (let j = -K; j <= K; j++) for (let i = -K; i <= K; i++) { let v = 0; for (let n = 0; n < ns * ns; n++) { const di = i + fx + (ns > 1 ? (n & 1 ? .25 : -.25) : 0), dj = j + fy + (ns > 1 ? (n & 2 ? .25 : -.25) : 0), z = smp(A, aw, ah, (X + ia * di + ib * dj) * s - .5, (Y + ic * di + id * dj) * s - .5); v += z < 0 ? 255 : z; } v /= ns * ns; tp[k++] = v; m += v; q += v * v; }
    m /= NP; const sd = Math.sqrt(q / NP - m * m); if (sd < 9) return null; for (let i = 0; i < NP; i++) tp[i] = (tp[i] - m) / (sd * NP);
    let best = -1, bx0 = 0, by0 = 0; const W = 2 * rad + 1, sc = look.sc && look.sc.length >= W * W ? look.sc : (look.sc = new Float32Array(W * W));
    for (let dy = -rad; dy <= rad; dy++) for (let dx = -rad; dx <= rad; dx++) { let sm = 0, sq = 0, sx = 0, n = 0; for (let j = -K; j <= K; j++) { let p = (cy + dy + j) * w + cx + dx - K; for (let i = 0; i < 2 * K + 1; i++, p++, n++) { const v = g[p]; sm += v; sq += v * v; sx += v * tp[n]; } } const mv = sm / NP, vr = sq / NP - mv * mv, r = vr > 12 ? sx / Math.sqrt(vr) : 0; sc[(dy + rad) * W + dx + rad] = r; if (r > best) { best = r; bx0 = dx; by0 = dy; } }
    if (best < .55 || Math.abs(bx0) === rad || Math.abs(by0) === rad) return null; const i0 = (by0 + rad) * W + bx0 + rad, sub = (l, c0, r) => { const d = l - 2 * c0 + r; return d < -1e-6 ? Math.max(-.5, Math.min(.5, .5 * (l - r) / d)) : 0; };
    return [(cx + bx0 + sub(sc[i0 - 1], best, sc[i0 + 1]) + .5) / lv, (cy + by0 + sub(sc[i0 - W], best, sc[i0 + W]) + .5) / lv, best];
  }
  E.look = look;

  // The lens is unknown. A tilted page gives it away: its two sides must come out square and equally long. b says how much this view can tell.
  function lensOf(H, c) { const a = H[0] - c.cx * H[6], d = H[3] - c.cy * H[6], b = H[1] - c.cx * H[7], e = H[4] - c.cy * H[7], n = 1 / Math.sqrt(a * a + d * d + b * b + e * e), L = Math.max(c.cx, c.cy) * 2, p = H[6] * n * L, q = H[7] * n * L, a1 = (a * b + d * e) * n * n, b1 = p * q, a2 = (a * a + d * d - b * b - e * e) * n * n, b2 = p * p - q * q, A = -(a1 * b1 + a2 * b2), B = b1 * b1 + b2 * b2; return B > 0 ? { f: Math.sqrt(Math.max(.2, A / B)) * L, a: A, b: B } : null; }

  /* One camera's worth of state. step(grey, w, h) each frame. */
  E.Tracker = function (pages, o) {
    const T = { P: null, page: null, miss: 0, f: 0, ok: false, err: 0, good: 0, found: 0, sumAB: 0, sumBB: 0, prev: null, vel: null }; o = o || {}; let half = null; pages.forEach(p => { if (!p.spots) E.prepare(p); });
    const refine = (P, page, g, w, h, c, list) => {   // list: [level, radius, spots]
      let r = null; for (const [lv, rad, spots] of list) { const H = E.pageH(P, c), X = [], U = [], G = lv < 1 ? half : g, W = lv < 1 ? w >> 1 : w, Hh = lv < 1 ? h >> 1 : h; let sum = 0; for (const s of spots) { const q = look(G, W, Hh, page, H, s[0], s[1], lv, rad); if (q) { X.push(s); U.push(q); sum += q[2]; } } if (X.length < 6) return null; r = E.solve(P, X, U, c, 9, lv < 1 ? 5 : 3); if (!r || r.good < 6) return null; P = r.P; r.X = X; r.U = U; r.like = sum / X.length; } return r;
    };
    T.step = function (g, w, h) {
      if (!T.f || T.w !== w || T.h !== h) { T.f = T.f && T.w ? T.f * Math.max(w, h) / Math.max(T.w, T.h) : (o.f || .75) * Math.max(w, h); T.w = w; T.h = h; T.P = null; } half = E.half(g, w, h, half); const c = T.c = { f: T.f, cx: w / 2, cy: h / 2 }; let r = null;
      if (T.P) {
        // Where the hand was heading, half trusted.
        let P = T.P; if (T.vel && !T.miss) P = { R: mul(turn(T.vel.w.map(v => v * .7)), P.R), t: P.t.map((v, i) => v + T.vel.t[i] * .7) };
        const pg = T.page, far = pg.spots.filter((s, i) => i % 2 === 0); r = refine(P, pg, g, w, h, c, [[.5, 7, far], [1, 4, pg.spots], [1, 2, pg.spots]]) || refine(T.P, pg, g, w, h, c, [[.5, 11, pg.spots], [1, 4, pg.spots], [1, 2, pg.spots]]);
        if (r && (r.good < 10 || r.good < r.X.length * .45 || r.like < .62)) r = null;
        if (!r && ++T.miss > (o.keep || 3)) { T.P = null; T.vel = null; T.ok = false; }
      }
      if (!T.P) {
        const q = E.find(g, w, h, pages.map(p => p.qr)); T.score = q ? q.score : 0;
        if (q) {
          const pg = pages[q.code], S = pg.qr.M.length, k = pg.qr.size / S, X = [], U = []; for (let y = 0; y <= S; y += S / 4) for (let x = 0; x <= S; x += S / 4) { X.push([pg.qr.x + x * k, pg.qr.y + y * k]); U.push(E.map(q.H, x, y)); } let H = E.homography(X, U), best = null; T.age = 0;
          // From the code outwards, as a flat-to-flat mapping, so an unknown lens cannot spoil it: each wider ring of patches steadies the next.
          const mx = pg.qr.x + pg.qr.size / 2, my = pg.qr.y + pg.qr.size / 2, by = pg.spots.slice().sort((a, b) => Math.hypot(a[0] - mx, a[1] - my) - Math.hypot(b[0] - mx, b[1] - my)), N = by.length; let fit = null, seen = 0;
          for (const [part, lv, rad] of [[0, 1, 4], [0, 1, 3], [0, 1, 2], [.3, 1, 5], [.5, 1, 6], [.72, .5, 6], [1, .5, 7], [1, 1, 4], [1, 1, 2]]) {
            if (!H) break; const a = [], b = [], im = lv < 1 ? half : g, W = lv < 1 ? w >> 1 : w, Hh = lv < 1 ? h >> 1 : h; seen = 0; let like = 0; for (const s of part ? by.slice(0, Math.round(N * part)).concat(pg.inner.filter((_, i) => i % 3 === 0)) : pg.inner) { const o = E.map(H, s[0], s[1]); if (o[0] > 14 && o[1] > 14 && o[0] < w - 14 && o[1] < h - 14) seen++; const m = look(im, W, Hh, pg, H, s[0], s[1], lv, rad); if (m) { a.push(s); b.push(m); like += m[2]; } }
            if (a.length < 10) { H = null; break; } fit = E.fitH(a, b); if (!fit) { H = null; break; } fit.like = like / a.length; H = fit.H;
          }
          if (H && fit && fit.X.length >= 14 && fit.X.length > seen * .45 && fit.err < 1.2) {
            const L = Math.max(w, h), k = lensOf(H, c); if (k && k.b > .004) { const q = Math.max(.6, Math.min(1.3, k.f / L)), u = k.b / (k.b + .015); T.f *= Math.pow(q * L / T.f, u); c.f = T.f; T.sumAB = k.a; T.sumBB = k.b; }
            for (const P0 of [E.poseOf(H, c), E.twin(E.poseOf(H, c))]) { const a = E.solve(P0, fit.X, fit.U, c, 30, 0); if (a && (!best || a.err < best.err)) { best = a; best.X = fit.X; best.U = fit.U; best.like = fit.like; } }
          }
          if (best) { r = best; T.page = pg; T.vel = null; T.found++; }
        }
      }
      if (r) {
        if (T.P && !T.miss) { const D = mul(r.P.R, [T.P.R[0], T.P.R[3], T.P.R[6], T.P.R[1], T.P.R[4], T.P.R[7], T.P.R[2], T.P.R[5], T.P.R[8]]); T.vel = { w: [(D[7] - D[5]) / 2, (D[2] - D[6]) / 2, (D[3] - D[1]) / 2], t: r.P.t.map((v, i) => v - T.P.t[i]) }; }
        T.P = r.P; T.miss = 0; T.ok = true; T.err = r.err; T.good = r.good; T.of = r.X.length; T.like = r.like; if (o.learn !== false) learn(r, c);
      }
      return r ? T : null;
    };
    function learn(r, c) {
      T.age++; if (r.good < 24) return; const X = [], U = []; r.X.forEach((x, i) => { if (r.e[i] < 6) { X.push(x); U.push(r.U[i]); } }); const F = X.length > 19 && E.fitH(X, U), k = F && lensOf(F.H, c); if (!k) return; T.sumAB = T.sumAB * .995 + k.a; T.sumBB = T.sumBB * .995 + k.b;
      const L = Math.max(T.w, T.h), sure = T.sumBB / (T.sumBB + .06); if (T.sumBB > .006) T.f += (Math.max(.58, Math.min(1.35, Math.sqrt(Math.max(.2, T.sumAB / T.sumBB)))) * L - T.f) * .3 * sure * sure;
    }
    return T;
  };

  /* ---------- 3. Ink ---------- */
  // Straighten the blank area out of the colour picture. Returns darkness 0..1 against the paper nearby, on a w x h grid of mm cells.
  E.flatten = function (rgba, W, H, page, P, c, mm, o) {
    const d = page.draw, w = Math.round(d.w / mm), h = Math.round(d.h / mm), n = w * h, V = o && o.length === n ? o : new Float32Array(n), M = E.pageH(P, c), ch = E.flatten.b && E.flatten.b.length === n * 3 ? E.flatten.b : (E.flatten.b = new Float32Array(n * 3)); let out = 0;
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const X = d.x + (x + .5) * mm, Y = d.y + (y + .5) * mm, z = M[6] * X + M[7] * Y + M[8], u = (M[0] * X + M[1] * Y + M[2]) / z - .5, v = (M[3] * X + M[4] * Y + M[5]) / z - .5, k = (y * w + x) * 3; if (!(u >= 0 && v >= 0 && u < W - 1 && v < H - 1)) { ch[k] = ch[k + 1] = ch[k + 2] = -1; out++; continue; } const i = u | 0, j = v | 0, a = u - i, b = v - j, p = (j * W + i) * 4, q = p + W * 4; for (let s = 0; s < 3; s++) ch[k + s] = (rgba[p + s] * (1 - a) + rgba[p + 4 + s] * a) * (1 - b) + (rgba[q + s] * (1 - a) + rgba[q + 4 + s] * a) * b; }
    // Paper colour nearby: the bright end of each 11 mm tile, blended between tiles, so shadows and warm lamps drop out.
    const t = Math.max(6, Math.round(11 / mm)), tw = Math.ceil(w / t), th = Math.ceil(h / t), bg = new Float32Array(tw * th * 3), hist = new Uint16Array(256);
    for (let j = 0; j < th; j++) for (let i = 0; i < tw; i++) for (let s = 0; s < 3; s++) { hist.fill(0); let m = 0; for (let y = Math.max(0, (j - .5) * t | 0); y < Math.min(h, (j + 1.5) * t); y++) for (let x = Math.max(0, (i - .5) * t | 0); x < Math.min(w, (i + 1.5) * t); x++) { const q = ch[(y * w + x) * 3 + s]; if (q >= 0) { hist[q | 0]++; m++; } } let a = 0, l = 255; for (; l > 0 && a < m * .22; l--) a += hist[l]; bg[(j * tw + i) * 3 + s] = m ? Math.max(24, l + 1) : 0; }
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const k = y * w + x; if (ch[k * 3] < 0) { V[k] = -1; continue; } const fx = Math.max(0, Math.min(tw - 1.001, x / t - .5)), fy = Math.max(0, Math.min(th - 1.001, y / t - .5)), i = fx | 0, j = fy | 0, a = fx - i, b = fy - j, i1 = Math.min(tw - 1, i + 1), j1 = Math.min(th - 1, j + 1); let best = 1; for (let s = 0; s < 3; s++) { const q = (bg[(j * tw + i) * 3 + s] * (1 - a) + bg[(j * tw + i1) * 3 + s] * a) * (1 - b) + (bg[(j1 * tw + i) * 3 + s] * (1 - a) + bg[(j1 * tw + i1) * 3 + s] * a) * b; best = Math.min(best, ch[k * 3 + s] / q); } V[k] = 1 - best; }
    // A pen line is thin: fill every dark mark thinner than 8 mm with the paper beside it, and compare with that. The edge of a shadow is not thin, so it goes; only a really black area stays by itself.
    const r = Math.max(2, Math.round(4.2 / mm)), A = E.flatten.c && E.flatten.c.length === n ? E.flatten.c : (E.flatten.c = new Float32Array(n)), B = E.flatten.d && E.flatten.d.length === n ? E.flatten.d : (E.flatten.d = new Float32Array(n)); for (let k = 0; k < n; k++) A[k] = V[k] < 0 ? 0 : 1 - V[k];
    slide(A, B, w, h, r, 1); slide(B, A, w, h, r, -1); for (let k = 0; k < n; k++) if (V[k] >= 0) { const l = 1 - V[k], d = 1 - l / Math.max(.05, A[k]); V[k] = Math.max(0, V[k] > .62 ? Math.max(d, V[k]) : d); }
    const rim = Math.round((page.rim || 4) / mm); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (x < rim || y < rim || x >= w - rim || y >= h - rim) V[y * w + x] = Math.min(V[y * w + x], 0); return { v: V, w, h, out: out / n };
  };
  // Largest (sign 1) or smallest (-1) value within r cells, across then down. a -> b.
  function slide(a, b, w, h, r, sign) {
    const t = slide.t && slide.t.length === w * h ? slide.t : (slide.t = new Float32Array(w * h)), q = new Int32Array(Math.max(w, h) + 1);
    const line = (src, dst, o, st, n) => { let hd = 0, tl = 0; for (let i = 0; i < n + r; i++) { if (i < n) { const v = src[o + i * st] * sign; while (tl > hd && src[o + q[tl - 1] * st] * sign <= v) tl--; q[tl++] = i; } const c = i - r; if (c >= 0) { while (q[hd] < c - r) hd++; dst[o + c * st] = src[o + q[hd] * st]; } } };
    for (let y = 0; y < h; y++) line(a, t, y * w, 1, w); for (let x = 0; x < w; x++) line(t, b, x, w, h);
  }
  // Darkness to ink: strong enough by itself, or a little weaker and touching something strong.
  E.ink = function (v, w, h, hard, soft) { hard = hard || .36; soft = soft || .2; const m = new Uint8Array(w * h), st = []; for (let c = 0; c < w * h; c++) if (v[c] > hard) { m[c] = 1; st.push(c); } while (st.length) { const c = st.pop(), x = c % w, y = (c / w) | 0; for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) { const X = x + dx, Y = y + dy; if (X < 0 || Y < 0 || X >= w || Y >= h) continue; const j = Y * w + X; if (!m[j] && v[j] > soft) { m[j] = 1; st.push(j); } } } return m; };
})();

;
/* Page 09: where things are on the printed sheet (mm), its QR code, and a small grey copy of the artwork for the camera to hold on to. Made by tests/make_page.py. */
window.N9_PAGE = {"w": 192, "h": 240, "aw": 307, "ah": 384, "draw": {"x": 10.6667, "y": 76.4444, "w": 170.6667, "h": 115.5556}, "rim": 4, "qr": {"x": 135.4667, "y": 12.4444, "size": 42.6667, "M": ["11111110001101000111101111111", "10000010000001110010001000001", "10111010100110111010101011101", "10111010101101010100101011101", "10111010110100101001101011101", "10000010110110010000101000001", "11111110101010101010101111111", "00000000101100011000000000000", "10111110011001000101001111100", "00100101110101101011111110001", "11101010010110010110110110000", "10011000111000100011101011010", "00010010010011011110000001100", "01010100111001001111111110001", "11001111000011111100011111100", "11101100111100101011101100010", "01110110000110000101000001100", "11101100100011001111011110101", "10101011000011111010111100100", "10011100011011001000000110010", "10001010111110111100111110111", "00000000110010001110100011111", "11111110010110011101101011100", "10000010101110101001100010010", "10111010110110010110111110111", "10111010111110101110000001111", "10111010100111011101111111110", "10000010001100010000101111010", "11111110110111101101010001100"]}, "art": "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAATMAAAGACAMAAAD22HW3AAAASFBMVEXl5eXk5OTi4uLh4eHf39/X19fPz8/ExMS1tbWlpaWdnZ2VlZWEhIR4eHhqampeXl5VVVVRUVFEREQ5OTksLCwhISEVFRUMDAxfkNakAAAUBElEQVR42u2daYOqOgyGUelGF5aW8v//6U3KqsIMuNwz4+T5cBQElPe0aZqkTJYRBEEQBPFn0c3rKdlnS9aZ4uV4/8mi6Va94aqsadgHtzL1lutemo9tadDKTu+Bf2pLw1Z2vryF06e2tAgd812aZSyYT9Ssy96oWVZZ0ow0+5GaMVkYW1Z13TR1XZZWK3F54AIlXgCv4IyW/IM1O6sydPdE7+S+C3BTrV2gi7Xhn6hZruvYbRJKefrGH1TOd18Q7HdX+G2aMdN23+CLL88P3bd49UGa5XrHHXdds9VFmW27XXh1erFmxe1XDPuxzfvLJXSu3zaTnbhc6tv7ekAz5rudlKu3XLTdbqr8IzRTB27Zi/tGWnZHCPLVmuk5muMmzRRsKdQs1IC4iAKOdP3OuguLCFD9gGby0C23twMgD90xonixZmy2R8Wk2cDw4wS+77qi37lU6XJxxzWT7bFbbq9vmfvuKK14tWZSJ0SvmdRJm7TTlen3WS17zYTWg2ZFfw57QDMej95yWPq4vO2O82RLu9dssA6618zBTwRs38AGQ+Z6zXRvz5pFCzys2bk5fsv1LNqp7h7B52/XjDGwbTFKZmLEN46xGNVLNDOP3LJehLIew71ds8W4KYfmhoe/QDOx3jODMwowG559GJsJ2+rYobJaK61tuTFCyN+r2aqb4Bc3JMNXzWS9lUa3tFdi9Tvqt2oW61qDD+HR5bB1WRRlDW4GOGm1f1qz1XbirowNW7vlODgcq82wvrXwYs1mindqhg0ZxgDfO7Oza1uPPu0Tmq3pcXeK2zxIdHvOX/d6m1dqpsuEvNGsRVdClQ5dDp30K+d25vpz+EHN8pVmFs53jXHFnQibXdOfV77oFF7Z0L7zaSfNBmdWDj7ttT170KdV+4yz3upaa46G2js8m5dpJtiEHjRDJ8OikyEuOZO4xdD9yEfN/HwKGJ8jmq30Or/mw8WNUWCl9cTL3vlZ87Y5+jBu2nHAHO3Zwqd9fI7udzpO9UbnXOm07cZsY0Xd02/ULN/btdbsFmZO45ah26PZ4wbtSjNxW6gyaRbQyWBwgK4hAg2aFQXHw8HA3Zyi9mum9t6I2hC3faZvLmYTL47TLn3aSz8GdGMY7dk47VrzOa/OFrp1E+6fGQO68iWacaXyi1Az4FE0tVIQOGtK0AvSZgJryxx+glvYNheHs2OaVXu7Vr4xFVgbN/1aQ7usqdu83Ked4rTpP9n28bM5TouGrBxd26ljHdPM776PuD75WZ2hm30D9Kbp+9matbv7S1h3SvjqbNPeBnpytz5Pf4lmTIgcNGsEUONLAODOlLAhzZAivjTB4ScRtgK+9F0Fz8kvNlS7Ncv3x2jCRivZCHtcJ5c2MyzsZWNACTG98WX0zfv5ZlikUu5mecfnAXy/Zn7DEdsKn7WlUVJwIZUptwO5L9FMOiCgWM5ZY50zgBvmm/2WwRf4BLqRSTa8NG6hmTLFU5ptHL8SmIjJth/Nn1zBX+jTpgamxxyKuJ9vppEbfdr0ohaaHbFn4nnNtmKW/69mHsvUlULNZNOgKwHKaGXRxRDgjGh8KRq4CauggTWNwV2xK5VE94Mf0Ew+pVn3RGz8lX1ziGsUffxsMFBLc2VG1/ayyAk3C0tn/rd2Nmh2Mn9KsxfYs+daWv4SX4PzvNeMcwgwti3ugi6kYEu0gOOy7QFROYAHgMycg7ZtKzl7UrOD4+YXKYMdWc5XzjcH478cA6aJ5myEiqtz7HGf9gX+2RDIdd+OBOXb5gHY++wQ1C4sAM6DRbfCqgu3UK/k+pe+wMbeAW3T6v3zgPjsPGCRW4pf12Dlb5tvAnF0MgbXdmnPhrnTald4wKddU+LYfHNfzV4F8SX2trgG2DPUDAwZ51XXoMFyvfkyl5xDAU6Ju9KPm8za2KnwE5g7tfV+zeq9/YXt6cUnAVmdeFeJW7CD480jPq2eh0WMEkxzhLXKtJubOThHtys3cjkSP1tJHYjCuApLtitnCvGlL6h+o2ZPx2n3o17onq1o5mvba+ZT4V49UOJWiQV6bddAcV6ignWaSec+rl3V6ohma12u2Nsgj018zAuHze35Znc1BnS3efTr2lAxFvWZQzXI4cm8Ey4SvcXtDQmXr9FMlmnM9hpy6QFfLmNW3Y95dGiDFhaHwO4WavZLTKenBHoq6ivLQ+1srfRg7X//sumU5PsSpKvhTZ29ztcYzFW5qEG+dVmXcdrHfdr18Jc8dFjcZ6ZU97bag5ylQp0YI2MVvmC+PE2HUrGe7N8zBpoxhprlUwJ9SLQPh+/UbM2grdRrxO2Zk9/Vfs7hrTUu9/Ys3Cbpph9QLsbNIWl8sC6ofrQuyG1/FtiuTJ36rZqJ7vtcrfmqTHHN77pbnFy8crK5uj6g6TVzhUFvwo6J8fTr0vqAiL7GcMDoxRWi10weyaNvBMZgtrEIflTdV1PF81q0PxT5t3WO5sV1jnNse8Onneo1ls6sPD4GbK6n8FBPL4Us7HpVd+Rfum4phwIpFMihaPtNRe6LavYgfQL9ocJMiXPywjFzInvNPO7C8MYFP0kpF+egsVk4gGN2RR5dI+YeiXzZZ5YXPF2CvB2nHezZlBNe2rPreg21CHyYo5rl/oHqfvaNI3JE9BdppgKY+TZUAvoaF6pP+SrclTK/EN4QYkghI7rXLBei7azgB9ehiOPxVf6di//eJRVbtaHXNciT1TJXc3R9FT+TD66rUwd7V1S3D9l5qp3+Ss1WXYEvUPcP2emeW5n3fC1Vb6MgU8mxYipppqFOSqNmHCumkn/WNBLrHIciKph7Nv7h9Zv6QEtbex4UO7SA04t3r60e6raXrkQYcyipNvRyE+5+ZJ2w2J058nz3xHUrm3LJXqrZSm2orhvUDMKfvWas6Mts6trAoth46b3Y4Z6TE/zIenSYru5qZGbLePMy7lyPnmX/w9rqu3qN4ZPVdSgPP/dgx03Dcr6v2uqO8TMU5+yDNAPV7Jeumv/2qSLc+K90j2WRZ9k7NLtbUxFhyYSPsZdE4xb4ZxjxGTRL0R9wc/GMEM1Tz3HZuuvYmH3uAdN1u7G4UZ2zLHuPZvdrd4a67e56fcCk2TAGPDoPuJsXCA2Jo8Z7rKH0vk8fHTLbXMHjgoYLBN/UEFWW7H3PC1pdIxbL0ugh6g83hFsWDzC6xM8SETQT+OJL88eeS/XVWsStmr3nfdrP1Eyrstcs1ewVyg0Fjot0j1WaNNuYO/mFT3tXF0SakWaPr+FPpS5pyO9r9vo0Nq/aJYOPYDkjzZbPJFnW7N0vQrwu7/hbmhV9/d3gayhrsJCv6VrcqVAz11fzaVvDOhk7Ta/hgPhXNVt5xtL1WsTb9ehzQcdBn9ZUa/z8B8LfzZ34RJo7MXzXgLkK/U6JlcZD8bFuYWc52jN479sjmm0VXIe7ANfpZ2t2v7Z69mmn1tSN9RpsGj6P12ts16iPmXAZDAs6g7oHnUGOogEtcUYk/q5mX4QgilGzCmQTUetOFKEoIXkS4TlC7EdpxtUNwzJgNq8GTit0hk/g2RFqXK0jDq8T3qWZaYyBpHlrCg9PMCmyKP70c5B3aQahAFtBiYIFzTJ44nlsakuafamZi7DwsV5qZgpJmn2pGYPChyJAr9SgmYA0HfXNbzWD0dXkbVVHVsSqhccnxco5Rppta8ah4EnKDEppRCas1RDON7hCiDTbW/Ce0d/2+MWa/bu/IfN7Nft3f6voF2v2z/4m1g7NuKungmRZVfLP/+21HZrBUxWmAr3WlfHy1//G3w7NrDiPzxNnBuqV2V//W5K77JkLp/l5XFX219mjWbF4bL1rctJsh2YyWdo8iWVkRprt0Mym7hhwfWHeGNJsj2bG9UYNzVmtSbP9Pq2qSa3DmglS6/fPnf4V3+fqiCdywsSvrz0gCIIgCIL4RK7/JMifleFKhe8ChNVLnuT/WZPu6lvNqJ3dtLMdmpF9um1zpBlpRpqRZqQZaUaakWakGWlGmpFmtwiq8rlFUo6SIAiCIAiCIAiCIAiCIAiCIAiCIAiCIAiCIAiCIAiCIAiCIAiCIAiCIAiCIAiCIAiCIAiCIAiCIAiCIAiCIAiCIAiCIAiCIAiCIAiCIAiCIAiCIAiCIAiCIAjiQ+luIUlIM9KMNCMIgiAIgiAIgiAIgiAIgiAIgiAIgiAIgiAIgiAIgiAIgiAIgiAIgiAIgiAIgiAIgiCewTakwQ2N/eaAip6vcUtXkWakGWlGmpFmpBlpRpqRZqQZaUaa3WnWLPi7c8wFOzSjZzvePuWyor5GEARBEMRPhXHO/u8zfwUiIHWO708lvvccd9umRQcvNlak4wx+NKRkJL6vhn0j3vUHCudjOtM7+ami6eT82vmtQoWWjrE9wx6L79ygGb5vhn0zUWY3+9zpMzU7ufF+RWofJsvy8lqM+rxLs86Pssc2pGvhxT6TshdNtGOD67XwWknddINWm5o1BulVllkYG+ZZDwd9JrnH2wvp3wZ60ymJV53Th6kVdnxbs2FfOltnqXm1tpAsk8jHjgM8TL2LjZLEYeBjSYXiO81425vCZrZuvlTnDx485XifaegrBtu0aEBmW7PYIv3p+WATRwL/YNGKeeAb7PhXmqmNMQAtvvI3o8Ln4iaHY+yb+dA3u75vmoVJt0No7kYz23sW0jZzYxMfrJldeAbn1NN6N/dcDmOAnHy3of/Z4aRQAsOomYkaKEFpoWwc9v0JzYb2E7QUOoy+Rja8k9K0Ywua+2sy/eGc8aFVTsryv6JZ3lx3uiafTN7s4l/NDZKFA1cjq0efthf2o9MyV5rBxPMqqdC7HTreSLYcF3oXb/T1pnFT/B3NwJCXg88WyskkCTfsayt1utFMjg0tN3U7OC6N+eTgxnpAB/14trKP7zpTnDOCIAiCIAiCIAiCIIi3IsRjsVRrdx96Vgqilqppdp6impUgkhgLy82/z2ZhPEw/cF5d7U+fxgj3KV2ovztU133ia00z1/SF5bb995ppUfcJ4FT/xMTK7z1f7czTVl3lKUQ2fpb3MVl+f0M2ChZKrKyvF4echvZ9dYJtB83EJX12Fec118X4/feyfxGng4xHHjU0N48pYRMjbLiad06H8ZAi7RyRbeyqPKtD6Pw5bUF8N/gWk/Ac6qjc7Tc0WHZVjZpxiH7Xl4zBkZBnuNRdrPPpyD7wq+G3tCLLqxiby61mEGFn+JMaTMeeXIye/QvNMu/QXPCoBdy/i5n20ldm6knBnWyc/jvrGiLZKqsjV1jUUoHOcEjLJWaOWybucppj2VqvmY1cwP+AbnMONkHDVp+nSu3KRTSvuivwYkUn2dJs9JoJmzTrFI8Ofkhx9vZfaZbVNqsLiErrumOyLarGTb8Fcnb1bGIclLBAvwDpslic4ISyQ1nhKmXWeGPa4kvNmnKQ3Wm4ShXgBHvfN7No4YuM8e6ub+q+naUrmc6Yf7DmKPVNkzRLgriqY3lnTVtP924iZH0nzTBL0rI0BsQiU7F0g2YNamatvc0Dg5ZZUYyaoQoV3GZRBbxKuDoBNMvzpEqLmsFn6hvN4BD9DzQ7O0zdJs1OkB7Htt/WqmumPtbUaed4XwYaiRw1g880auahgshmpT9lDm6ThUX7KFt2SW0paVaG8wlannLZKarMBjhhvmkTz2U1amZgaDLmS80UGAKNX+V8/n9qFiPWEdSx9fD/7dsmwG9qWtm2kwVzsQ6zZmB+Q5jamYUt1Kz1AYYQGb1HV0Asq1tkDGDussKDvdZ4CG7xFo5k6SXKRYGSh4TfoBlvQzN/JnGUgRYLdb7gswya5T7UaXgK/2tlSFEoHO1VURQMO54WxSWTRa7mXpEbw4t5AJMWE5dYj4dnasMK7JvK4GW4TS9Zseyg3OBOAd9QiHFrPHLYmq8NX4tfpuBIZuysBMPTZf9DVcZV/wsuuu/Zovh9s4ngaEZ1FKNIA4L4A5zyH/3zCp7lxTR0gbs6eEuifWAe5+rX/Kh+PvBjgXkAn0s4lR4rqsQjNYrli+YxfUzI1D9cM657XyhpdlJq1uws8j7ywrXsYzA57IHJtJgHS9goctRMaJ6cKaxQ44JrbKx5oRbhCdgarydwqzjjO8GKqT9ehBBpxh4eDYj+P5oVMfR120kzh8tSpp/bGijfLiCWECI44uCh49ypgYUBc5UfLKxrwbsvYaET9GkBtaEQonHRR9iJW820WkzAagL4DANEjYOQUNsGPDKGOLUqDls41YowR/mRfl8XGt/Jcwthq3gZNMthAmNnzUoPEzuOfquEKcqgGYQkTnNIIfgThzNLiPBgnKiB/wcIw0UGwRqYa+dsngO5kOfwn2Da7Aw7TXthOPkxHYMY1IRKsTv7U5cXdE1ZdVLAnebJrKFmssuX9kx3HH7+GT+GEWLSrM6MXc4DYP6H9gwmoRgngfiFC9A+ddZAOfwcB2tcOpV3QsGMtm7LEub2KGFR/x7NUt9EzS4LzU6wc9KMdwUE9lY0u547bWp2FSBCzfCwoEu4wBgLMuHqR/0KzfKIfZMNmuGdmsW46RtcCTX0zYDBmjvN/JljLKjXrGlOHHQbNIPeeHbTHLoMOcMopKugh0IsKM8xFrSqGewsqz4y/CPHAN0FjOQ3/eKRqoMC/1kz3bYpfpXstOvA+Mu0EmAOsILpj6DroBlEf3AoGDQTcLHZ2RNdi5/hegMQnsEQAP8PWAFeznGQtA4GDw248iXv4g/TDHyDHP0DZXCwVxrgEIUxXE9jv2S2TA6IQdfhrA06FHikWPRNZWBLqnTBTJoULgIbiccIYxbRLdFHf5jW52z8TMDF5ugRwx+hxshQf9XfRuO/zYBSLOgGUdoLxYIIgiAIgiAIgiAI4pX8B+VIExn5RbEaAAAAAElFTkSuQmCC"};

;
/* Page 09, part 5: on real paper.
   The phone's camera looks at the printed page, the eye (09-eye.js) says where the page lies, and the same scene is drawn from exactly there.
   The picture you see is the very frame that was measured, so the steel sits on your ink and does not swim.
   Nothing is recorded and nothing leaves the phone. */
(function () {
  'use strict';
  const N9 = window.N9 = window.N9 || {}, E = N9.Eye, MM = .58;
  const S = N9.paper = { state: 'off', tick: null, onstate: null, can: !!(navigator.mediaDevices && navigator.mediaDevices.getUserMedia) };
  let video, cv, g2, grey, T, page, stream, last = -1, n = 0, acc = null, calm = 0, kept = null, shown = null, lostAt = 0, flat = null, pose = null, note = null, reads = 0;
  const set = s => { if (S.state !== s) { S.state = s; if (S.onstate) S.onstate(s); } };

  // The page's own artwork, small and grey: what the eye looks for.
  S.load = () => page ? Promise.resolve(page) : new Promise((ok, no) => {
    const P = window.N9_PAGE, im = new Image(); im.onerror = no; im.onload = () => { const c = document.createElement('canvas'); c.width = P.aw; c.height = P.ah; const x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(im, 0, 0, P.aw, P.ah); const M = P.qr.M.map(r => Array.from(r, v => +v)); page = Object.assign({}, P, { art: E.grey(x.getImageData(0, 0, P.aw, P.ah).data, P.aw * P.ah), qr: Object.assign({}, P.qr, { M }) }); E.prepare(page); ok(page); }; im.src = P.art;
  });

  /* Opens the camera. Must be called from a tap. host: the element that holds the scene's canvas. */
  S.open = async function (host) {
    if (S.state !== 'off') return; set('asking'); try {
      await S.load(); if (S.fake) video = S.fake; else { stream = await navigator.mediaDevices.getUserMedia({ audio: false, video: { facingMode: { ideal: 'environment' }, width: { ideal: 1280 }, height: { ideal: 720 }, frameRate: { ideal: 30 } } });
      video = document.createElement('video'); video.playsInline = true; video.muted = true; video.setAttribute('playsinline', ''); video.srcObject = stream; await video.play(); }
      cv = document.createElement('canvas'); cv.id = 'cam'; cv.setAttribute('aria-hidden', 'true'); g2 = cv.getContext('2d', { willReadFrequently: true, alpha: false }); cv.style.cssText = 'position:fixed;inset:0;width:100%;height:100%;object-fit:cover;z-index:0;background:#0B0D0E'; host.insertBefore(cv, host.firstChild);
      T = E.Tracker([page], {}); last = -1; n = 0; acc = kept = shown = pose = null; calm = reads = 0; S.tick = tick; if (N9.scene) N9.scene.paper(false); set('looking');
    } catch (e) { S.error = e; S.close(); set(e && (e.name === 'NotAllowedError' || e.name === 'SecurityError') ? 'refused' : 'none'); setTimeout(() => { if (S.state !== 'looking' && S.state !== 'holding') set('off'); }, 50); throw e; }
  };
  // Back from another app: the picture goes on. If the phone took the camera away meanwhile, say so by going back to the screen.
  // Not while someone stands inside the drawing: the level is made of these very plates, so that waits until they are home.
  const gone = s => { if (stream !== s) return; if (N9.page && N9.page.mode !== 'draw') setTimeout(gone, 200, s); else S.close(); };
  document.addEventListener('visibilitychange', () => { if (document.hidden || !video || S.fake) return; const t = stream && stream.getVideoTracks()[0]; if (!t || t.readyState === 'ended') gone(stream); else if (video.paused) video.play().catch(() => { }); });
  S.close = function () { S.tick = null; if (stream) stream.getTracks().forEach(t => t.stop()); stream = null; if (video && !S.fake) video.srcObject = null; video = null; if (cv) cv.remove(); cv = null; light = null; tint[0] = tint[1] = null; fr = null; if (N9.scene) N9.scene.front = null; if (N9.scene) { N9.scene.eye = null; N9.scene.paper(true); } set('off'); };

  /* Page pose to the scene's camera. Scene: 0.2 m per mm, x right, y out of the paper, z down the page, origin mid-blank. */
  S.eye = function (P, f, W, H, w, h) {
    const k = .2, R = P.R, t = P.t, cx = page.draw.x + page.draw.w / 2, cy = page.draw.y + page.draw.h / 2, o = [R[0] * cx + R[1] * cy + t[0], R[3] * cx + R[4] * cy + t[1], R[6] * cx + R[7] * cy + t[2]];
    const s = Math.max(w / W, h / H), nr = 1, fr = 3000, view = [R[0], -R[3], -R[6], 0, -R[2], R[5], R[8], 0, R[1], -R[4], -R[7], 0, o[0] * k, -o[1] * k, -o[2] * k, 1];
    return { view, proj: [2 * f * s / w, 0, 0, 0, 0, 2 * f * s / h, 0, 0, 0, 0, -(fr + nr) / (fr - nr), -1, 0, 0, -2 * fr * nr / (fr - nr), 0] };
  };

  // How bright and how warm white paper is in this room, taken from spots of the sheet where nothing is printed or drawn. The steel and the sand are lit the same.
  let spots = null, light = null;
  /* White is not one colour all over the sheet: a lamp on one side, a window on the other. Red against blue and red against green, each a smooth sheet over the page
     (six numbers), fitted to the same spots. A spot under a hand is too far off to belong and is left out. */
  const tint = [null, null], base = (x, y) => { const a = x / page.w * 2 - 1, b = y / page.h * 2 - 1; return [1, a, b, a * a, a * b, b * b]; };
  function tints(q) {
    for (let k = 0; k < 2; k++) {
      const first = !tint[k]; if (first) { const l = q.map(v => v[k + 1]).sort((a, b) => a - b); tint[k] = [l[l.length >> 1], 0, 0, 0, 0, 0]; }
      for (let n = first ? 6 : 1; n--;) {
        const far = (k ? .07 : .12) * (1 + n * .5); let kept = 0;
        const c = tint[k], A = c.map((v, i) => { const r = [0, 0, 0, 0, 0, 0, v * 1.5]; r[i] = 1.5; return r; });      // it holds on a little to what it was
        for (const v of q) { const B = v[0], y = v[k + 1]; let e = y; for (let i = 0; i < 6; i++) e -= c[i] * B[i]; if (Math.abs(e) > far) continue; kept++; const w = (1 - e * e / far / far) ** 2; for (let i = 0; i < 6; i++) { const f = w * B[i], r = A[i]; for (let j = 0; j < 6; j++) r[j] += f * B[j]; r[6] += f * y; } }
        for (let i = 0; i < 6; i++) for (let m = 0; m < 6; m++) if (m !== i) { const f = A[m][i] / A[i][i]; for (let j = i; j < 7; j++) A[m][j] -= f * A[i][j]; }
        const o = A.map((r, i) => r[6] / r[i]); tint[k] = o.every(isFinite) && kept > q.length * .4 ? o : null; if (!tint[k]) break;      // the light has changed: start afresh
      }
    }
  }
  function lamp(px, W, H) {
    if (!spots) { spots = []; for (let y = 6; y < page.h - 5; y += 9) for (let x = 6; x < page.w - 5; x += 9) { if (x > page.draw.x - 3 && x < page.draw.x + page.draw.w + 3 && y > page.draw.y - 3 && y < page.draw.y + page.draw.h + 3) continue; let ok = true; for (let v = -3; v <= 3 && ok; v++) for (let u = -3; u <= 3; u++) if (page.art[Math.round((y + v) * page.ah / page.h) * page.aw + Math.round((x + u) * page.aw / page.w)] < 215) { ok = false; break; } if (ok) spots.push([x, y]); } }
    const R = T.P.R, t = T.P.t, c = T.c, a = [[], [], []], q = []; for (const [x, y] of spots) { const z = R[6] * x + R[7] * y + t[2], u = Math.round(c.f * (R[0] * x + R[1] * y + t[0]) / z + c.cx), v = Math.round(c.f * (R[3] * x + R[4] * y + t[1]) / z + c.cy); if (u < 2 || v < 2 || u > W - 3 || v > H - 3) continue; const i = (v * W + u) * 4; for (let k = 0; k < 3; k++) a[k].push(px[i + k]); if (px[i] > 24 && px[i + 1] > 24 && px[i + 2] > 24) q.push([base(x, y), Math.log(px[i] / px[i + 2]), Math.log(px[i] / px[i + 1])]); }
    if (a[0].length < 5) return; if (q.length > 8) tints(q); const m = a.map((l, k) => { l.sort((p, q) => p - q); return Math.max(.18, Math.min(1.2, l[l.length >> 1] / 255 / [.914, .902, .863][k])); }); light = light ? light.map((v, k) => v + (m[k] - v) * .15) : m; if (N9.scene) N9.scene.light = light;
    // The paper right beside the printed question marks, so what is written over them lies on the same white.
    const L = [[56, 63], [59, 66], [55, 69]].map(([x, y]) => { const z = R[6] * x + R[7] * y + t[2], u = Math.round(c.f * (R[0] * x + R[1] * y + t[0]) / z + c.cx), v = Math.round(c.f * (R[3] * x + R[4] * y + t[1]) / z + c.cy); return u < 1 || v < 1 || u > W - 2 || v > H - 2 ? null : [0, 1, 2].map(k => px[(v * W + u) * 4 + k] / 255); }); if (L.every(q => q) && N9.scene) { const m = [0, 1, 2].map(k => (L[0][k] + L[1][k] + L[2][k]) / 3), o = N9.scene.white; N9.scene.white = o ? o.map((q, k) => q + (m[k] - q) * .4) : m; }
  }

  /* What lies on the sheet right now, a hand or a pen: the steel has to go behind it. 1.25 mm cells over the whole page.
     Dark, or redder than the paper is at that place, and at least as wide as a pencil: a drawn line is too thin to count, and what was read as ink is known.
     Skin of every colour is redder than paper, pale skin by a tenth and its shaded side by less. So what is surely skin is found first, and what is only a little red is taken with it where the two touch.
     And a hand has an edge: the red of a lamp comes and goes softly, so red without a sharp border to the paper is light, not skin. */
  const FC = 1.25; let fr = null;
  function front(px, W, H) {
    const D = page.draw; if (!fr) {
      const x0 = 0, y0 = 0, w = Math.ceil(page.w / FC), h = Math.ceil(page.h / FC), bare = new Uint8Array(w * h), kx = page.aw / page.w, ky = page.ah / page.h; for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { let lo = 255; for (let v = -2; v <= 2; v++) for (let u = -2; u <= 2; u++) { const X = Math.round((x0 + (i + .5 + u * .7) * FC) * kx), Y = Math.round((y0 + (j + .5 + v * .7) * FC) * ky); if (X >= 0 && Y >= 0 && X < page.aw && Y < page.ah) lo = Math.min(lo, page.art[Y * page.aw + X]); } bare[j * w + i] = lo > 190 ? 1 : 0; }
      fr = { x0, y0, w, h, bare, raw: new Uint8Array(w * h), red: new Float32Array(w * h), a: new Uint8Array(w * h), b: new Uint8Array(w * h), s: new Float32Array(w * h), v: new Uint8Array(w * h), n: 0, lean: [0, 0, 0, 0] };
    }
    const { x0, y0, w, h, bare, raw, red: hue, a, b, s, v } = fr, R = T.P.R, t = T.P.t, c = T.c, l = light || [.9, .9, .9], kr = 1 / (233 * l[0]), kg = 1 / (230 * l[1]), kb = 1 / (220 * l[2]), iw = Math.ceil(D.w / MM), ih = Math.ceil(D.h / MM); let any = 0, some = 0;
    const dx = 2 * FC / page.w, val = (c, b) => { let s = 0; for (let i = 0; i < 6; i++) s += c[i] * b[i]; return s; }, two = !!(tint[0] && tint[1]), be = two ? Math.exp(2 * tint[0][3] * dx * dx) : 1, bg = two ? Math.exp(2 * tint[1][3] * dx * dx) : 1;
    for (let j = 0; j < h; j++) { const Y = y0 + (j + .5) * FC, b0 = base(x0 + .5 * FC, Y), b1 = base(x0 + 1.5 * FC, Y); let we = two ? Math.exp(val(tint[0], b0)) : l[0] / l[2] * 1.059, wg = two ? Math.exp(val(tint[1], b0)) : l[0] / l[1] * 1.013, me = two ? Math.exp(val(tint[0], b1)) / we : 1, mg = two ? Math.exp(val(tint[1], b1)) / wg : 1; const ax = R[1] * Y + t[0], ay = R[4] * Y + t[1], az = R[7] * Y + t[2]; for (let i = 0; i < w; i++) {
      const X = x0 + (i + .5) * FC, z = c.f / (R[6] * X + az), u = ((R[0] * X + ax) * z + c.cx) | 0, q = ((R[3] * X + ay) * z + c.cy) | 0, k = j * w + i, pe = we, pg = wg; we *= me; me *= be; wg *= mg; mg *= bg; raw[k] = 0; hue[k] = 9; if (u < 0 || q < 0 || u >= W || q >= H) continue;
      const o = (q * W + u) * 4, r = px[o] * kr, g = px[o + 1] * kg, e = px[o + 2] * kb, m = Math.max(r, g, e), ke = px[o] / (px[o + 2] * pe + .5), kq = px[o] / (px[o + 1] * pg + .5), red = r > .14 && r < 1.3 && ke > 1.09 && kq > 1.04 ? (ke > 1.19 && kq > 1.08 ? 2 : 1) : 0; hue[k] = ke; if ((m < .36 && bare[k]) || red) { if (kept) { const p = ((X - D.x) / MM) | 0, y = ((Y - D.y) / MM) | 0; if (p > 1 && y > 1 && p < iw - 2 && y < ih - 2 && kept[y * iw + p] && kept[(y - 1) * iw + p - 1] && kept[(y + 1) * iw + p + 1]) continue; } raw[k] = m < .36 && bare[k] ? 3 : red; if (raw[k] === 3) any++; else some += red === 2; }
    } }
    if (any + some) any += join(raw, b, w, h, some > 20 && border(raw, hue, bare, w, h));
    // Keep what fills most of a 6 mm square, then give it back its own edge.
    if (any) { box(raw, a, w, h, 18); box(a, b, w, h, 1); for (let k = 0; k < w * h; k++) b[k] = b[k] && raw[k]; box(b, a, w, h, 9, 1); } else a.fill(0);
    let on = 0; for (let k = 0; k < w * h; k++) { s[k] += (a[k] - s[k]) * .62; const q = s[k] < .02 ? 0 : s[k] * 255; v[k] = q; if (q) on++; } fr.n = on; if (N9.scene) N9.scene.front = fr;
    if (on) { const L = fr.lean; L[0] = lean(w, 1, 4 * w, 18 * w); L[1] = lean(w, 1, (h - 5) * w, (h - 19) * w); L[2] = lean(h, w, 4, 18); L[3] = lean(h, w, w - 5, w - 19); }
  }
  // Red cells with bare paper 4 mm beside them, and a clear step between the two, are the border of a hand. A few by chance do not make one.
  function border(p, hue, bare, w, h) {
    let n = 0; const edge = (k, m) => p[m] === 0 && bare[m] && hue[k] - hue[m] > .11; for (let y = 3; y < h - 3; y++) for (let x = 3, k = y * w + 3; x < w - 3; x++, k++) if (p[k] === 2 && (edge(k, k - 3) || edge(k, k + 3) || edge(k, k - 3 * w) || edge(k, k + 3 * w))) { p[k] = 4; n++; }
    return n > 14;
  }
  // Every red cell that hangs on to such a border counts, up to a hand's length away. Dark ones (3) count for themselves.
  function join(p, d, w, h, hand) {
    let n = 0; if (hand) { for (let k = 0; k < w * h; k++) d[k] = p[k] === 4 ? 110 : 0;
      for (let r = 0; r < 2; r++) {
        for (let y = 1; y < h; y++) for (let x = 1, k = y * w + 1; x < w; x++, k++) if (p[k]) { const v = Math.max(d[k - 1], d[k - w]) - 1; if (v > d[k]) d[k] = v; }
        for (let y = h - 2; y >= 0; y--) for (let x = w - 2, k = y * w + x; x >= 0; x--, k--) if (p[k]) { const v = Math.max(d[k + 1], d[k + w]) - 1; if (v > d[k]) d[k] = v; }
      } }
    for (let k = 0; k < w * h; k++) { const o = p[k] === 3 || (hand && d[k]) ? 1 : 0; if (o && p[k] !== 3) n++; p[k] = o; } return n;
  }
  // Which way an arm runs where it leaves the sheet: steps sideways for each step out, from its middle at the edge and its middle 14 cells further in.
  function lean(n, step, edge, inner) { const s = fr.s; let a = 0, b = 0, p = 0, q = 0; for (let i = 0; i < n; i++) { const e = s[edge + i * step], f = s[inner + i * step]; a += e; p += e * i; b += f; q += f * i; } return a > 5 && b > 5 ? Math.max(-1.3, Math.min(1.3, (p / a - q / b) / 14)) : 0; }
  // How many of the cells around (2 each way, or 1) are set: at least "need" gives 1. With "soft", a cell is also filled when it is nearly closed in.
  function box(p, o, w, h, need, soft) {
    const r = soft ? 1 : 2, A = box.t && box.t.length === w * h ? box.t : box.t = new Uint8Array(w * h); for (let y = 0; y < h; y++) { let n = 0; const b = y * w; for (let x = -r; x < w; x++) { if (x + r < w) n += p[b + x + r]; if (x - r - 1 >= 0) n -= p[b + x - r - 1]; if (x >= 0) A[b + x] = n; } }
    for (let x = 0; x < w; x++) { let n = 0; for (let y = -r; y < h; y++) { if (y + r < h) n += A[(y + r) * w + x]; if (y - r - 1 >= 0) n -= A[(y - r - 1) * w + x]; if (y >= 0) { const k = y * w + x; o[k] = soft ? (p[k] || n >= 5 ? 1 : 0) : n >= need ? 1 : 0; } } }
  }

  // Hold still what is still: the smaller the move, the more it is smoothed.
  function steady(P) {
    if (!pose) return pose = P; const c = T.c, at = (Q, x, y) => { const z = Q.R[6] * x + Q.R[7] * y + Q.t[2]; return [c.f * (Q.R[0] * x + Q.R[1] * y + Q.t[0]) / z, c.f * (Q.R[3] * x + Q.R[4] * y + Q.t[1]) / z]; }; let m = 0; for (const [x, y] of [[0, 0], [page.w, 0], [0, page.h], [page.w, page.h]]) { const a = at(P, x, y), b = at(pose, x, y); m = Math.max(m, Math.hypot(a[0] - b[0], a[1] - b[1])); }
    S.move = m; const k = Math.min(1, .16 + m * .16), mix = P.R.map((v, i) => pose.R[i] + (v - pose.R[i]) * k), u = q => { const l = Math.hypot(...q); return q.map(v => v / l); }, a = u([mix[0], mix[3], mix[6]]), b0 = [mix[1], mix[4], mix[7]], d = a[0] * b0[0] + a[1] * b0[1] + a[2] * b0[2], b = u(b0.map((v, i) => v - d * a[i])), z = [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
    return pose = { R: [a[0], b[0], z[0], a[1], b[1], z[1], a[2], b[2], z[2]], t: P.t.map((v, i) => pose.t[i] + (v - pose.t[i]) * k) };
  }

  /* Reads the ink place by place. The sheet is watched in 3 mm patches: a pen or a hand changes a whole patch, the small tremble of the picture does not.
     A line is taken once nothing has moved near it for three readings, so each shape is cut as soon as the pen has gone on to the next one. */
  let patch = null, age = null; const NEAR = 10, BLOCK = 3;
  function read(rgba, W, H) {
    const F = E.flatten(rgba, W, H, page, T.P, T.c, MM, flat); flat = F.v; const w = F.w, h = F.h, m = F.v.length, B = Math.round(BLOCK / MM), bw = Math.ceil(w / B), bh = Math.ceil(h / B); if (F.out > .3) return;
    const sum = new Float32Array(bw * bh), num = new Uint16Array(bw * bh); for (let y = 0; y < h; y++) { const o = (y / B | 0) * bw; for (let x = 0; x < w; x++) { const v = F.v[y * w + x]; if (v >= 0) { const j = o + (x / B | 0); sum[j] += v < 1 ? v : 1; num[j]++; } } }
    if (!acc) { acc = Float32Array.from(F.v, v => v < 0 ? 0 : v); patch = sum.map((v, j) => num[j] ? v / num[j] : 0); age = new Uint8Array(bw * bh); reads = 1; return; } reads++;
    for (let i = 0; i < m; i++) { const v = F.v[i]; if (v < 0) continue; const d = v - acc[i]; acc[i] += d * (d > .22 || d < -.22 ? .6 : .3); }
    const busy = new Uint8Array(bw * bh), r = Math.ceil(NEAR / BLOCK); let hotN = 0; for (let j = 0; j < bw * bh; j++) { const v = num[j] ? sum[j] / num[j] : -9, d = v - patch[j]; if (d > .07 || d < -.07) { age[j] = 0; if (v >= 0) patch[j] = v; } else { patch[j] += d * .25; if (age[j] < 250) age[j]++; } }
    for (let y = 0; y < bh; y++) for (let x = 0; x < bw; x++) if (age[y * bw + x] < 3) { hotN++; for (let v = -r; v <= r; v++) for (let u = -r; u <= r; u++) { const X = x + u, Y = y + v; if (u * u + v * v <= r * r + 1 && X >= 0 && Y >= 0 && X < bw && Y < bh) busy[Y * bw + X] = 1; } }
    S.moved = hotN / (bw * bh); if (N9.scene) N9.scene.hand = { v: busy, w: bw, h: bh }; if (reads < 4) return; const at = c => busy[((c / w | 0) / B | 0) * bw + (c % w / B | 0)];
    const old = kept, ink = clear(E.ink(acc, w, h), w, h, c => { busy[((c / w | 0) / B | 0) * bw + (c % w / B | 0)] = 1; }), hot = new Uint8Array(m); let d = 0;
    // Line by line: one that comes near anything moving stays exactly as it was, all of it.
    lines(ink, w, h, l => { if (l.some(at)) for (const c of l) { ink[c] = 0; hot[c] = 1; } });
    if (old) lines(old, w, h, l => { if (l.some(c => at(c) || hot[c])) for (const c of l) ink[c] = 1; });
    for (let i = 0; i < m; i++) if (old ? ink[i] !== old[i] : ink[i]) d++; S.diff = d; if (d < m * .0012) { calm = 0; return; } if (old && d < m * .004 && ++calm < 4) return; calm = 0; kept = ink; S.commits = (S.commits || 0) + 1; if (N9.scene) N9.scene.setInk(ink, w, h, MM);
  }
  // Every connected line of ink, as a list of cells.
  function lines(ink, w, h, each) { const seen = new Uint8Array(w * h); for (let i = 0; i < w * h; i++) { if (!ink[i] || seen[i]) continue; const l = [i]; seen[i] = 1; for (let k = 0; k < l.length; k++) { const c = l[k], x = c % w, y = (c / w) | 0; for (let v = -1; v <= 1; v++) for (let u = -1; u <= 1; u++) { const X = x + u, Y = y + v; if (X < 0 || Y < 0 || X >= w || Y >= h) continue; const j = Y * w + X; if (ink[j] && !seen[j]) { seen[j] = 1; l.push(j); } } } each(l); } }
  // A hand, a sleeve or a pen lying across the edge is thick and comes in from outside: take it away and keep what was under it.
  function clear(ink, w, h, rest) {
    const inv = new Uint8Array(w * h); for (let i = 0; i < w * h; i++) inv[i] = ink[i] ? 0 : 1; const D = N9.near(inv, w, h), seen = new Uint8Array(w * h), st = [], rim = Math.round((page.rim || 4) / MM) + 3; let out = null;
    for (let i = 0; i < w * h; i++) { if (!ink[i] || seen[i]) continue; const l = [i]; seen[i] = 1; let fat = 0, edge = false; for (let k = 0; k < l.length; k++) { const c = l[k], x = c % w, y = (c / w) | 0; if (D[c] > 3.4 / MM) fat++; if (x < rim || y < rim || x >= w - rim || y >= h - rim) edge = true; for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) { const X = x + dx, Y = y + dy; if (X < 0 || Y < 0 || X >= w || Y >= h) continue; const j = Y * w + X; if (ink[j] && !seen[j]) { seen[j] = 1; l.push(j); } } } if (edge && fat > 12) { out = out || Uint8Array.from(ink); for (const c of l) { out[c] = kept ? kept[c] : 0; if (rest) rest(c); } } }
    return out || ink;
  }

  function tick() {
    if (!video || video.readyState < 2) return; if (N9.page && N9.page.walkK > .8 && N9.page.mode !== 'rise') { lostAt = performance.now(); return; } const now = video.currentTime; if (now === last) return; last = now; n++; const W = video.videoWidth, H = video.videoHeight; if (!W) return; if (cv.width !== W || cv.height !== H) { cv.width = W; cv.height = H; pose = null; }
    const t0 = performance.now(); g2.drawImage(video, 0, 0, W, H); const px = g2.getImageData(0, 0, W, H).data, t1 = performance.now(); grey = E.grey(px, W * H, grey); const r = (S.state === 'holding' || n % 3 === 0 || performance.now() - lostAt < 700) ? T.step(grey, W, H) : null, t2 = performance.now();
    if (r) { const P = steady(T.P); if (N9.scene) N9.scene.eye = S.eye(P, T.f, W, H, innerWidth, innerHeight); if (n % 3 === 1 || !light) lamp(px, W, H); front(px, W, H); set('holding'); lostAt = t0; if (n % 3 === 0 && (S.move || 0) < 14) read(px, W, H); }
    else if (S.state === 'holding' && t0 - lostAt > 450) { pose = null; if (N9.scene) N9.scene.eye = null; set('looking'); }
    const t3 = performance.now(); S.ms = { grab: t1 - t0, eye: t2 - t1, ink: t3 - t2 }; S.T = T;
  }
  S.kept = () => kept;
})();

;
/* Page 09. It is blank and it belongs to the reader.
   Draw a shape: it is cut from steel, struck, and rings with the note only it can make. It plays, it comes apart in layers, and you can walk in.
   This file is the hand, the ear and the clock. The maths is in 09-modes, -ink and -sound, the slow work in 09-bench, the look in 09-look. */
(function () {
  'use strict';
  const T = window.THREE, SW = window.SW, N9 = window.N9, A = SW.audio, S = N9.MM, $ = i => document.getElementById(i), root = document.documentElement, body = document.body;
  const cl = (x, a, b) => x < a ? a : x > b ? b : x, lerp = (a, b, k) => a + (b - a) * k, ss = (a, b, x) => { x = cl((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); };
  const time = () => performance.now() / 1000, media = q => !!(window.matchMedia && matchMedia(q).matches), touch = media('(pointer: coarse)');
  const JUMP = 3.7, CELL = .58, BAR = 4.8, STEPS = 16, SEA = -1.9;
  const G = N9.page = { mode: 'draw', strokes: [], plates: new Map(), strings: new Map(), closeMs: [], calm: media('(prefers-reduced-motion: reduce)'), walkK: 0, frames: 0 };
  let L, U, bench, seq = 0, now = time(), view = { w: 100, h: 100, half: [90, 56] };
  let handy = touch; const byHand = () => { handy = true; body.classList.add('touch'); }; if (touch) byHand();

  try { L = N9.Look($('view')); } catch (e) { if ($('fail').hidden) $('fail').textContent = 'This page needs WebGL, and this browser did not start it. Open it in a current version of Safari, Chrome, Edge or Firefox.'; $('fail').hidden = false; $('help').hidden = true; throw e; }
  U = L.U; const cam = L.camera;

  /* ================= sound ================= */
  // Borrows the island's mixing desk, not its bed: here the only bed is the drawing's own notes.
  const wet = {}; let drones = [], scratch = null, sea = null;
  function wake() {
    if (A.ctx) { if (A.ctx.state !== 'running' && !document.hidden) A.ctx.resume(); return; }
    const C = window.AudioContext || window.webkitAudioContext; if (!C) return; const c = A.ctx = new C(); c.resume();
    const gain = v => { const g = c.createGain(); g.gain.value = v; return g; };
    A.mix = gain(.9); const comp = c.createDynamicsCompressor(); comp.threshold.value = -14; comp.ratio.value = 5; A.out = gain(A.muted ? 0 : .9); A.mix.connect(comp); comp.connect(A.out); A.out.connect(c.destination);
    const n = Math.floor(c.sampleRate * 2.8), ir = c.createBuffer(2, n, c.sampleRate); for (let ch = 0; ch < 2; ch++) { const d = ir.getChannelData(ch); let lp = 0; for (let i = 0; i < n; i++) { const k = i / n; lp += ((Math.random() * 2 - 1) - lp) * (.75 - .55 * k); d[i] = lp * Math.pow(1 - k, 3.1); } }
    A.verb = c.createConvolver(); A.verb.buffer = ir; wet.g = gain(.30); A.verb.connect(wet.g); wet.g.connect(A.mix);
    const nb = c.createBuffer(1, c.sampleRate * 2, c.sampleRate), nd = nb.getChannelData(0); for (let i = 0; i < nd.length; i++) nd[i] = Math.random() * 2 - 1; A.noise = nb;
    const hiss = (f, q) => { const s = c.createBufferSource(), b = c.createBiquadFilter(), g = gain(0); s.buffer = nb; s.loop = true; b.type = 'bandpass'; b.frequency.value = f; b.Q.value = q; s.connect(b); b.connect(g); g.connect(A.mix); s.start(); return { g, b }; };
    scratch = hiss(2600, .7); sea = hiss(300, .6); tuneDrone();
  }
  // Under everything, very quiet: each plate holds its own note, folded down to where it can be felt.
  function tuneDrone() {
    if (!A.ctx) return; const c = A.ctx, t = c.currentTime; drones.forEach(d => { d.g.gain.setTargetAtTime(0, t, .5); d.o.forEach(o => o.stop(t + 3)); }); drones = [];
    const all = [...G.plates.values()].sort((a, b) => a.hz - b.hz).slice(0, 7), seen = new Set(); for (const p of all) { let f = p.hz; while (f > 165) f /= 2; const k = Math.round(f * 2); if (seen.has(k)) continue; seen.add(k); const g = c.createGain(); g.gain.value = 0; const o = [f, f * 1.0032, f * 2.001].map((v, i) => { const q = c.createOscillator(), a = c.createGain(); q.type = 'sine'; q.frequency.value = v; a.gain.value = i === 2 ? .28 : 1; q.connect(a); a.connect(g); q.start(); return q; }); g.connect(A.mix); g.connect(A.verb); drones.push({ g, o, ph: drones.length * 1.7 }); }
  }
  function hum(dt) {
    if (!A.ctx || A.ctx.state !== 'running') return; const t = A.ctx.currentTime, n = Math.max(1, drones.length), lv = (.034 + .012 * G.walkK) / Math.sqrt(n); for (const d of drones) d.g.gain.setTargetAtTime(lv * (.65 + .35 * Math.sin(now * .37 + d.ph)), t, .3);
    sea.g.gain.setTargetAtTime(G.walkK * (.045 + .02 * Math.sin(now * .5)), t, .3); scratch.g.gain.setTargetAtTime(pen.on ? Math.min(.05, pen.speed * .00022) : 0, t, .03);
  }
  const buffer = (l, r) => { const b = A.ctx.createBuffer(2, l.length, N9.RATE); b.getChannelData(0).set(l); b.getChannelData(1).set(r); return b; };
  function play(s, when, g, x) {
    if (!s || !A.ctx || A.ctx.state !== 'running') return null; if (!s.buf) s.buf = buffer(s.L, s.R); const c = A.ctx, n = c.createBufferSource(), v = c.createGain(), w = c.createGain(); n.buffer = s.buf; v.gain.value = g * .5 * Math.min(1.15, Math.pow(520 / s.hz, .3)); w.gain.value = .5; let to = v;
    if (c.createStereoPanner) { to = c.createStereoPanner(); to.pan.value = cl(x || 0, -.7, .7); v.connect(to); } n.connect(v); to.connect(A.mix); to.connect(w); w.connect(A.verb); n.start(Math.max(c.currentTime, when || 0)); if (A.felt) A.felt(s.hz, g, when); return n;
  }
  const at = t => A.ctx ? A.ctx.currentTime + Math.max(0, t - time()) : 0;
  function mute(m) { A.mute(m); $('sound').setAttribute('aria-pressed', String(!m)); $('sound').innerHTML = m ? 'Muted' : 'Sound<span class="wd">&nbsp;on</span>'; }

  /* ================= the sheet ================= */
  function extent() { let x = 0, y = 0; for (const s of G.replay ? [...G.strokes, ...G.replay.list] : G.strokes) for (let i = 0; i < s.length; i += 2) { x = Math.max(x, Math.abs(s[i])); y = Math.max(y, Math.abs(s[i + 1])); } return [x, y]; }
  // 19,800 square mm in the shape of the window. A drawing made on a wider sheet makes the paper wider, never smaller shapes than were drawn.
  function layout() {
    const w = window.innerWidth, h = window.innerHeight, a = w / h, c = cl(a, .55, 1.8), sw = Math.sqrt(N9.AREA * c), sh = N9.AREA / sw, [ex, ey] = extent(), W = Math.max(sw, ex > sw / 2 ? ex * 2 + 12 : 0), H = Math.max(sh, ey > sh / 2 ? ey * 2 + 12 : 0), vh = Math.max(H, W / a), was = view.half;
    view = { w, h, a, half: [vh * a / 2, vh / 2], sheet: [W, H], mm: h / vh }; L.size(w, h, Math.min(window.devicePixelRatio || 1, 2) * G.crisp); return !was || Math.abs(was[0] - view.half[0]) > 1 || Math.abs(was[1] - view.half[1]) > 1;
  }
  G.crisp = 1;
  const wide = () => L.sheet || !window.N9_PAGE ? view.half : [N9_PAGE.draw.w / 2, N9_PAGE.draw.h / 2];
  const FOV = 26, top = () => view.half[1] * S / Math.tan(FOV * Math.PI / 360);
  const toPaper = (px, py) => [(px / view.w * 2 - 1) * view.half[0], (py / view.h * 2 - 1) * view.half[1]];
  // What is under a finger, counting how high each plate floats.
  function hit(px, py) {
    const [x, y] = toPaper(px, py), D = top(); let best = null; for (const p of G.plates.values()) { const k = (D - p.y) / D; if (edgeOf(p, x * k, y * k) < .6 && (!best || p.y > best.p.y)) best = { p, x: x * k, y: y * k }; } if (best) return best;
    for (const s of G.strings.values()) for (let i = 0; i < s.q.pts.length; i += 2) if (Math.hypot(s.q.pts[i] - x, s.q.pts[i + 1] - y) < 3.2) return { s, x, y }; return { x, y };
  }
  // Signed distance in mm from a point on the paper to a plate's edge: minus is on the steel.
  function edgeOf(p, x, y) { const e = p.q.edge, u = (x - e.x0) / e.c - .5, v = (y - e.y0) / e.c - .5; if (u < 0 || v < 0 || u >= e.W - 1 || v >= e.H - 1) return 99; const i = u | 0, j = v | 0, a = u - i, b = v - j, o = j * e.W + i, d = e.dist; return (d[o] * (1 - a) + d[o + 1] * a) * (1 - b) + (d[o + e.W] * (1 - a) + d[o + e.W + 1] * a) * b; }

  /* ================= the bench ================= */
  let closed = 0;
  // An even number of cells, always past the last line: the same drawing lies on the same cells whatever the window does, and cuts the same plates.
  const cells = (half, far) => 2 * Math.ceil(Math.max(half, far + 4) / CELL);
  function send(o) { const [ex, ey] = extent(); bench.say(Object.assign({ t: 'ink', seq: ++seq, strokes: G.ghost ? [G.ghost] : G.strokes, w: cells(view.half[0], ex), h: cells(view.half[1], ey), mm: CELL, sheet: [view.half[0] * 2, view.half[1] * 2], halo: true }, o)); G.waiting = G.asked = seq; }
  function hear(m) {
    now = time();
    if (m.t === 'cut') { m.gone.forEach(drop); G.fresh = m.fresh.length + m.strings.length; if (m.recut.length && m.fresh.length > m.recut.length) G.recutAfter = now; if (!m.fresh.length && !m.strings.length) { count(); inkUsed(); } }
    else if (m.t === 'plate') addPlate(m);
    else if (m.t === 'string') addString(m);
    else if (m.t === 'none') drop(m.slot);
    else if (m.t === 'halo') { L.halo(m); G.frontT = now; G.heard = m.seq; if (G.entering) walkIn(); }
    else if (m.t === 'sound') { const p = G.plates.get(m.slot); if (!p) return; p.snd = m; if (m.id && p.want === m.id) { const w = p.wait; p.want = 0; const j = p.q.ks.indexOf(m.k); if (w.next && j >= 0 && m.k !== p.k) figure(p, j); p.hz = m.hz; ring(p, w); tag(p); } }
  }
  function drop(slot) { const p = G.plates.get(slot); if (p) { p.o.free(); p.tag.remove(); G.plates.delete(slot); L.plates.delete(slot); if (p.q.edge) dying(p); } const s = G.strings.get(slot); if (s) { s.o.free(); s.tag.remove(); G.strings.delete(slot); } }
  function dying(p) { U.uDrop.value.set(p.x * S, p.z * S, 0, .8); G.dropT = now; }
  const label = () => { const e = document.createElement('div'); e.className = 'tag'; e.innerHTML = '<b></b><span></span>'; $('tags').appendChild(e); return e; };

  function addPlate(q) {
    const old = G.plates.get(q.slot); if (old) { old.o.free(); old.tag.remove(); }
    const o = L.addPlate(q), p = { slot: q.slot, q, o, x: q.x, z: q.y, i: q.first, k: q.k, hz: q.hz, snd: { L: q.L, R: q.R, hz: q.hz, k: q.k }, y: old ? old.y : .06, vy: old ? 0 : 5.5, born: old ? old.born : now, hitT: -99, power: 0, tag: label(), rung: false, open: 0, parts: [], rise: 0, wob: [0, 0] };
    const f0 = Math.log2(q.raw[0]); p.high = lerp(.75, 4.9, cl((f0 - Math.log2(70)) / Math.log2(1500 / 70), 0, 1)); p.step = Math.round(((q.x + wide()[0]) / (wide()[0] * 2)) * STEPS) % STEPS; p.o.grains0 = o.grains;
    G.plates.set(q.slot, p); L.plates.set(q.slot, o); o.u.uRun.value = old ? 9 : 0; p.sparkT = old || now - (G.flashT || -9) < 1.2 ? -9 : now; grains();
    ring(p, { x: null, power: old ? .55 : 1, scatter: 1, next: true, first: true }); if (!old && closed) { G.closeMs.push(performance.now() - closed); closed = 0; }
    if (!G.barT || G.plates.size === 1) G.barT = now + 2.6 - BAR * (p.step / STEPS) + (p.step / STEPS > .5 ? BAR * .5 : 0);
    tag(p); inkUsed(); count(); tuneDrone(); live(`Plate. ${words(p)}`);
  }
  function addString(q) {
    const old = G.strings.get(q.slot); if (old) { old.o.free(); old.tag.remove(); } const o = L.addString(q), s = { slot: q.slot, q, o, hz: q.hz, n: 1, snd: { L: q.L, R: q.R, hz: q.hz }, hitT: -99, power: 0, tag: label(), step: Math.round(((q.x + wide()[0]) / (wide()[0] * 2)) * STEPS) % STEPS }; G.strings.set(q.slot, s); s.path = []; for (let i = 0; i < q.pts.length; i += 2) s.path.push([q.pts[i] * S, q.pts[i + 1] * S]);
    if (closed) { G.closeMs.push(performance.now() - closed); closed = 0; } if (!G.barT) G.barT = now + 1.5; pluck(s, 1); tagString(s); inkUsed(); count(); live('String. ' + N9.name(s.hz));
  }
  const words = p => `MODE ${p.k + 1},${p.q.fields[p.k]}. ${N9.name(p.hz)} ${Math.round(p.hz)} HZ`, live = t => { $('live').textContent = t; };
  function figure(p, j) { p.i = j; const u = p.o.u, k = p.q.ks[j]; u.uFig.value.set(p.k, k, 0); u.uBigA.value = p.q.big[p.k]; u.uBigB.value = p.q.big[k]; p.k = k; }
  function grains() { let n = 0; for (const p of G.plates.values()) n += p.o.grains0; const most = (touch ? 60000 : 120000) * G.crisp, k = Math.min(1, most / Math.max(1, n)); for (const p of G.plates.values()) p.o.sand.geometry.setDrawRange(0, Math.floor(p.o.grains0 * k)); }
  // Ink that has become steel leaves only its imprint.
  function inkUsed() { L.ink(G.strokes.map(p => { const n = p.length / 2, used = new Float32Array(n); for (let i = 0; i < n; i++) { const x = p[i * 2], y = p[i * 2 + 1]; for (const q of G.plates.values()) if (Math.abs(edgeOf(q, x, y)) < 1.7) { used[i] = 1; break; } if (!used[i]) for (const s of G.strings.values()) for (let j = 0; j < s.q.pts.length; j += 2) if (Math.hypot(s.q.pts[j] - x, s.q.pts[j + 1] - y) < 2.4) { used[i] = 1; break; } } // A sharp corner of the drawing rounds off in the cut; the ink left over in it has done its work too.
    for (let i = 0; i < n; i++) if (!used[i]) { let j = i, l = 0; while (j + 1 < n && !used[j + 1]) { j++; l += Math.hypot(p[j * 2] - p[j * 2 - 2], p[j * 2 + 1] - p[j * 2 - 1]); } if (l < 13 && (i > 0 || j < n - 1)) used.fill(1, i, j + 1); i = j; } return { p, used }; })); }
  function count() { const n = G.plates.size + G.strings.size, own = !G.ghost; $('undo').disabled = !past.length; $('clear').disabled = !G.strokes.length && !(own && n); $('walk').disabled = !(own && G.plates.size); $('link').disabled = !(own && n); $('turn').disabled = !n; if (own && n) $('help').classList.add('gone'); place(); }

  /* ================= striking ================= */
  // w: { x, y in mm or null, power, scatter, next, when }
  function ring(p, w) {
    const t = w.when || now, u = p.o.u, q = p.q, x = w.x == null ? p.x : w.x, z = w.x == null ? p.z : w.y; p.hitT = t; p.power = w.power; p.strikeAt = [x, z]; u.uAt.value.set(x * S, z * S, .35, w.scatter == null ? .3 : w.scatter); if (!w.next) u.uFig.value.z = 1; if (w.first) { u.uFig.value.x = -1; u.uFig.value.z = 0; }
    p.wob = [cl((z - p.z) / Math.sqrt(q.area), -1, 1), cl((p.x - x) / Math.sqrt(q.area), -1, 1)]; const lam = cl(9.5 * Math.pow(150 / p.hz, .46), 2.8, 11); U.uHit.value[p.slot].set(0, w.power, lam, 62 + lam * 5);
    // Six of its partials, low to high, each on its own sheet. Lower ones last longer, as they do in the metal.
    const K = q.K, ks = []; for (const k of [0, Math.max(1, p.k - 2), p.k, p.k + 2, p.k + 4, p.k + 7, p.k + 10, 1, 2, 3, 4, 5, 6, 7, 8, 9]) if (k < K && !ks.includes(k) && ks.length < 6) ks.push(k); ks.sort((a, b) => q.raw[a] - q.raw[b]);
    p.parts = ks.map(k => { const f = q.raw[k] * p.hz / q.raw[p.k]; return { k, w: Math.min(4.6, .75 * q.raw[k] / q.raw[ks[0]]), T: cl(3.3 * Math.pow(220 / f, .62), .28, 5.2), big: q.big[k] }; }); if (!G.calm) p.rise = now - p.riseT < 3 ? p.rise : 0; p.riseT = now;
    if (w.quiet !== true) play(p.snd, w.when ? at(w.when) : 0, .42 + .5 * w.power, p.x / view.half[0] * .6);
  }
  let ids = 0; function strike(p, x, y, next, power) { const j = next ? (p.i + 1) % p.q.ks.length : p.i, k = p.q.ks[j]; p.want = ++ids; p.wait = { x, y, power: power || .9, scatter: next ? .9 : .5, next }; bench.say({ t: 'strike', slot: p.slot, k, at: [x, y], id: p.want, hard: .55 }); }
  function pluck(s, power, when, quiet) { s.hitT = when || now; s.power = power; const lam = cl(9.5 * Math.pow(150 / s.hz, .46), 2.8, 11); U.uHit.value[s.slot].set(0, power * .8, lam, 62 + lam * 5); if (!quiet) play(s.snd, when ? at(when) : 0, .28 + .3 * power, s.q.x / view.half[0] * .6); }

  /* ================= labels ================= */
  function tag(p) { p.tag.firstChild.textContent = `MODE ${p.k + 1},${p.q.fields[p.k]}`; p.tag.lastChild.textContent = `${N9.name(p.hz)} ${Math.round(p.hz)} HZ`; p.tag.classList.add('on'); p.tagT = now; }
  function tagString(s) { s.tag.firstChild.textContent = `STRING ${s.n}`; s.tag.lastChild.textContent = `${N9.name(s.hz)} ${Math.round(s.hz)} HZ`; s.tag.classList.add('on'); s.tagT = now; }
  // Each label takes the first free side of its plate. One with nowhere to go only shows while its plate is ringing.
  function place() {
    const k = view.mm, W = 104, H = 32, cx = view.w / 2, cy = view.h / 2, box = (p) => { let a = 1e9, b = -1e9, c = 1e9, d = -1e9; const l = p.q.loops ? p.q.loops[0] : p.q.pts; for (let i = 0; i < l.length; i += 2) { a = Math.min(a, l[i]); b = Math.max(b, l[i]); c = Math.min(c, l[i + 1]); d = Math.max(d, l[i + 1]); } return [cx + a * k, cy + c * k, cx + b * k, cy + d * k]; };
    const all = [...G.plates.values(), ...G.strings.values()], taken = all.map(p => { const b = box(p); p.box = b; return p.q.loops ? [b[0] + 4, b[1] + 4, b[2] - 4, b[3] - 4, p] : [0, 0, 0, 0, p]; }); const bars = [[0, 0, 90, 66], [view.w - (view.w < 640 ? 260 : 420), 0, view.w, 66], [0, view.h - 70, view.w < 640 ? view.w : 330, view.h], [view.w - 130, view.h - 70, view.w, view.h]]; bars.forEach(b => taken.push([...b, null]));
    for (const p of all) {
      const b = p.box, mx = (b[0] + b[2]) / 2, my = (b[1] + b[3]) / 2, tries = [[b[2] + 7, my - H / 2], [b[2] + 7, b[1]], [b[2] + 7, b[3] - H], [mx - W / 2, b[3] + 7], [b[0], b[3] + 7], [mx - W / 2, b[1] - H - 7], [b[0] - W - 5, my - H / 2]]; let ok = null;
      for (const [x, y] of tries) { if (x < 4 || y < 4 || x + W > view.w - 2 || y + H > view.h - 4) continue; if (taken.some(t => x < t[2] && x + W > t[0] && y < t[3] && y + H > t[1])) continue; if (all.some(o => o !== p && (o.q.loops ? inside(o, x, y, W, H) : over_(o, x, y, W, H)))) continue; ok = [x, y]; break; }
      p.free = !!ok; if (!ok) ok = [cl(mx - W / 2, 4, view.w - W - 2), cl(my - H / 2, 4, view.h - H - 4)]; else taken.push([ok[0], ok[1], ok[0] + W, ok[1] + H, null]); p.off = [ok[0] - mx, ok[1] - my]; p.mid = [(mx - cx) / k, (my - cy) / k];
    }
  }
  const inside = (o, x, y, w, h) => [[0, 0], [1, 0], [0, 1], [1, 1], [.5, .5], [.5, 0], [.5, 1]].some(([a, b]) => { const [u, v] = toPaper(x + a * w, y + b * h); return edgeOf(o, u, v) < 1; });
  // Does a label lie across a string?
  const over_ = (s, x, y, w, h) => { const [a, b] = toPaper(x - 5, y - 5), [c, d] = toPaper(x + w + 5, y + h + 5); for (const q of s.path) { const u = q[0] / S, v = q[1] / S; if (u > a && u < c && v > b && v < d) return true; } return false; };
  const v3 = new T.Vector3();
  function tags() {
    const eye = !L.sheet && N9.scene.eye, show = G.mode === 'draw' && (L.sheet || !!eye); $('tags').style.opacity = show ? 1 : 0; if (!show) return; if (eye) return tagsOnPaper(eye);
    for (const p of [...G.plates.values(), ...G.strings.values()]) { if (!p.mid) continue; v3.set(p.mid[0] * S, turn.th > .02 ? (p.y || .3) : 0, p.mid[1] * S).project(cam); const x = (v3.x + 1) / 2 * view.w + p.off[0], y = (1 - v3.y) / 2 * view.h + p.off[1]; p.tag.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px)`; p.tag.classList.toggle('on', turn.th > .12 ? false : p.free || now - (p.tagT || 0) < 2.2); }
  }

  // Through the camera everything moves, so a label looks for room every frame, and keeps the side it has for as long as that side is free.
  const mEye = new T.Matrix4(), spot = (x, y, z) => { v3.set(x * S, y, z * S).applyMatrix4(mEye); return [(v3.x + 1) / 2 * view.w, (1 - v3.y) / 2 * view.h]; }, around_ = pts => { let a = 1e9, b = 1e9, c = -1e9, d = -1e9; for (const [x, y] of pts) { a = Math.min(a, x); b = Math.min(b, y); c = Math.max(c, x); d = Math.max(d, y); } return [a, b, c, d]; };
  const printed = () => { const P = window.N9_PAGE, r = (x, y, w, h) => around_([[x, y], [x + w, y], [x, y + h], [x + w, y + h]].map(([u, v]) => spot(u - P.draw.x - P.draw.w / 2, 0, v - P.draw.y - P.draw.h / 2))); return [r(P.qr.x - 4, P.qr.y - 4, P.qr.size + 8, P.qr.size + 8), r(9, 10, 72, 62)]; };
  // Where a hand or a pen lies on the sheet, in screen points: a label never sits on top of it.
  const underHand = () => { const f = N9.scene.front, o = []; if (!f || !f.n) return o; const D = window.N9_PAGE.draw; for (let j = 2; j < f.h; j += 4) for (let i = 2; i < f.w; i += 4) if (f.v[j * f.w + i] > 150) o.push(spot(f.x0 + (i + .5) * 1.25 - D.x - D.w / 2, 0, f.y0 + (j + .5) * 1.25 - D.y - D.h / 2)); return o; };
  function tagsOnPaper(eye) {
    const W_ = 90, H_ = 32, all = [...G.plates.values(), ...G.strings.values()]; mEye.fromArray(eye.proj).multiply(mm4.fromArray(eye.view)); const box = new Map(); for (const p of all) { const l = p.q.loops ? p.q.loops[0] : p.q.pts, o = [], n = Math.max(2, 2 * Math.ceil(l.length / 24)), y = p.y || .3; for (let i = 0; i < l.length; i += n) o.push(spot(l[i], y, l[i + 1])); o.push(spot(l[l.length - 2], y, l[l.length - 1])); box.set(p, around_(o)); }
    const taken = [...printed(), [0, 0, view.w, 64], [view.w - 130, view.h - 72, view.w, view.h]], most = view.w < 640 ? 3 : 6, held = underHand(); let n = 0;
    for (const p of all.sort((a, b) => (b.tagT || 0) - (a.tagT || 0))) {
      const e = p.tag; if (!(now - (p.tagT || 0) < 2.6 && n < most)) { e.classList.remove('on'); p.side = null; continue; } const b = box.get(p), mx = (b[0] + b[2]) / 2, my = (b[1] + b[3]) / 2, at_ = [[mx - W_ / 2, b[3] + 8], [b[2] + 8, my - H_ / 2], [b[0] - W_ - 8, my - H_ / 2], [mx - W_ / 2, b[1] - H_ - 26], [b[2] + 4, b[3] + 2], [b[0] - W_ - 4, b[3] + 2]];
      const free = i => { const [x, y] = at_[i]; return x > 6 && y > 6 && x + W_ < view.w - 6 && y + H_ < view.h - 6 && !taken.some(t => x < t[2] && x + W_ > t[0] && y < t[3] && y + H_ > t[1]) && !held.some(q => q[0] > x - 6 && q[0] < x + W_ + 6 && q[1] > y - 6 && q[1] < y + H_ + 6) && !all.some(q => { const t = box.get(q); return q !== p && x < t[2] - 3 && x + W_ > t[0] + 3 && y < t[3] - 3 && y + H_ > t[1] + 3; }); };
      let i = p.side != null && free(p.side) ? p.side : at_.findIndex((_, k) => free(k)); e.classList.toggle('on', i >= 0); if (i < 0) { p.side = null; continue; } const jump = p.side !== i; p.side = i; n++; const [x, y] = at_[i]; taken.push([x - 3, y - 3, x + W_ + 3, y + H_ + 3]); if (jump || !p.off2) p.off2 = [x - mx, y - my]; else { p.off2[0] += (x - mx - p.off2[0]) * .2; p.off2[1] += (y - my - p.off2[1]) * .2; } e.style.transform = `translate(${(mx + p.off2[0]).toFixed(1)}px,${(my + p.off2[1]).toFixed(1)}px)`;
    }
  }

  /* ================= the hand ================= */
  const pen = { on: false, id: null, p: [], speed: 0 }, turn = { on: false, th: 0, ph: 0, vth: 0, vph: 0, tt: 0, tp: 0, x: 0, y: 0, until: 0 }, past = []; const fingers = new Map();
  const zig = v => v < 0 ? -v * 2 - 1 : v * 2, zag = v => v & 1 ? -(v + 1) / 2 : v / 2, UNIT = 8, ABC = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_';
  function encode(list) { const b = [1], num = v => { while (v > 127) { b.push(v & 127 | 128); v >>>= 7; } b.push(v); }; for (const s of list) { num(s.length / 2); let x = 0, y = 0; for (let i = 0; i < s.length; i += 2) { const X = Math.round(s[i] * UNIT), Y = Math.round(s[i + 1] * UNIT); num(zig(X - x)); num(zig(Y - y)); x = X; y = Y; } } let o = ''; for (let i = 0; i < b.length; i += 3) { const n = b[i] << 16 | (b[i + 1] || 0) << 8 | (b[i + 2] || 0); o += ABC[n >> 18] + ABC[n >> 12 & 63] + (i + 1 < b.length ? ABC[n >> 6 & 63] : '') + (i + 2 < b.length ? ABC[n & 63] : ''); } return o; }
  function decode(t) {
    const b = []; for (let i = 0; i < t.length; i += 4) { const q = [0, 1, 2, 3].map(j => i + j < t.length ? ABC.indexOf(t[i + j]) : -2); if (q.includes(-1) || q[1] === -2) return null; const n = q[0] << 18 | q[1] << 12 | Math.max(0, q[2]) << 6 | Math.max(0, q[3]); b.push(n >> 16 & 255); if (q[2] !== -2) b.push(n >> 8 & 255); if (q[3] !== -2) b.push(n & 255); } if (b[0] !== 1) return null;
    let i = 1; const num = () => { let v = 0, s = 0; for (;;) { if (i >= b.length || s > 28) throw 0; const c = b[i++]; v |= (c & 127) << s; if (c < 128) return v; s += 7; } }, out = []; let sum = 0; try { while (i < b.length && out.length < 200) { const n = num(); if (n < 1 || (sum += n) > 40000) break; const s = new Float32Array(n * 2); let x = 0, y = 0; for (let k = 0; k < n; k++) { x += zag(num()); y += zag(num()); s[k * 2] = cl(x / UNIT, -400, 400); s[k * 2 + 1] = cl(y / UNIT, -400, 400); } if (n > 1) out.push(s); } } catch (e) { /* a cut-off link still gives the lines that made it */ } return out.length ? out : null;
  }
  // The line that is kept is the line the link will carry, to the last eighth of a millimetre, so a link always cuts the very same plates.
  function settle(p) {
    let q = p.slice(); const n = q.length / 2; if (n > 4) { const c = q.slice(); for (let i = 1; i < n - 1; i++) for (const j of [0, 1]) q[i * 2 + j] = c[i * 2 + j] * .5 + (c[i * 2 - 2 + j] + c[i * 2 + 2 + j]) * .25; }
    const keep = new Uint8Array(n), st = [[0, n - 1]]; keep[0] = keep[n - 1] = 1; while (st.length) { const [a, b] = st.pop(), ax = q[a * 2], ay = q[a * 2 + 1], dx = q[b * 2] - ax, dy = q[b * 2 + 1] - ay, l = Math.hypot(dx, dy); let m = 0, at = -1; for (let i = a + 1; i < b; i++) { const X = q[i * 2] - ax, Y = q[i * 2 + 1] - ay, d = l > .3 ? Math.abs(X * dy - Y * dx) / l : Math.hypot(X, Y); if (d > m) { m = d; at = i; } } if (m > .09) { keep[at] = 1; st.push([a, at], [at, b]); } }
    const o = []; for (let i = 0; i < n; i++) if (keep[i]) o.push(Math.round(q[i * 2] * UNIT) / UNIT, Math.round(q[i * 2 + 1] * UNIT) / UNIT); return Float32Array.from(o);
  }
  const lengthOf = p => { let s = 0; for (let i = 2; i < p.length; i += 2) s += Math.hypot(p[i] - p[i - 2], p[i + 1] - p[i - 1]); return s; };
  // A quick hand stops a few millimetres short. If the end is that close to the start, it meant to close.
  function join(p) { const n = p.length, g = Math.hypot(p[0] - p[n - 2], p[1] - p[n - 1]), l = lengthOf(p); return g > .4 && g < 5.2 && g < l * .10 ? [...p, p[0], p[1]] : p; }
  function commit(p, quiet) { const s = settle(join(p)); if (s.length < 4) return; past.push({ add: true }); G.strokes.push(s); closed = performance.now(); if (Math.hypot(s[0] - s[s.length - 2], s[1] - s[s.length - 1]) < .5 && lengthOf(s) > 14) { L.flash(s); G.flashT = now; } send(); inkUsed(); if (!quiet) save(); }
  function save() { const h = G.strokes.length ? '#d=' + encode(G.strokes) : location.pathname + location.search; G.hash = G.strokes.length ? h : ''; try { history.replaceState(null, '', h); } catch (e) { if (G.strokes.length) location.hash = h; } }

  function begin(e) {
    const [x, y] = toPaper(e.clientX, e.clientY); if (G.replay) finish(); G.entering = 0; pen.on = true; pen.id = e.pointerId; pen.p = [x, y]; pen.t = now; pen.px = [e.clientX, e.clientY]; pen.moved = 0; pen.at = now; pen.speed = 0;
  }
  function more(e) {
    const list = e.getCoalescedEvents ? e.getCoalescedEvents() : null; for (const q of list && list.length ? list : [e]) { const [x, y] = toPaper(q.clientX, q.clientY), n = pen.p.length, d = Math.hypot(x - pen.p[n - 2], y - pen.p[n - 1]); pen.moved = Math.max(pen.moved, Math.hypot(q.clientX - pen.px[0], q.clientY - pen.px[1])); if (d < .35) continue; pen.p.push(x, y); pen.speed = lerp(pen.speed, d / Math.max(.004, now - pen.at), .4); pen.at = now; }
    if (pen.moved > 6) { if (G.ghost || G.ghosting) unghost(); L.inkNow(pen.p); }
  }
  function lift(e) {
    if (!pen.on) return; pen.on = false; L.inkNow(null); const p = pen.p;
    if (pen.moved <= 7) return tap(pen.px[0], pen.px[1]); if (lengthOf(p) < 5) return; commit(p);
  }
  function tap(px, py) { const h = hit(px, py); if (h.p) strike(h.p, h.x, h.y, true); else if (h.s) { h.s.n = h.s.n % 5 + 1; pluck(h.s, 1); tagString(h.s); } else { U.uDrop.value.set(h.x * S, h.y * S, 0, .9); G.dropT = now; } }
  function undo() { const a = past.pop(); if (!a) return; if (a.add) G.strokes.pop(); else G.strokes = a.was; send(); inkUsed(); save(); count(); }
  function clear() { if (G.strokes.length) past.push({ was: G.strokes }); G.strokes = []; send(); inkUsed(); save(); count(); $('view').focus(); }

  /* The grip: hold and drag to turn everything and see it from the side. Two fingers or the right button do the same. Let go and it comes back. */
  function grip(x, y) { turn.on = true; turn.x = x; turn.y = y; turn.far = 0; turn.until = 0; if (pen.on) { pen.on = false; L.inkNow(null); } }
  function swing(x, y) { const dx = x - turn.x, dy = y - turn.y; turn.far = Math.max(turn.far, Math.hypot(dx, dy)); turn.tt = cl(Math.abs(dy) * .0068 + Math.abs(dx) * .0042, 0, 1.33); turn.tp = cl(dx * .0062, -2.6, 2.6); }
  function let_go() { turn.on = false; turn.tt = turn.tp = 0; }
  function peek(s) { turn.tt = 1.16; turn.tp = view.a < 1 ? .34 : .62; turn.until = now + s; }

  function hands() {
    const cv = $('view'), stop = e => e.preventDefault(); ['touchstart', 'touchmove'].forEach(t => cv.addEventListener(t, stop, { passive: false })); document.addEventListener('touchmove', stop, { passive: false }); ['gesturestart', 'gesturechange', 'dblclick', 'contextmenu'].forEach(t => document.addEventListener(t, stop, { passive: false }));
    // Phones only count some gestures as leave to make sound, so every one of them asks.
    ['pointerdown', 'pointerup', 'touchstart', 'touchend', 'mousedown', 'click', 'keydown'].forEach(t => window.addEventListener(t, wake, { capture: true, passive: true }));
    cv.addEventListener('pointerdown', e => {
      now = time(); if (e.pointerType === 'touch' && !handy) byHand(); stop(e); cv.focus({ preventScroll: true }); try { cv.setPointerCapture(e.pointerId); } catch (x) { /* a made-up pointer */ } if (G.mode !== 'draw') return walkDown(e); fingers.set(e.pointerId, [e.clientX, e.clientY]);
      if (e.pointerType === 'mouse' && (e.button === 2 || e.altKey)) { turn.id = e.pointerId; return grip(e.clientX, e.clientY); } if (e.button > 0) return;
      if (fingers.size === 2 && !(pen.on && lengthOf(pen.p) > 18)) { pen.on = false; L.inkNow(null); turn.id = 'two'; const m = mid(); return grip(m[0], m[1]); } if (!pen.on && !turn.on) begin(e);
    });
    const mid = () => { const f = [...fingers.values()]; return [(f[0][0] + f[1][0]) / 2, (f[0][1] + f[1][1]) / 2]; };
    cv.addEventListener('pointermove', e => { now = time(); if (G.mode !== 'draw') return walkMove(e); if (fingers.has(e.pointerId)) fingers.set(e.pointerId, [e.clientX, e.clientY]); if (turn.on && turn.id === 'two' && fingers.size >= 2) { const m = mid(); return swing(m[0], m[1]); } if (turn.on && turn.id === e.pointerId) return swing(e.clientX, e.clientY); if (pen.on && e.pointerId === pen.id) more(e); });
    const up = e => { now = time(); fingers.delete(e.pointerId); if (G.mode !== 'draw') return walkUp(e); if (turn.on && (turn.id === e.pointerId || turn.id === 'two')) return let_go(); if (pen.on && e.pointerId === pen.id) e.type === 'pointerup' ? lift(e) : (pen.on = false, L.inkNow(null)); }; ['pointerup', 'pointercancel'].forEach(t => cv.addEventListener(t, up));
    const tb = $('turn'); tb.addEventListener('pointerdown', e => { if (tb.disabled) return; now = time(); try { tb.setPointerCapture(e.pointerId); } catch (x) { /* a made-up pointer */ } turn.id = 'grip'; grip(e.clientX, e.clientY); }); tb.addEventListener('pointermove', e => { if (turn.on && turn.id === 'grip') swing(e.clientX, e.clientY); }); ['pointerup', 'pointercancel'].forEach(t => tb.addEventListener(t, () => { if (turn.on && turn.id === 'grip') { const far = turn.far; let_go(); turn.skip = far > 6; } })); tb.addEventListener('click', () => { if (turn.skip) { turn.skip = false; return; } now = time(); peek(2.8); });
    const on = (i, f) => $(i).addEventListener('click', f); on('undo', undo); on('clear', clear); on('walk', walkIn); on('out', walkOut); on('sound', () => mute(!A.muted)); on('link', e => copy(e.currentTarget)); on('link2', e => copy(e.currentTarget)); on('stay', () => { over(false); $('view').focus(); });
    window.addEventListener('keydown', key); window.addEventListener('keyup', e => { keys.delete(e.code); if (e.code === 'KeyT' && turn.id === 'key') let_go(); }); window.addEventListener('blur', () => { keys.clear(); if (turn.on) let_go(); if (player) Object.assign(player.input, { x: 0, y: 0, held: false }); });
    window.addEventListener('resize', () => { if (layout() && G.sent && L.sheet) send(); place(); map(); }); window.addEventListener('hashchange', () => { if (location.hash !== G.hash) { if (G.mode === 'draw') open(); else location.reload(); } });
    document.addEventListener('visibilitychange', () => { if (A.ctx) document.hidden ? A.ctx.suspend() : A.ctx.resume(); if (document.hidden && pen.on) { pen.on = false; L.inkNow(null); } G.last = time(); });
    cv.addEventListener('wheel', e => { e.preventDefault(); if (G.mode !== 'draw' && player) player.zoom(Math.sign(e.deltaY) * .08); }, { passive: false });
  }
  function copy(b) {
    let url = location.href; if (!G.strokes.length && G.plates.size) url = location.href.split('#')[0] + '#d=' + encode([...[...G.plates.values()].flatMap(p => p.q.loops.map(l => { const a = [...l, l[0], l[1]]; return settle(a); })), ...[...G.strings.values()].map(s => settle(Array.from(s.q.pts)))]);
    const was = 'Copy link', done = ok => { b.textContent = ok ? 'Copied' : 'Press and hold the address'; live(ok ? 'Link copied' : 'Copy the address of this page'); clearTimeout(b.t); b.t = setTimeout(() => { b.textContent = was; }, 1600); };
    const old = () => { const t = document.createElement('textarea'); t.value = url; t.style.cssText = 'position:fixed;top:0;opacity:0;font-size:16px;user-select:text;-webkit-user-select:text'; body.appendChild(t); t.select(); let ok = false; try { ok = document.execCommand('copy'); } catch (e) { /* no clipboard at all */ } t.remove(); done(ok); }; G.copied = url;
    if (navigator.clipboard && window.isSecureContext) navigator.clipboard.writeText(url).then(() => done(true), old); else old();
  }

  /* ================= the ghost, and drawings that arrive by link ================= */
  const CAT = [[-1, .12], [-1.02, -.3], [-.98, -1.12], [-.74, -.98], [-.42, -.72], [0, -.79], [.42, -.72], [.74, -.98], [.98, -1.12], [1.02, -.3], [1, .12], [.86, .5], [.58, .8], [.2, .95], [-.2, .95], [-.58, .8], [-.86, .5], [-1, .12]];
  function ghost() { const r = Math.min(view.sheet[0], view.sheet[1]) * .255, o = []; for (let i = 0; i < CAT.length - 1; i++) for (let k = 0; k < 8; k++) { const u = k / 8; o.push((CAT[i][0] + (CAT[i + 1][0] - CAT[i][0]) * u) * r + .5 * Math.sin(i * 1.3 + u), (CAT[i][1] + (CAT[i + 1][1] - CAT[i][1]) * u) * r + .5 * Math.cos(i * 1.7 + u) - 3); } o.push(o[0], o[1]); G.ghosting = { p: o, t: now + .7, d: 2.3 }; }
  function unghost() { G.ghosting = null; L.inkGhost(null); if (G.ghost) { G.ghost = null; send(); if (turn.until) { turn.until = 0; let_go(); } } }
  function part(p, k) { const n = Math.max(2, Math.floor(p.length / 2 * k)); return Array.prototype.slice.call(p, 0, n * 2); }
  function open() {
    let list = null; const m = /[#&]d=([\w-]+)/.exec(location.hash); if (m) list = decode(m[1]); if (!list) return false; unghost(); G.replay = null; G.hash = location.hash; G.strokes = list; layout(); G.strokes = []; past.length = 0; send(); $('help').classList.add('gone');
    if (G.calm) { G.strokes = list; list.forEach(() => past.push({ add: true })); send(); inkUsed(); } else { const all = list.map(lengthOf), sum = all.reduce((a, b) => a + b, 0), t = cl(list.length * .85, 1.4, 7); G.replay = { list, i: 0, t: now + .4, d: all.map(l => Math.max(.22, l / sum * t)) }; } return true;
  }
  function finish() { const r = G.replay; G.replay = null; L.inkNow(null); for (let i = r.i; i < r.list.length; i++) { past.push({ add: true }); G.strokes.push(r.list[i]); } send(); inkUsed(); }
  function hands_free() {
    const g = G.ghosting; if (g) { const k = G.calm ? 1 : (now - g.t) / g.d; if (k > 0 && k < 1) L.inkGhost(part(g.p, ss(0, 1, k) * .6 + k * .4)); if (k >= 1) { L.inkGhost(null); G.ghosting = null; G.ghost = settle(g.p); send(); G.peekT = now + 2.4; } }
    if (G.ghost && G.peekT && now > G.peekT) { G.peekT = 0; if (!G.calm && !turn.on) { peek(3.4); const p = [...G.plates.values()][0]; if (p) ring(p, { x: null, power: .8 }); } }
    const r = G.replay; if (r && now > r.t) { const k = (now - r.t) / r.d[r.i]; if (k < 1) L.inkNow(part(r.list[r.i], k)); else { G.strokes.push(r.list[r.i]); past.push({ add: true }); send(); inkUsed(); r.t = now + .08; if (++r.i >= r.list.length) { G.replay = null; L.inkNow(null); } } }
  }

  /* ================= time: left to right ================= */
  function bar() {
    const v = U.uBar.value, W = wide()[0] * 2 * S, live_ = (G.plates.size || G.strings.size) && G.mode === 'draw' && G.barT && !G.ghosting; if (!live_) { v.y = Math.max(0, v.y - .08); return; } const t = now - G.barT; if (t < 0) { v.y = 0; return; }
    const ph = t / BAR % 1; v.set((ph - .5) * W, Math.min(1, v.y + .1) * 1, L.sheet ? .34 * S * Math.max(1, 5.5 / view.mm) : .8 * S, L.sheet ? view.half[1] * 2.6 * S : wide()[1] * 2 * S); const s0 = G.stepN == null ? Math.ceil(t / BAR * STEPS) - 1 : G.stepN, s1 = Math.floor((t + .05) / BAR * STEPS); if (s1 - s0 > 4) { G.stepN = s1; return; }
    for (let s = s0 + 1; s <= s1; s++) { const k = s % STEPS, when = G.barT + s * BAR / STEPS; for (const p of G.plates.values()) if (p.step === k && now - p.born > .9 && now - p.hitT > .12) ring(p, { x: null, power: .62, scatter: .22, when }); for (const q of G.strings.values()) if (q.step === k && now - q.hitT > .3) pluck(q, .6, when); } G.stepN = s1;
  }

  /* ================= walking ================= */
  let player = null, W = null; const keys = new Set(), stick = { id: null }, look = { id: null };
  const near = (p, x, z) => edgeOf(p, x / S, z / S);
  function world() {
    const ps = [...G.plates.values()].sort((a, b) => a.x - b.x), ss_ = [...G.strings.values()], n = ps.length; W = { ps, strings: ss_, stones: [], last: null, on: null, rung: 0 };
    const pts = ps.map(p => { const o = []; for (const l of p.q.loops) for (let i = 0; i < l.length; i += 4) o.push([l[i] * S, l[i + 1] * S]); return o; }), gap = (a, b) => { let m = 1e9, r = null; for (const u of pts[a]) for (const v of pts[b]) { const d = Math.hypot(u[0] - v[0], u[1] - v[1]); if (d < m) { m = d; r = [u, v]; } } return { a, b, m, r }; }, G2 = []; for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) G2.push(gap(i, j));
    const f = ps.map(p => Math.log2(p.q.raw[0])), lo = Math.min(...f), hi = Math.max(...f, lo + 1); ps.forEach((p, i) => { p.H = .5 + 2.7 * (f[i] - lo) / (hi - lo); p.rung = false; }); for (let it = 0; it < 120; it++) for (const g of G2) if (g.m < 9) { const a = ps[g.a], b = ps[g.b], d = b.H - a.H, x = (Math.abs(d) - .78) / 2; if (x > 0) { a.H += Math.sign(d) * x; b.H -= Math.sign(d) * x; } }
    // A string is a bridge between whatever its two ends are nearest to.
    const id = ps.map((_, i) => i), root_ = i => id[i] === i ? i : (id[i] = root_(id[i])), tie = (a, b) => { id[root_(a)] = root_(b); }; for (const g of G2) if (g.m < JUMP) tie(g.a, g.b);
    for (const s of ss_) { const ends = [s.path[0], s.path[s.path.length - 1]].map(e => { let b = -1, m = 1e9; ps.forEach((p, i) => pts[i].forEach(v => { const d = Math.hypot(v[0] - e[0], v[1] - e[1]); if (d < m) { m = d; b = i; } })); return { b, m }; }); s.h = ends.map(e => e.b >= 0 && e.m < 9 ? ps[e.b].H : .7); if (ends[0].m < 9 && ends[1].m >= 9) s.h[1] = s.h[0]; if (ends[1].m < 9 && ends[0].m >= 9) s.h[0] = s.h[1]; if (ends[0].m < 5 && ends[1].m < 5 && ends[0].b !== ends[1].b) tie(ends[0].b, ends[1].b); s.o.u.uY.value.set(s.h[0], s.h[1], s.n); let a = 1e9, b = -1e9, c = 1e9, d = -1e9; for (const q of s.path) { a = Math.min(a, q[0]); b = Math.max(b, q[0]); c = Math.min(c, q[1]); d = Math.max(d, q[1]); } s.bb = [a - .6, b + .6, c - .6, d + .6]; }
    // Where two parts of a drawing lie further apart than anyone can jump, a few stones carry you over. The gaps you can jump stay as drawn.
    for (;;) { const g = G2.filter(g => root_(g.a) !== root_(g.b)).sort((a, b) => a.m - b.m)[0]; if (!g) break; const k = Math.ceil((g.m + .6) / 3.9), a = ps[g.a].H, b = ps[g.b].H; for (let i = 1; i < k; i++) { const u = i / k, x = lerp(g.r[0][0], g.r[1][0], u), z = lerp(g.r[0][1], g.r[1][1], u); if (ps.some(p => near(p, x, z) < 3)) continue; const y = lerp(a, b, u); W.stones.push({ x, z, y, o: L.addStone(x, z, y) }); } tie(g.a, g.b); }
    W.first = ps[0]; map();
  }
  const stringAt = (s, x, z) => { const b = s.bb; if (!b || x < b[0] || x > b[1] || z < b[2] || z > b[3]) return null; let m = .42, r = null; const P = s.path; for (let i = 0; i < P.length - 1; i++) { const ax = P[i][0], az = P[i][1], dx = P[i + 1][0] - ax, dz = P[i + 1][1] - az, u = cl(((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1), 0, 1), d = Math.hypot(x - ax - dx * u, z - az - dz * u); if (d < m) { m = d; r = lerp(s.h[0], s.h[1], ss(0, 1, (i + u) / (P.length - 1))); } } return r; };
  const me = () => player ? player.mover.s : { x: 0, y: 99, z: 0 }, VOID = -30;
  // What can be stood on here, from where the courier is: a plate far above their feet is a wall, not a floor.
  function deck(x, z) {
    if (!W) return VOID; const y = me().y + .62; let h = VOID; for (const p of W.ps) if (p.y > h && p.y <= y && near(p, x, z) < .5) h = p.y; for (const s of W.stones) if (s.y > h && s.y <= y && Math.hypot(x - s.x, z - s.z) < .72) h = s.y;
    for (const s of W.strings) { const v = stringAt(s, x, z); if (v != null && v > h && v <= y) h = v; } return h;
  }
  const feet = (x, z) => { const h = deck(x, z); if (h > VOID) return h; const m = me(); return Math.hypot(x - m.x, z - m.z) < 1.2 ? (player && player.mover.grounded ? m.y : Math.max(SEA, m.y - 1)) : SEA; };
  const clearOf = (x, z) => { if (!W) return true; const y = me().y; for (const p of W.ps) if (p.y > y + .62 && p.y - .55 < y + 1.7 && near(p, x, z) < .5) return false; return true; };
  const plateAt = (x, z, y) => { for (const p of W.ps) if (Math.abs(p.y - y) < .5 && near(p, x, z) < .8) return p; return null; };
  function courier() {
    if (player) return; player = G.player = SW.courier.create({ scene: L.scene, camera: cam, ground: feet, ride: deck, bounds: clearOf, uniforms: U, detail: touch ? 0 : 1, start: [0, 0], reduced: G.calm, driveCamera: false }); U.uStep.value = player.rings.uStep.value; U.uStepW.value = player.rings.uStepW.value; show(false);
    player.on('land', e => { const p = W && plateAt(e.x, e.z, e.y); if (p) land(p, e.x, e.z, .75 + Math.min(.45, e.fell * .1)); else if (W) A.step(true); }); player.on('step', e => { if (!W) return; const p = plateAt(e.x, e.z, e.y); A.step(G.mode === 'done'); if (p && p !== W.on) land(p, e.x, e.z, .5); if (p) W.on = p; }); player.on('dash', () => A.pop());
  }
  // The fall ends close behind the courier. Plates are six to twelve metres wide here, so once they have landed the camera steps back until it can see the one they are on.
  const CLOSE = [3.8, 4.5, 1.48, .22, 13], BACK = [5.9, 6.6, 1.30, .33, 9];
  function stand(k) { if (G.stood === k) return; G.stood = k; const v = CLOSE.map((a, i) => lerp(a, BACK[i], k)), C = SW.courier.CAM; C.dist = v[0]; C.runDist = v[1]; C.height = v[2]; player.chase.s.pitch += v[3] - C.pitch; C.pitch = v[3]; G.wide = v[4]; }
  const show = v => { player.body.group.visible = player.shadow.visible = v; };
  function land(p, x, z, power) { W.on = p; p.dip = Math.max(p.dip || 0, .07 * power); p.dipT = now; if (G.mode === 'walk' && !p.rung) { p.rung = true; W.rung++; map(); if (W.rung === W.ps.length) G.doneT = now + .9; } p.snd && ring(p, { x: x / S, y: z / S, power, scatter: .55, quiet: true }); p.want = ++ids; p.wait = { x: x / S, y: z / S, power, scatter: .55 }; bench.say({ t: 'strike', slot: p.slot, k: p.k, at: [x / S, z / S], id: p.want, hard: .4 }); }
  function hammer() { if (!player || !W) return; const m = me(), p = plateAt(m.x, m.z, m.y); if (p) { strike(p, m.x / S, m.z / S, true, 1.1); p.dip = .05; p.dipT = now; } else for (const s of W.strings) if (stringAt(s, m.x, m.z) != null) { pluck(s, 1); break; } }

  // With reduced motion the camera never travels: every change of place is a short cut to black.
  const cut = () => { $('veil').classList.add('on'); clearTimeout(G.veil); G.veil = setTimeout(() => $('veil').classList.remove('on'), 220); };
  function walkIn() {
    if (G.mode !== 'draw' || !G.plates.size || G.ghost) { G.entering = 0; return; } if (G.replay) finish(); if (G.asked > (G.heard || 0) && !(G.entering && time() - G.entering > 4)) { if (!G.entering) { G.entering = time(); setTimeout(() => { if (G.entering) walkIn(); }, 4100); } return; } G.entering = 0; wake(); let_go(); turn.until = 0; now = time(); courier(); world(); stand(G.calm ? 1 : 0); G.mode = 'fall'; G.fallT = now; G.spot = null; body.classList.add('in'); $('end').hidden = true; body.classList.remove('over'); $('view').focus(); document.activeElement && document.activeElement !== $('view') && document.activeElement.blur();
    U.uLock.value.set(0, 0, 0, 0); if (G.calm) { cut(); G.fallT = now - 9; } $('view').setAttribute('aria-label', 'Your drawing as a level. Ring every plate without touching the water.'); map();
  }
  function enterAt() {      // the courier is let go above the first plate, and falls with the camera
    const p = W.first, d = p.q.deep, n = W.ps.length > 1 ? W.ps[1] : null, yaw = n ? Math.atan2(n.x - p.x, n.z - p.z) : 0, m = player.mover; W.ps.forEach(q => { q.y = q.H; q.vy = 0; }); m.s.y = 99; player.teleport(d[0] * S, d[1] * S, yaw); W.last = [d[0] * S, d[1] * S, yaw]; if (!G.calm) { m.s.y = p.H + 9; m.s.vy = -3; m.grounded = false; } else { G.mode = 'walk'; land(p, d[0] * S, d[1] * S, .8); } show(true); G.spot = true; G.spotT = now;
  }
  function walkOut() { if (G.mode === 'draw' || G.mode === 'rise') return; over(false); G.mode = 'rise'; G.riseT = now; G.from = G.walkK; if (G.calm) { cut(); G.riseT = now - 9; } body.classList.remove('in'); }
  function home() { G.mode = 'draw'; show(false); W.stones.forEach(s => s.o.free()); W = null; G.done = G.back = 0; U.uLock.value.set(0, 0, 0, 0); G.barT = now + .8; G.stepN = null; $('view').setAttribute('aria-label', 'Your drawing. Draw more shapes, or walk in.'); count(); $('view').focus(); }
  function over(v) { $('end').hidden = !v; body.classList.toggle('over', v); if (v) live('09 complete'); else if (G.mode === 'done') { G.mode = 'walk'; G.back = now; if (G.calm) { G.crane = G.top = 0; cut(); } } }
  function finale() {
    G.mode = 'done'; G.done = now; if (G.calm) cut(); const m = me(); U.uLock.value.set(m.x, m.z, 0, 1); W.ps.forEach((p, i) => { ring(p, { x: null, power: 1.25, scatter: 0, quiet: true }); play(p.snd, at(now + i * .075), .8, 0); }); if (A.ctx) { A.tooth(146.83); }
    keys.clear(); stick.id = null; $('stick').classList.remove('on'); setTimeout(() => { if (G.mode === 'done') { over(true); if (!touch) $('link2').focus({ preventScroll: true }); } }, G.calm ? 300 : 1500);
  }
  function splash(m) { U.uDrop.value.set(m.x, m.z, 0, 1.6); G.dropT = now; A.bad(); W.ps.forEach(p => { p.rung = false; }); W.rung = 0; G.doneT = 0; map(); const l = W.last || [W.first.q.deep[0] * S, W.first.q.deep[1] * S, 0]; W.on = null; m.y = 99; player.teleport(l[0], l[1], l[2]); const p = plateAt(l[0], l[1], me().y); if (p) land(p, l[0], l[1], .7); }

  // The tally is the drawing itself, small: a plate fills in once it has rung.
  function map() { const c = $('map'), pr = Math.min(window.devicePixelRatio || 1, 3); if (!W) return; let x = 1, y = 1; for (const p of W.ps) { const l = p.q.loops[0]; for (let i = 0; i < l.length; i += 2) { x = Math.max(x, Math.abs(l[i])); y = Math.max(y, Math.abs(l[i + 1])); } } const k = Math.min((view.w < 640 ? 50 : 64) / x, 40 / y), w = x * k * 2 + 4, h = y * k * 2 + 4; c.width = w * pr; c.height = h * pr; c.style.width = w + 'px'; c.style.height = h + 'px'; const g = c.getContext('2d'); g.setTransform(pr * k, 0, 0, pr * k, w * pr / 2, h * pr / 2); g.lineWidth = 1.2 / k; g.strokeStyle = g.fillStyle = '#E9E6DC'; for (const s of W.strings) { g.beginPath(); for (let i = 0; i < s.q.pts.length; i += 2) g.lineTo(s.q.pts[i], s.q.pts[i + 1]); g.stroke(); } for (const p of W.ps) { g.beginPath(); for (const l of p.q.loops) { for (let i = 0; i < l.length; i += 2) i ? g.lineTo(l[i], l[i + 1]) : g.moveTo(l[i], l[i + 1]); g.closePath(); } p.rung ? g.fill('evenodd') : g.stroke(); } c.setAttribute('aria-label', `Plates rung: ${W.rung} of ${W.ps.length}`); }

  function key(e) {
    if (e.metaKey || e.ctrlKey || e.altKey) { if ((e.metaKey || e.ctrlKey) && e.code === 'KeyZ' && G.mode === 'draw') { e.preventDefault(); undo(); } return; } const btn = /^(BUTTON|A)$/.test((e.target || {}).tagName || ''), c = e.code;
    if (c === 'KeyM' && !e.repeat) return mute(!A.muted);
    if (G.mode === 'draw') { if (c === 'KeyZ') undo(); else if (c === 'Enter' && !btn && !e.repeat) { e.preventDefault(); walkIn(); } else if (c === 'KeyT' && !e.repeat && !$('turn').disabled) { now = time(); grip(0, 0); turn.id = 'key'; turn.tt = 1.16; turn.tp = view.a < 1 ? .34 : .62; } else if (c === 'Escape' && turn.on) let_go(); return; }
    if (c === 'Escape') return G.mode === 'done' ? (over(false), walkOut()) : walkOut(); if (G.mode === 'done') return; if (btn && (c === 'Enter' || c === 'Space')) return; keys.add(c); if (/^(Arrow|Space)/.test(c)) e.preventDefault(); if (!player || e.repeat) return; const i = player.input; if (c === 'Space') i.jump = true; if (c.startsWith('Shift')) i.dash = true; if (c === 'KeyC') i.walk = !i.walk; if (c === 'KeyE' || c === 'Enter') hammer();
  }
  let padWas = [];
  function drive() {
    const i = player.input, k = c => keys.has(c) ? 1 : 0; let x = k('KeyD') + k('ArrowRight') - k('KeyA') - k('ArrowLeft'), y = k('KeyW') + k('ArrowUp') - k('KeyS') - k('ArrowDown'), held = !!k('Space') || !!look.jump; if (stick.id != null) { x = stick.x || 0; y = stick.y || 0; }
    const g = navigator.getGamepads && [...navigator.getGamepads()].find(q => q && q.connected && q.axes.length > 1); if (g) { const dz = v => Math.abs(v) < .16 ? 0 : v, b = n => g.buttons[n] && g.buttons[n].pressed; if (dz(g.axes[0]) || dz(g.axes[1])) { x = dz(g.axes[0]); y = -dz(g.axes[1]); } player.look(-dz(g.axes[2] || 0) * .045, dz(g.axes[3] || 0) * .03); if (b(0) && !padWas[0]) i.jump = true; held = held || !!b(0); if (b(1) && !padWas[1]) i.dash = true; if (b(2) && !padWas[2]) hammer(); padWas = [b(0), b(1), b(2)]; }
    const go = G.mode === 'walk'; i.x = go ? x : 0; i.y = go ? y : 0; i.held = held; if (!go) i.jump = i.dash = false;
  }
  function walkDown(e) { const t = e.pointerType !== 'mouse'; if (t && e.clientX < view.w * .45 && stick.id == null) { stick.id = e.pointerId; stick.cx = e.clientX; stick.cy = e.clientY; stick.x = stick.y = 0; const s = $('stick'); s.style.left = e.clientX + 'px'; s.style.top = e.clientY + 'px'; s.classList.add('on'); $('knob').style.transform = ''; } else if (look.id == null) { look.id = e.pointerId; look.x = e.clientX; look.y = e.clientY; look.far = 0; } }
  function walkMove(e) { if (e.pointerId === stick.id) { let x = (e.clientX - stick.cx) / 46, y = (e.clientY - stick.cy) / 46; const l = Math.hypot(x, y); if (l > 1) { x /= l; y /= l; } stick.x = x; stick.y = -y; $('knob').style.transform = `translate(${x * 37}px,${y * 37}px)`; } else if (e.pointerId === look.id && player) { const dx = e.clientX - look.x, dy = e.clientY - look.y; look.far += Math.hypot(dx, dy); look.x = e.clientX; look.y = e.clientY; const k = e.pointerType === 'mouse' ? .0042 : .0062; player.look(-dx * k, dy * k * .8); } }
  function walkUp(e) { if (e.pointerId === stick.id) { stick.id = null; stick.x = stick.y = 0; $('stick').classList.remove('on'); } else if (e.pointerId === look.id) { if (look.far < 7 && e.pointerType === 'mouse' && G.mode === 'walk') hammer(); look.id = null; } }
  function pads() { const b = (i, f, g) => { $(i).addEventListener('pointerdown', e => { e.preventDefault(); f(); }); if (g) ['pointerup', 'pointercancel', 'pointerleave'].forEach(t => $(i).addEventListener(t, g)); }; b('jump', () => { if (player) player.input.jump = look.jump = true; }, () => { look.jump = false; }); b('dash', () => { if (player) player.input.dash = true; }); b('strike', hammer); }

  /* ================= one frame ================= */
  const qe = new T.Quaternion(), qa = new T.Quaternion(), qb = new T.Quaternion(), eu = new T.Euler(0, 0, 0, 'YXZ'), pa = new T.Vector3(), pb = new T.Vector3(), tg = new T.Vector3(), mm4 = new T.Matrix4(), UP = new T.Vector3(0, 1, 0);
  // How far back to stand so that every plate, with its sheets lifted off it, is in the picture.
  const box3 = new T.Box3(), qi = new T.Quaternion(), qc = new T.Quaternion(), tg2 = new T.Vector3(), out_ = { d: 0, c: new T.Vector3() };
  const low = () => view.a < 1 ? 0 : 1 - ss(430, 560, view.h);      // a phone on its side: the last picture sits higher and a little smaller, clear of "09 complete"
  function frameAll(q, f, walk) {
    const c = out_.c, ty = Math.tan(f * Math.PI / 360) * (walk ? lerp(.72, lerp(.60, .42, low()), ss(0, 1, G.top || 0)) : view.a < 1 ? .74 : .80), tx = Math.tan(f * Math.PI / 360) * view.a * .90; box3.makeEmpty(); const each = go => { for (const p of G.plates.values()) { const r = Math.sqrt(p.q.area) * S * .6, z = cl(Math.sqrt(p.q.area) / 21, .75, 2.2), t = walk ? p.H + (5.6 + 6 * z) * (1 - ss(0, 1, G.top || 0)) : p.high + 5.2 * z; for (let i = 0; i < 8; i++) go(v3.set(p.x * S + (i & 1 ? r : -r), i & 2 ? t : 0, p.z * S + (i & 4 ? r : -r))); } for (const s of G.strings.values()) for (const e of s.path) go(v3.set(e[0], .3, e[1])); };
    each(v => box3.expandByPoint(v)); if (box3.isEmpty()) { c.set(0, 2, 0); out_.d = 40; return out_; } box3.getCenter(c); qi.copy(q).invert(); let d = 0;
    // Twice: once to see how the picture sits, once with that put in the middle.
    for (let k = 0; k < 3; k++) { let a = 1e9, b = -1e9, m = 1e9, n = -1e9; d = 0; each(v => { v.sub(c).applyQuaternion(qi); d = Math.max(d, Math.abs(v.x) / tx + v.z, Math.abs(v.y) / ty + v.z); }); each(v => { v.sub(c).applyQuaternion(qi); const w = d - v.z; a = Math.min(a, v.x / w); b = Math.max(b, v.x / w); m = Math.min(m, v.y / w); n = Math.max(n, v.y / w); }); c.add(tg.set((a + b) / 2 * d, (m + n) / 2 * d, 0).applyQuaternion(q)); }
    out_.d = d; return out_;
  }
  function lens(dt) {
    // Over the paper: straight down, or leaning over when it is turned.
    if (turn.until && now > turn.until) { turn.until = 0; let_go(); } const q = G.calm ? 14 : turn.on ? 9 : 4.6; const sp = (k, v, to) => { turn[v] += ((to - turn[k]) * q * q - turn[v] * 2 * q) * dt; turn[k] += turn[v] * dt; }; sp('th', 'vth', turn.tt); sp('ph', 'vph', turn.tp); const th = turn.th, tk = ss(.05, 1.1, th); G.air = cl((G.air || 0) + (L.sheet ? -dt * 2 : dt * .9), 0, 1); G.tilt = Math.max(tk, ss(0, 1, G.air));
    const D0 = top(), f0 = lerp(FOV, 34, tk), D = lerp(D0, Math.min(D0, Math.max(view.half[0] / view.a, view.half[1] * .82) * S / Math.tan(f0 * Math.PI / 360) * (view.a < 1 ? 1.0 : .98)), tk); eu.set(-Math.PI / 2 + th, turn.ph, 0); qa.setFromEuler(eu); pa.set(0, 0, 1).applyQuaternion(qa).multiplyScalar(D); let fov = f0, f1 = f0;
    if (tk > 0) { const f = frameAll(qa, f0); pb.set(0, 0, 1).applyQuaternion(qa).multiplyScalar(Math.max(f.d, D0 * .34)).add(f.c); pa.lerp(pb, tk); }
    // On real paper the phone is the camera: its place, its angle and its lens. The fall starts from there.
    const eye = !L.sheet && (N9.scene.eye || G.eye0); if (eye) { G.eye0 = eye; mm4.fromArray(eye.view).invert().decompose(pa, qa, v3); fov = f1 = Math.atan(1 / eye.proj[5]) * 360 / Math.PI; }
    const e = eye ? cl((G.walkK - .36) / .64, 0, 1) : G.walkK; if (e > 0 && player) {
      const c = player.chase, wf = c.s.fov + (view.a < 1 ? lerp(G.wide, 13, ss(0, 1, G.crane || 0)) : 0); pb.set(c.x, c.y, c.z); tg.set(c.qx, c.qy, c.qz); if (W && G.mode === 'fall') { const p = W.first, n = W.ps.length > 1 ? W.ps[1] : null, q = p.q.deep, y = n ? Math.atan2(n.x - p.x, n.z - p.z) : 0, a = Math.sin(y), b = Math.cos(y), v = G.spot ? ss(.05, .70, now - G.spotT) : 0; tg2.set(q[0] * S - a * 3.7, p.H + 2.3, q[1] * S - b * 3.7); pb.lerp(tg2, 1 - v); tg2.set(q[0] * S + a * .9, p.H + 1.5, q[1] * S + b * .9); tg.lerp(tg2, 1 - v); }
      if (G.crane > 0) { const k = ss(0, 1, G.crane); if (G.crab == null) {      // stand where the drawing lies along the picture: its long side across a wide one, away into a tall one
          let a = 1e9, b = -1e9, m = 1e9, n = -1e9; for (const p of G.plates.values()) { a = Math.min(a, p.x); b = Math.max(b, p.x); m = Math.min(m, p.z); n = Math.max(n, p.z); } const base = (b - a > n - m) === (view.a >= 1) ? 0 : Math.PI / 2, y = c.s.yaw; G.crab = base + .36 + Math.PI * Math.round((y - base - .36) / Math.PI); }
        const b = G.crab + .05 * Math.sin(now * .11); const o = ss(0, 1, G.top || 0), yw = b + Math.PI; eu.set(lerp(-.50, -Math.PI / 2, o), lerp(yw, Math.PI * 2 * Math.round(yw / Math.PI / 2), o), 0); qc.setFromEuler(eu); const f = frameAll(qc, wf, true); pb.lerp(tg2.set(0, -Math.tan(wf * Math.PI / 360) * f.d * (view.a < 1 ? .10 : lerp(.13, lerp(.24, .29, low()), o)), f.d).applyQuaternion(qc).add(f.c), k); tg.lerp(v3.set(0, -Math.tan(wf * Math.PI / 360) * f.d * (view.a < 1 ? .10 : lerp(.13, lerp(.24, .29, low()), o)), 0).applyQuaternion(qc).add(f.c), k); } else G.crab = null; mm4.lookAt(pb, tg, G.crane > 0 && G.top > 0 ? v3.set(0, 1, 0).applyQuaternion(qc).lerp(UP, 1 - ss(0, .3, G.top)) : UP); qb.setFromRotationMatrix(mm4);
      const k = ss(0, 1, e), kp = e * e * (3 - 2 * e); const f = W && G.mode !== 'rise' ? W.first : null; if (f && e < 1) {
        // The same share nearer every moment, so the drawing grows evenly until you stand in it; the swing down behind the courier comes at the end.
        tg.set(f.x * S, f.y, f.z * S); v3.copy(pa).sub(tg); const d0 = v3.length() || 1; tg2.copy(pb).sub(tg); const d1 = tg2.length() || 1, w = ss(.30, 1, e); v3.multiplyScalar(1 / d0).lerp(tg2.multiplyScalar(1 / d1), w).normalize(); const d = d0 * Math.pow(d1 / d0, k);
        pa.copy(tg).addScaledVector(v3, d); v3.set(0, 1, 0).applyQuaternion(qa).lerp(UP, ss(.15, .85, e)).normalize(); mm4.lookAt(pa, tg, v3); qe.setFromRotationMatrix(mm4); qa.slerp(qe, ss(0, .42, e)); } else pa.lerp(pb, kp); qa.slerp(qb, G.mode === 'rise' ? kp : ss(.55, 1, e)); fov = lerp(f1, wf, k);
    }
    cam.position.copy(pa); cam.quaternion.copy(qa); if (Math.abs(cam.fov - fov) > .005 || cam.aspect !== view.a) { cam.fov = fov; cam.aspect = view.a; cam.updateProjectionMatrix(); } cam.updateMatrixWorld(); cam.matrixWorldInverse.copy(cam.matrixWorld).invert();
  }
  function plates(dt) {
    L.flashRun(G.flashT ? (now - G.flashT) / (G.calm ? .01 : .34) : 9);
    const wk = G.walkK, tk = G.tilt, frozen = G.mode === 'done'; for (const p of G.plates.values()) {
      const u = p.o.u, age = now - p.hitT, inWalk = W && G.mode !== 'rise', to = inWalk ? p.H : p.high * lerp(.30, 1, tk); if (!(inWalk && G.spot)) { const n = 3, h = dt / n; for (let i = 0; i < n; i++) { p.vy += ((to - p.y) * 95 - p.vy * (G.calm ? 20 : 9.5)) * h; p.y += p.vy * h; } } else { const a = now - (p.dipT || -9); p.y = p.H - (G.calm ? 0 : (p.dip || 0) * Math.exp(-a * 4.2) * Math.sin(Math.min(a * 15, 40)) * 1.5); if (a > 1.2) p.dip = 0; }
      p.y = Math.max(p.y, .05 + (wk > 0 ? -9 : 0)); const g = p.o.group; g.position.y = p.y; const wb = G.calm || wk > .5 ? 0 : p.power * .035 * Math.exp(-Math.max(0, age) * 3.4) * Math.cos(Math.max(0, age) * 17); g.rotation.set(p.wob[0] * wb, 0, p.wob[1] * wb);
      u.uS.value.set(Math.max(0, age), age < 0 ? 0 : p.power, 0, 0); u.uFlash.value = age < 0 ? 0 : p.power; u.uHi.value.set(p.y - U.uSeaY.value, 1 - wk); u.uRun.value = (now - p.sparkT) / (G.calm ? .01 : .34); p.o.spark.visible = u.uRun.value < 1.3 && p.sparkT > 0; u.uGrain.value = lerp(1, .46, wk); U.uHit.value[p.slot].x = Math.max(0, age);
      // The sound, taken apart.
      p.rise += ((age >= 0 ? 1 : p.rise) - p.rise) * (1 - Math.exp(-dt * 4.5)); const sky = wk > .6 && G.mode !== 'fall', seen = (tk > .03 || wk > .6) && age >= 0 && !(G.mode === 'fall'); let alive = false; const sz = cl(Math.sqrt(p.q.area) / 21, .75, 2.2);
      for (let i = 0; i < 6; i++) { const q = p.parts[i], v = u.uLy.value[i]; if (!q) { v.set(0, 0, 0, 0); continue; } let l = Math.exp(-age * (sky ? .85 : 1.35) / q.T); if (frozen) l = 1; else if (sky && p.rung) l = Math.max(l, .34 - i * .03); if (G.top > 0) l *= 1 - ss(.45, .95, G.top); if (l > .02) alive = true; const ph = frozen ? Math.PI * (i & 1) : q.w * Math.max(0, age) * Math.PI * 2; v.set(q.k, G.calm ? (i & 1 ? -.6 : .6) : Math.cos(ph) * Math.min(1, l * 1.7), l, 1 / q.big); }
      const vis = seen && alive; p.o.net.visible = p.o.wire.visible = vis; const s = sky ? 1 : ss(.03, .5, tk); u.uStep1.value = p.q.st * S * s * (sky ? 1.12 : 1); u.uWire.value = s * (sky ? .5 : .62); p.up = lerp(p.up || 3.4, W && W.on === p ? 5.4 : 3.2, 1 - Math.exp(-dt * 1.6)); const dn = 1 - ss(0, .9, G.top || 0); u.uUp.value.set(sky ? lerp(.3, lerp(1, p.up, p.rise), dn) : .35, (sky ? 1.12 : .92) * sz * p.rise * lerp(.04, 1, dn), (sky ? lerp(.034, .58, dn) : .25) * sz, 0);
    }
    for (const s of G.strings.values()) { const a = now - s.hitT; let p = a < 0 ? 0 : s.power; if (W && player && G.mode === 'walk' && player.state.grounded && stringAt(s, me().x, me().z) != null && plateAt(me().x, me().z, me().y) == null) { if (a > .55) { pluck(s, .55, 0, a < 1.2); if (a >= 1.2) s.n = 2 + (ids++ % 3); } } s.o.u.uS.value.set(Math.max(0, now - s.hitT), p, 0, 0); const y = .16 + .5 * tk; if (!W) s.o.u.uY.value.set(y, y, s.n); else s.o.u.uY.value.z = s.n; U.uHit.value[s.slot].x = Math.max(0, now - s.hitT); }
  }
  // A jump that is going to come down just beside a plate is bent, a little, onto it.
  function bend(dt) {
    const v = player.mover, m = v.s; if (v.grounded || m.vy > 1.5 || G.mode !== 'walk') return; const g = SW.courier.TUNE.fallGravity || 26; let best = null; for (const p of W.ps) { const h = m.y - p.y; if (h < -.05) continue; const t = Math.max(.05, (m.vy + Math.sqrt(m.vy * m.vy + 2 * g * Math.max(0, h))) / g), x = (m.x + m.vx * t) / S, z = (m.z + m.vz * t) / S, d = edgeOf(p, x, z); if (d < -1.6) return; if (d < 6 && (!best || d < best.d)) best = { p, d, t, x, z }; }
    if (!best) return; const { p, d, t, x, z } = best, gx = edgeOf(p, x + 1, z) - edgeOf(p, x - 1, z), gz = edgeOf(p, x, z + 1) - edgeOf(p, x, z - 1), l = Math.hypot(gx, gz); if (l < .1 || l > 20) return; const a = Math.min((d + 2.6) * S / t, 26 * dt); m.vx -= gx / l * a; m.vz -= gz / l * a;
  }
  function walkFrame(dt) {
    if (G.mode === 'draw') { G.walkK = 0; G.crane = G.top = 0; return; } const LEN = L.sheet ? 2.5 : 3.7; if (G.mode === 'fall') { const t = now - G.fallT; G.walkK = cl(t / LEN, 0, 1); if (!G.spot && (t > LEN - .72 || G.calm)) enterAt(); if (G.walkK >= 1) { G.mode = 'walk'; G.walkK = 1; G.walkT = now; const s = $('say'); s.textContent = handy ? 'Left thumb runs. Ring every plate.' : 'W A S D and Space. Ring every plate.'; s.classList.remove('gone'); G.sayT = now + 6; const p = plateAt(me().x, me().z, me().y); if (p && player.state.grounded) land(p, me().x, me().z, 1); } }
    if (G.mode === 'rise') { G.walkK = G.from * (1 - ss(0, 1, (now - G.riseT) / (L.sheet ? 1.7 : 3))); if (G.walkK <= .001) { G.walkK = 0; home(); return; } if (G.walkK < .6) show(false); }
    if (G.sayT && now > G.sayT) { G.sayT = 0; $('say').classList.add('gone'); }
    if (G.spot && player && G.mode !== 'rise') { if (G.mode !== 'fall' && !G.calm) stand(ss(.1, 1.9, now - G.walkT)); drive(); bend(dt); player.update(dt); const m = me(); if (m.y < SEA - .15 && G.mode !== 'done') splash(m); else if (player.state.grounded) { const p = plateAt(m.x, m.z, m.y); if (p && near(p, m.x, m.z) < -2.6) W.last = [m.x, m.z, m.yaw]; } if (G.doneT && now > G.doneT && G.mode === 'walk' && W.rung === W.ps.length) { G.doneT = 0; finale(); } }
    G.top = G.mode === 'done' ? (G.calm ? 1 : cl((now - G.done - 2.8) / 3.1, 0, 1)) : G.mode === 'rise' ? G.top || 0 : Math.max(0, (G.top || 0) - dt * 1.4);
    G.crane = G.mode === 'rise' ? G.crane || 0 : G.mode === 'done' ? (G.calm ? 1 : cl((now - G.done - .35) / 3.6, 0, 1)) : Math.max(0, (G.crane || 0) - dt * 1.4); if (G.mode === 'done') U.uLock.value.z = G.calm ? 400 : Math.max(0, now - G.done - .05) * 26; else if (G.mode === 'walk' && G.back) { U.uLock.value.w = 0; G.back = 0; W.ps.forEach(p => { p.rung = false; }); W.rung = 0; map(); }
  }
  /* Sharpness by measuring, 40 pictures at a time. An iPhone in Low Power Mode shows 30 a second whatever is drawn, and drawing less there only blurs it.
     So a step down has to make it faster or it is taken back, and when sharper costs nothing it climbs again.
     Only the picture's sharpness: the sheet itself is not laid out again here, or it could change size under the pen after a wide drawing was cleared. */
  const Q = { n: -90, sum: 0, lv: 0, test: '', was: 0, from: 0, held: 9, free: 0, rest: 10, next: 0, wait: 5, ok: 0 };
  function level(lv) { Q.lv = lv; G.crisp = Math.pow(.85, lv); L.size(view.w, view.h, Math.min(window.devicePixelRatio || 1, 2) * G.crisp); grains(); Q.n = -8; Q.sum = 0; Q.ok = 0; }
  function pace(dt) {
    if (document.hidden || !G.frames) { Q.n = -8; Q.sum = 0; return; }
    if (Q.n++ < 0) return; Q.sum += dt; if (Q.n < 40) return;
    const avg = Q.sum / Q.n, slow = avg > .0225, was = Q.test; Q.n = 0; Q.sum = 0; Q.test = '';
    // No gain: something else sets the pace. Put it back and leave it for a while.
    if (was === 'less') { if (avg > Q.was * .88) { level(Q.from); Q.held = avg; Q.free = now + Q.rest; Q.rest = Math.min(160, Q.rest * 2); Q.next = 0; } return; }
    // Too much: back down, and wait longer before the next try.
    if (was === 'more') { if (slow && avg > Q.was * 1.1) { level(Q.lv + 1); Q.wait = Math.min(120, Q.wait * 2); Q.next = now + Q.wait; } return; }
    if (slow && (now > Q.free || avg > Q.held * 1.35)) { if (Q.lv < 3) { Q.was = avg; Q.from = Q.lv; level(Math.min(3, Q.lv + 2)); Q.test = 'less'; } return; }
    if (Q.lv && now > Q.next && ++Q.ok >= 2) { Q.was = avg; level(Q.lv - 1); Q.test = 'more'; }
  }
  function frame() {
    requestAnimationFrame(frame); if (N9.paper && N9.paper.tick) N9.paper.tick(); now = time(); const dt = cl(now - (G.last || now), 0, .1); G.last = now; if (!G.eyeOnly) pace(dt); const t0 = performance.now();
    hands_free(); bar(); walkFrame(dt); if (G.onair) G.onair(); const e = G.walkK; U.uT.value = now % 3600; U.uStill.value = G.calm ? 1 : 0; U.uBoil.value = G.calm ? 0 : Math.floor(now * 7) % 97; U.uQuiet.value += ((pen.on ? 1 : 0) - U.uQuiet.value) * .12; U.uFront.value = G.calm ? 9999 : (now - (G.frontT || 0)) * 105; L.settled(); if (G.dropT) U.uDrop.value.z = now - G.dropT; U.uTilt.value = G.tilt || 0;
    // Paper to sea: it opens under the first plate while the camera is on its way down.
    U.uWalk.value = e; U.uSea.value = e > 0 ? 1 : 0; const w = W && W.first; if (w) U.uWipe.value.set(w.x * S, w.z * S, e <= .04 ? -5 : e >= (L.sheet ? .97 : .56) ? 9999 : L.sheet ? Math.pow(ss(.04, 1, e), 1.7) * 260 / Math.max(.002, 1 - ss(.26, .62, e)) : Math.pow(cl((e - .04) / .5, 0, 1), 2.1) * 330, 0); U.uTop.value = 1 - 2 * (view.w < 640 ? 100 : 72) / view.h; if (w && !L.sheet && G.mode === 'rise') U.uWipe.value.z = e >= .40 ? 9999 : e <= .02 ? -5 : 50 * (e - .02) / .38; U.uSeaY.value = SEA * (L.sheet ? ss(.1, .8, e) : ss(.4, .85, e)); U.uFogK.value = .0095 * ss(.74, 1, e) * (1 - .55 * ss(0, 1, G.crane || 0)) * (1 - .75 * ss(0, 1, G.top || 0)); { const l = N9.scene.light, q = U.uLit.value; q.set(1, 1, 1); if (l && !L.sheet) q.set(lerp(l[0], 1, e), lerp(l[1], 1, e), lerp(l[2], 1, e)); }
    lens(dt); plates(dt); if (!L.sheet) { L.hand(N9.scene.hand, dt); let p = null; for (const q of G.plates.values()) if (now >= q.hitT && (!p || q.hitT > p.hitT)) p = q; if (L.print) L.print.show(p ? `${p.k + 1},${p.q.fields[p.k]}` : '', p ? p.parts.map((v, i) => { const a = now - p.hitT, l = Math.exp(-a * 1.1 / v.T); return [6.2832 * (1 + i * 1.15), l * .72 / (1 + i * 1.1) * Math.min(1, p.power + .3), a * (5 + i * 2.3)]; }) : [], N9.scene.white, 1 - ss(.02, .2, G.walkK)); } tags(); hum(dt); const eye = (L.sheet || e <= 0) && N9.scene.eye && N9.scene.eye.view && N9.scene.eye.proj ? N9.scene.eye : null; L.draw(L.sheet ? ss(.45, .8, e) : ss(.22, .50, e), eye); G.frames++; G.scriptMs = performance.now() - t0;
  }

  /* ================= handles for the camera page =================
     setInk: a picture of ink, w x h bytes, 1 = ink, mm to a cell, its middle on the middle of the scene. Plates that have not moved stay.
     paper(false): no sheet, no dots, no sea, no fog, and the canvas is clear.
     eye: { view, proj }, column-major, in scene metres (0.2 to a mm), used exactly as given; null gives the page its own camera back. */
  N9.scene = {
    eye: null, scale: S, setInk(mask, w, h, mm) { unghost(); G.replay = null; if (G.strokes.length) { G.strokes = []; past.length = 0; L.ink([]); } G.sent = true; const ink = Uint8Array.from(mask, v => v ? 1 : 0); bench.say({ t: 'ink', seq: ++seq, ink, w, h, mm, loose: true, halo: true, sheet: L.sheet ? [view.half[0] * 2, view.half[1] * 2] : [N9_PAGE.w, N9_PAGE.h] }); G.asked = seq; },
    paper(on) { on = on !== false; if (on === L.sheet) return; L.paper(on); root.classList.toggle('lens', !on); G.eye0 = null; if (on && G.plates.size + G.strings.size && !G.strokes.length) { G.strokes = [...[...G.plates.values()].flatMap(p => Array.from(p.q.loops, l => settle([...l, l[0], l[1]]))), ...[...G.strings.values()].map(s => settle(Array.from(s.q.pts)))]; past.length = 0; G.strokes.forEach(() => past.push({ add: true })); save(); layout(); send(); inkUsed(); } if (!on) { unghost(); G.ghosting = null; } if (on) bench.say({ t: 'halo', seq: ++seq, sheet: [view.half[0] * 2, view.half[1] * 2] }); }
  };

  /* ================= begin ================= */
  layout(); bench = G.bench = N9.open(hear); hands(); pads(); G.sent = true; G.courier = courier; if (!open()) { send(); ghost(); } G.encode = encode; G.decode = decode; G.toPaper = toPaper; G.look = L; G.turn = turn; G.ring = ring; G.world = () => W; G.edge = edgeOf; count(); requestAnimationFrame(frame);
  // The courier is built while nothing is happening, so walking in never waits.
  (window.requestIdleCallback || (f => setTimeout(f, 1800)))(() => { try { courier(); } catch (e) { console.error(e); } }, { timeout: 4000 });
})();

;
/* Page 09, last part: the camera button and what it says. The camera only opens from a tap, and its picture never leaves the phone. */
(function () {
  'use strict';
  const N9 = window.N9, G = N9.page, P = N9.paper, b = document.getElementById('paper'), h = document.getElementById('hint'), root = document.documentElement; if (!b || !P || !G) return;
  const SAY = {
    asking: ['Allow the camera.', 'The picture stays on this ' + (matchMedia('(pointer: coarse)').matches ? 'phone.' : 'computer.')],
    looking: ['Point at page 09.', 'The whole sheet in the frame, code and all.'],
    far: ['Point at page 09.', 'Not catching it? Move until the whole sheet is in the frame and looks sharp.'],
    holding: ['Draw a shape. Close the line.', 'Take your hand away and it is cut.'],
    refused: ['The camera is off.', 'Allow it for this site in your browser settings, then tap Use camera again. Or draw right here.'],
    none: ['No camera here.', 'Draw right here instead.']
  };
  // Inside another app's own browser (Instagram and the like) the camera is often kept shut. Then say where it opens.
  const UA = navigator.userAgent, app = /Instagram|FBA[NV]|FB_IAB|LinkedInApp|Twitter|musical_ly|trill_|BytedanceWebview|Snapchat|Pinterest/i.test(UA); if (app) SAY.refused = SAY.none = ['This app keeps the camera shut.', 'Open this page in ' + (/iPhone|iPad|iPod/.test(UA) ? 'Safari' : 'Chrome') + " from the app's menu, then tap Use camera. Or draw right here."];
  let state = 'off', since = 0; const say = k => { const t = SAY[k]; h.hidden = !t; if (t) { h.textContent = t[0]; const s = document.createElement('small'); s.textContent = t[1]; h.appendChild(s); if (k === 'looking' || k === 'far') h.appendChild(sheetLink()); } }; let late = 0;
  // Whoever came by a link has no page 09 on the table yet.
  function sheetLink() {
    const a = document.createElement('a'); a.href = '../print/page-09-' + (/-(US|CA|MX|PH|PR|CO|CL|VE)\b/i.test(navigator.language || '') ? 'letter' : 'a4') + '.pdf'; a.target = '_blank'; a.rel = 'noopener'; a.textContent = 'No paper yet? Print page 09.';
    a.style.cssText = 'display:inline-flex;align-items:center;min-height:44px;font:400 12px/1.4 "Martian Mono",ui-monospace,Menlo,monospace;letter-spacing:0;color:inherit;text-underline-offset:4px;pointer-events:auto'; return a;
  }
  P.onstate = s => {
    if (s === 'off' && (state === 'refused' || state === 'none')) return;      // leave the reason up; the next tap clears it
    clearTimeout(late); if (s === 'looking') late = setTimeout(() => { if (state === 'looking') say('far'); }, 4500);
    state = s; since = performance.now(); const on = s === 'asking' || s === 'looking' || s === 'holding'; b.textContent = on ? 'Back to the screen' : 'Use camera'; root.classList.toggle('held', s === 'holding'); h.style.color = s === 'refused' || s === 'none' ? 'inherit' : ''; if (!on || !(s === 'holding' && G.plates.size)) say(s);
  };
  /* Your hand stays in front. The steel is drawn over the camera's picture, so wherever a hand or a pen lies on the sheet, what was drawn along that line of sight is taken away again.
     The arm behind it leaves the sheet and lies on the desk, where the camera cannot tell skin from wood: it is carried on past the edge the way it was going, as far as the dots reach. */
  let sheet = null, tex = null, on = 0; const S = .2, OUT = 80;
  function front() {
    const f = N9.scene.front, L = G.look; if (!f || !L) { if (sheet) sheet.visible = false; return; }
    if (!sheet || sheet.f !== f) {
      if (sheet) { L.scene.remove(sheet); tex.dispose(); } const D = window.N9_PAGE.draw, w = f.w * 1.25 * S, h = f.h * 1.25 * S; tex = new THREE.DataTexture(f.v, f.w, f.h, THREE.RedFormat, THREE.UnsignedByteType); tex.unpackAlignment = 1; tex.minFilter = tex.magFilter = THREE.LinearFilter;
      const g = new THREE.BufferGeometry(), x = (f.x0 - D.x - D.w / 2) * S, z = (f.y0 - D.y - D.h / 2) * S; const m = OUT * S, p = m / w, q = m / h; g.setAttribute('position', new THREE.Float32BufferAttribute([x - m, 0, z - m, x + w + m, 0, z - m, x - m, 0, z + h + m, x + w + m, 0, z + h + m], 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute([-p, -q, 1 + p, -q, -p, 1 + q, 1 + p, 1 + q], 2)); g.setIndex([0, 2, 1, 1, 2, 3]);
      sheet = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: { t: { value: tex }, k: { value: 0 }, n: { value: new THREE.Vector2(f.w, f.h) }, l: { value: new THREE.Vector4() } }, vertexShader: 'varying vec2 u; void main(){ u=uv; gl_Position=projectionMatrix*viewMatrix*vec4(position,1.); }', fragmentShader: 'varying vec2 u; uniform sampler2D t; uniform float k; uniform vec2 n; uniform vec4 l; void main(){ vec2 e=4.5/n,q=clamp(u,e,1.-e),d=(u-q)*n; q+=vec2(abs(d.y)*(d.y>0.?l.y:l.x),abs(d.x)*(d.x>0.?l.w:l.z))/n; gl_FragColor=vec4(0.,0.,0.,smoothstep(.50,.82,texture2D(t,clamp(q,e,1.-e)).r)*k); }', side: THREE.DoubleSide, depthTest: false, depthWrite: false, transparent: true, blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.ZeroFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneMinusSrcAlphaFactor }));
      sheet.f = f; sheet.frustumCulled = false; sheet.renderOrder = 90; L.scene.add(sheet);
    }
    // Not once the water is taking the desk.
    on = Math.max(0, 1 - G.walkK * 9); sheet.material.uniforms.k.value = on; sheet.visible = !L.sheet && on > 0 && f.n > 0; if (sheet.visible) { tex.needsUpdate = true; sheet.material.uniforms.l.value.fromArray(f.lean); }
  }
  // Once something has been cut the line of help has done its work.
  G.onair = () => { front(); if (state === 'holding') { const quiet = G.plates.size + G.strings.size > 0 || G.mode !== 'draw'; if (quiet !== h.hidden) quiet ? (h.hidden = true) : say('holding'); } else if (state === 'looking') h.hidden = G.mode !== 'draw'; };
  b.addEventListener('click', () => { if (P.state !== 'off') { P.close(); state = 'off'; h.hidden = true; if (!G.strokes.length) document.getElementById('help').classList.remove('gone'); return; } h.hidden = true; document.getElementById('help').classList.add('gone'); P.open(document.body).catch(() => {}); });
  // Only where there is a camera to open: a phone, over https.
  b.hidden = !N9.scene || (!P.can && !app);
})();

/* What the big moments sound like. Water taking the desk, the fall, the sand locking into squares, and every shape at once when the drawing is whole again. All made here, live. */
(function () {
  'use strict';
  const G = window.N9 && window.N9.page, A = window.SW && window.SW.audio; if (!G || !A) return;
  let mode = 'draw', whole = false, water = null; const ok = () => A.ctx && A.ctx.state === 'running' && A.noise && A.mix;
  const out = (n, wet) => { const c = A.ctx, v = c.createGain(); v.gain.value = 0; n.connect(v); v.connect(A.mix); if (wet && A.verb) { const w = c.createGain(); w.gain.value = wet; v.connect(w); w.connect(A.verb); } return v.gain; };
  // Noise through a filter that moves. steps: [seconds, filter Hz, loudness]
  function wash(steps, q, wet) { const c = A.ctx, t = c.currentTime + .005, s = c.createBufferSource(), b = c.createBiquadFilter(), g = out(b, wet); s.buffer = A.noise; s.loop = true; b.type = 'lowpass'; b.Q.value = q; s.connect(b); b.frequency.setValueAtTime(steps[0][1], t); g.setValueAtTime(.0001, t); for (const [at, f, v] of steps) { b.frequency.linearRampToValueAtTime(f, t + at); g.linearRampToValueAtTime(Math.max(.0001, v), t + at); } s.start(t, 1.3); s.stop(t + steps[steps.length - 1][0] + .1); return { g, s }; }
  function glide(f0, f1, sec, loud, end) { const c = A.ctx, t = c.currentTime + .005, o = c.createOscillator(), g = out(o, .1); o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + sec); g.setValueAtTime(.0001, t); g.linearRampToValueAtTime(loud, t + sec * .92); g.linearRampToValueAtTime(.0001, t + sec + end); o.start(t); o.stop(t + sec + end + .05); return { g, s: o }; }
  function thump(loud) { const c = A.ctx, t = c.currentTime + .002, o = c.createOscillator(), g = out(o, .2); o.frequency.setValueAtTime(96, t); o.frequency.exponentialRampToValueAtTime(36.7, t + .16); g.setValueAtTime(loud, t); g.exponentialRampToValueAtTime(.0001, t + .8); o.start(t); o.stop(t + .85); }
  // A dry mechanical click: one grain landing on its square.
  function click(at, f, loud, len) { const c = A.ctx, t = c.currentTime + at, s = c.createBufferSource(), b = c.createBiquadFilter(), g = out(b, .25); s.buffer = A.noise; s.loop = true; b.type = 'bandpass'; b.Q.value = 7; b.frequency.value = f; s.connect(b); g.setValueAtTime(loud, t); g.exponentialRampToValueAtTime(.0001, t + len); s.start(t, (at * 1.7) % 1.9); s.stop(t + len + .02); return { g, s }; }
  const stop = () => { if (!water || !ok()) return; const t = A.ctx.currentTime; for (const w of water) { const v = w.g.value; w.g.cancelScheduledValues(t); w.g.setValueAtTime(v, t); w.g.setTargetAtTime(0, t, .09); try { w.s.stop(t + .6); } catch (e) { } } water = null; };
  // The drawing's own notes, held, swelling while the camera climbs to the one place it is whole from.
  function swell(from, to) { const c = A.ctx, seen = new Set(), l = []; for (const p of G.plates.values()) { let f = p.hz; while (f > 420) f /= 2; const k = Math.round(f); if (f && !seen.has(k) && l.length < 6) { seen.add(k); l.push(f); } } const t = c.currentTime; return l.map((f, i) => { const o = c.createOscillator(), g = out(o, .7), a = t + from + i * .12; o.type = 'triangle'; o.frequency.value = f * (1 + (i & 1 ? 1.6e-3 : -1.6e-3)); g.setValueAtTime(.0001, a); g.linearRampToValueAtTime(.11 / Math.sqrt(l.length), t + to); g.setTargetAtTime(0, t + to, .5); o.start(a); o.stop(t + to + 3); return { g, s: o }; }); }
  const was = G.onair; G.onair = () => {
    if (was) was(); const m = G.mode; if (m !== mode) {
      if (ok()) {
        if (m === 'fall' && !G.calm) { const n = G.look && !G.look.sheet ? 3.7 : 2.5, a = n - 2.4; water = [wash([[.05, 90, .06], [Math.max(.2, a * .55), 330, .95], [a + .2, 520, .60], [n - .5, 1500, .46], [n - .12, 3200, .40], [n + .10, 700, .0001]], .9, .35), glide(146.8, 36.7, n - .1, .17, .1)]; }
        else if (m === 'walk' && mode === 'fall') { water = null; thump(.62); }
        else if (m === 'rise') { stop(); if (!G.calm) { const n = G.look && !G.look.sheet ? 3 : 1.7; water = [wash([[.10, 1700, .30], [n * .5, 700, .46], [n * .8, 1100, .34], [n, 160, .0001]], .8, .35)]; }; }
        else if (m === 'done') { if (!G.calm) { water = [click(.04, 1250, 1.5, .10)]; for (let i = 0; i < 30; i++) { const k = i / 30; water.push(click(.09 + Math.pow(k, .8) * 1.35, 1900 + 2600 * ((i * .618) % 1), .95 * (1 - k * .75), .030)); } water.push(...swell(1.6, 5.75)); } }
        else if (mode === 'done') stop();
      }
      mode = m;
    }
    // Whole again: every plate rings together, once.
    const t = G.top || 0; if (m === 'done' && t > .93 && !whole) { whole = true; if (ok()) { const q = A.mix.gain, t0 = A.ctx.currentTime; q.setTargetAtTime(.9 * Math.min(1, 1.45 / Math.sqrt(G.plates.size)), t0, .003); q.setTargetAtTime(.9, t0 + .45, .5); if (!G.calm) thump(.40); } if (G.ring) for (const p of G.plates.values()) G.ring(p, { x: null, power: .8, scatter: 0 }); } else if (t < .4) whole = false;
  };
})();

/* Nothing stumbles on the first strike or the first fall. What they need from the graphics chip is asked for as the page opens, one thing per frame, a long way out of sight. */
(function () {
  'use strict';
  const G = window.N9 && window.N9.page, L = G && G.look; if (!L || !L.addPlate || !L.addString) return;
  const F = 1e5, half = n => new Uint16Array(n), loop = []; for (let i = 0; i < 12; i++) loop.push(F + 4 * Math.cos(i * Math.PI / 6), F + 4 * Math.sin(i * Math.PI / 6));
  let list = [], n = 0; try {
    const o = L.addPlate({ slot: 0, loops: [loop], x: F, y: F, ox: F, oy: F, gw: 2, gh: 2, cell: 1, st: 1, area: 50, k: 0, big: [1], wave: half(96), edge: { tex: half(4), W: 2, H: 2, c: 4, x0: F, y0: F }, sand: new Float32Array(5), net: new Float32Array(2) }), s = L.addString({ pts: [F, F, F + 9, F] });
    list = [o.steel, o.sand, o.spark, o.hole, o.shade, o.net, o.wire, s.mesh].map(m => { m.visible = false; return v => { m.visible = v; }; });
  } catch (e) { return; }
  // The courier too: made now, drawn once with no size, hidden until the first fall.
  list.push(v => {
    if (v && G.courier && !G.player) { try { G.courier(); } catch (e) { return; } } const p = G.player; if (!p || !p.shadow || (v && G.mode !== 'draw')) return; const g = p.body.group, a = p.shadow.material.uniforms.uA; if (v) { p.warm = a.value; a.value = 0; g.scale.setScalar(1e-6); g.position.y += 900; g.visible = p.shadow.visible = true; g.traverse(m => { if (m.frustumCulled) { m.frustumCulled = false; m.userData.cull = 1; } }); }
    else if (p.warm != null) { a.value = p.warm; p.warm = null; g.scale.setScalar(1); if (!G.spot) { g.position.y -= 900; g.visible = p.shadow.visible = false; } g.traverse(m => { if (m.userData.cull) { m.frustumCulled = true; delete m.userData.cull; } }); }
  });
  const was = G.onair; G.onair = () => { if (was) was(); if (n > list.length) return; if (n) list[n - 1](false); if (n < list.length) list[n](true); n++; };
})();
