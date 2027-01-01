/* 2027 新年煙火（一次性）：畫在頁面最底層，只有煙火粒子和文字。
 * 由 index.html 最下面那一小段決定要不要播；播完會把畫布、計時器、樣式全部清掉。
 * 要拿掉：刪掉這個檔案，以及 index.html 裡「2027 新年煙火」那一段。 */
window.NY2027 = (function () {
    'use strict';
    // 中段的三個出場位置：放圖片網址就會各自從一發煙火裡出現；沒放或讀不到就略過，不會留空白
    const GUESTS = [];          // 例：['data/ny/1.webp', 'data/ny/2.webp', 'data/ny/3.webp']
    // 每個字的點：沿著筆畫中心線等距排列，單位是字高的千分之一（由 gen_dots.py 產生，不靠使用者電腦的字型）
    const DOTS = {
        '2': '505,660 462,660 420,660 378,660 335,660 292,660 250,660 208,660 165,660 125,652 482,135 494,178 495,220 488,262 472,302 228,45 268,37 310,35 350,39 388,50 272,498 240,523 210,548 165,82 140,608 398,400 430,72 112,152 88,182 450,340 132,118 168,580 322,460 425,372 375,420 460,102 298,478 345,440',
        '0': '480,542 494,500 504,458 510,412 512,370 512,325 508,282 500,238 490,198 102,200 94,240 87,280 84,320 83,360 86,402 90,442 98,480 218,655 258,667 298,671 340,668 378,658 225,45 265,36 302,34 340,38 125,558 478,165 405,642 378,50 180,630 435,95 158,608 460,582 118,160 142,115 442,608 462,132 175,75 408,70',
        '7': '112,38 158,35 202,35 248,35 292,35 338,35 382,35 428,35 470,35 265,482 258,522 252,560 242,642 246,602 463,78 445,112 345,272 320,325 290,400 275,452 302,365 372,220 410,162 82,60 392,188',
        '新': '808,392 808,448 808,500 808,555 808,608 808,662 808,715 808,768 808,822 808,875 808,928 305,902 315,842 315,782 315,725 315,665 315,605 315,548 608,708 616,652 620,598 620,545 620,490 620,435 620,382 620,315 620,252 620,190 622,130 90,388 148,388 205,388 260,388 315,392 102,545 155,545 208,545 260,545 522,545 470,545 420,545 368,545 507,130 455,130 405,130 352,130 308,118 388,388 435,388 485,388 532,388 230,130 168,130 108,132 688,380 750,380 798,115 740,119 682,120 315,492 315,442 932,380 872,380 240,305 208,258 178,215 848,107 888,95 495,912 438,915 238,928 172,710 195,662 285,68 350,338 108,820 80,855 208,902 585,782 562,830 398,255 370,305 130,785 448,720 412,672 155,745 538,868 598,745',
        '年': '925,618 868,618 810,618 755,618 698,618 642,618 585,618 530,618 535,168 598,168 658,168 718,168 778,168 838,168 890,188 530,372 590,372 650,372 710,372 770,372 828,372 530,890 528,835 528,780 528,728 528,672 470,618 415,618 360,618 308,618 255,612 470,372 418,372 365,372 312,372 260,375 475,168 420,168 368,168 315,168 265,158 528,435 528,495 528,555 252,550 252,492 252,435 528,225 528,272 528,322 68,620 128,618 188,618 172,282 208,230 278,100 72,402 22,410 132,335 102,372 292,65',
        '快': '210,915 212,860 212,805 212,752 212,698 212,642 212,590 212,535 212,480 212,428 212,372 212,318 212,265 610,222 668,222 722,222 780,222 832,233 838,288 838,342 838,400 838,455 838,510 608,515 608,455 608,398 608,340 608,282 542,518 482,518 422,518 362,520 212,208 212,155 212,102 212,50 608,158 608,95 608,35 432,225 490,222 548,222 662,520 720,518 775,518 262,267 299,298 328,332 958,518 898,518 585,638 596,595 602,555 80,355 112,282 370,895 292,888 985,880 918,878 722,678 685,612 552,715 792,770 415,870 862,838 452,840 62,400 760,732 480,812 518,772 572,678',
        '樂': '68,652 122,650 178,650 232,650 288,650 342,650 398,650 442,675 908,650 852,650 800,650 748,650 695,650 642,650 588,650 538,652 562,495 502,495 445,495 390,488 382,432 382,375 382,318 478,118 530,130 572,152 572,205 572,260 572,312 478,725 478,778 478,830 478,882 478,932 507,315 445,315 382,252 382,195 382,138 572,428 572,372 95,495 158,497 220,488 682,495 745,496 805,488 85,255 148,262 208,272 792,272 732,262 672,255 478,615 478,560 430,129 582,742 549,708 880,532 870,472 140,880 82,898 265,408 278,465 182,332 850,410 770,330 488,68 300,520 198,858 240,838 628,780 670,812 765,72 745,110 158,375 135,410 745,372 722,408 715,165 692,200 288,810 190,50 112,190 850,898 55,515 810,885 170,92 775,870 352,762 150,128 255,210 832,225 705,835 642,515 385,735 320,788 450,960 888,885 695,455 235,242 418,705 110,452'
    };
    Object.keys(DOTS).forEach(k => DOTS[k] = DOTS[k].split(' ').map(q => q.split(',').map(Number)));
    const DIM = .1;             // 播放時內容淡到多少（碰到頁面就立刻恢復）
    const DARK = { c: ['#ffcf70', '#ff7b6e', '#7cc4ff', '#86efb8', '#c49bff', '#ff98cf'], gold: '#ffc861', text: ['#ffe9a8', '#ffdb7a', '#ffc95a', '#ffb257', '#ff9a5a'] };
    const LIGHT = { c: ['#c07a00', '#d8323c', '#1f74cf', '#0f9468', '#7440d0', '#d2388c'], gold: '#c07a00', text: ['#c8102e', '#d0202a', '#d23a1c', '#c94f0c', '#b26000'] };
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

    // 文字用的一顆煙火點：實心的點，外面一圈光
    function ember(color, light) {
        const c = document.createElement('canvas'), n = 64; c.width = c.height = n; const g = c.getContext('2d');
        g.globalAlpha = light ? .3 : .62; g.drawImage(glow(color), 0, 0); g.globalAlpha = 1;
        g.fillStyle = color; g.beginPath(); g.arc(n / 2, n / 2, n * (light ? .11 : .09), 0, TAU); g.fill();
        if (!light) { g.fillStyle = '#fffbe8'; g.beginPath(); g.arc(n / 2, n / 2, n * .055, 0, TAU); g.fill(); }
        return c;
    }

    function play() {
        if (run) run.stop();            // 播到一半再按重看：從頭開始
        const me = run = { stop() { if (run === me) run = null; } };
        const guests = [];
        Promise.all(GUESTS.slice(0, 3).map(src => new Promise(ok => {
            const im = new Image(), t = setTimeout(ok, 4000);
            im.onload = () => { clearTimeout(t); if (im.naturalWidth) guests.push(im); ok(); };
            im.onerror = () => { clearTimeout(t); ok(); };
            im.src = src;
        }))).then(() => { if (run === me) start(guests); });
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

        const small = innerWidth < 700;
        let W, H, U, A, light, P, sprites, embers, text, pts, q = 1, dpr;
        function theme() {
            const l = isLight(); if (l === light) return false;
            light = l; P = l ? LIGHT : DARK; sprites = {}; P.c.concat(P.gold).forEach(c => sprites[c] = glow(c)); embers = P.text.map(c => ember(c, l)); return true;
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
            // 直的螢幕排三行，字才夠大；橫的排兩行
            const tall = A.h > A.w * 1.2, rows = tall ? ['2027', '新年', '快樂'] : ['2027', '新年快樂'], n = rows.length;
            const fs = Math.min(A.w / (tall ? 2.55 : 4.9), A.h / (tall ? 4.3 : 3)), lh = fs * 1.2, big = tall ? .86 : 1.3;
            const cx = A.x + A.w / 2, top = A.y + A.h * (tall ? .43 : .46) - lh * n / 2, B = [];
            pts = [];
            rows.forEach((row, ri) => {
                const num = ri === 0, z = num ? fs * big : fs, adv = num ? z * .7 : fs * 1.13, gw = num ? z * .6 : fs, gh = num ? z * .7 : fs * .97;
                const x0 = cx - (adv * (row.length - 1) + gw) / 2, y0 = top + lh * (ri + .5) - gh / 2;
                [...row].forEach((ch, i) => {
                    const b = B.push({ x: x0 + adv * i + gw / 2, y: y0 + gh / 2, d: B.length * .1, c: B.length % P.c.length }) - 1;
                    const add = (x, y, free) => {
                        const an = rnd(0, TAU), sp = Math.sqrt(Math.random()) * fs * (free ? 1.05 : .85);
                        pts.push({ x, y, b, free, vx: Math.cos(an) * sp, vy: Math.sin(an) * sp, d: rnd(0, .35), c: clamp(Math.floor((y - top) / (lh * n) * 5), 0, 4), f: rnd(0, TAU), w: rnd(2.2, 4.2), dx: rnd(-26, 26) });
                    };
                    DOTS[ch].forEach(([x, y]) => add(x0 + adv * i + x * z / 1000, y0 + y * z / 1000, false));
                    for (let k = 0; k < (small ? 24 : 40); k++) add(0, 0, true);      // 沒排進字裡的火花，散開後就消失
                });
            });
            text = { bursts: B, r: Math.max(6, fs / 18 * 1.45) };     // r：一顆點連同光暈的大小
        }

        // ── 節目表（秒）──
        const gN = guests.length, GT = 5.6, TT = gN ? 10.4 : 6.9, OUT = TT + 6.4, END = OUT + 1.7;
        const shows = [];
        const shell = (t, x, y, r, type) => shows.push({ t, x, y, r, type, c: null, p: null });
        const TYPES = ['peony', 'double', 'willow', 'ring', 'peony', 'double'];
        const n = small ? 10 : 15;
        for (let i = 0; i < n; i++) shell(1.1 + i * 4.6 / n + rnd(-.1, .1), clamp(.5 + (i % 2 ? 1 : -1) * rnd(.06, .42), .08, .92), rnd(.14, .5), rnd(.13, .21), TYPES[i % TYPES.length]);
        if (gN) for (let i = 0; i < 6; i++) shell(GT + 1.4 + i * .55, i % 2 ? rnd(.06, .2) : rnd(.8, .94), rnd(.1, .3), rnd(.08, .12), 'peony');
        for (let i = 0; i < (small ? 7 : 11); i++) shell(TT + 1.2 + i * .5, i % 2 ? rnd(.05, .24) : rnd(.76, .95), small ? rnd(.8, .92) : i % 3 ? rnd(.08, .24) : rnd(.72, .88), rnd(.09, .14), i % 4 === 2 ? 'ring' : 'peony');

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
            const B = text.bursts, out = t - OUT, R = text.r;
            B.forEach(b => {
                const age = t - TT - b.d, c = P.c[b.c];
                if (age < -RISE) return; if (age < 0) rocket(b.x, b.y, 1 + age / RISE, c); else flash(b.x, b.y, R * 9, age, c);
            });
            if (t < TT) return;
            const at = (p, tt) => {
                const b = B[p.b], a = tt - b.d, e = p.free ? 0 : io(clamp((a - .35 - p.d) / .9, 0, 1)), m = (1 - Math.exp(-3.2 * a)) * 1.04;
                let x = (b.x + p.vx * m) * (1 - e) + p.x * e, y = (b.y + p.vy * m + (p.free ? 34 : 18) * a * a) * (1 - e) + p.y * e;
                const o = tt + TT - OUT - p.d; if (o > 0 && !p.free) { x += p.dx * o; y += 95 * o * o; }
                return [x, y, e];
            };
            for (const p of pts) {
                const tt = t - TT, a = tt - B[p.b].d; if (a <= 0) continue;
                let al = p.free ? clamp(1.5 - a, 0, 1) : out > 0 ? clamp(1 - (out - p.d) / 1.15, 0, 1) : 1; if (al <= 0) continue;
                const [x, y, e] = at(p, tt), moving = e < 1 || out > p.d, im = embers[p.c];
                // 排好之後每顆點各自閃爍，偶爾亮一下
                const s = moving ? 1 : .92 + .1 * Math.sin(t * p.w * 2 + p.f) + Math.max(0, Math.sin(t * p.w * .8 + p.f) - .93) * 7;
                if (!moving) al *= .86 + .14 * Math.sin(t * p.w * 3 + p.f * 2);
                if (moving && q === 1) for (let k = 2; k; k--) {        // 移動時拖一點尾巴
                    const o = at(p, Math.max(B[p.b].d, tt - k * .035)), z = R * (.8 - k * .15); g.globalAlpha = al * (.5 - k * .15); g.drawImage(im, o[0] - z, o[1] - z, z * 2, z * 2);
                }
                const z = R * s; g.globalAlpha = al; g.drawImage(im, x - z, y - z, z * 2, z * 2);
            }
        }

        // ── 碰到頁面：內容立刻恢復清楚，停手一陣子才再淡掉 ──
        let t = 0, last = 0, raf = 0, hot = -9, slow = 0, seen = 0, wasLow = false;
        const EV = ['pointerdown', 'keydown', 'wheel', 'touchstart'], touch = () => { hot = t; root.classList.remove('ny-dim'); };
        const busy = () => { const e = document.activeElement; return NY2027.blocked() || !!(e && /^(INPUT|TEXTAREA|SELECT)$/.test(e.tagName) && !/^(checkbox|radio|button)$/.test(e.type) && e.getClientRects().length && hot > -9); };
        let rw = innerWidth, rh = innerHeight;
        const onSize = () => { if (innerWidth === rw && Math.abs(innerHeight - rh) < 130) return; rw = innerWidth; rh = innerHeight; size(); };
        function stop() {
            if (run !== self) return; cancelAnimationFrame(raf);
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
        const self = run = { stop }; raf = requestAnimationFrame(frame);
    }

    // 有視窗或抽屜開著的時候不播、也不淡化
    function blocked() {
        return [...document.querySelectorAll('.visible.update-notice-overlay,#manualOverlay.open,.left-panel.open,.sub-modal-overlay,.custom-alert-overlay,.custom-confirm-overlay,#imageModal,#mobMoreSheet,.ft-overlay')]
            .some(e => e.getClientRects().length && getComputedStyle(e).visibility !== 'hidden');
    }
    return { play, blocked, stop: () => run && run.stop(), get playing() { return !!run; } };
})();
