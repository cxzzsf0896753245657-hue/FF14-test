"""把網站自己的潛水艇圖示（index.html 的 favicon）轉成 App 圖示用的 PNG；只轉檔、不另外畫。用法：icons.py index.html res目錄"""
import re, subprocess, sys, urllib.parse
html, res = sys.argv[1:3]
svg = urllib.parse.unquote(re.search(r'rel="icon" href="data:image/svg\+xml,([^"]+)"', open(html, encoding='utf-8').read()).group(1))
glyph = re.search(r'<svg x="5"[^>]*>(.*?)</svg>', svg, re.S).group(1)
def out(name, size, box):      # box：圖示在 size 裡佔多大
    o = (size - box) / 2
    s = f'<svg xmlns="http://www.w3.org/2000/svg" width="{size}" height="{size}"><svg x="{o}" y="{o}" width="{box}" height="{box}" viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">{glyph}</svg></svg>'
    subprocess.run(['rsvg-convert', '-o', f'{res}/drawable-nodpi/{name}.png' if name == 'ic_fg' else f'{res}/drawable-xxxhdpi/{name}.png'], input=s.encode(), check=True)
out('ic_fg', 432, 198)
out('ic_stat', 96, 92)
