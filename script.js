const $=id=>document.getElementById(id);
const zh=['年度最愛','最大財務漏洞','最難入手','被封面騙錢','編劇值得加薪','強烈推薦','誰買給我','最衝動消費'];
const en=['Comic of the Year','Biggest Financial Mistake','Hardest to Find','Cover Made Me Buy It','Give the Writer a Raise','Must Read','Someone Buy Me This','Impulse Buy'];
const words={zh:{theme:'主題',color:'背景色',reset:'全部重置',download:'下載 PNG',open:'開啟圖片／長按儲存',edit:'編輯年度回顧',owner:'收藏者名稱',count:'今年購入本數',category:'分類名稱',name:'漫畫名稱',photo:'上傳照片',zoom:'縮放',x:'水平位置',y:'垂直位置',remove:'移除照片',saved:'已自動儲存',fail:'無法儲存進度，請確認瀏覽器空間',confirm:'確定清除全部內容？',error:'無法讀取圖片，請試 JPG 或 PNG',subtitle:'美漫年度收藏回顧',total:'今年購入 {n} 本漫畫'},en:{theme:'Theme',color:'Background',reset:'Reset all',download:'Download PNG',open:'Open image / hold to save',edit:'Edit your recap',owner:'Collector',count:'Comics purchased',category:'Category',name:'Comic title',photo:'Upload photo',zoom:'Zoom',x:'Horizontal position',y:'Vertical position',remove:'Remove photo',saved:'Saved locally',fail:'Could not save progress; check browser storage',confirm:'Clear all content?',error:'Could not read image; try JPG or PNG',subtitle:'MY YEAR IN COMICS',total:'{n} COMICS PURCHASED'}};
const themes={crime:['#e9ddc1','#29251f','#9b3029'],cover:['#f1e8d3','#191919','#e9c653'],paper:['#f5efdf','#191919','#b82b32'],hero:['#e9f1ff','#142e50','#b82b32'],mono:['#ffffff','#191919','#444444'],night:['#20232d','#ffffff','#a33246']};
const fresh=()=>({lang:'zh',theme:'paper',color:themes.paper[0],owner:'',publisher:'',alias:'',portrait:{photo:'',zoom:1,x:50,y:50},logo:{photo:'',zoom:1,x:50,y:50},count:'',cards:zh.map(()=>({label:'',name:'',photo:'',zoom:1,x:50,y:50}))});
let s=fresh(), images=[], db, timer, url;const canvas=$('poster'),ctx=canvas.getContext('2d');const crimeWords={zh:{color:'更換檔案外觀',reset:'湮滅所有罪證',download:'下載犯罪檔案',owner:'登記嫌疑人身分',photo:'上傳犯罪證物',remove:'銷毀證據',saved:'犯罪紀錄已歸檔',subtitle:'美漫收藏犯罪紀錄',count:'年度犯案次數',total:'年度犯案次數：{n}'},en:{color:'File appearance',reset:'Destroy all evidence',download:'Download case file',owner:'Register suspect',photo:'Upload evidence',remove:'Destroy evidence',saved:'Case filed',subtitle:'MY YEAR IN COMICS',count:'Total Offenses',total:'{n} TOTAL OFFENSES'}};
const t=k=>(s.theme==='crime'?crimeWords[s.lang][k]:null)||words[s.lang][k];
const crimeLabels={zh:['首要共犯','最大涉案金額','最高難度任務','封面美貌罪','最完美犯罪劇本','教唆他人犯罪','下一個犯案目標','無預謀犯罪'],en:['Prime Accomplice','Financial Damage','Most Wanted','Criminally Good Cover','The Perfect Crime Script','Inciting Others','Next Target','Impulsive Offense']};
const hints={zh:['今年最喜歡的漫畫','今年買過最貴的漫畫','今年最難買到的漫畫','今年最美的漫畫封面','今年劇情最好看的漫畫','最想推薦給別人的漫畫','最想收到的漫畫','最衝動買下的漫畫'],en:['Favorite comic this year','Most expensive purchase','Hardest comic to find','Most beautiful cover','Best story this year','Comic you recommend','Comic on your wishlist','Most impulsive purchase']};
const defaultLabel=i=>s.theme==='crime'?crimeLabels[s.lang][i]:(s.lang==='zh'?zh:en)[i];
function database(){return new Promise((resolve,reject)=>{const r=indexedDB.open('comics-recap-v2',1);r.onupgradeneeded=()=>r.result.createObjectStore('state');r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(r.error)})}
function save(){clearTimeout(timer);timer=setTimeout(()=>{try{const tx=db.transaction('state','readwrite');tx.objectStore('state').put(s,'recap');tx.oncomplete=()=>{$('status').textContent=t('saved')};tx.onerror=()=>{$('status').textContent=t('fail')};tx.onabort=tx.onerror}catch{$('status').textContent=t('fail')}},200)}
function loadImage(src){return new Promise((resolve,reject)=>{const im=new Image();im.onload=()=>resolve(im);im.onerror=reject;im.src=src})}
function text(str,x,y,max,size,color,bold=false){ctx.fillStyle=color;ctx.font=`${bold?'bold ':''}${size}px "Noto Serif TC", "PMingLiU", serif`;ctx.textAlign='center';ctx.textBaseline='middle';while(ctx.measureText(str).width>max&&size>12){size-=2;ctx.font=`${bold?'bold ':''}${size}px "Noto Serif TC", "PMingLiU", serif`}ctx.fillText(str,x,y,max)}
function rect(x,y,w,h,c){ctx.fillStyle=c;ctx.fillRect(x,y,w,h)}
function drawComicName(name,x,y,max,ink){
  name=name.trim().replace(/\s+/g,' '); if(!name)return;
  const font=size=>{ctx.font=`${size}px "Noto Serif TC", "PMingLiU", serif`};
  font(28); if(ctx.measureText(name).width<=max){text(name,x,y+30,max,28,ink);return;}
  // Keep Latin words intact; allow breaks between CJK characters.
  const tokens=name.match(/[^\s\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}]+|[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}]|\s+/gu)||[name];
  let best=null;
  for(let size=24;size>=12;size-=2){font(size);let candidate=null;
    for(let i=1;i<tokens.length;i++){const a=tokens.slice(0,i).join('').trim(),b=tokens.slice(i).join('').trim();if(!a||!b)continue;const wa=ctx.measureText(a).width,wb=ctx.measureText(b).width;if(wa>max||wb>max)continue;const score=Math.abs(wa-wb);if(!candidate||score<candidate.score)candidate={a,b,size,score};}
    if(candidate){best=candidate;break;}
  }
  if(best){text(best.a,x,y+17,max,best.size,ink);text(best.b,x,y+43,max,best.size,ink);}else{text(name,x,y+30,max,24,ink);}
}
function headline(ink,cover){ctx.save();ctx.translate(cover?900:800,175);ctx.font='110px Bangers, Impact, Arial Black, sans-serif';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillStyle=ink;ctx.fillText('2026 COMICS RECAP',0,0,cover?1170:1450);ctx.restore()}
function alias(){return s.theme==='crime'?tr('犯案人姓名','Suspect Name'):s.alias||tr('出版商的衣食父母','Publisher’s Patron')}
// Original canvas artwork, inspired by the selected archival stamp reference.
function drawGuiltyStamp(color){const layer=document.createElement('canvas');layer.width=720;layer.height=148;const g=layer.getContext('2d');g.strokeStyle=color;g.fillStyle=color;g.lineWidth=9;g.strokeRect(7,7,706,134);g.lineWidth=4;g.strokeRect(20,20,680,108);g.font='900 112px Georgia, serif';g.textAlign='center';g.textBaseline='middle';g.fillText('GUILTY',360,78,650);let seed=2026;const rnd=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296};g.globalCompositeOperation='destination-out';for(let i=0;i<1600;i++){const x=rnd()*720,y=rnd()*148;g.globalAlpha=.35+rnd()*.65;g.fillRect(x,y,1+rnd()*4,1+rnd()*3)}ctx.save();ctx.translate(1330,1905);ctx.rotate(-.065);ctx.drawImage(layer,-180,-37,360,74);ctx.restore()}
function draw(exporting=false){const crime=s.theme==='crime',cover=s.theme==='cover',accent=themes[s.theme][2],bg=s.color;const rgb=bg.match(/[0-9a-f]{2}/gi).map(v=>parseInt(v,16));const ink=(rgb[0]*.299+rgb[1]*.587+rgb[2]*.114<135)?'#ffffff':'#191919';rect(0,0,1600,1960,bg);ctx.strokeStyle=ink;ctx.lineWidth=4;ctx.strokeRect(8,8,1584,1944);
if(crime){ctx.save();ctx.fillStyle=ink;ctx.font='bold 25px "Noto Serif TC", "PMingLiU", serif';ctx.textBaseline='middle';ctx.textAlign='left';ctx.fillText('CASE NO. 2026-001',88,55,650);ctx.textAlign='right';ctx.fillText('SHELF CRISIS INVESTIGATION UNIT',1512,55,850);ctx.restore();rect(48,84,1504,2,ink)}else if(cover){ctx.strokeRect(48,35,220,250);ctx.strokeRect(60,47,196,150);if(images[8]){const im=images[8],c=s.logo,w=196,h=150,k=Math.max(w/im.width,h/im.height)*c.zoom;ctx.save();ctx.beginPath();ctx.rect(60,47,w,h);ctx.clip();ctx.drawImage(im,60+(w-im.width*k)*c.x/100,47+(h-im.height*k)*c.y/100,im.width*k,im.height*k);ctx.restore()}else if(!exporting)text('+ LOGO',158,122,180,26,ink);text('#01 · DEC 2026',158,220,200,22,ink,true);text('$0.00',158,260,180,23,ink);text('SHELF CRISIS PRESENTS',900,55,1150,26,ink,true)}else{text('SHELF CRISIS',170,55,240,24,ink,true);text('VOL. 01 — 2026',1400,55,280,24,ink,true);rect(48,84,1504,2,ink)}headline(ink,cover);text(t('subtitle'),cover?900:800,263,cover?1150:1450,36,ink,true);rect(48,302,1504,2,ink);
const avatarVisible=!crime&&!cover&&(!exporting||!!images[9]);const nameX=crime?65:avatarVisible?230:48;function left(str,y,size){ctx.font=`700 ${size}px "Noto Serif TC", PMingLiU, serif`;ctx.fillStyle=ink;ctx.textAlign='left';ctx.textBaseline='middle';ctx.fillText(str,nameX,y,crime?880:1100-nameX)}const ownerName=s.owner||(!exporting?'YOUR NAME':'');left(alias(),cover?348:344,30);left(ownerName,crime?385:cover?400:397,cover?62:42);let nameBottom=385; if(crime){const m=ctx.measureText(ownerName||'Ag');nameBottom=385+(Number.isFinite(m.actualBoundingBoxDescent)?m.actualBoundingBoxDescent:22)+5;}
if(crime){ctx.strokeStyle=ink;ctx.lineWidth=2;ctx.strokeRect(48,315,1090,145);rect(65,Math.min(423,nameBottom),825,1,ink);ctx.font='22px \"Noto Serif TC\", serif';ctx.fillStyle=ink;ctx.textAlign='left';ctx.textBaseline='middle';ctx.fillText(tr('身分：漫畫購買慣犯 · 持續犯案中','REPEAT OFFENDER · ACTIVE'),65,(Math.min(423,nameBottom)+460)/2,810);const px=975,py=325,pw=145,ph=125;ctx.strokeRect(px,py,pw,ph);if(images[9]){const im=images[9],c=s.portrait,k=Math.max(pw/im.width,ph/im.height)*c.zoom;ctx.save();ctx.beginPath();ctx.rect(px,py,pw,ph);ctx.clip();ctx.drawImage(im,px+(pw-im.width*k)*c.x/100,py+(ph-im.height*k)*c.y/100,im.width*k,im.height*k);ctx.restore()}else{ctx.save();ctx.globalAlpha=.4;for(let j=1;j<6;j++)rect(px,py+j*20,pw,1,ink);ctx.fillStyle=ink;ctx.beginPath();ctx.arc(px+72,py+35,19,0,Math.PI*2);ctx.fill();ctx.beginPath();ctx.ellipse(px+72,py+103,48,40,0,Math.PI,2*Math.PI);ctx.fill();ctx.restore();if(!exporting)text('+ PHOTO',px+72,py+110,140,17,ink,true)}ctx.save();ctx.translate(1380,380);ctx.rotate(-.08);ctx.strokeStyle=accent;ctx.lineWidth=4;ctx.strokeRect(-165,-65,330,130);text(tr('年度犯案次數','TOTAL OFFENSES'),0,-35,310,24,accent,true);text(s.count||'0',0,15,300,52,accent,true);ctx.restore()}else if(cover){ctx.beginPath();for(let j=0;j<24;j++){const angle=-Math.PI/2+j*Math.PI/12,r=j%2?65:91;const x=1400+Math.cos(angle)*r*1.35,y=380+Math.sin(angle)*r*.75;j?ctx.lineTo(x,y):ctx.moveTo(x,y)}ctx.closePath();ctx.fillStyle=accent;ctx.fill();ctx.strokeStyle='#191919';ctx.lineWidth=3;ctx.stroke();text(tr('今年購入','PURCHASED'),1400,350,155,21,'#191919',true);text(s.count||'0',1400,383,160,38,'#191919',true);text('COMICS',1400,412,150,18,'#191919')}else{text(t('total').replace('{n}',s.count||'0'),1330,380,430,30,ink,true)}
if(avatarVisible){const px=48,py=320,pw=145,ph=125,round=s.theme==='paper';ctx.save();ctx.beginPath();if(round)ctx.ellipse(px+pw/2,py+ph/2,pw/2,ph/2,0,0,Math.PI*2);else ctx.rect(px,py,pw,ph);ctx.clip();rect(px,py,pw,ph,cover?accent:bg);const im=images[9],c=s.portrait;if(im){const k=Math.max(pw/im.width,ph/im.height)*c.zoom;if(s.theme==='mono')ctx.filter='grayscale(1)';ctx.drawImage(im,px+(pw-im.width*k)*c.x/100,py+(ph-im.height*k)*c.y/100,im.width*k,im.height*k);ctx.filter='none'}else{ctx.globalAlpha=.35;ctx.fillStyle=ink;ctx.beginPath();ctx.arc(px+pw/2,py+36,20,0,Math.PI*2);ctx.fill();ctx.beginPath();ctx.ellipse(px+pw/2,py+104,48,40,0,0,Math.PI*2);ctx.fill();ctx.globalAlpha=1;text('+ PHOTO',px+pw/2,py+109,130,17,ink,true)}ctx.restore();ctx.strokeStyle=ink;ctx.lineWidth=cover?5:2;ctx.beginPath();if(round)ctx.ellipse(px+pw/2,py+ph/2,pw/2,ph/2,0,0,Math.PI*2);else ctx.rect(px,py,pw,ph);ctx.stroke();if(s.theme==='night'){ctx.lineWidth=4;for(const [x,y,dx,dy] of [[px,py,1,1],[px+pw,py,-1,1],[px,py+ph,1,-1],[px+pw,py+ph,-1,-1]]){ctx.beginPath();ctx.moveTo(x+dx*18,y);ctx.lineTo(x,y);ctx.lineTo(x,y+dy*18);ctx.stroke()}}}
s.cards.forEach((c,i)=>{const x=48+(i%4)*382,y=542+Math.floor(i/4)*680,w=358,h=537;text((crime?c.crimeLabel:c.label)||defaultLabel(i),x+w/2,y-(exporting?31:45),w-14,30,ink,true);if(!exporting)text(hints[s.lang][i],x+w/2,y-13,w-14,20,ink);rect(x,y,w,h,ink);ctx.save();ctx.beginPath();ctx.rect(x+2,y+2,w-4,h-4);ctx.clip();rect(x+2,y+2,w-4,h-4,bg);const im=images[i];if(im){const scale=Math.max(w/im.width,h/im.height)*c.zoom;const iw=im.width*scale,ih=im.height*scale;ctx.drawImage(im,x+(w-iw)*c.x/100,y+(h-ih)*c.y/100,iw,ih)}else if(!exporting)text('+ '+t('photo'),x+w/2,y+h/2,w-20,26,ink);ctx.restore();const name=c.name||(!exporting?t('name'):'');drawComicName(name,x+w/2,y+h,w-10,ink)});rect(48,crime?1827:1850,1504,2,ink);if(crime){text('GUILTY AS CHARGED. WILL DO IT AGAIN IN 2027.',800,1853,1500,30,ink,true)}else text('NO REGRETS. JUST NO SHELF SPACE.',800,1900,cover?950:1500,30,ink,true);if(crime){drawGuiltyStamp(accent)}else if(cover){for(let j=0;j<35;j++)rect(1300+j*6,1870,j%3===0?4:2,43,ink);text('2026 00001',1400,1928,210,18,ink)}ctx.save();ctx.globalAlpha=.72;ctx.fillStyle=ink;ctx.font='bold 18px Georgia, serif';ctx.textAlign=(crime||cover)?'left':'right';ctx.textBaseline='middle';ctx.fillText(crime?'FILE COMPILED BY DAMA':'DESIGNED BY DAMA',(crime||cover)?48:1552,crime?1905:1900,crime?500:280);ctx.restore()}
let plateTimer, audio;
function unlockAudio(){try{audio ||= new (window.AudioContext||window.webkitAudioContext)();audio.resume().catch(()=>{})}catch{}}
document.addEventListener('pointerdown',unlockAudio,{passive:true});document.addEventListener('keydown',unlockAudio);
function celebrate(stayOpen=false){const el=$('plateParty');el.replaceChildren();const message=document.createElement('div');message.className='plateMessage';message.textContent='🍽️';const h=document.createElement('strong');h.id='plateHeading';h.textContent=s.lang==='en'?'Certified big spender!':s.theme==='crime'?'罪證確鑿！上好美盤！':'上好美盤！';message.append(h);el.append(message);for(let i=0;i<70;i++){const q=document.createElement('i');q.style.setProperty('--dx',`${(Math.random()-.5)*100}vw`);q.style.setProperty('--dy',`${(Math.random()-.7)*100}vh`);q.style.background=['#b82b32','#e9c653','#477bb5','#55946c','#b477a7'][i%5];el.append(q)}el.hidden=false;clearTimeout(plateTimer);if(!stayOpen)plateTimer=setTimeout(()=>el.hidden=true,3000);try{if(audio?.state==='running'){const b=audio.createBuffer(1,Math.floor(audio.sampleRate*.4),audio.sampleRate),d=b.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=(Math.random()*2-1)*Math.exp(-i/audio.sampleRate*24)*.45;const src=audio.createBufferSource();src.buffer=b;src.connect(audio.destination);src.start()}}catch{}}
function update(){draw();syncIndex();save()}

