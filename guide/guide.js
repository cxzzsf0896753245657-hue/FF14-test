/* 潛水艇攻略的互動：
 * - 獨立頁面（guide/）：所有章節排成一頁，章節列標出目前讀到哪裡。
 * - 計時器左側的「攻略」面板：讀取 guide/index.html 的內容，一次顯示一章。 */
window.SubGuide = (function () {
    'use strict';
    function mark(root, id) {
        let stage = null, tab = null;
        root.querySelectorAll('.sg-tab').forEach(t => {
            const on = t.dataset.ch === id; t.classList.toggle('on', on);
            if (on) { t.setAttribute('aria-current', 'true'); stage = t.dataset.stage; tab = t; } else t.removeAttribute('aria-current');
        });
        root.querySelectorAll('.sg-stage').forEach(s => s.classList.toggle('on', s.dataset.stage === stage));
        const bar = root.querySelector('.sg-tabs');   // 手機版章節列可以左右滑：把目前章節帶到中間
        if (tab && bar.scrollWidth > bar.clientWidth) bar.scrollTo({ left: tab.offsetLeft - (bar.clientWidth - tab.offsetWidth) / 2 });
    }
    function mount(root, opt) {
        opt = opt || {};
        const secs = [...root.querySelectorAll('.sg-ch')];
        const has = id => secs.some(s => s.dataset.chSec === id);
        function show(id) {
            if (!has(id)) id = secs[0].dataset.chSec;
            secs.forEach(s => s.classList.toggle('on', s.dataset.chSec === id));
            mark(root, id);
            if (opt.scroller) opt.scroller.scrollTop = 0;
        }
        // 上一章／下一章按下後按鈕會消失，把焦點放回內容，鍵盤才能繼續捲動
        function showFocus(id, from) {
            show(id);
            if (opt.scroller && from.closest('.sg-ch')) { opt.scroller.tabIndex = -1; opt.scroller.style.outline = 'none'; opt.scroller.focus({ preventScroll: true }); }
        }
        if (opt.page) {
            let raf = 0;
            const spy = () => {
                raf = 0;
                const line = root.querySelector('.sg-tabs').getBoundingClientRect().bottom + 40;
                let cur = secs[0];
                secs.forEach(s => { if (s.getBoundingClientRect().top <= line) cur = s; });
                if (innerHeight + scrollY >= document.documentElement.scrollHeight - 4) cur = secs[secs.length - 1];
                if (root.dataset.cur !== cur.id) { root.dataset.cur = cur.id; mark(root, cur.id); }
            };
            addEventListener('scroll', () => { if (!raf) raf = requestAnimationFrame(spy); }, { passive: true });
            spy();
            return { show: id => { location.hash = id; } };
        }
        root.classList.add('sg-tabbed');
        root.addEventListener('click', e => {
            const g = e.target.closest('[data-go]');
            if (g) { e.preventDefault(); if (opt.onGo) opt.onGo(g.dataset.go); return; }
            const a = e.target.closest('a[data-ch]');
            if (a) { e.preventDefault(); showFocus(a.dataset.ch, a); }
        });
        show(secs[0].dataset.chSec);
        return { show, sync: () => { const c = root.querySelector('.sg-tab.on'); if (c) mark(root, c.dataset.ch); } };
    }
    return { mount };
})();
