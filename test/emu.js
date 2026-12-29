// 在 Android 模擬器上實際安裝、操作。node emu.js app.apk 輸出資料夾
const {execFileSync:X}=require('child_process'),fs=require('fs'),http=require('http');
const [apk,out]=process.argv.slice(2),PK='tw.ff14.submarine',sleep=ms=>new Promise(r=>setTimeout(r,ms));
const adb=(...a)=>X('adb',a,{encoding:'utf8',maxBuffer:1e8,timeout:120000}),sh=(...a)=>{try{return adb('shell',...a)}catch(e){return String(e.stdout||'')+String(e.stderr||'')}};
let bad=0;const ok=(n,c,x)=>{if(!c)bad++;console.log(c?'PASS':'FAIL',n,x===undefined?'':(typeof x==='string'?x:JSON.stringify(x)).slice(0,400));};
const shot=n=>fs.writeFileSync(out+'/'+n+'.png',X('adb',['exec-out','screencap','-p'],{maxBuffer:1e8}));
const until=async(f,ms,step=1000)=>{const t=Date.now();while(Date.now()-t<ms){try{const v=await f();if(v)return v}catch(e){}await sleep(step)}return false};
const pid=()=>sh('pidof',PK).trim();
const top=()=>(sh('dumpsys','activity','activities').match(/(topResumedActivity|mResumedActivity|ResumedActivity)[^\n]*/)||[''])[0];
const notes=()=>sh('dumpsys','notification','--noredact').split('NotificationRecord(').filter(x=>x.includes('pkg='+PK)).map(x=>[(x.match(/android\.title=\w+ \((.*?)\)\n/)||[])[1],(x.match(/android\.text=\w+ \((.*?)\)\n/)||[])[1]].join(' / ')).filter(x=>x!==' / '&&!/^Serial console/.test(x));
let ws=null,seq=0,wait={};
async function cdp(){ if(ws)try{ws.close()}catch(e){} const p=await until(()=>pid(),15000);
 adb('forward','tcp:9333','localabstract:webview_devtools_remote_'+p);
 const t=await until(async()=>(await(await fetch('http://127.0.0.1:9333/json')).json()).find(x=>x.type==='page'&&x.url.includes('watre')),30000);
 ws=new WebSocket(t.webSocketDebuggerUrl);await new Promise((r,j)=>{ws.onopen=r;ws.onerror=j});ws.onmessage=m=>{const d=JSON.parse(m.data);if(wait[d.id])wait[d.id](d)};
 await until(()=>ev('document.readyState==="complete"&&typeof savedTimers!=="undefined"'),40000);await sleep(3000);}
const ev=(e,g)=>new Promise((r,j)=>{const id=++seq;wait[id]=d=>d.result&&d.result.exceptionDetails?j(new Error(JSON.stringify(d.result.exceptionDetails).slice(0,300))):r(d.result&&d.result.result.value);ws.send(JSON.stringify({id,method:'Runtime.evaluate',params:{expression:e,returnByValue:true,awaitPromise:true,userGesture:!!g}}));setTimeout(()=>j(new Error('timeout')),15000)});
const start=()=>sh('am','start','-W','-n',PK+'/.MainActivity');
const add=(id,n,sec)=>ev(`(()=>{const T={id:'${id}',name:'${n}',level:'50',startTime:Date.now(),endTime:Date.now()+${sec}*1000,totalSeconds:${sec},parts:{hull:'1',stern:'1',bow:'1',bridge:'1'},group:'未分類'};savedTimers.push(T);saveTimersToStorage();createTimerCard(T);return T.endTime})()`);
const DB={users:{}},hits=[];const at=(p,mk)=>p.reduce((o,k)=>o==null?o:(mk&&o[k]==null?(o[k]={}):o[k]),DB);
const srv=http.createServer((q,r)=>{const h={'Access-Control-Allow-Origin':'*','Access-Control-Allow-Methods':'*','Access-Control-Allow-Headers':'*'};const p=new URL(q.url,'http://x').pathname.replace(/\.json$/,'').split('/').filter(Boolean).map(decodeURIComponent);
 if(q.method==='OPTIONS'){r.writeHead(204,h);return r.end();}
 if(/^\/(\.ws|\.lp)/.test(q.url)){r.writeHead(503,h);return r.end();}
 hits.push(q.method+' '+q.url.split('?')[0]);
 if(q.method==='GET'){r.writeHead(200,h);return r.end(JSON.stringify(at(p)??null));}
 let b='';q.on('data',d=>b+=d).on('end',()=>{const v=JSON.parse(b);if(q.method==='PATCH')for(const k in v){const f=[...p,...k.split('/')];at(f.slice(0,-1),1)[f.at(-1)]=v[k];}else at(p.slice(0,-1),1)[p.at(-1)]=v;r.writeHead(204,h);r.end();});}).listen(9099,'0.0.0.0');