function field(parent,label,type,value,fn,attrs={}){const l=document.createElement('label');l.append(document.createTextNode(label));const input=document.createElement('input');input.type=type;Object.assign(input,attrs);if(type!=='file')input.value=value;input.addEventListener(type==='file'?'change':'input',()=>fn(input));l.append(input);parent.append(l);return input}
const modal=$('modal'), body=$('modalbody'), pick=$('pick');let pending=null, request=0;
const tr=(zh,en)=>s.lang==='zh'?zh:en;
function btn(parent,label,fn){const b=document.createElement('button');b.type='button';b.textContent=label;b.onclick=fn;parent.append(b);return b}
function openModal(title){body.replaceChildren();const h=document.createElement('h2');h.id='modalTitle';h.textContent=title;body.append(h);if(!modal.open)modal.showModal()}
function closeModal(){if(modal.open)modal.close()}
function editText(key,i){const obj=i==null?s:s.cards[i];const label=key==='alias'?tr('自訂稱號','Collector title'):t(key==='label'?'category':key);openModal(label);const input=field(body,label,key==='count'?'number':'text',(key==='alias'?alias():key==='label'?(s.theme==='crime'?obj.crimeLabel:obj.label)||defaultLabel(i):obj[key]||''),()=>{},key==='count'?{min:0,max:999999}:{maxLength:key==='name'?100:50,placeholder:key==='label'?defaultLabel(i):''});const actions=document.createElement('div');actions.className='actions';body.append(actions);const apply=()=>{obj[key==='label'&&s.theme==='crime'?'crimeLabel':key]=key==='count'?(input.value===''?'':String(Math.min(999999,Math.max(0,Math.floor(Number(input.value)||0))))):input.value;closeModal();update()};btn(actions,tr('確定','Apply'),apply);btn(actions,tr('取消','Cancel'),closeModal);input.onkeydown=e=>{if(e.key==='Enter')apply()};input.focus()}
function choose(i){pending=i;pick.value='';pick.click()}
pick.onchange=async()=>{const i=pending,f=pick.files[0],token=++request;if(i==null||!f)return;try{const temp=URL.createObjectURL(f);let im;try{im=await loadImage(temp)}finally{URL.revokeObjectURL(temp)}const cv=document.createElement('canvas'),scale=Math.min(1,1600/Math.max(im.width,im.height));cv.width=Math.max(1,Math.round(im.width*scale));cv.height=Math.max(1,Math.round(im.height*scale));const cx=cv.getContext('2d');cx.fillStyle='#fff';cx.fillRect(0,0,cv.width,cv.height);cx.drawImage(im,0,0,cv.width,cv.height);const src=cv.toDataURL('image/jpeg',.9),ready=await loadImage(src);if(token===request)crop(i,ready,src,true)}catch{alert(t('error'))}};
function crop(i,im=images[i],src=(i===9?s.portrait:i===8?s.logo:s.cards[i]).photo,isNew=false){if(!im){choose(i);return}const c=i===9?s.portrait:i===8?s.logo:s.cards[i],d=isNew?{zoom:1,x:50,y:50}:{zoom:c.zoom,x:c.x,y:c.y};openModal(i===9?(s.theme==='crime'?tr('調整嫌疑人照片','Adjust suspect photo'):tr('調整大頭照','Adjust portrait')):i===8?tr('調整 LOGO','Adjust logo'):(s.theme==='crime'?tr('處理證物','Process evidence'):tr('調整漫畫封面','Adjust cover')));const W=i===9?145:i===8?196:358,H=i===9?125:i===8?150:537;const cv=document.createElement('canvas');cv.id='cropPreview';cv.width=W;cv.height=H;body.append(cv);const cx=cv.getContext('2d');function preview(){const scale=Math.max(W/im.width,H/im.height)*d.zoom,w=im.width*scale,h=im.height*scale;cx.clearRect(0,0,W,H);cx.save();if(i===9&&s.theme==='paper'){cx.beginPath();cx.ellipse(W/2,H/2,W/2,H/2,0,0,Math.PI*2);cx.clip()}if(i===9&&s.theme==='mono')cx.filter='grayscale(1)';cx.drawImage(im,(W-w)*d.x/100,(H-h)*d.y/100,w,h);cx.restore()}const sliders={};for(const [key,min,max,step] of [['zoom',1,3,.01],['x',0,100,1],['y',0,100,1]])sliders[key]=field(body,t(key),'range',d[key],a=>{d[key]=Number(a.value);preview()},{min,max,step});let drag;cv.onpointerdown=e=>{cv.setPointerCapture(e.pointerId);drag={x:e.clientX,y:e.clientY,px:d.x,py:d.y}};cv.onpointermove=e=>{if(!drag)return;const r=cv.getBoundingClientRect(),scale=Math.max(W/im.width,H/im.height)*d.zoom;for(const [k,delta,overflow] of [['x',(e.clientX-drag.x)*W/r.width,im.width*scale-W],['y',(e.clientY-drag.y)*H/r.height,im.height*scale-H]]){if(overflow>0.01)d[k]=Math.max(0,Math.min(100,drag[k==='x'?'px':'py']-delta/overflow*100));sliders[k].value=d[k]}preview()};cv.onpointerup=cv.onpointercancel=()=>drag=null;const actions=document.createElement('div');actions.className='actions';body.append(actions);btn(actions,tr('確認裁切','Apply crop'),()=>{Object.assign(c,d,{photo:src});images[i]=im;closeModal();update()});btn(actions,tr('更換照片','Replace photo'),()=>choose(i));if(c.photo)btn(actions,t('remove'),()=>{c.photo='';images[i]=null;Object.assign(c,{zoom:1,x:50,y:50});update();closeModal()});btn(actions,tr('取消','Cancel'),closeModal);preview()}
function hotspot(x,y,w,h,label,fn){const b=btn($('hotspots'),label,fn);b.setAttribute('aria-label',label);b.title=label;Object.assign(b.style,{left:x/16+'%',top:y/19.6+'%',width:w/16+'%',height:h/19.6+'%'})}
function render(){document.documentElement.lang=s.lang==='zh'?'zh-Hant':'en';document.querySelectorAll('[data-t]').forEach(el=>el.textContent=t(el.dataset.t));$('lang').textContent=s.lang==='zh'?'English':'繁體中文';$('theme').value=s.theme;$('color').value=s.color;$('hotspots').replaceChildren();if(s.theme!=='crime')hotspot(s.theme==='cover'?48:230,310,s.theme==='cover'?1052:870,s.theme==='cover'?40:60,tr('自訂稱號','Collector title'),()=>editText('alias'));hotspot(['crime','cover'].includes(s.theme)?48:230,s.theme==='cover'?350:365,s.theme==='crime'?900:s.theme==='cover'?1052:870,s.theme==='cover'?65:50,t('owner'),()=>editText('owner'));hotspot(1120,310,420,140,t('count'),()=>editText('count'));if(s.theme==='crime')hotspot(975,325,145,125,tr('上傳嫌疑人照片','Upload suspect photo'),()=>crop(9));else if(s.theme!=='cover')hotspot(48,320,145,125,tr('上傳大頭照','Upload portrait'),()=>crop(9));if(s.theme==='cover')hotspot(60,47,196,150,'LOGO',()=>crop(8));s.cards.forEach((c,i)=>{const x=48+i%4*382,y=542+Math.floor(i/4)*680;hotspot(x,y-62,358,62,t('category')+' '+(i+1),()=>editText('label',i));hotspot(x,y,358,537,t('photo')+' '+(i+1),()=>crop(i));hotspot(x,y+537,358,62,t('name')+' '+(i+1),()=>editText('name',i))});draw();syncShell()}
$('lang').onclick=()=>{s.lang=s.lang==='zh'?'en':'zh';render();save()};$('theme').onchange=e=>{s.theme=e.target.value;s.color=themes[s.theme][0];render();save()};$('color').oninput=e=>{s.color=e.target.value;update()};$('reset').onclick=()=>{if(confirm(t('confirm'))){request++;const lang=s.lang;s=fresh();s.lang=lang;images=[];render();save();$('fallback').hidden=true}};
const mobileCelebration = $('mobileCelebration');
const celebrationHome = $('plateParty').parentNode;
function leaveCelebration() {
  mobileCelebration.close();
  $('plateParty').hidden = true;
  celebrationHome.append($('plateParty'));
}
$('closeParty').onclick = leaveCelebration;
mobileCelebration.addEventListener('cancel', event => { event.preventDefault(); leaveCelebration(); });

