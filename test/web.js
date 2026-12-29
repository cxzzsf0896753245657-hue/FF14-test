// 用電腦的 Chromium（手機尺寸）跑「接上 App 後」的網頁，App 端用假的代替
const {chromium}=require('playwright-core');const c=require('@sparticuz/chromium');const C=c.default||c;const fs=require('fs'),path=require('path');
const SITE='/home/claude/w/site/',BASE='https://cxzzsf0896753245657-hue.github.io/Final-Fantasy-XIV-watre/';
const js=fs.readFileSync('/mnt/project-files/android-app/web/app.js','utf8');
const adapt=h=>{let i=h.indexOf('<head>')+6;h=h.slice(0,i)+'\n<script>\n'+js+'\n</script>\n'+h.slice(i);return h.replaceAll('回港時跳出瀏覽器通知','回港時跳出手機通知，App 關掉也會').replaceAll('GRACE = 60e3','GRACE = 1e3');};
let bad=0;const ok=(n,x,e)=>{if(!x)bad++;console.log(x?'PASS':'FAIL',n,e===undefined?'':JSON.stringify(e).slice(0,300));};
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
(async()=>{
 const b=await chromium.launch({executablePath:await C.executablePath(),args:C.args,headless:true});
 const x=await b.newContext({viewport:{width:390,height:800},isMobile:true,hasTouch:true,deviceScaleFactor:2});
 await x.addInitScript(()=>{const L=window.__calls=[];let perm=false;window.DiveApp={ships:j=>L.push(['ships',j]),canNotify:()=>window.top.__perm||false,askNotify:()=>{L.push(['ask']);setTimeout(()=>{window.top.__perm=true;window.top.__diveResume()},50)},show:(t,b)=>L.push(['show',t,b]),copy:t=>L.push(['copy',t]),bars:(...a)=>L.push(['bars',...a])};});
 const p=await x.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));
 await p.route('**/*',r=>{const u=r.request().url();if(!u.startsWith(BASE))return r.abort();let q=u.slice(BASE.length).split(/[?#]/)[0]||'index.html';const f=SITE+q;if(!fs.existsSync(f))return r.fulfill({status:404});
  if(q==='index.html')return r.fulfill({contentType:'text/html; charset=utf-8',body:adapt(fs.readFileSync(f,'utf8'))});r.fulfill({path:f});});
 await p.goto(BASE,{waitUntil:'load'});await sleep(3500);
 const calls=()=>p.evaluate(()=>window.__calls);
 let cs=await calls();ok('空船隊有回報',cs.some(c=>c[0]==='ships'&&JSON.parse(c[1]).ships.length===0),cs.filter(c=>c[0]!=='bars').map(c=>c[1]));
 ok('狀態列跟著配色',cs.some(c=>c[0]==='bars'),cs.filter(c=>c[0]==='bars'));
 await p.screenshot({path:'/home/claude/w/t/s1.png'});
 // 加一艘船，6 秒後回港
 await p.evaluate(()=>{const T={id:'timer_1',name:'測試一號',level:'50',startTime:Date.now()-1e3,endTime:Date.now()+6e3,totalSeconds:7,parts:{hull:'1',stern:'1',bow:'1',bridge:'1'},group:'未分類'};savedTimers.push(T);saveTimersToStorage();createTimerCard(T);});
 await sleep(600);cs=await calls();let s=JSON.parse(cs.filter(c=>c[0]==='ships').pop()[1]);ok('加船後把回港時間交給 App',s.ships.length===1&&s.ships[0].n==='測試一號'&&s.on===true,s);
 // 飛空艇（內嵌頁）存檔也會回報
 await p.evaluate(()=>{const w=document.getElementById('kindFrame').contentWindow;w.localStorage.setItem('ffxiv_submarine_timers',JSON.stringify([{id:'timer_a',name:'飛一號',endTime:Date.now()+36e5,totalSeconds:3600}]));});
 await sleep(600);const fr=await p.evaluate(()=>document.getElementById('kindFrame').contentWindow.__calls);s=JSON.parse(fr.filter(c=>c[0]==='ships').pop()[1]);ok('飛空艇也有回報，且分得出種類',s.ships.length===2&&s.ships.some(v=>v.k==='air'&&v.n==='飛一號')&&s.ships.some(v=>v.k==='sub'),s.ships);
 // 通知開關
 const nb=await p.evaluate(()=>({p:Notification.permission,t:document.getElementById('pushStateTxt').textContent}));ok('沒授權時不顯示被瀏覽器封鎖',nb.p==='default'&&!/瀏覽器/.test(nb.t),nb);
 await p.evaluate(()=>requestNotificationPermission());await sleep(400);
 const on=await p.evaluate(()=>({e:notifEnabled(),t:document.getElementById('pushStateTxt').textContent,c:document.getElementById('pushToggle').getAttribute('aria-checked'),al:document.getElementById('customAlertOverlay').classList.contains('visible')}));ok('授權後推播開關變開',on.e&&on.c==='true',on);
 ok('返回鍵關掉提示視窗',await p.evaluate(()=>{const r=__diveBack();return r&&!document.getElementById('customAlertOverlay').classList.contains('visible')}),await p.evaluate(()=>document.getElementById('customAlertOverlay').className));
 await sleep(5500);cs=await calls();ok('自己的船回港時網頁不重複跳通知',!cs.some(c=>c[0]==='show'),cs.filter(c=>c[0]==='show'));
 await p.evaluate(()=>testAlarm());await p.evaluate(()=>showNotification('別人的船'));cs=await calls();ok('測試與別人的船照跳',cs.filter(c=>c[0]==='show').length===2,cs.filter(c=>c[0]==='show'));
 await p.evaluate(()=>{navigator.clipboard.writeText('abc')});ok('複製走手機剪貼簿',(await calls()).some(c=>c[0]==='copy'&&c[1]==='abc'));
 await p.evaluate(()=>requestNotificationPermission());await sleep(500);cs=await calls();s=JSON.parse(cs.filter(c=>c[0]==='ships').pop()[1]);ok('關掉推播會通知 App 停鬧鐘',s.on===false);
 await p.evaluate(()=>__diveBack());await sleep(300);
 for(const [n,open,isOpen] of [['使用說明','openManual()',"document.getElementById('manualDrawer').classList.contains('open')"],['贊助視窗',"toggleSponsorPop(document.querySelector('.mob-icon-btn.sponsor'),true)","!document.getElementById('sponsorPop').hidden"]]){
  await p.evaluate(open);await sleep(300);const o=await p.evaluate(isOpen),r=await p.evaluate(()=>__diveBack());await sleep(300);ok('返回鍵關掉'+n,o&&r&&!(await p.evaluate(isOpen)),[o,r]);}
 ok('沒東西可關時交給系統',(await p.evaluate(()=>__diveBack()))===false);
 // 底部各分頁的返回鍵與換船種
 await p.evaluate(()=>switchShipKind('air'));await sleep(900);ok('切到飛空艇',await p.evaluate(()=>document.documentElement.classList.contains('kind-frame-on')));await p.screenshot({path:'/home/claude/w/t/s2.png'});
 console.log(await p.evaluate(()=>{const f=document.getElementById('kindFrame'),d=f.contentDocument;const q=()=>[...d.querySelectorAll('body *')].map(e=>{const c=f.contentWindow.getComputedStyle(e);return (e.id||'')+'.'+(e.getAttribute('class')||'')+c.display+c.visibility+e.hidden+e.getAttribute('aria-expanded')});const a=q();d.body.dispatchEvent(new KeyboardEvent('keydown',{key:'Escape',bubbles:true}));const b=q();return [a.length,b.length,d.activeElement&&d.activeElement.id,a.filter((x,i)=>x!==b[i]).slice(0,4),b.filter((x,i)=>x!==a[i]).slice(0,4)]}));
 ok('飛空艇頁返回鍵可用',(await p.evaluate(()=>__diveBack()))===false);
 const ids=await p.evaluate(()=>[...document.querySelectorAll('#mobileBottomNav button')].map(b=>b.id+':'+b.textContent.trim()));console.log(ids);
 await p.evaluate(()=>switchShipKind('sub'));await sleep(900);
 for(const id of ids.map(i=>i.split(':')[0]).filter(Boolean)){await p.evaluate(i=>document.getElementById(i).click(),id);await sleep(350);console.log(id,'back→',await p.evaluate(()=>__diveBack()));}
 await p.reload({waitUntil:'load'});await sleep(1200);ok('重開後船還在',await p.evaluate(()=>savedTimers.length===1));
 ok('網頁沒有錯誤',errs.filter(e=>!/fetch/i.test(e)).length===0,errs);
 console.log(bad?'有 '+bad+' 項失敗':'全部通過');await b.close();
})().catch(e=>{console.error(e);process.exit(1)});
