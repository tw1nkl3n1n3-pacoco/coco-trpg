// 세션 정산 → 이미지로 저장 (1080×1350 PNG, 캔버스로 직접 그려요)
// kind: "sum"(요약) | "story"(올해의 이야기) · theme: "light" | "dark"
// 그림(인장·표지)은 crossOrigin으로 불러와서, 저장소가 막으면 그림 없이 그려요 (인장 없으면 이름만, 표지 없으면 색 그라데이션)
const YRI_W=1080,YRI_H=1350,YRI_F='"Noto Sans KR","Apple SD Gothic Neo","Malgun Gothic",sans-serif';
function yriPal(t){return t==="dark"?{bg:"#141414",pn:"#1f1f1f",ink:"#ffffff",mu:"#9a9a9a",ln:"#2c2c2c",red:"#e50914",hlBg:"#ffffff",hlInk:"#141414"}
  :{bg:"#f5f4f1",pn:"#ffffff",ink:"#141414",mu:"#7a7670",ln:"#e6e3dc",red:"#e50914",hlBg:"#141414",hlInk:"#ffffff"};}
// 화면에 이미 뜬 그림은 브라우저가 '그리기 허용' 없이 기억해 둬서, 주소 끝에 표시를 붙여 새로 받아요
function yriImg(u){return new Promise(ok=>{const v=safeU(u);if(!v)return ok(null);const i=new Image();i.crossOrigin="anonymous";i.onload=()=>ok(i);i.onerror=()=>ok(null);
  i.src=/^data:/.test(v)?v:v+(v.includes("?")?"&":"?")+"cv=1";setTimeout(()=>ok(null),10000);});}
function yriFont(c,w,px){c.font=`${w} ${px}px ${YRI_F}`;}
function yriRR(c,x,y,w,h,r){c.beginPath();c.roundRect(x,y,w,h,r);}
function yriBox(c,P,x,y,w,h,fill){yriRR(c,x,y,w,h,16);c.fillStyle=fill||P.pn;c.fill();if(!fill||fill===P.pn){c.strokeStyle=P.ln;c.lineWidth=1.5;c.stroke();}}
// 한 줄로 자르고 … 붙이기
function yriFit(c,t,max){t=String(t||"");if(c.measureText(t).width<=max)return t;while(t&&c.measureText(t+"…").width>max)t=t.slice(0,-1);return t+"…";}
// 여러 줄 (띄어쓰기 기준, 넘치면 글자 단위) · 마지막 줄은 …
function yriWrap(c,t,max,lines){const words=String(t||"").split(/(\s+)/);const out=[];let cur="";
  for(const w of words){const nx=cur+w;if(c.measureText(nx).width<=max){cur=nx;continue;}if(cur.trim())out.push(cur.trim());cur=w.trimStart();
    while(c.measureText(cur).width>max){let k=cur.length;while(k>1&&c.measureText(cur.slice(0,k)).width>max)k--;out.push(cur.slice(0,k));cur=cur.slice(k);}}
  if(cur.trim())out.push(cur.trim());if(out.length>lines){const keep=out.slice(0,lines);keep[lines-1]=yriFit(c,keep[lines-1]+" "+out.slice(lines).join(" "),max);return keep;}return out;}
function yriCover(c,img,x,y,w,h,py){const s=Math.max(w/img.width,h/img.height),iw=img.width*s,ih=img.height*s;const oy=(ih-h)*((py!=null?+py:30)/100);c.drawImage(img,x-(iw-w)/2,y-oy,iw,ih);}
function yriMd(d){return `${+d.slice(5,7)}월 ${+d.slice(8,10)}일`;}

