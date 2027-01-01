/* 2027 新年煙火（一次性）：畫在頁面最底層，只有煙火粒子和文字。
 * 由 index.html 最下面那一小段決定要不要播；播完會把畫布、計時器、樣式全部清掉。
 * 要拿掉：刪掉這個檔案，以及 index.html 裡「2027 新年煙火」那一段。 */
window.NY2027 = (function () {
    'use strict';
    // 中段的三個出場位置：放圖片網址就會各自從一發煙火裡出現；沒放或讀不到就略過，不會留空白
    const GUESTS = [];          // 例：['data/ny/1.webp', 'data/ny/2.webp', 'data/ny/3.webp']
    const LINES = ['2027', '新年快樂'];
    const DIM = .1;             // 播放時內容淡到多少（碰到頁面就立刻恢復）
    const FONT = '"Microsoft JhengHei","PingFang TC","Noto Sans TC","Noto Sans CJK TC",sans-serif';
    const DARK = { c: ['#ffcf70', '#ff7b6e', '#7cc4ff', '#86efb8', '#c49bff', '#ff98cf'], gold: '#ffc861', text: ['#fff6d2', '#ffd15c', '#ff9a5a'], halo: 'rgba(255,165,60,.75)' };
    const LIGHT = { c: ['#c07a00', '#d8323c', '#1f74cf', '#0f9468', '#7440d0', '#d2388c'], gold: '#c07a00', text: ['#d01f2e', '#d8461a', '#b86a00'], halo: 'rgba(255,255,255,.95)' };
    const TAU = Math.PI * 2, rnd = (a, b) => a + Math.random() * (b - a), clamp = (v, a, b) => v < a ? a : v > b ? b : v;
    const io = x => x < .5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
    let run = null;

    function isLight() {
        const m = (getComputedStyle(document.body).backgroundColor.match(/[\d.]+/g) || [0, 0, 0]).map(Number);
        return .299 * m[0] + .587 * m[1] + .114 * m[2] > 140;
    }
    // 光暈：每個顏色先畫好一張小圖，播放時只要貼上
    function glow(color) {
        const c = document.createElement('canvas'), n = 64; c.width = c.height = n;
        const g = c.getContext('2d'), r = g.createRadialGradient(n / 2, n / 2, 0, n / 2, n / 2, n / 2);
        r.addColorStop(0, color); r.addColorStop(.25, color + '88'); r.addColorStop(1, color + '00');
        g.fillStyle = r; g.fillRect(0, 0, n, n); return c;
    }

    function play() {
        if (run) return;
        const guests = [];
        Promise.all(GUESTS.slice(0, 3).map(src => new Promise(ok => {
            const im = new Image(), t = setTimeout(ok, 4000);
            im.onload = () => { clearTimeout(t); if (im.naturalWidth) guests.push(im); ok(); };
            im.onerror = () => { clearTimeout(t); ok(); };
            im.src = src;
        }))).then(() => start(guests));
        run = { stop() {} };
    }

    function start(guests) {
        const root = document.documentElement, cv = document.createElement('canvas'), g = cv.getContext('2d');
        if (!g) { run = null; return; }
        cv.id = 'nyCanvas'; cv.setAttribute('aria-hidden', 'true');
        const css = document.createElement('style');
        css.textContent = '#nyCanvas{position:fixed;inset:0;width:100%;height:100%;z-index:-1;pointer-events:none}' +
            '.page-layout>.right-panel,.page-layout>.left-panel:not(.open),#mobileToolPanel{transition:opacity .22s ease-out}' +
            'html.ny-dim .page-layout>.right-panel,html.ny-dim .page-layout>.left-panel:not(.open),html.ny-dim #mobileToolPanel{opacity:' + DIM + ';transition:opacity .9s ease-in-out}';
        document.head.appendChild(css); document.body.appendChild(cv);

        let W, H, U, A, light, P, sprites, text, pts, q = 1, dpr;
        function theme() {
            const l = isLight(); if (l === light) return false;
            light = l; P = l ? LIGHT : DARK; sprites = {}; P.c.concat(P.gold).forEach(c => sprites[c] = glow(c)); return true;
        }
        function area() {       // 看得到的範圍：扣掉左側工具列、手機的標題和底部選單
            const r = id => { const e = document.getElementById(id), b = e && e.getBoundingClientRect(); return b && b.width && b.height ? b : null; };
            const rail = r('deskRail'), top = r('mobileHeader'), nav = r('mobileBottomNav');
            const x = rail && rail.width < W / 3 ? rail.right : 0, y = top ? Math.max(0, top.bottom) : 0;
            return { x, y, w: root.clientWidth - x, h: (nav ? nav.top : H) - y };
        }
        function size() {
            W = innerWidth; H = innerHeight; dpr = Math.min(q < 1 ? 1 : 1.5, devicePixelRatio || 1);
            cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr); cv.style.height = H + 'px';
            U = Math.sqrt(W * H); A = area(); makeText();
        }
        function makeText() {
            const fs = Math.min(A.w * .215, A.h * .3), lh = fs * 1.16, c = document.createElement('canvas');
            const pad = fs * .35, w = Math.ceil(fs * 4.1 + pad * 2), h = Math.ceil(lh * 2 + pad * 2);
            c.width = Math.ceil(w * dpr); c.height = Math.ceil(h * dpr);
            const x = c.getContext('2d', { willReadFrequently: true }); x.scale(dpr, dpr);
            x.textAlign = 'center'; x.textBaseline = 'middle';
            const put = (fn) => { x.font = `900 ${fs * 1.3}px ${FONT}`; fn(LINES[0], w / 2, pad + lh * .48); x.font = `900 ${fs}px ${FONT}`; fn(LINES[1], w / 2, pad + lh * 1.52); };
            put((s, a, b) => x.fillText(s, a, b));
            // 從字的形狀取點，煙火粒子就飛到這些點
            const d = x.getImageData(0, 0, c.width, c.height).data, all = [], st = Math.max(2, fs / 46);
            for (let yy = 0; yy < h; yy += st) for (let xx = 0; xx < w; xx += st) if (d[((yy * dpr | 0) * c.width + (xx * dpr | 0)) * 4 + 3] > 130) all.push([xx, yy]);
            const max = W < 700 ? 1300 : 2400, keep = Math.min(1, max / all.length);
            const ox = A.x + A.w / 2 - w / 2, oy = A.y + A.h * .47 - h / 2, B = W < 700 ? 4 : 6;
            pts = all.filter(() => Math.random() < keep).map(([px, py]) => {
                const b = clamp(Math.floor(px / w * B + rnd(-.7, .7)), 0, B - 1), an = rnd(0, TAU), sp = Math.sqrt(Math.random()) * U * .17;
                return { x: ox + px + rnd(-st, st) * .5, y: oy + py + rnd(-st, st) * .5, b, vx: Math.cos(an) * sp, vy: Math.sin(an) * sp, d: rnd(0, .4), c: Math.random() * P.c.length | 0, s: rnd(1.3, 2.3), f: rnd(0, TAU), dx: rnd(-30, 30) };
            });
            const bursts = Array.from({ length: B }, (_, i) => ({ x: ox + w * (i + .5) / B, y: oy + h * (i % 2 ? .3 : .55), d: i * .09 }));
            // 清楚的字：粒子到位後淡入
            x.clearRect(0, 0, w, h);
            const gr = x.createLinearGradient(0, pad, 0, h - pad); P.text.forEach((k, i) => gr.addColorStop(i / 2, k));
            x.fillStyle = gr; x.shadowColor = P.halo; x.shadowBlur = fs * .16 * dpr; put((s, a, b) => x.fillText(s, a, b));
            if (light) put((s, a, b) => x.fillText(s, a, b)); else { x.shadowBlur = 0; put((s, a, b) => x.fillText(s, a, b)); }
            text = { c, x: ox, y: oy, w, h, bursts };
        }

        // ── 節目表（秒）──
        const small = innerWidth < 700, gN = guests.length, GT = 5.6, TT = gN ? 10.4 : 6.9, OUT = TT + 6.4, END = OUT + 1.7;
        const shows = [];
        const shell = (t, x, y, r, type) => shows.push({ t, x, y, r, type, c: null, p: null });
        const TYPES = ['peony', 'double', 'willow', 'ring', 'peony', 'double'];
        const n = small ? 10 : 15;
        for (let i = 0; i < n; i++) shell(1.1 + i * 4.6 / n + rnd(-.1, .1), clamp(.5 + (i % 2 ? 1 : -1) * rnd(.06, .42), .08, .92), rnd(.14, .5), rnd(.13, .21), TYPES[i % TYPES.length]);
        if (gN) for (let i = 0; i < 6; i++) shell(GT + 1.4 + i * .55, i % 2 ? rnd(.06, .2) : rnd(.8, .94), rnd(.1, .3), rnd(.08, .12), 'peony');
        for (let i = 0; i < (small ? 7 : 11); i++) shell(TT + 1.2 + i * .5, i % 2 ? rnd(.05, .24) : rnd(.76, .95), i % 3 ? rnd(.08, .24) : rnd(.72, .88), rnd(.09, .14), i % 4 === 2 ? 'ring' : 'peony');

        function build(s) {
            const w = s.type === 'willow', N = Math.round((s.type === 'ring' ? 44 : w ? 70 : 96) * (small ? .7 : 1) * (q < 1 ? .6 : 1)), R = s.r * U;
            s.k = w ? 1.5 : 2.3; s.life = w ? 2.7 : 1.9; s.g = R * (w ? .42 : .3); s.R = R;
            const a = Math.random() * P.c.length | 0; s.c = w ? [P.gold] : s.type === 'double' ? [P.c[a], P.c[(a + 2) % 6]] : [P.c[a]];
            const tilt = rnd(.35, 1), rot = rnd(0, TAU);
            s.p = s.c.map((_, j) => Array.from({ length: Math.round(N * (j ? .5 : 1)) }, (_, i) => {
                let vx, vy;
                if (s.type === 'ring') { const q1 = i / N * TAU, cx = Math.cos(q1), cy = Math.sin(q1) * tilt; vx = cx * Math.cos(rot) - cy * Math.sin(rot); vy = cx * Math.sin(rot) + cy * Math.cos(rot); }
                else { const z = rnd(-1, 1), q1 = rnd(0, TAU), m = Math.sqrt(1 - z * z); vx = Math.cos(q1) * m; vy = Math.sin(q1) * m; }
                const sp = R * s.k * (j ? .5 : 1) * (s.type === 'ring' ? 1 : rnd(.86, 1.06));
                return [vx * sp, vy * sp, rnd(0, TAU)];
            }));
        }
        const RISE = .85;
        function rocket(x, y, k, c) {
            const e = 1 - (1 - k) * (1 - k), y0 = A.y + A.h + 8, yy = y0 + (y - y0) * e, tail = (1 - k) * 46 + 8;
            g.globalAlpha = .9 * Math.min(1, (1 - k) * 4 + .25); g.strokeStyle = c; g.lineWidth = 2; g.beginPath(); g.moveTo(x, yy); g.lineTo(x, yy + tail); g.stroke();
            g.drawImage(sprites[c], x - 9, yy - 9, 18, 18);
        }
        function flash(x, y, r, age, c) {
            if (age > .22) return; const k = 1 - age / .22, z = r * (.5 + age * 2);
            g.globalAlpha = k * (light ? .35 : .8); g.drawImage(sprites[c], x - z, y - z, z * 2, z * 2);
        }
        function drawShell(s, t) {
            const x = A.x + s.x * A.w, y = A.y + s.y * A.h, age = t - s.t;
            if (age < -RISE) return true;
            if (!s.p) build(s);
            if (age < 0) { rocket(x, y, 1 + age / RISE, s.c[0]); return true; }
            if (age > s.life) return false;
            flash(x, y, s.R * .8, age, s.c[0]);
            const a = Math.min(1, (1 - age / s.life) * 1.9), willow = s.type === 'willow', segs = willow ? 7 : 4, dt = willow ? .075 : .045, lw = light ? 2.2 : 1.9;
            const at = (v, tt, i) => v[i] * (1 - Math.exp(-s.k * tt)) / s.k + (i ? .5 * s.g * tt * tt : 0);
            s.p.forEach((list, j) => {
                g.strokeStyle = s.c[j];
                for (let m = 0; m < segs; m++) {
                    const t1 = age - m * dt, t2 = Math.max(0, t1 - dt); if (t1 <= 0) break;
                    g.globalAlpha = a * Math.pow(1 - m / segs, 1.4); g.lineWidth = lw * (1 - m / segs * .6); g.beginPath();
                    for (const v of list) { if (age > s.life * .55 && m === 0 && Math.sin(age * 34 + v[2]) < -.2) continue; g.moveTo(x + at(v, t1, 0), y + at(v, t1, 1)); g.lineTo(x + at(v, t2, 0), y + at(v, t2, 1)); }
                    g.stroke();
                }
                if (q === 1) { g.globalAlpha = a * (light ? .3 : .55); const im = sprites[s.c[j]]; for (const v of list) g.drawImage(im, x + at(v, age, 0) - 6, y + at(v, age, 1) - 6, 12, 12); }
                if (!light && age < .7) { g.globalAlpha = (1 - age / .7) * .9; g.fillStyle = '#fff'; for (const v of list) g.fillRect(x + at(v, age, 0) - 1, y + at(v, age, 1) - 1, 2, 2); }
            });
            return true;
        }
        function drawGuests(t) {
            const L = 4.4, box = Math.min(A.w * .96 / (gN + 1), A.h * .36);
            guests.forEach((im, i) => {
                const age = t - GT - i * .55, x = A.x + A.w * (i + 1) / (gN + 1), y = A.y + A.h * (i % 2 ? .4 : .5), c = P.c[i * 2];
                if (age < -RISE || age > L) return;
                if (age < 0) { g.globalCompositeOperation = mode(); rocket(x, y, 1 + age / RISE, c); return; }
                g.globalCompositeOperation = mode(); flash(x, y, box * .9, age, c);
                const inn = clamp(age / .5, 0, 1), z = (1 - Math.pow(1 - inn, 3)) * (1 + Math.sin(inn * Math.PI) * .12), k = box / Math.max(im.naturalWidth, im.naturalHeight) * z;
                g.globalCompositeOperation = 'source-over'; g.globalAlpha = Math.min(inn * 1.5, 1, (L - age) / .6);
                g.drawImage(im, x - im.naturalWidth * k / 2, y - im.naturalHeight * k / 2 + Math.sin(age * 2.2 + i) * 5, im.naturalWidth * k, im.naturalHeight * k);
            });
        }
        const mode = () => light ? 'source-over' : 'lighter';
        function drawText(t) {
            const B = text.bursts, out = t - OUT;
            B.forEach((b, i) => {
                const age = t - TT - b.d, c = P.c[i % 6];
                if (age < -RISE) return; if (age < 0) rocket(b.x, b.y, 1 + age / RISE, c); else flash(b.x, b.y, U * .16, age, c);
            });
            if (t < TT) return;
            const crisp = clamp((t - TT - 1.35) / .8, 0, 1) * clamp(1 - out / .9, 0, 1);
            if (crisp > 0) { g.globalCompositeOperation = 'source-over'; g.globalAlpha = crisp; g.drawImage(text.c, text.x, text.y, text.w, text.h); g.globalCompositeOperation = mode(); }
            const fade = out > 0 ? clamp(1 - out / 1.6, 0, 1) : 1, hold = t - TT > 2.3 && out < 0;
            for (let k = 0; k < 6; k++) {
                g.fillStyle = P.c[k];
                for (const p of pts) {
                    if (p.c !== k) continue;
                    const b = B[p.b], a = t - TT - b.d; if (a < 0) continue;
                    const e = io(clamp((a - .4 - p.d) / .95, 0, 1)), m = (1 - Math.exp(-3 * a)) * 1.05;
                    let x = (b.x + p.vx * m) * (1 - e) + p.x * e, y = (b.y + p.vy * m + 22 * a * a) * (1 - e) + p.y * e, al = fade;
                    if (hold) { al = Math.max(0, Math.sin(t * 2.6 + p.f) - .55) * 1.6; if (!al) continue; }
                    else if (out > 0) { x += p.dx * out; y += 70 * out * out * (1 + p.d * 2); }
                    g.globalAlpha = al; const z = p.s * (1 + (1 - e) * .5); g.fillRect(x - z / 2, y - z / 2, z, z);
                }
            }
        }

        // ── 碰到頁面：內容立刻恢復清楚，停手一陣子才再淡掉 ──
        let t = 0, last = 0, raf = 0, hot = -9, slow = 0, seen = 0, wasLow = false;
        const EV = ['pointerdown', 'keydown', 'wheel', 'touchstart'], touch = () => { hot = t; root.classList.remove('ny-dim'); };
        const busy = () => { const e = document.activeElement; return NY2027.blocked() || !!(e && /^(INPUT|TEXTAREA|SELECT)$/.test(e.tagName) && !/^(checkbox|radio|button)$/.test(e.type) && e.getClientRects().length && hot > -9); };
        let rw = innerWidth, rh = innerHeight;
        const onSize = () => { if (innerWidth === rw && Math.abs(innerHeight - rh) < 130) return; rw = innerWidth; rh = innerHeight; size(); };
        function stop() {
            if (!run) return; cancelAnimationFrame(raf);
            EV.forEach(e => removeEventListener(e, touch, true)); removeEventListener('resize', onSize);
            root.classList.remove('ny-dim'); cv.width = cv.height = 0; cv.remove(); setTimeout(() => css.remove(), 300);
            pts = text = null; shows.length = 0; run = null;
        }
        function frame(now) {
            raf = requestAnimationFrame(frame);
            const dt = last ? (now - last) / 1000 : 0; last = now; t += Math.min(dt, .1);
            if (t >= END || root.classList.contains('kind-frame-on')) { stop(); return; }   // 播完，或切到另一種船：收乾淨
            if (dt && dt < .5 && t > 1 && !wasLow) { seen++; if (dt > .03) slow++; if (seen > 50) { if (slow > 25) { wasLow = true; q = .5; size(); } seen = slow = 0; } }   // 跑不動就降低精細度
            if (theme()) { shows.forEach(s => { s.p = null; }); makeText(); }
            root.classList.toggle('ny-dim', t < OUT + .6 && t - hot > 2.5 && !busy());
            g.setTransform(dpr, 0, 0, dpr, 0, 0); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; g.clearRect(0, 0, W, H);
            g.globalCompositeOperation = mode(); g.lineCap = 'round';
            for (let i = shows.length - 1; i >= 0; i--) if (!drawShell(shows[i], t)) shows.splice(i, 1);
            if (gN) drawGuests(t);
            g.globalCompositeOperation = mode(); drawText(t);
        }
        theme(); size();
        EV.forEach(e => addEventListener(e, touch, { capture: true, passive: true })); addEventListener('resize', onSize);
        run = { stop }; raf = requestAnimationFrame(frame);
    }

    // 有視窗或抽屜開著的時候不播、也不淡化
    function blocked() {
        return [...document.querySelectorAll('.visible.update-notice-overlay,#manualOverlay.open,.left-panel.open,.sub-modal-overlay,.custom-alert-overlay,.custom-confirm-overlay,#imageModal,#mobMoreSheet,.ft-overlay')]
            .some(e => e.getClientRects().length && getComputedStyle(e).visibility !== 'hidden');
    }
    return { play, blocked, stop: () => run && run.stop(), get playing() { return !!run; } };
})();