function presentPoster(imageUrl) {
  const fallback = $('fallback');
  fallback.href = imageUrl;
  fallback.hidden = false;
  if (matchMedia('(max-width: 720px), (pointer: coarse)').matches) {
    $('partySlot').append($('plateParty'));
    const save = $('savePoster');
    save.href = imageUrl;
    save.textContent = tr('開啟圖片／長按儲存', 'Open image / hold to save');
    $('closeParty').textContent = tr('回到編輯', 'Back to editor');
    celebrate(true);
    mobileCelebration.showModal();
    return;
  }
  const link = document.createElement('a');
  link.href = imageUrl;
  link.download = '2026-comics-recap.png';
  document.body.append(link);
  celebrate();
  link.click();
  link.remove();
}

$('download').onclick = async () => {
  const button = $('download');
  button.disabled = true;
  try {
    unlockAudio();
    await document.fonts.ready;
    draw(true);
    const pendingBlob = new Promise(resolve => canvas.toBlob(resolve, 'image/png'));
    draw();
    const blob = await pendingBlob;
    if (!blob) throw Error('PNG export failed');
    if (url) URL.revokeObjectURL(url);
    url = URL.createObjectURL(blob);
    presentPoster(url);
  } catch {
    alert(tr('無法輸出 PNG，請再試一次。', 'PNG export failed. Please try again.'));
  } finally {
    button.disabled = false;
  }
};
const shellCopy = {
  edition: ['美漫年度收藏回顧', 'My year in comics'],
  settings: ['海報設定', 'Poster settings'],
  tune: ['選曲與音量', 'Radio controls'],
  track: ['曲目', 'Track'],
  volume: ['音量', 'Volume'],
  preview: ['海報預覽', 'Poster preview'],
  index: ['分類索引', 'Category index'],
  collector: ['收藏者資料', 'Collector details'],
  hint: ['點封面上傳照片，點文字就能修改。', 'Select a cover to upload a photo, or select text to edit it.']
};