async function yriDraw(y,kind,theme){const R=yrData(y),P=yriPal(theme);
  const cv=document.createElement("canvas");cv.width=YRI_W;cv.height=YRI_H;const c=cv.getContext("2d");
  // 글꼴이 다 내려온 뒤에 그려요 (한글은 글자 묶음마다 따로 내려와서, 쓸 글자를 넘겨 줘요)
  const txt=[R.scs.map(s=>s.name+(campOf(s)?.name||"")).join(""),R.mine.map(m=>m.code||m.rn||[...m.names][0]).join(""),R.ppl.map(p=>p.n).join(""),R.sys.map(s=>s.n).join(""),site().title,"세션정산올해의이야기달마다룰함께한사람내캐릭터가장많이말한날플레이한오프라인온라인시나리오대사글자명월일회개외→·…0123456789,YEARINPLAY"].join("");
  try{await Promise.all(["400","700"].map(w=>document.fonts.load(`${w} 40px "Noto Sans KR"`,txt)));}catch(e){}
  c.fillStyle=P.bg;c.fillRect(0,0,YRI_W,YRI_H);c.textBaseline="alphabetic";
  const X=60,IW=YRI_W-120;
  // 머리: YEAR IN PLAY / 연도
  yriFont(c,700,20);c.fillStyle=P.red;c.letterSpacing="6px";c.fillText("YEAR IN PLAY",X,82);c.letterSpacing="0px";
  if(kind==="story"){
    yriFont(c,700,84);c.fillStyle=P.ink;c.fillText(String(y),X,172);const yw=c.measureText(String(y)).width;yriFont(c,700,40);c.fillText("올해의 이야기",X+yw+18,170);
    c.textAlign="right";yriFont(c,700,22);const lw=c.measureText("개의 이야기").width;c.fillStyle=P.mu;c.fillText("개의 이야기",YRI_W-60,140);yriFont(c,700,48);c.fillStyle=P.ink;c.fillText(String(R.scs.length),YRI_W-60-lw-8,140);c.fillStyle=P.mu;
    yriFont(c,700,18);c.fillText(site().title,YRI_W-60,170);c.textAlign="left";
    // 시나리오 바둑판 (첫 플레이 날짜 순)
    const L=R.scs.map(sc=>{const ds=R.D.filter(x=>x.sc.id===sc.id).map(x=>x.day);return {sc,d0:ds[0],n:ds.length};}).sort((a,b)=>a.d0.localeCompare(b.d0));
    const n=L.length,cols=n<=30?5:n<=42?6:n<=56?7:8,rows=Math.max(1,Math.ceil(n/cols)),G=12,top=200,gw=IW,gh=YRI_H-50-top;
    const tw=(gw-G*(cols-1))/cols,th=Math.min(tw*1.05,(gh-G*(rows-1))/rows);
    const imgs=await Promise.all(L.map(e=>{const cv=coverOf(e.sc);return cv&&cv.u?yriImg(cv.u):null;}));
    L.forEach((e,i)=>{const x=X+(i%cols)*(tw+G),yy=top+Math.floor(i/cols)*(th+G);const col=typeof hxCol==="function"?hxCol(e.sc):"#888";
      c.save();yriRR(c,x,yy,tw,th,12);c.clip();
      if(imgs[i]){yriCover(c,imgs[i],x,yy,tw,th,coverOf(e.sc)?.y);}else{const g=c.createLinearGradient(x,yy,x+tw*.6,yy+th);g.addColorStop(0,col);g.addColorStop(1,"#1a1a1a");c.fillStyle=g;c.fillRect(x,yy,tw,th);}
      const sh=c.createLinearGradient(0,yy+th*.35,0,yy+th);sh.addColorStop(0,"rgba(0,0,0,0)");sh.addColorStop(1,"rgba(0,0,0,.72)");c.fillStyle=sh;c.fillRect(x,yy,tw,th);
      // 날짜 알약
      const fs=Math.max(11,Math.round(tw/13));yriFont(c,700,fs);const dt=`${+e.d0.slice(5,7)}.${+e.d0.slice(8,10)}${e.n>1?` · ${e.n}회`:""}`;const dw=c.measureText(dt).width+18;
      yriRR(c,x+10,yy+10,dw,fs+10,(fs+10)/2);c.fillStyle="rgba(0,0,0,.35)";c.fill();c.fillStyle="#fff";c.fillText(dt,x+19,yy+10+fs+2);
      // 이름 (캠페인 편이면 위에 캠페인 이름)
      const nf=Math.max(12,Math.round(tw/10.5));yriFont(c,700,nf);const ls=yriWrap(c,e.sc.name,tw-24,2);let by=yy+th-14-(ls.length-1)*(nf*1.25);
      const cm=campOf(e.sc);if(cm&&!isCamp(cm)){yriFont(c,700,Math.round(nf*.72));c.fillStyle="rgba(255,255,255,.85)";c.fillText(yriFit(c,cm.name,tw-24),x+12,by-nf*1.05);yriFont(c,700,nf);}
      c.fillStyle="#fff";ls.forEach((l,k)=>c.fillText(l,x+12,by+k*nf*1.25));c.restore();});
    return cv;}
  // ── 요약 ──
  yriFont(c,700,104);c.fillStyle=P.ink;c.fillText(String(y),X-4,178);
  c.textAlign="right";yriFont(c,700,40);c.fillText("세션 정산",YRI_W-60,148);yriFont(c,700,20);c.fillStyle=P.mu;c.fillText(site().title,YRI_W-60,178);c.textAlign="left";
  // 숫자 4칸
  let yy=196;const bh=142,ws=[1.3,1,1,1.25],sw=ws.reduce((a,b)=>a+b,0),gap=14,unit=(IW-gap*3)/sw;let bx=X;
  const stats=[[R.D.length,"플레이한 날",`오프라인 ${R.off} · 온라인 ${R.on}`],[R.scs.length,"시나리오"],[R.ppl.length,"함께한 사람"],[R.chars||R.lines,R.chars?"내 대사 글자":"대사 줄"]];
  stats.forEach((s,i)=>{const w=unit*ws[i];yriBox(c,P,bx,yy,w,bh,i===0?P.red:null);c.fillStyle=i===0?"#fff":P.ink;yriFont(c,700,44);c.fillText(yriFit(c,(+s[0]||0).toLocaleString(),w-40),bx+22,yy+60);
    yriFont(c,700,19);c.fillStyle=i===0?"rgba(255,255,255,.9)":P.mu;c.fillText(s[1],bx+22,yy+94);if(s[2]){yriFont(c,700,17);c.fillStyle="#fff";c.fillText(s[2],bx+22,yy+124);}bx+=w+gap;});
  // 달마다
  yy+=bh+16;const mh=262;yriBox(c,P,X,yy,IW,mh);yriFont(c,700,22);c.fillStyle=P.ink;c.fillText("달마다",X+24,yy+42);
  const mx=Math.max(1,...R.month),cw=(IW-48)/12,base=yy+mh-48;
  R.month.forEach((v,i)=>{const cx=X+24+i*cw+cw/2,h=v?Math.max(6,v/mx*128):5,w=cw*.55;yriRR(c,cx-w/2,base-h,w,h,[6,6,0,0]);c.fillStyle=v?P.red:P.ln;c.fill();
    c.textAlign="center";if(v){yriFont(c,700,18);c.fillStyle=P.ink;c.fillText(v,cx,base-h-8);}yriFont(c,400,16);c.fillStyle=P.mu;c.fillText(i+1,cx,base+28);c.textAlign="left";});
  // 룰 / 함께한 사람
  yy+=mh+16;const th2=262,hw=(IW-14)/2;
  const rows=(bx0,title,L,colOf,more)=>{yriBox(c,P,bx0,yy,hw,th2);yriFont(c,700,22);c.fillStyle=P.ink;c.fillText(title,bx0+24,yy+42);const mx2=Math.max(1,...L.map(o=>o.d));
    L.forEach((o,k)=>{const ry=yy+80+k*32;let lx=bx0+24;if(colOf){c.beginPath();c.arc(lx+5,ry-6,5,0,7);c.fillStyle=colOf(o);c.fill();lx+=18;}yriFont(c,700,18);c.fillStyle=P.ink;c.fillText(yriFit(c,o.n,150-(lx-bx0-24)),lx,ry);
      const bx1=bx0+24+162,bw=hw-24-162-24-44;yriRR(c,bx1,ry-12,bw,12,6);c.fillStyle=P.ln;c.fill();yriRR(c,bx1,ry-12,Math.max(8,bw*o.d/mx2),12,6);c.fillStyle=colOf?colOf(o):P.red;c.fill();
      c.textAlign="right";c.fillStyle=P.ink;c.fillText(o.d,bx0+hw-24,ry);c.textAlign="left";});
    if(more>0){yriFont(c,400,16);c.fillStyle=P.mu;c.fillText(`외 ${more}명`,bx0+24,yy+80+L.length*32+4);}};
  const sysL=R.sys.slice().sort((a,b)=>b.d-a.d).slice(0,5),pplL=R.ppl.slice().sort((a,b)=>b.d-a.d).slice(0,5);
  rows(X,"룰",sysL,null,0);rows(X+hw+14,"함께한 사람",pplL,o=>fixC(o.c),R.ppl.length-pplL.length);
  // 내 캐릭터 칩 (인장 있으면 동그라미 그림, 없으면 이름만)
  yy+=th2+16;const av=await Promise.all(R.mine.map(m=>m.img?yriImg(m.img):null));
  yriFont(c,700,18);const chips=R.mine.map((m,i)=>{const nm=m.code||m.rn||[...m.names][0]||"?";const tw=Math.min(c.measureText(nm).width,260);const bw=(av[i]?44:18)+tw+(m.d>1?12+c.measureText(String(m.d)).width+14:0)+18;return {m,nm,img:av[i],w:bw};});
  let cx0=X+24,cy0=yy+64;const lines=[[]];chips.forEach(ch=>{const L=lines[lines.length-1],used=L.reduce((a,o)=>a+o.w+10,0);if(used+ch.w>IW-48&&L.length)lines.push([ch]);else L.push(ch);});
  const shown=lines.slice(0,3),chH=64+shown.length*54+8;yriBox(c,P,X,yy,IW,chH);yriFont(c,700,22);c.fillStyle=P.ink;c.fillText("내 캐릭터",X+24,yy+42);const tw0=c.measureText("내 캐릭터").width;yriFont(c,700,18);c.fillStyle=P.mu;c.fillText(`${R.mine.length}명`,X+24+tw0+10,yy+42);
  shown.forEach((L,li)=>{let x=X+24;const ry=cy0+li*54;L.forEach(ch=>{const col=fixC(ch.m.c);yriRR(c,x,ry,ch.w,44,22);c.strokeStyle=P.ln;c.lineWidth=1.5;c.stroke();let tx=x+18;
    if(ch.img){c.save();c.beginPath();c.arc(x+22+2,ry+22,17,0,7);c.clip();yriCover(c,ch.img,x+7,ry+5,34,34,10);c.restore();c.beginPath();c.arc(x+24,ry+22,17,0,7);c.strokeStyle=col;c.lineWidth=2;c.stroke();tx=x+48;}
    yriFont(c,700,18);c.fillStyle=P.ink;c.fillText(yriFit(c,ch.nm,260),tx,ry+29);
    if(ch.m.d>1){const nx=tx+Math.min(c.measureText(ch.nm).width,260)+12;yriFont(c,700,14);const nw=c.measureText(String(ch.m.d)).width+14;yriRR(c,nx,ry+12,nw,20,10);c.fillStyle=col;c.fill();c.fillStyle="#fff";c.fillText(ch.m.d,nx+7,ry+27);}
    x+=ch.w+10;});});
  // 가장 많이 말한 날
  yy+=chH+16;if(R.longest){const hh=138;yriRR(c,X,yy,IW,hh,16);c.fillStyle=P.hlBg;c.fill();yriFont(c,700,16);c.fillStyle=P.red;c.letterSpacing="4px";c.fillText("가장 많이 말한 날",X+24,yy+36);c.letterSpacing="0px";
    const cm=campOf(R.longest.sc),nm=cm&&!isCamp(cm)?cm.name+" · "+R.longest.sc.name:R.longest.sc.name;yriFont(c,700,30);c.fillStyle=P.hlInk;c.fillText(yriFit(c,nm,IW-48),X+24,yy+80);
    yriFont(c,700,19);c.globalAlpha=.75;c.fillText(`${yriMd(R.longest.day)} · 내 대사 ${R.longest.me.toLocaleString()}자`,X+24,yy+114);c.globalAlpha=1;}
  // 바닥: 페어·고정탁 칩 · 처음 → 마지막
  const fy=YRI_H-44;let fx=X;yriFont(c,700,17);R.fixes.slice(0,3).forEach(([f,v])=>{const t=`${f}  ${v}`,w=c.measureText(t).width+28;yriRR(c,fx,fy-26,w,36,18);c.strokeStyle=P.ln;c.lineWidth=1.5;c.stroke();c.fillStyle=P.ink;c.fillText(t,fx+14,fy-2);fx+=w+8;});
  if(R.first){c.textAlign="right";c.fillStyle=P.mu;c.fillText(yriFit(c,`${yriMd(R.first.day)} ${R.first.sc.name} → ${yriMd(R.last.day)} ${R.last.sc.name}`,YRI_W-60-fx-16),YRI_W-60,fy-2);c.textAlign="left";}
  return cv;}

async function yriSave(y,kind,theme){try{toast("이미지 만드는 중…",1500);const cv=await yriDraw(y,kind,theme);
  const blob=await new Promise(ok=>cv.toBlob(ok,"image/png"));if(!blob)throw new Error("blob");
  const name=`${site().title||"코코로그"}_${y}_${kind==="story"?"올해의이야기":"정산"}_${theme==="dark"?"어둡게":"밝게"}.png`,file=new File([blob],name,{type:"image/png"});
  // 폰: 공유 시트(사진에 저장) / 컴퓨터: 바로 내려받기
  if(navigator.canShare&&navigator.canShare({files:[file]})&&/Mobi|Android|iPhone|iPad/i.test(navigator.userAgent)){try{await navigator.share({files:[file]});return;}catch(e){if(e&&e.name==="AbortError")return;}}
  const a=document.createElement("a");a.href=URL.createObjectURL(blob);a.download=name;document.body.appendChild(a);a.click();setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove();},4000);
}catch(e){toast("이미지를 못 만들었어요 · 그림 저장소 설정을 확인해 주세요",3500);}}
