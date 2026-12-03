// 연말 정산: #y-2026 · 한 해 동안 플레이한 날·세션·룰·함께한 사람·내 캐릭터를 한 장에
// 페어·고정탁 세션이면 플레이어로 그 멤버를 찾아요 → AU마다 이름이 달라도 같은 캐릭터 (코드네임 = 프로필 이름)
function fxCast(f){let d={};try{d=jgDoc(f)||{};}catch(e){}
  if(d.prof&&!d.mems){let sides=[];try{sides=jgSides(f);}catch(e){}return sides.map(s=>({own:s.own||"",key:s.key,code:((d.prof||{})[s.key]||{}).nm||"",rn:((d.prof||{})[s.key]||{}).rn||""}));}
  return Object.entries(d.mems||{}).map(([k,q])=>({own:k,key:k,code:(q&&q.nm)||"",rn:(q&&q.rn)||""}));}
function charIdent(sc,p){const f=fixOfScen(sc);if(f){const pl=String(pcSplit(p.name||"").name).trim().toLowerCase();const m=fxCast(f).find(x=>x.own&&String(x.own).trim().toLowerCase()===pl);
    if(m)return {key:"fx:"+f+":"+m.key,code:m.code,rn:m.rn,fix:f};}
  return {key:"ch:"+String(p.ch).replace(/\s+/g,""),code:"",rn:"",fix:""};}
function yrData(y){
  const ns=new Set((site().nicks||[]).map(x=>String(x).trim().toLowerCase()));
  const D=[];// 플레이한 날 하나하나
  groups().forEach(g=>{if(!g.sc)return;g.days.forEach(d=>{if(!d.day||d.day.slice(0,4)!==String(y))return;
    D.push({day:d.day,sc:g.sc,n:d.parts.reduce((a,p)=>a+(p.n||0),0),nolog:!!d.nolog});});});
  D.sort((a,b)=>a.day.localeCompare(b.day));
  const scs=[...new Map(D.map(x=>[x.sc.id,x.sc])).values()];
  const month=Array(12).fill(0);D.forEach(x=>month[+x.day.slice(5,7)-1]++);
  const sys={};D.forEach(x=>{const s=effSys(x.sc)?sysLabel(effSys(x.sc)):"기타";sys[s]=(sys[s]||0)+1;});
  const ppl={},mine={},camps=new Set(),fixes={};
  D.forEach(x=>{const sc=x.sc,cm=campOf(sc);if(cm)camps.add(cm.id);const fx=fixOfScen(sc);if(fx)fixes[fx]=(fixes[fx]||0)+1;
    (sc.sp||[]).forEach(p=>{if(p.chr&&!p.ch||/&/.test(p.name||"")||isAnon(p))return;const n=pcSplit(p.name||"").name;if(!n)return;
      if(ns.has(n.toLowerCase())){if(p.ch&&p.k!==gmKey(sc)){const id=charIdent(sc,p),k=id.key;const q=mine[k]=mine[k]||{code:id.code,rn:id.rn,names:new Set(),img:"",sc:new Set(),d:0,c:fixC(p.c)};q.names.add(p.ch);if(safeU(p.img))q.img=p.img;q.c=fixC(p.c);q.sc.add(id.fix?id.fix:campOf(sc)?campOf(sc).name:sc.name);q.d++;}
        return;}
      if(/^(GM|KP|DM)$/i.test(n))return;const q=ppl[n]=ppl[n]||{n,c:fixC(p.c),d:0};q.d++;});});
  const lines=D.reduce((a,x)=>a+x.n,0);
  const longest=D.filter(x=>x.n).sort((a,b)=>b.n-a.n)[0];
  return {y,D,scs,month,sys:Object.entries(sys).sort((a,b)=>b[1]-a[1]),ppl:Object.values(ppl).sort((a,b)=>b.d-a.d),
    mine:Object.values(mine).sort((a,b)=>b.d-a.d),camps:camps.size,fixes:Object.entries(fixes).sort((a,b)=>b[1]-a[1]),lines,longest,first:D[0],last:D.at(-1)};}