function showView(useIndex) {
  document.querySelector('.workbench').classList.toggle('index-view', useIndex);
  $('previewTab').setAttribute('aria-pressed', String(!useIndex));
  $('indexTab').setAttribute('aria-pressed', String(useIndex));
}

$('previewTab').onclick = () => showView(false);
$('indexTab').onclick = () => showView(true);
$('tune').onclick = () => {
  const panel = $('radioPanel');
  panel.hidden = !panel.hidden;
  $('tune').setAttribute('aria-expanded', String(!panel.hidden));
};

document.addEventListener('click', event => {
  if (!$('settings').contains(event.target)) $('settings').open = false;
});
$('settings').addEventListener('keydown', event => {
  if (event.key === 'Escape') {
    $('settings').open = false;
    $('settings').querySelector('summary').focus();
  }
});

function createIndexRow(cardIndex) {
  const row = document.createElement('details');
  const summary = document.createElement('summary');
  const number = document.createElement('span');
  number.className = 'folio';
  number.textContent = String(cardIndex + 1).padStart(2, '0');
  const entry = document.createElement('span');
  entry.className = 'entry';
  const category = document.createElement('strong');
  const title = document.createElement('small');
  entry.append(category, title);
  const state = document.createElement('span');
  state.className = 'cover-state';
  summary.append(number, entry, state);
  const actions = document.createElement('div');
  actions.className = 'index-actions';
  const photo = btn(actions, '', () => crop(cardIndex));
  const name = btn(actions, '', () => editText('name', cardIndex));
  const label = btn(actions, '', () => editText('label', cardIndex));
  row.append(summary, actions);
  $('indexRows').append(row);
  return {category, title, state, photo, name, label};
}

