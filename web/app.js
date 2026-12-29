/* App 版專用：把網站的通知、複製、返回鍵接到手機。放在網站其他程式之前執行。 */
(function () {
    var A = window.DiveApp; if (!A) return;
    window.__DIVE_APP__ = true;
    var S = Storage.prototype, real = window.localStorage, g = S.getItem, s = S.setItem, r = S.removeItem;
    var raw = function (k) { try { return g.call(real, k); } catch (e) { return null; } };
    var json = function (k, d) { try { return JSON.parse(raw(k)) || d; } catch (e) { return d; } };
    var sub = false; try { sub = window.parent !== window; } catch (e) { sub = true; }

    // ── 船隊有變動就告訴 App，由 App 設回港鬧鐘 ──
    var own = function () {
        var out = [];
        [['sub', ''], ['air', 'air:']].forEach(function (x) {
            var l = json(x[1] + 'ffxiv_submarine_timers', []), t = json(x[1] + 'sub_sync_state', {}).shipT || {};
            if (Array.isArray(l)) l.forEach(function (v) {
                if (v && v.id && +v.endTime > 0) out.push({ k: x[0], id: String(v.id), n: String(v.name || ''), e: Math.round(+v.endTime), t: +t[v.id] || 0 });
            });
        });
        return out;
    };
    var last = '', timer = null;
    var report = function () {
        clearTimeout(timer); timer = null;
        var j = JSON.stringify({ on: raw('sub_notify_on') !== '0', sync: raw('sub_cloud_enabled') === '1', uuid: raw('sub_user_uuid') || '', ships: own() });
        if (j !== last) { last = j; A.ships(j); }
    };
    var WATCH = /^(air:)?(ffxiv_submarine_timers|sub_sync_state)$|^sub_(notify_on|cloud_enabled|user_uuid)$/;
    var hit = function (self, k) { if (self === real && WATCH.test(k) && !timer) timer = setTimeout(report, 300); };
    S.setItem = function (k, v) { var x = s.call(this, k, v); hit(this, k); return x; };
    S.removeItem = function (k) { var x = r.call(this, k); hit(this, k); return x; };
    window.addEventListener('pagehide', report);
    document.addEventListener('visibilitychange', function () { if (document.hidden) report(); });
    if (!sub) window.addEventListener('load', function () { setTimeout(report, 500); });

    // ── 通知 ──
    var wait = [];
    function N(title, o) {
        var body = String((o && o.body) || ''), now = Date.now() + 2000;
        // 自己的船由 App 的鬧鐘提醒，網頁這裡不重複跳；其他的（測試、共同艦隊裡別人的船）照跳
        if (own().some(function (v) { return v.e <= now && body.indexOf(v.n + ' 已經') === 0; })) return;
        A.show(String(title), body);
    }
    N.prototype.close = function () {};
    Object.defineProperty(N, 'permission', { get: function () { return A.canNotify() ? 'granted' : 'default'; } });
    N.requestPermission = function (cb) {
        if (sub) { try { return window.parent.Notification.requestPermission(cb); } catch (e) {} }
        return new Promise(function (ok) {
            var done = function () { ok(N.permission); if (cb) cb(N.permission); };
            if (A.canNotify()) return done();
            wait.push(done); A.askNotify();
        });
    };
    window.Notification = N;
    window.__diveResume = function () {   // 從系統的授權視窗或設定回來
        wait.splice(0).forEach(function (f) { f(); });
        if (typeof window.renderNotifBtn === 'function') window.renderNotifBtn();
    };

    // ── 複製 ──
    try {
        Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText: function (t) { A.copy(String(t)); return Promise.resolve(); } } });
    } catch (e) {}

    // ── 返回鍵：先關掉打開的視窗，沒有東西可關才離開 App ──
    var sig = function () {
        var out = [];
        document.querySelectorAll('body *').forEach(function (e) {
            if (e.id === 'kindFrame' || e.id === 'kindCover') return;
            var c = getComputedStyle(e), x = e.getAttribute('aria-expanded') === 'true';
            if (c.position !== 'fixed' && c.position !== 'absolute' && !x) return;
            out.push((e.id || '') + '.' + (e.getAttribute('class') || '') + (c.display === 'none' || c.visibility === 'hidden' || e.hidden ? '-' : '+') + (x ? '>' : ''));
        });
        return out.join('|');
    };
    window.__diveBack = function () {
        var f = document.getElementById('kindFrame');
        if (document.documentElement.classList.contains('kind-frame-on') && f) { try { return f.contentWindow.__diveBack(); } catch (e) {} }
        var a = sig(), t = document.activeElement && document.activeElement !== document.body ? document.activeElement : document.body;
        t.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', code: 'Escape', keyCode: 27, which: 27, bubbles: true, cancelable: true }));
        if (sig() !== a) return true;
        var home = document.getElementById('mobNavFleet');   // 在其他分頁時，先回到艦隊
        if (home && home.offsetParent && !home.classList.contains('active')) { home.click(); return true; }
        return false;
    };

    // ── 狀態列、導覽列跟著網站配色 ──
    if (!sub) {
        var lastC = '', paint = function () {
            if (!document.body) return;
            var m = /rgba?\((\d+), ?(\d+), ?(\d+)/.exec(getComputedStyle(document.body).backgroundColor);
            if (m && m[0] !== lastC) { lastC = m[0]; A.bars(+m[1], +m[2], +m[3]); }
        };
        document.addEventListener('DOMContentLoaded', function () {
            paint();
            var o = new MutationObserver(function () { setTimeout(paint, 60); });
            [document.documentElement, document.body].forEach(function (e) { o.observe(e, { attributes: true }); });
        });
    }
})();
