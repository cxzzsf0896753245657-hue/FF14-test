/* 潛水艇攻略的互動：
 * - 獨立頁面（guide/）：所有章節排成一頁，左側目錄標出目前讀到哪裡。
 * - 計時器左側的「攻略」面板：讀取 guide/index.html 的內容，一次顯示一章。
 * 記在瀏覽器裡的東西：看過的章節、打勾清單、自己填的潛水艇等級。 */
window.SubGuide = (function () {
    'use strict';
    const $ = (r, s) => r.querySelector(s), $$ = (r, s) => [...r.querySelectorAll(s)];
    const esc = s => s.replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
    const MAX = 135;

    function mount(root, opt) {
        opt = opt || {};
        // 獨立頁面在測試環境要自己加前綴；計時器裡的 localStorage 已經處理好了
        const pre = opt.page && /\/ff14-test(\/|$)/i.test(location.pathname) ? '__test__:' : '';
        const get = (k, d) => { try { const v = JSON.parse(localStorage.getItem(pre + k)); return v == null ? d : v; } catch (e) { return d; } };
        const set = (k, v) => { try { localStorage.setItem(pre + k, JSON.stringify(v)); } catch (e) {} };
        const secs = $$(root, '.sg-ch'), ids = secs.map(s => s.dataset.chSec), names = {};
        const side = $(root, '.sg-side'), toc = $(root, '.sg-toc'), hits = $(root, '.sg-hits'), find = $(root, '.sg-find input');
        const barName = $(root, '.sg-bar span'), menu = $(root, '[data-act=menu]');
        const scroller = opt.scroller || document.scrollingElement;
        const narrow = () => getComputedStyle($(root, '.sg-bar')).display !== 'none';
        $$(root, '.sg-tab').forEach(t => { names[t.dataset.ch] = t.dataset.name; });
        let cur = null;

        // 遊戲圖示、圖片讀不到時直接拿掉，不留破圖
        root.addEventListener('error', e => { if (e.target.matches && e.target.matches('img.gi, img.ph')) e.target.remove(); }, true);
        $$(root, 'img.gi, img.ph').forEach(im => { if (im.complete && im.currentSrc && !im.naturalWidth) im.remove(); });

        function sizes() {
            root.style.setProperty('--sg-bar', narrow() ? '50px' : '0px');
            if (opt.scroller) root.style.setProperty('--sg-vh', opt.scroller.clientHeight + 'px');
        }
        function mark(id) {
            cur = id;
            $$(root, '.sg-tab').forEach(t => {
                const on = t.dataset.ch === id; t.classList.toggle('on', on);
                if (on) { t.setAttribute('aria-current', 'true'); if (!narrow() && toc.scrollHeight > toc.clientHeight) { const y = t.offsetTop - toc.offsetTop; if (y < toc.scrollTop || y + t.offsetHeight > toc.scrollTop + toc.clientHeight) toc.scrollTop = y - toc.clientHeight / 2; } }
                else t.removeAttribute('aria-current');
            });
            const i = ids.indexOf(id);
            barName.innerHTML = '<small>' + (i + 1) + '/' + ids.length + '</small>' + esc(names[id]);
            $(root, '[data-act=prev]').disabled = i <= 0; $(root, '[data-act=next]').disabled = i >= ids.length - 1;
        }

        // ── 看過的章節 ──
        let read = new Set(get('sub_guide_read', []).filter(x => ids.includes(x)));
        function paintRead() {
            $$(root, '.sg-tab').forEach(t => t.classList.toggle('read', read.has(t.dataset.ch)));
            const p = $(root, '.sg-prog'); p.firstElementChild.textContent = '已看 ' + read.size + '/' + ids.length; p.lastElementChild.style.setProperty('--p', read.size / ids.length * 100 + '%');
        }
        function setRead(id) { if (!read.has(id)) { read.add(id); set('sub_guide_read', [...read]); paintRead(); } }

        // ── 換章、跳到區塊 ──
        const pos = {};
        function show(id, keep) {
            if (!ids.includes(id)) id = ids[0];
            if (opt.page) { document.getElementById(id).scrollIntoView(); return; }
            if (cur) pos[cur] = scroller.scrollTop;
            secs.forEach(s => s.classList.toggle('on', s.dataset.chSec === id));
            mark(id); set('sub_guide_last', id);
            scroller.scrollTop = keep || 0;
            requestAnimationFrame(atEnd);
        }
        function atEnd() { if (!opt.page && scroller.clientHeight && scroller.scrollTop + scroller.clientHeight >= scroller.scrollHeight - 60) setRead(cur); }
        const back = $(root, '.sg-back'); let from = null, land = 0;
        const leave = () => { if (!back.hidden && Math.abs(scroller.scrollTop - land) > innerHeight * 1.2) { back.hidden = true; from = null; } };   // 已經往下看很遠，就不再擋畫面
        function jump(el, remember) {
            if (!el) return;
            const ch = el.closest('.sg-ch').dataset.chSec;
            if (remember) { from = { ch: cur, y: scroller.scrollTop }; back.hidden = false; }
            if (!opt.page && ch !== cur) show(ch);
            if (el.tagName === 'DETAILS') el.open = true;
            const d = el.closest('details'); if (d) d.open = true;
            el.scrollIntoView({ block: 'start' }); land = scroller.scrollTop;
            const b = el.closest('.sg-b') || el; b.classList.remove('flash'); void b.offsetWidth; b.classList.add('flash');
        }
        function focusBody() { if (opt.scroller) { opt.scroller.tabIndex = -1; opt.scroller.style.outline = 'none'; opt.scroller.focus({ preventScroll: true }); } }
        function openMenu(on) { side.classList.toggle('open', on); menu.setAttribute('aria-expanded', on); if (on) { const t = $(root, '.sg-tab.on'); if (t) t.scrollIntoView({ block: 'nearest' }); } }
        function step(d) { const id = ids[ids.indexOf(cur) + d]; if (id) { if (d > 0) setRead(cur); show(id); } }

        // ── 搜尋 ──
        // 其他攻略常見的說法，換成繁中版的用詞再找
        const SYN = { '維修': '修理', '部隊': '公會', '登記證': '登記票', '青鱗水': '青磷水', '青鳞水': '青磷水', '燃料': '青磷水', '航距': '航行距離', '運氣': '恩惠', '幸運': '恩惠', '賺錢': '撈金', '潛艇': '潛水艇', '解鎖': '解鎖', '經驗': '經驗值' };
        const blocks = $$(root, '.sg-b:not(#sg-faq-q), .sg-qa > div').map(el => ({ el, ch: el.closest('.sg-ch').dataset.chSec, t: el.dataset.t || $(el, 'dt').textContent, x: (() => { const c = el.cloneNode(true); c.querySelectorAll('.sg-lk, .sg-mk, .sg-clock, .sg-pic, script, svg, select, .sg-gs, .sg-sum' + (el.matches('.sg-qa > div') ? ', dt' : ', .sg-h h3')).forEach(n => n.remove()); c.querySelectorAll('td,th,li,p,h4,small,dt,dd,summary,label,:not(p)>b,:not(p)>span').forEach(n => n.append(' ')); return c.textContent.replace(/\s+/g, ' ').replace(/ (?=[。，、；：？！）])/g, '').trim(); })() }));
        function search() {
            const q = find.value.trim().toLowerCase(), on = !!q;
            toc.hidden = on; hits.hidden = !on; if (!on) { hits.innerHTML = ''; return; }
            let words = q.split(/\s+/); const out = [];
            if (!blocks.some(b => words.every(w => (b.t + b.x).toLowerCase().includes(w)))) words = words.map(w => SYN[w] || w);
            blocks.forEach((b, i) => {
                const t = b.t.toLowerCase(), x = b.x.toLowerCase();
                if (!words.every(w => t.includes(w) || x.includes(w))) return;
                const n = x.split(words[0]).length - 1; out.push({ i, s: (words.every(w => t.includes(w)) ? 100 : 0) + Math.min(n, 9) });
            });
            out.sort((a, b) => b.s - a.s || a.i - b.i);
            const hl = s => { let r = esc(s); words.forEach(w => { r = r.replace(new RegExp('(?![^<]*>)' + esc(w).replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'gi'), '<mark>$&</mark>'); }); return r; };
            hits.innerHTML = out.slice(0, 12).map(({ i }) => {
                const b = blocks[i], p = Math.max(0, b.x.toLowerCase().indexOf(words[0]) - 14);
                return '<a class="sg-hit" href="#" data-hit="' + i + '"><small>' + esc(names[b.ch]) + '</small><b>' + hl(b.t) + '</b>' + (words.some(w => b.t.toLowerCase().includes(w.toLowerCase())) ? '' : (p ? '…' : '') + hl(b.x.slice(p, p + 24)) + '…') + '</a>';
            }).join('') || '<p class="sg-nohit">找不到「' + esc(find.value.trim()) + '」。換個短一點的詞試試，例如「修理」「登記票」「3124」。</p>';
        }
        find.addEventListener('input', search);
        find.addEventListener('keydown', e => {
            if (e.key === 'Escape' && find.value) { e.stopPropagation(); find.value = ''; search(); }
            if (e.key === 'Enter' && !e.isComposing) { const h = $(hits, '.sg-hit'); if (h) h.click(); }
        });

        // ── 我的潛水艇等級 ──
        const fleet = () => { let m = 0; const a = get('ffxiv_submarine_timers', []); if (Array.isArray(a)) a.forEach(t => { m = Math.max(m, parseInt(t && t.level, 10) || 0); }); return Math.min(m, MAX); };
        let mine = get('sub_guide_rank', 0), lv = 0;
        function paintRank() {
            const f = fleet(); lv = mine || f;
            $$(root, '[data-rk]').forEach(i => { if (document.activeElement !== i) i.value = lv || ''; });
            $$(root, '.sg-rkmsg').forEach(m => { m.innerHTML = !lv ? '填了之後，還不能用的會變灰上鎖。' : mine ? (f && f !== mine ? '自己填的。<a href="#" class="sg-x" data-act="fleet">改用艦隊最高的 ' + f + ' 級</a>' : '還不能用的已經變灰上鎖。') : '取自你艦隊裡等級最高的船，可以自己改。'; });
            $$(root, '[data-lv]').forEach(el => el.classList.toggle('lock', !!lv && +el.dataset.lv > lv));
            $$(root, '[data-from]').forEach(el => el.classList.toggle('now', !!lv && lv >= +el.dataset.from && lv <= +el.dataset.to));
            tryIt();
        }
        function setRank(v) { v = Math.max(0, Math.min(MAX, parseInt(v, 10) || 0)); mine = v; set('sub_guide_rank', v); paintRank(); }

        // ── 性能試算 ──
        const D = JSON.parse($(root, '.sg-data').textContent), tc = $(root, '[data-try=combo]'), tp = $(root, '[data-try=place]'), gs = $(root, '.sg-gs'), sum = $(root, '.sg-sum');
        const hm = m => Math.floor(m / 60) + ' 小時 ' + Math.round(m % 60) + ' 分';
        function tryIt() {
            const L = lv || +tc.selectedOptions[0].dataset.lv, c = D.combo[tc.value], s = D.sec[tp.value], b = L > 50 ? D.bonus[L - 51] : [0, 0, 0, 0, 0];
            const v = [0, 1, 2, 3, 4].map(i => c[i] + b[i]), mins = 720 + s[9] / v[2];
            const row = (ic, n, val, marks, ok, txt, max) => '<div class="sg-g' + (ok ? ' ok' : '') + '"><b><svg class="ic"><use href="#i-' + ic + '"/></svg>' + n + '</b><div class="sg-gx"><i style="--v:' + Math.min(100, Math.max(0, val / max * 100)) + '%"></i>' + marks.map(m => '<s data-n="' + m + '" style="--v:' + Math.min(99, m / max * 100) + '%"></s>').join('') + '</div><em><b>' + val + '</b>　' + txt + '</em></div>';
            $(root, '.sg-ts').innerHTML = [...tc.value].map((n, i) => { const k = D.ic[n - 1][i]; return '<span><img class="gi b" alt="" src="https://v2.xivapi.com/api/asset?path=ui/icon/' + String(Math.floor(k / 1000) * 1000).padStart(6, '0') + '/' + String(k).padStart(6, '0') + '_hr1.tex&format=webp"><i>' + n + '</i>' + ['船體', '船尾', '船首', '艦橋'][i] + '</span>'; }).join('');
            gs.innerHTML = row('search', '探索性能', v[0], [s[3], s[4]], v[0] >= s[3], v[0] >= s[4] ? '三層都撈得到' : v[0] >= s[3] ? '撈得到第 1、2 層' : '只有第 1 層', 220)
                + row('package', '收集性能', v[1], [s[5], s[6]], v[1] >= s[5], v[1] >= s[6] ? '數量：大量' : v[1] >= s[5] ? '數量：中量' : '數量：少量', 220)
                + row('sparkles', '恩惠', v[4], [s[7]], v[4] >= s[7], v[4] >= s[7] ? '有機會撈第二次' : '不會撈第二次', 220)
                + row('map', '航行距離', v[3], [s[8]], v[3] >= s[8], v[3] >= s[8] ? '到得了' : '到不了，不能出發', 220)
                + row('zap', '巡航速度', v[2], [], true, '來回約 ' + hm(mins), 220);
            const no = L < s[2] ? '這個地點要 <b>' + s[2] + ' 級</b>才能去。' : L < c[5] ? tc.value + ' 要 <b>' + c[5] + ' 級</b>才裝得上。' : (L <= 50 ? D.cap[L] : 80) < c[6] ? '承載力不夠：這組重 ' + c[6] + '，' + L + ' 級只能裝 ' + D.cap[L] + '。' : v[3] < s[8] ? '航行距離不夠，<b>按不了出發</b>。' : '';
            sum.innerHTML = '<b>' + L + ' 級的 ' + tc.value + ' 去 ' + s[0] + ' ' + esc(s[1]) + '：</b>' + (no || (v[0] >= s[4] ? '好東西都有機會拿到' : v[0] >= s[3] ? '拿得到中段的道具，最好的第 3 層還要探索 ' + s[4] : '能去，但只拿得到最普通的第 1 層') + '，用 ' + s[10] + ' 桶青磷水。');
        }
        [tc, tp].forEach(x => x.addEventListener('change', tryIt));

        // ── 打勾清單 ──
        const ck = get('sub_guide_check', {}), cks = $$(root, '[data-ck]');
        const paintCk = () => { const n = cks.filter(c => c.checked).length; $(root, '.sg-cknum').textContent = '完成 ' + n + '/' + cks.length; $(root, '[data-act=ckclear]').hidden = !n; };
        cks.forEach(c => { c.checked = !!ck[c.dataset.ck]; c.addEventListener('change', () => { if (c.checked) ck[c.dataset.ck] = 1; else delete ck[c.dataset.ck]; set('sub_guide_check', ck); paintCk(); }); });

        // ── 圖和說明互相對照 ──
        const pair = (e, on) => {
            const t = e.target.closest && e.target.closest('[data-m], [data-pin]'); if (!t) return;
            const box = t.closest('.sg-b'), k = t.dataset.m ? '[data-m="' + t.dataset.m + '"]' : '[data-pin="' + t.dataset.pin + '"]';
            $$(box, '.hit, .sg-pin.on').forEach(x => x.classList.remove('hit', 'on'));
            if (on) $$(box, k).forEach(x => x.classList.add(x.matches('.sg-pin') ? 'on' : 'hit'));
        };
        root.addEventListener('pointerover', e => { if (e.pointerType === 'mouse') pair(e, true); }); root.addEventListener('pointerout', e => { if (e.pointerType === 'mouse') pair(e, false); });
        root.addEventListener('click', e => pair(e, true));   // 手機沒有滑鼠，點一下就會亮著

        const step1 = (b) => { const i = $(b.closest('.sg-num'), 'input'); setRank((lv || 0) + (b.dataset.act === 'rkup' ? 1 : -1)); i.value = lv || ''; };
        root.addEventListener('input', e => { if (e.target.matches('[data-rk]')) setRank(e.target.value); });
        root.addEventListener('change', e => { if (e.target.matches('[data-rk]')) e.target.value = lv || ''; });
        root.addEventListener('click', e => {
            const g = e.target.closest('[data-go]');
            if (g && !opt.page) { e.preventDefault(); if (opt.onGo) opt.onGo(g.dataset.go); return; }
            const a = e.target.closest('[data-act]');
            if (a) {
                const k = a.dataset.act; if (a.tagName === 'A') e.preventDefault();
                if (k === 'menu') openMenu(!side.classList.contains('open'));
                else if (k === 'prev') step(-1); else if (k === 'next') step(1);
                else if (k === 'rkup' || k === 'rkdn') step1(a);
                else if (k === 'fleet') setRank(0);
                else if (k === 'ckclear') { cks.forEach(c => { c.checked = false; }); Object.keys(ck).forEach(x => delete ck[x]); set('sub_guide_check', ck); paintCk(); }
                else if (k === 'back') { back.hidden = true; if (from) { if (!opt.page && from.ch !== cur) show(from.ch, from.y); else scroller.scrollTop = from.y; } from = null; focusBody(); }
                else if (k === 'copy') {
                    const lab = $(a, 'span'), old = lab.dataset.o || (lab.dataset.o = lab.textContent), say = t => { lab.textContent = t; setTimeout(() => { lab.textContent = old; }, 1800); };
                    const txt = a.dataset.copy, fall = () => { const t = document.createElement('textarea'); t.value = txt; t.style.cssText = 'position:fixed;opacity:0'; root.append(t); t.select(); let ok = false; try { ok = document.execCommand('copy'); } catch (x) {} t.remove(); say(ok ? '已複製' : '複製失敗'); };
                    if (navigator.clipboard) navigator.clipboard.writeText(txt).then(() => say('已複製'), fall); else fall();
                }
                return;
            }
            const h = e.target.closest('[data-hit]');
            if (h) { e.preventDefault(); openMenu(false); jump(blocks[h.dataset.hit].el, false); focusBody(); if (narrow()) { find.value = ''; search(); find.blur(); } return; }
            const x = e.target.closest('a[data-to]');
            if (x) { e.preventDefault(); jump($(root, '[data-b="' + x.dataset.to + '"]'), true); focusBody(); return; }
            const c = e.target.closest('a[data-ch]');
            if (c) { openMenu(false); back.hidden = true; if (opt.page) return; e.preventDefault(); if (c.matches('.sg-next')) setRead(cur); show(c.dataset.ch, c.matches('.sg-tab') && c.dataset.ch !== cur ? pos[c.dataset.ch] : 0); focusBody(); }
        });
        document.addEventListener('click', e => { if (side.classList.contains('open') && !side.contains(e.target)) openMenu(false); });
        root.addEventListener('keydown', e => { if (e.key === 'Escape' && side.classList.contains('open')) { e.stopPropagation(); openMenu(false); menu.focus(); } });

        if (opt.page) {
            let raf = 0;
            const spy = () => {
                raf = 0;
                const line = (narrow() ? 50 : 0) + 90; let c = ids[0];
                secs.forEach(s => { if (s.getBoundingClientRect().top <= line) c = s.dataset.chSec; });
                if (innerHeight + scrollY >= document.documentElement.scrollHeight - 4) c = ids[ids.length - 1];
                if (c !== cur) mark(c);
                leave();
            };
            addEventListener('scroll', () => { if (!raf) raf = requestAnimationFrame(spy); }, { passive: true });
            addEventListener('resize', () => { sizes(); spy(); });
            sizes(); spy();
        } else {
            root.classList.add('sg-tabbed');
            let raf = 0; scroller.addEventListener('scroll', () => { if (!raf) raf = requestAnimationFrame(() => { raf = 0; atEnd(); leave(); }); }, { passive: true });
            addEventListener('resize', sizes);
            sizes(); show(get('sub_guide_last', ids[0]));
        }
        paintRead(); paintCk(); paintRank();
        return { show, sync: () => { sizes(); mark(cur); paintRank(); } };
    }
    return { mount };
})();
