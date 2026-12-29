package tw.ff14.submarine;

/** 把網站的首頁接上 App：放進 app.js，並把「瀏覽器通知」的說明換成 App 的說法。找不到要換的字就原樣顯示。 */
final class Page {
    static boolean looksComplete(String h) { return h.contains("SUB_DATA_VERSION") && h.contains("</html>"); }

    static String adapt(String h, String js) {
        int i = h.indexOf("<head>");
        if (i >= 0) { i += 6; h = h.substring(0, i) + "\n<script>\n" + js + "\n</script>\n" + h.substring(i); }
        h = h.replace("回港時跳出瀏覽器通知", "回港時跳出手機通知，App 關掉也會");
        // 手機把 App 凍結前就先讓出雲端連線，不佔名額
        return h.replace("GRACE = 60e3", "GRACE = 1e3");
    }
    private Page() {}
}
