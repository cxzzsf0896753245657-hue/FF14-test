# FF14 潛水艇計時器 — 檔案說明

```
index.html               網站本體（程式與版面）
data/                    網站數據（由數據總表轉出）
  sectors.js             海域、地點、航行距離、等級、部件
  loot.js                掉落物：層級、機率、數量
  items.js               物品名稱、分類（遊戲分類／掉落分類）、交易、高優先物品
  presets.js             常用配件預設
  craft.js               配件製作配方、物品 ID、NPC 購買與道具兌換地點
  version.js             數據版本號（讓玩家的瀏覽器知道要重新下載數據）
  maps/1.jpg ~ 7.jpg      海圖設定分頁的海圖底圖（來源：XIVAPI）
  maps/guide-1~7.jpg      左側「海圖」工具的參考圖
  maps/npc/*.jpg          配件製作「NPC／兌換」視窗用的地圖（來源：XIVAPI）
guide/                   新手攻略（獨立頁面；左側「攻略」面板讀取同一份內容）
  index.html             攻略內容，要改文字改這裡
  guide.css / guide.js    攻略的樣式與互動
og.jpg                   分享連結時的預覽圖
sitemap.xml              給搜尋引擎的網址清單
tools/
  excel-to-data.html     數據總表（xlsx）→ data 檔案的轉換工具，用瀏覽器打開即可
  convert.js             轉換工具的程式
  vendor/xlsx.full.min.js  讀取 xlsx 用的函式庫（SheetJS，Apache-2.0）
```

## 部署
把整個資料夾（index.html、data、guide、tools、og.jpg、sitemap.xml）放上網站即可。也可以直接雙擊 index.html 在本機使用。

## 版本更新數據
1. 在「FF14潛水艇數據表.xlsx」修改或新增資料。
2. 用瀏覽器打開 `tools/excel-to-data.html`，把 xlsx 拖進去，下載 6 個檔案。
3. 用下載的檔案覆蓋 `data/` 裡的同名檔案，就完成了。index.html 不用改。

新增地點時，在數據總表的「地點」填上座標，航行距離會自動計算。「解鎖來源ID」填去過哪些地點（地點ID，用逗號分隔）會發現這個地點，自動導航的「開圖」會用到。


## 圖示

介面圖示使用 [Lucide](https://lucide.dev)（ISC License），以 SVG sprite 內嵌在 index.html；潛水艇標誌為自繪。程式裡用 `IC('名稱')` 產生圖示，`icHtml(文字)` 會把文字中的 emoji 轉成對應圖示。