function yrYears(){return [...new Set(groups().flatMap(g=>g.days.map(d=>(d.day||"").slice(0,4))).filter(Boolean))].sort().reverse();}
function yearHTML(y){const Y=yrYears();y=String(y||Y[0]||new Date().getFullYear());const R=yrData(y);
  const md=d=>`${+d.slice(5,7)}월 ${+d.slice(8,10)}일`;
  const mx=Math.max(1,...R.month),sx=Math.max(1,...R.sys.map(x=>x[1])),px=Math.max(1,...R.ppl.map(x=>x.d));
  const cov=sc=>{const c=coverOf(sc);return c&&c.u?`<img src="${esc(c.u)}" alt="" loading="lazy">`:`<i>${esc([...(sc.name||"?")][0])}</i>`;};
  return `<div class="yr">
    <div class="yr-top"><a class="back" href="#">← ${esc(site().title)}</a><div class="yrs">${Y.map(v=>`<a href="#y-${v}" class="${v===y?"on":""}">${v}</a>`).join("")}</div></div>
    <div class="yr-h"><div class="k">YEAR IN PLAY</div><h1>${y}<small>세션 정산</small></h1>
      ${R.D.length?`<p>${md(R.first.day)} <b>${esc(R.first.sc.name)}</b>로 시작해서 ${md(R.last.day)} <b>${esc(R.last.sc.name)}</b>까지</p>`:`<p>이 해에는 기록된 세션이 없어요.</p>`}</div>
    ${R.D.length?`
    <div class="yr-big">
      <div><b>${R.D.length}</b><span>플레이한 날</span></div>
      <div><b>${R.scs.length}</b><span>시나리오</span></div>
      <div><b>${R.camps}</b><span>캠페인·캠프</span></div>
      <div><b>${R.ppl.length}</b><span>함께한 사람</span></div>
      <div><b>${R.lines.toLocaleString()}</b><span>대사 줄</span></div></div>
    <section class="yr-sec"><h2>달마다</h2><div class="yr-mon">${R.month.map((v,i)=>`<div class="m${v?"":" z"}"><div class="bar">${v?`<em>${v}</em>`:""}<i style="height:${Math.round(v/mx*96)}px"></i></div><span>${i+1}월</span></div>`).join("")}</div></section>
    <div class="yr-2">
      <section class="yr-sec"><h2>룰</h2>${R.sys.map(([s,v])=>`<div class="yr-row"><span class="l">${esc(s)}</span><span class="b"><i style="width:${Math.round(v/sx*100)}%"></i></span><b>${v}</b></div>`).join("")}</section>
      <section class="yr-sec"><h2>함께한 사람 <small>플레이한 날</small></h2>${R.ppl.slice(0,8).map(p=>`<div class="yr-row"><span class="l"><i class="dot" style="--c:${cssC(p.c)}"></i>${esc(p.n)}</span><span class="b"><i style="width:${Math.round(p.d/px*100)}%;--c:${cssC(p.c)}"></i></span><b>${p.d}</b></div>`).join("")}${R.ppl.length>8?`<div class="more">외 ${R.ppl.length-8}명</div>`:""}</section></div>
    ${R.mine.length?`<section class="yr-sec"><h2>내 캐릭터 <small>${R.mine.length}명</small></h2><div class="yr-chars">${R.mine.map(m=>{// 페어·고정탁 캐릭터: 크게 코드네임(프로필 이름) · 작게 프로필 본명 / 그 밖: 세션에 쓴 이름
      const nm=[...m.names];const big=m.code||m.rn||nm[0],small=m.code?(m.rn||""):"";
      return `<div class="ch" style="--c:${cssC(m.c)}">${safeU(m.img)?`<img src="${esc(safeU(m.img))}" alt="">`:`<i>${esc([...big][0]||"?")}</i>`}<b>${esc(big)}</b>${small?`<em>${esc(small)}</em>`:""}<small>${esc([...m.sc].join(" · "))}</small></div>`;}).join("")}</div></section>`:""}
    ${R.fixes.length?`<section class="yr-sec"><h2>페어 · 고정탁</h2><div class="yr-fx">${R.fixes.map(([f,v])=>`<a href="${fixHref(f)}"><b>${esc(f)}</b><span>${v}번 플레이</span></a>`).join("")}</div></section>`:""}
    ${R.longest?`<section class="yr-sec yr-hl"><div><div class="k">가장 길었던 날</div><b>${esc(R.longest.sc.name)}</b><span>${md(R.longest.day)} · 대사 ${R.longest.n.toLocaleString()}줄</span></div></section>`:""}
    <section class="yr-sec"><h2>올해의 이야기 <small>${R.scs.length}</small></h2><div class="yr-wall">${R.scs.map(sc=>`<a href="#c-${esc(sc.id)}" title="${esc(sc.name)}">${cov(sc)}<span>${campOf(sc)?esc(campOf(sc).name)+" · ":""}${esc(sc.name)}</span></a>`).join("")}</div></section>`:""}
  </div>`;}

// 홈에 붙이는 정산 바로가기 (해마다)
function yrLinksHTML(cls){const Y=yrYears().slice().reverse();return Y.length?`<div class="${cls||"yrlinks"}"><span>세션 정산</span>${Y.map(v=>`<a href="#y-${v}">${v}</a>`).join("")}</div>`:"";}

// 짭플릭스 홈: 연말 정산 줄 · 해마다 카드 하나 (그해 가장 많이 플레이한 이야기 그림)
const YR_GRAD=[["#ff5f6d","#ffc371"],["#7f00ff","#e100ff"],["#00c6ff","#0072ff"],["#f7971e","#ffd200"],["#11998e","#38ef7d"],["#fc466b","#3f5efb"]];
function yrCards(){return yrYears().map(y=>{const g=YR_GRAD[(+y)%YR_GRAD.length];
  return `<a class="nfcd nfyrcd" href="#y-${y}" style="--g1:${g[0]};--g2:${g[1]}" aria-label="${y} 연말 정산"><b>${y}</b></a>`;});}

