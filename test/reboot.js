// 只測重開機後的鬧鐘；沒準時就看是 App 沒設還是模擬器自己沒叫醒
const fs=require('fs');let s=fs.readFileSync(__dirname+'/emu.js','utf8');
const a=s.indexOf(' // 前景回港'),b=s.indexOf(' // 沒網路');
s=s.slice(0,a)+s.slice(b);
s=s.replace("if(!notes().some","sh('date');if(!notes().some").replace(" sh('svc','wifi','enable')",`
 const st=()=>notes().some(x=>/重開機號/.test(x));if(!st()){console.log('IDLE',sh('dumpsys','deviceidle','get','deep').trim(),sh('dumpsys','deviceidle','get','light').trim(),sh('dumpsys','power').match(/mWakefulness=\\w+/)?.[0],'\\n',(()=>{const L=sh('dumpsys','alarm').split('\\n');const i=L.findIndex(l=>/Alarm\\{/.test(l)&&l.includes(PK));return [sh('am','get-standby-bucket',PK),...L.filter(l=>/nowRTC|nowELAPSED|Next non-wakeup|Next wakeup|Last wakeup|mLastWakeup|Next kernel|Pending alarm batches|mPendingWhileIdle|Batch\\{/.test(l)).slice(0,14),...L.slice(i-3,i+9),'PAST:',...L.filter(l=>/expectedWhenElapsed=-|whenElapsed=-/.test(l)).slice(0,12)].join('\\n')})());
 console.log('再等 60 秒',await until(st,60000));sh('input','keyevent','KEYCODE_WAKEUP');console.log('開螢幕後',await until(st,20000));}
 sh('svc','wifi','enable')`);
module.filename;eval(s.replace("const [apk,out]=process.argv.slice(2)","const [apk,out]=process.argv.slice(2)"));