const indexEntries = zh.map((_, i) => createIndexRow(i));

function syncIndex() {
  let covered = 0;
  s.cards.forEach((card, i) => {
    const row = indexEntries[i];
    const hasPhoto = Boolean(card.photo);
    if (hasPhoto) covered++;
    row.category.textContent = (s.theme === 'crime' ? card.crimeLabel : card.label) || defaultLabel(i);
    row.title.textContent = card.name || tr('尚未填寫書名', 'No title yet');
    row.state.textContent = hasPhoto ? tr('已有封面', 'Cover added') : tr('待放封面', 'No cover');
    row.photo.textContent = hasPhoto ? tr('調整封面', 'Adjust cover') : t('photo');
    row.name.textContent = t('name');
    row.label.textContent = t('category');
  });
  $('coverCount').textContent = tr('封面', 'Covers') + '  ' + covered + ' / 8';
}

function syncRadio() {
  const playing = !player.paused;
  $('play').setAttribute('aria-label', playing ? tr('暫停音樂', 'Pause music') : tr('播放音樂', 'Play music'));
  $('play').setAttribute('aria-pressed', String(playing));
  $('nowPlaying').textContent = tracks[active];
}

function syncShell() {
  document.querySelectorAll('[data-ui]').forEach(el => {
    el.textContent = tr(...shellCopy[el.dataset.ui]);
  });
  $('themeName').textContent = $('theme').selectedOptions[0].textContent;
  document.querySelector('.view-switch').setAttribute('aria-label', tr('編輯檢視', 'Editor view'));
  $('indexPanel').setAttribute('aria-label', tr(...shellCopy.index));
  $('poster').setAttribute('aria-label', tr('漫畫年度回顧預覽', 'Comic recap preview'));
  $('prev').setAttribute('aria-label', tr('上一首', 'Previous track'));
  $('next').setAttribute('aria-label', tr('下一首', 'Next track'));
  const actions = $('collectorActions');
  actions.replaceChildren();
  if (s.theme !== 'crime') btn(actions, tr('自訂稱號', 'Collector title'), () => editText('alias'));
  btn(actions, t('owner'), () => editText('owner'));
  btn(actions, t('count'), () => editText('count'));
  if (s.theme === 'cover') btn(actions, 'Logo', () => crop(8));
  else btn(actions, s.theme === 'crime' ? tr('嫌疑人照片', 'Suspect photo') : tr('大頭照', 'Portrait'), () => crop(9));
  syncIndex();
  syncRadio();
}