const rev=()=>{try{adb('reverse','tcp:9099','tcp:9099')}catch(e){}};
const kill=async()=>{const p=pid();if(p)sh('run-as',PK,'kill','-9',p);await sleep(1200);if(pid()){sh('am','kill',PK);await sleep(1500);}};
(async()=>{
 rev();const api=sh('getprop','ro.build.version.sdk').trim();console.log('Android API',api,'WebView',(sh('dumpsys','webviewupdate').match(/Current WebView package[^\n]*/)||[''])[0]);
 adb('install','-r',apk);start();await sleep(6000);shot('1-first');
 if(+api>=33){ok('第一次開會問通知權限',/GrantPermissions/.test(top()),top());sh('uiautomator','dump','/sdcard/u.xml');const m=sh('cat','/sdcard/u.xml').match(/permission_allow_button"[^>]*bounds="\[(\d+),(\d+)\]\[(\d+),(\d+)\]/);if(m)sh('input','tap',String((+m[1]+ +m[3])/2),String((+m[2]+ +m[4])/2));await sleep(1500);}
 await cdp();
 ok('網頁載入、數據齊全、沒有錯誤列',await ev('!!(SUB_DATA&&SUB_DATA.CRAFT_PARTS&&window.__DIVE_APP__&&!document.querySelector("[role=alert]")?.textContent?.includes("載入失敗"))'));
 ok('用的是手機版面',await ev('getComputedStyle(document.getElementById("mobileBottomNav")).display!=="none"'),await ev('innerWidth+"x"+innerHeight'));
 ok('推播開關是開的',await ev('notifEnabled()&&document.getElementById("pushToggle").getAttribute("aria-checked")==="true"'),await ev('Notification.permission+" "+document.getElementById("pushStateTxt").textContent'));
 ok('雲端同步程式載入',await until(()=>ev('!!window.CloudSync'),15000));
 // 前景回港
 await add('t1','前景號',8);await sleep(1500);const al=sh('dumpsys','alarm');ok('設了準時鬧鐘',new RegExp(PK).test(al)&&/RTC_WAKEUP/.test(al),(al.match(new RegExp('RTC_WAKEUP[^\\n]*'+PK+'[^\\n]*\\n[^\\n]*\\n[^\\n]*'))||[''])[0]);
 await sleep(10000);let n=notes();ok('App 開著時回港只有一則通知',n.length===1&&/前景號/.test(n[0]),n);shot('2-fleet');
 // 返回鍵、站外連結、選圖、複製
 await ev('openManual()');await sleep(800);sh('input','keyevent','4');await sleep(1200);ok('返回鍵先關說明',top().includes(PK)&&!(await ev('document.getElementById("manualDrawer").classList.contains("open")')));
 await ev('document.getElementById("mobNavRoute").click()');await sleep(800);shot('3-route');sh('input','keyevent','4');await sleep(1200);ok('返回鍵回到艦隊',top().includes(PK)&&await ev('document.getElementById("mobNavFleet").classList.contains("active")'));
 await ev('navigator.clipboard.writeText("x").then(()=>1)',true).then(v=>ok('複製',v===1),e=>ok('複製',false,e.message));
 await ev('document.getElementById("fileInput").click()',true);await sleep(3000);ok('上傳截圖會開選圖畫面',!top().includes(PK+'/')||/documentsui|photopicker|ResolverActivity|Chooser/i.test(top()),top());sh('input','keyevent','4');await sleep(1500);if(!top().includes(PK)){start();await sleep(1500);}
 await ev('document.querySelector("a.mob-link-btn.report").click()',true);await sleep(4000);ok('站外連結開到瀏覽器',!top().includes(PK+'/'),top());start();await sleep(2000);
 ok('回來後還在網站頁',await ev('location.href.includes("watre")'));
 // App 關掉後回港：一次兩艘 + 隔一艘
 const e2=await add('t2','背景甲',40);await add('t3','背景乙',40);await ev("localStorage.setItem('air:ffxiv_submarine_timers',JSON.stringify([{id:'a1',name:'飛天號',endTime:Date.now()+60000,totalSeconds:60}]))");await sleep(1000);
 sh('input','keyevent','3');await sleep(2500);await kill();ok('App 已經被關掉',!pid(),pid());
 ok('關著時準時跳通知',await until(()=>notes().some(x=>/背景甲/.test(x)),60000,500),notes());const late=Date.now()-e2;console.log('  約晚',late,'ms（含檢查間隔）');
 ok('飛空艇也跳',await until(()=>notes().some(x=>/飛天號/.test(x)),40000),notes());
 sh('cmd','statusbar','expand-notifications');await sleep(2000);shot('4-shade');sh('cmd','statusbar','collapse');
 // 雲端同步：另一台裝置已有資料 → 在 App 輸入 ID → 船過來；電腦再改 → App 關著也更新
 const now=Date.now(),mk=(id,n,end)=>({id,name:n,level:'60',startTime:now,endTime:end,totalSeconds:3600,parts:{hull:'1',stern:'1',bow:'1',bridge:'1'},group:'未分類'});
 DB.users['aaaa-bbbb-cccc-dddd']={updatedAt:now,ships:{p1:{t:now,d:JSON.stringify(mk('p1','電腦一號',now+9e6))}}};
 start();await cdp();await ev("savedTimers=[];saveTimersToStorage();localStorage.removeItem('air:ffxiv_submarine_timers')");
 await ev("document.getElementById('importUUIDInput').value='aaaa-bbbb-cccc-dddd';cloudImportUUID()");await sleep(4000);await cdp();
 ok('輸入 ID 後電腦的船出現在 App',await until(()=>ev('savedTimers.length===1&&savedTimers[0].name==="電腦一號"'),40000),await ev('savedTimers.map(t=>t.name)+" / "+document.getElementById("cloudSyncMsg").textContent'));
 await ev("savedTimers[0].note='手機改的';saveActiveTimers()");ok('在 App 改的會上傳',await until(()=>JSON.parse(DB.users['aaaa-bbbb-cccc-dddd'].ships.p1.d).note==='手機改的',20000));
 sh('input','keyevent','3');await sleep(5000);await kill();
 const U=DB.users['aaaa-bbbb-cccc-dddd'],t=Date.now()+1;U.updatedAt=t;U.ships.p1={t,d:JSON.stringify(mk('p1','電腦一號',Date.now()+60000))};U.ships.p2={t,d:JSON.stringify(mk('p2','電腦二號',Date.now()+61000))};hits.length=0;
 sh('cmd','jobscheduler','run','-f',PK,'14');await until(()=>hits.length>=3,20000);ok('背景會讀雲端（只讀）',hits.some(h=>h.includes('/ships.json'))&&hits.every(h=>h.startsWith('GET')),hits);
 sh('cmd','jobscheduler','run','-f',PK,'14');await sleep(3000);ok('沒變過就不再下載船隊',hits.filter(h=>h.includes('dddd/ships')).length===1,hits.length);await kill();
 ok('電腦改了時間，手機 App 關著也照新時間提醒',await until(()=>notes().join().includes('電腦一號')&&notes().join().includes('電腦二號'),80000,500),notes());
 // 沒網路
 start();await cdp();ok('再打開時和雲端一致',await until(()=>ev('savedTimers.length===2'),30000),await ev('savedTimers.map(t=>t.name)'));
 const e5=await add('t5','重開機號',170);await sleep(800);
 sh('svc','wifi','disable');sh('svc','data','disable');await sleep(2500);sh('input','keyevent','3');sh('am','force-stop',PK);start();await cdp();
 ok('沒網路也打得開，資料還在',await ev('!!SUB_DATA.CRAFT_PARTS&&savedTimers.some(t=>t.name==="重開機號")'),await ev('savedTimers.map(t=>t.name).join()'));shot('5-offline');
 // 覆蓋安裝保留資料 + 重開機
 sh('input','keyevent','3');adb('install','-r',apk);await sleep(1500);
 try{adb('reboot')}catch(e){}await sleep(8000);adb('wait-for-device');await until(()=>sh('getprop','sys.boot_completed').trim()==='1',120000,2000);console.log('  開機完成，離回港還有',Math.round((e5-Date.now())/1000),'秒');
 ok('更新、重開機後沒開 App 也會提醒',await until(()=>notes().some(x=>/重開機號/.test(x)),Math.max(60000,e5-Date.now()+45000),1000),notes());
 if(!notes().some(x=>/重開機號/.test(x)))console.log('DIAG',sh('date'),new Date().toISOString(),e5,sh('run-as',PK,'cat','shared_prefs/ships.xml'),sh('dumpsys','alarm').split('\n').filter(l=>l.includes(PK)).slice(0,12).join('\n'),sh('logcat','-d').split('\n').filter(l=>/ff14|BOOT_COMPLETED/.test(l)).slice(-25).join('\n'));
 sh('svc','wifi','enable');sh('svc','data','enable');sh('input','keyevent','82');start();await cdp();ok('覆蓋安裝後船隊還在',await ev('savedTimers.some(t=>t.name==="重開機號")'));shot('6-after');
 await ev('switchShipKind("air")');await sleep(2000);shot('7-air');
 const cr=sh('logcat','-d','-b','crash');ok('沒有當機紀錄',!cr.includes(PK),cr.slice(-600));
 console.log(bad?bad+' 項失敗':'全部通過');process.exit(0);
})().catch(e=>{console.log('ERR',e.stack);try{shot('err')}catch(x){}console.log(sh('logcat','-d','-t','200').split('\n').filter(l=>/submarine|AndroidRuntime|chromium/i.test(l)).slice(-40).join('\n'));process.exit(0)});