(async()=>{try{db=await database();const stored=await new Promise((resolve,reject)=>{const r=db.transaction('state').objectStore('state').get('recap');r.onsuccess=()=>resolve(r.result);r.onerror=reject});if(stored&&stored.cards?.length===8&&themes[stored.theme]&&words[stored.lang])s={...fresh(),...stored};images=await Promise.all(s.cards.map(c=>c.photo?loadImage(c.photo).catch(()=>null):null));if(s.logo.photo)images[8]=await loadImage(s.logo.photo).catch(()=>null);if(s.portrait.photo)images[9]=await loadImage(s.portrait.photo).catch(()=>null)}catch{$('status').textContent=t('fail')}render()})();

 document.fonts.ready.then(()=>draw());

const tracks=['Heroic Age','Spy Glass','Intractable','Local Forecast - Elevator','Sidewalk Shade','On the Cool Side'];const player=$('bgm'), selector=$('track');let active=0;tracks.forEach((name,i)=>selector.add(new Option(name,i)));function musicMessage(msg){$('musicStatus').textContent=msg}function selectTrack(i,play=false){active=(i+tracks.length)%tracks.length;selector.value=active;player.src='https://incompetech.com/music/royalty-free/mp3-royaltyfree/'+encodeURIComponent(tracks[active])+'.mp3';syncRadio();if(play)startMusic()}let autoPending=true; function startMusic(){player.play().then(()=>{autoPending=false}).catch(e=>musicMessage(e.name==='NotAllowedError'?'點擊網頁即可播放 / Tap anywhere to play':'音樂無法播放 / Audio unavailable'));} function resumeOnGesture(e){if(!autoPending||e.target.closest('#play,#track,#prev,#next'))return;startMusic();} document.addEventListener('click',resumeOnGesture);document.addEventListener('keydown',resumeOnGesture);selector.onchange=()=>selectTrack(Number(selector.value),!player.paused);$('prev').onclick=()=>selectTrack(active-1,!player.paused);$('next').onclick=()=>selectTrack(active+1,!player.paused);$('play').onclick=()=>{autoPending=false;if(player.paused)startMusic();else player.pause()};player.onplay=()=>{autoPending=false;$('play').textContent='Ⅱ';syncRadio();musicMessage('ON AIR')};player.onpause=()=>{$('play').textContent='▶';syncRadio();if($('musicStatus').textContent==='ON AIR')musicMessage('')};player.onerror=()=>musicMessage('音樂來源無法連線 / Audio unavailable');player.onended=()=>selectTrack(active+1,true);try{$('volume').value=localStorage.getItem('recap-volume')??30}catch{}player.volume=Number($('volume').value)/100;$('volume').oninput=()=>{player.volume=Number($('volume').value)/100;try{localStorage.setItem('recap-volume',$('volume').value)}catch{}};selectTrack(0,true);
