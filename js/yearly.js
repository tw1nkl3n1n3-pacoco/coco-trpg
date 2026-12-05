// 연말 정산: #y-2026 · 한 해 동안 플레이한 날·세션·룰·함께한 사람·내 캐릭터를 한 장에
// 페어·고정탁 세션이면 플레이어로 그 멤버를 찾아요 → AU마다 이름이 달라도 같은 캐릭터 (코드네임 = 프로필 이름)
function fxCast(f){let d={};try{d=jgDoc(f)||{};}catch(e){}
  if(d.prof&&!d.mems){let sides=[];try{sides=jgSides(f);}catch(e){}return sides.map(s=>({own:s.own||"",key:s.key,code:(()=>{const q=(d.prof||{})[s.key]||{};return pfUseNm(q)?q.nm:(q.rn||"");})(),rn:(()=>{const q=(d.prof||{})[s.key]||{};return pfUseNm(q)?(q.rn||""):"";})()}));}
  return Object.entries(d.mems||{}).map(([k,q])=>({own:k,key:k,code:pfUseNm(q)?q.nm:((q&&q.rn)||""),rn:pfUseNm(q)?((q&&q.rn)||""):""}));}
function charIdent(sc,p){const f=fixOfScen(sc);if(f){const pl=String(pcSplit(p.name||"").name).trim().toLowerCase();const m=fxCast(f).find(x=>x.own&&String(x.own).trim().toLowerCase()===pl);
    if(m)return {key:"fx:"+f+":"+m.key,code:m.code,rn:m.rn,fix:f};}
  return {key:"ch:"+String(p.ch).replace(/\s+/g,""),code:"",rn:"",fix:""};}
function yrData(y){
  const ns=new Set((site().nicks||[]).map(x=>String(x).trim().toLowerCase()));
  // 플레이한 날 하나하나: 시나리오에 적힌 날짜(누구나 보여요) + 세션 기록(볼 수 있으면 대사 수까지)
  // 대사 수: 시나리오에 적어 둔 날짜별 줄 수(dn, 누구나) → 세션을 볼 수 있으면 그걸로
  const L={};S.scens.forEach(sc=>Object.entries(sc.dn||{}).forEach(([d,n])=>{L[sc.id+"|"+d]=+n||0;}));
  try{const G={};groups().forEach(g=>{if(!g.sc)return;g.days.forEach(d=>{if(!d.day)return;const k=g.sc.id+"|"+d.day;G[k]=(G[k]||0)+d.parts.reduce((a,p)=>a+(p.n||0),0);});});Object.entries(G).forEach(([k,n])=>{if(n)L[k]=n;});}catch(e){}
  const D=[];S.scens.forEach(sc=>{if(!sc.id||sc.id.startsWith("_"))return;const ds=new Set([...(sc.pdays||[]),...(sc.plays||[]),...Object.keys(L).filter(k=>k.startsWith(sc.id+"|")).map(k=>k.split("|")[1])]);
    ds.forEach(d=>{if(String(d).slice(0,4)!==String(y))return;D.push({day:d,sc,n:L[sc.id+"|"+d]||0});});});
  D.sort((a,b)=>a.day.localeCompare(b.day));
  const scs=[...new Map(D.map(x=>[x.sc.id,x.sc])).values()];
  const month=Array(12).fill(0);D.forEach(x=>month[+x.day.slice(5,7)-1]++);
  const sys={};D.forEach(x=>{const s=effSys(x.sc)?sysLabel(effSys(x.sc)):"기타";const o=sys[s]=sys[s]||{n:s,d:0,s:new Set()};o.d++;o.s.add(x.sc.id);});
  const ppl={},mine={},camps=new Set(),fixes={};
  D.forEach(x=>{const sc=x.sc,cm=campOf(sc);if(cm)camps.add(cm.id);const fx=fixOfScen(sc);if(fx)fixes[fx]=(fixes[fx]||0)+1;
    (sc.sp||[]).forEach(p=>{if(p.chr&&!p.ch||/&/.test(p.name||"")||isAnon(p))return;const n=pcSplit(p.name||"").name;if(!n)return;
      if(ns.has(n.toLowerCase())){// 페어·고정탁이면 캐릭터 이름을 안 적은 세션도 그 멤버 캐릭터로 세요 (GM이어도 캐릭터 이름이 적혀 있으면 셈)
        if(p.ch||(fixOfScen(sc)&&p.k!==gmKey(sc))){const id=charIdent(sc,p),k=id.key;if(!p.ch&&!id.fix)return;const q=mine[k]=mine[k]||{code:id.code,rn:id.rn,names:new Set(),img:"",sc:new Set(),d:0,c:fixC(p.c)};if(p.ch)q.names.add(p.ch);if(safeU(p.img)&&(x.day||"")>=(q.ld||"")){q.img=p.img;q.ld=x.day||"";}/* 마지막 세션의 인장 (날짜 순으로 돌아서 나중 것이 덮어써요) */q.c=fixC(p.c);q.sc.add(id.fix?id.fix:campOf(sc)&&!isCamp(campOf(sc))?campOf(sc).name:sc.name);/* 캠프는 이름 대신 시나리오 */q.d++;}
        return;}
      if(/^(GM|KP|DM)$/i.test(n))return;const cn=pplCanon(n);const q=ppl[cn]=ppl[cn]||{n:cn,c:fixC(p.c),d:0,s:new Set(),dd:new Set()};if(q.dd.has(x))return;q.dd.add(x);q.d++;q.s.add(sc.id);});});
  // 온라인/오프라인: 그날 로그가 코코포리아·롤20이면 온라인, 녹음·대사면 오프라인, 로그 없는 날은 시나리오의 '온라인 탁' 표시로
  const onl=x=>{const ss=S.sessions.filter(v=>v.scid===x.sc.id&&v.day===x.day);if(ss.length)return ss.some(v=>/^(ccfolia|roll20)$/.test(v.src||""));return !!x.sc.online||(typeof isOnline==="function"&&isOnline(x.sc));};
  const on=D.filter(onl).length,off=D.length-on;
  const lines=D.reduce((a,x)=>a+x.n,0);
  // 내 대사 글자수(공백 빼고): 시나리오에 날짜별로 적어 둔 dc (주인 대사만)
  const chars=D.reduce((a,x)=>a+(+((x.sc.dc||{})[x.day])||0),0);
  // 가장 많이 말한 날: 그날 내 대사 글자수(dc) 기준
  D.forEach(x=>{x.me=+((x.sc.dc||{})[x.day])||0;});
  // 같은 캐릭터가 고정탁에도, 단편 세션에도 나오면 한 명으로 합쳐요 (이름이 같으면) · 어디서 했는지는 "각밑쭉랭 · 석양의 죽음"처럼
  {const nk=v=>String(v||"").replace(/\s+/g,"").toLowerCase();Object.entries(mine).filter(([k])=>k.startsWith("fx:")).forEach(([k,q])=>{const ids=new Set([q.code,q.rn,...q.names].map(nk).filter(Boolean));
    Object.entries(mine).forEach(([k2,o])=>{if(!k2.startsWith("ch:")||!mine[k2]||!ids.has(nk(k2.slice(3))))return;o.names.forEach(n=>q.names.add(n));o.sc.forEach(n=>q.sc.add(n));q.d+=o.d;if(o.img&&(o.ld||"")>=(q.ld||"")){q.img=o.img;q.ld=o.ld;q.c=o.c;}delete mine[k2];});});}
  const longest=D.filter(x=>x.me).sort((a,b)=>b.me-a.me)[0];
  return {y,D,scs,month,sys:Object.values(sys),ppl:Object.values(ppl),
    mine:Object.values(mine).sort((a,b)=>b.d-a.d||b.sc.size-a.sc.size),camps:camps.size,fixes:Object.entries(fixes).sort((a,b)=>{const la=D.filter(x=>fixOfScen(x.sc)===a[0]).map(x=>x.day).sort().slice(-1)[0]||"",lb=D.filter(x=>fixOfScen(x.sc)===b[0]).map(x=>x.day).sort().slice(-1)[0]||"";return lb.localeCompare(la)||b[1]-a[1];}),lines,chars,on,off,longest,first:D[0],last:D.at(-1)};}
function yrYears(){return [...new Set(S.scens.flatMap(sc=>[...(sc.pdays||[]),...(sc.plays||[])].map(d=>String(d).slice(0,4))).filter(x=>/^\d{4}$/.test(x)))].sort().reverse();}
// 받침 따라 '로/으로' (받침 없거나 ㄹ이면 로) · 한글이 아닌 끝글자는 숫자·영어 읽는 소리로 대강
function roJosa(w){const t=String(w||"").replace(/[\s)\]」』>!?.…~]+$/,"");const c=t.slice(-1);if(!c)return "로";const k=c.charCodeAt(0);
  if(k>=0xAC00&&k<=0xD7A3){const j=(k-0xAC00)%28;return j===0||j===8?"로":"으로";}
  if(/[0-9]/.test(c))return "136".includes(c)?"으로":"로";if(/[a-z]/i.test(c))return /[mnbkp]/i.test(c)?"으로":"로";return "로";}
function yearHTML(y){const Y=yrYears();y=String(y||Y[0]||new Date().getFullYear());const R=yrData(y);
  const md=d=>`${+d.slice(5,7)}월 ${+d.slice(8,10)}일`;
  // 룰·함께한 사람: 플레이한 날(세션) / 시나리오 수로 바꿔 보기
  const by=S.yrBy==="s"?"s":"d",cnt=o=>by==="s"?o.s.size:o.d,srt=L=>L.slice().sort((a,b)=>cnt(b)-cnt(a));
  const sysL=srt(R.sys),pplL=srt(R.ppl),pN=Math.max(5,sysL.length);// 함께한 사람은 옆 칸(룰) 줄 수만큼, 최소 5명
  const mx=Math.max(1,...R.month),sx=Math.max(1,...sysL.map(cnt)),px=Math.max(1,...pplL.map(cnt));
  const tg=`<span class="yr-tg"><button type="button" data-yrby="d" class="${by==="d"?"on":""}">세션</button><button type="button" data-yrby="s" class="${by==="s"?"on":""}">시나리오</button></span>`;
  const cov=sc=>{const c=coverOf(sc);return c&&c.u?`<img src="${esc(c.u)}" alt="" loading="lazy">`:`<i>${esc([...(sc.name||"?")][0])}</i>`;};
  return `<div class="yr">

    <div class="yr-h"><div class="k">YEAR IN PLAY</div><h1>${y}<small>세션 정산</small></h1>
      ${R.D.length?`<p>${md(R.first.day)} <b>${esc(R.first.sc.name)}</b>${roJosa(R.first.sc.name)} 시작해서 ${md(R.last.day)} <b>${esc(R.last.sc.name)}</b>까지</p>`:`<p>이 해에는 기록된 세션이 없어요.</p>`}</div>
    ${R.D.length?`
    <div class="yr-big">
      <div><b>${R.D.length}</b><span>플레이한 날</span><span class="yr-onoff">오프라인 ${R.off} · 온라인 ${R.on}</span></div>
      <div><b>${R.scs.length}</b><span>시나리오</span></div>
      <div><b>${R.camps}</b><span>캠페인·캠프</span></div>
      <div><b>${R.ppl.length}</b><span>함께한 사람</span></div>
      ${R.chars?`<div><b>${R.chars.toLocaleString()}</b><span>내 대사 글자</span></div>`:""}</div>
    <section class="yr-sec"><h2>달마다</h2><div class="yr-mon">${R.month.map((v,i)=>`<div class="m${v?"":" z"}"><div class="bar">${v?`<em>${v}</em>`:""}<i style="height:${Math.round(v/mx*96)}px"></i></div><span>${i+1}월</span></div>`).join("")}</div></section>
    <div class="yr-2">
      <section class="yr-sec"><h2>룰${tg}</h2>${sysL.map(o=>`<div class="yr-row"><span class="l">${esc(o.n)}</span><span class="b"><i style="width:${Math.round(cnt(o)/sx*100)}%"></i></span><b>${cnt(o)}</b></div>`).join("")}</section>
      <section class="yr-sec"><h2>함께한 사람${tg}</h2>${pplL.slice(0,pN).map(p=>`<div class="yr-row"><span class="l"><i class="dot" style="--c:${cssC(p.c)}"></i>${esc(p.n)}</span><span class="b"><i style="width:${Math.round(cnt(p)/px*100)}%;--c:${cssC(p.c)}"></i></span><b>${cnt(p)}</b></div>`).join("")}${pplL.length>pN?`<div class="more">외 ${pplL.length-pN}명</div>`:""}</section></div>
    ${R.mine.length?`<section class="yr-sec"><h2>내 캐릭터 <small>${R.mine.length}명</small></h2><div class="yr-chars">${R.mine.map(m=>{// 페어·고정탁 캐릭터: 크게 코드네임(프로필 이름) · 작게 프로필 본명 / 그 밖: 세션에 쓴 이름
      const nm=[...m.names];const big=m.code||m.rn||nm[0]||"?",small=m.code?(m.rn||""):"";
      return `<div class="ch" style="--c:${cssC(m.c)}"><span class="av">${safeU(m.img)?`<img src="${esc(safeU(m.img))}" alt="">`:`<i>${esc([...big][0]||"?")}</i>`}${m.d>1?`<u class="n" title="세션 수">${m.d}</u>`:""}</span><b>${esc(big)}</b>${small?`<em>${esc(small)}</em>`:""}<small>${esc([...m.sc].join(" · "))}</small></div>`;}).join("")}</div></section>`:""}
    ${R.fixes.length?`<section class="yr-sec"><h2>페어 · 고정탁</h2><div class="yr-fx">${R.fixes.map(([f,v])=>`<a href="${fixHref(f)}"><b>${esc(f)}</b><span>${v}번 플레이</span></a>`).join("")}</div></section>`:""}
    ${R.longest?`<section class="yr-sec yr-hl"><div><div class="k">가장 많이 말한 날</div><b>${(()=>{const c=campOf(R.longest.sc);return esc(c&&!isCamp(c)?c.name+" · "+R.longest.sc.name:R.longest.sc.name);})()}</b><span>${md(R.longest.day)} · 내 대사 ${R.longest.me.toLocaleString()}자</span></div></section>`:""}
    <section class="yr-sec"><h2>올해의 이야기 <small>${R.scs.length}</small></h2>${yrBentoHTML(R)}</section>`:""}
    <div class="yr-foot"><a class="back" href="#">← ${esc(site().title)}</a><span class="yr-fbtn"><button type="button" class="yr-share" data-yrimg>🖼 이미지로 저장</button><button type="button" class="yr-share" data-yrshare="${y}">🔗 링크 복사</button></span></div>
    <div class="yr-imgm" hidden data-yrimgm="${y}"><b>이미지로 저장</b><div class="g"><span>정산 요약</span><button type="button" data-yri="sum:light">밝게</button><button type="button" data-yri="sum:dark">어둡게</button><span>올해의 이야기</span><button type="button" data-yri="story:light">밝게</button><button type="button" data-yri="story:dark">어둡게</button></div></div>
  </div>`;}

// 홈에 붙이는 정산 바로가기 (해마다)
function yrLinksHTML(cls){const Y=yrYears().slice().reverse();return Y.length?`<div class="${cls||"yrlinks"}"><span>세션 정산</span>${Y.map(v=>`<a href="#y-${v}">${v}</a>`).join("")}</div>`:"";}

// 짭플릭스 홈: 연말 정산 줄 · 해마다 카드 하나 (그해 가장 많이 플레이한 이야기 그림)
const YR_GRAD=[["#ff5f6d","#ffc371"],["#7f00ff","#e100ff"],["#00c6ff","#0072ff"],["#f7971e","#ffd200"],["#11998e","#38ef7d"],["#fc466b","#3f5efb"]];
function yrCards(){return yrYears().map(y=>{const g=YR_GRAD[(+y)%YR_GRAD.length];
  return `<a class="nfcd nfyrcd" href="#y-${y}" style="--g1:${g[0]};--g2:${g[1]}" aria-label="${y} 연말 정산"><b>${y}</b></a>`;});}


// 올해의 이야기: 1~12월 바둑판 · 달마다 세션 막대 (카드 그림을 꽉 채우고 검은 반투명 + 흰 글씨)
function yrBentoHTML(R){const by={};R.D.forEach(x=>{const m=+x.day.slice(5,7);const M=by[m]=by[m]||{};const e=M[x.sc.id]=M[x.sc.id]||{sc:x.sc,days:[]};e.days.push(+x.day.slice(8,10));});
  const bg=sc=>{const c=coverOf(sc);return c&&c.u?`<img src="${esc(c.u)}" alt="" loading="lazy" style="object-position:50% ${c.y!=null?+c.y||0:30}%">`:"";};
  return `<div class="yr-bento">${Array.from({length:12},(_,i)=>i+1).map(m=>{const es=Object.values(by[m]||{}).sort((a,b)=>Math.min(...a.days)-Math.min(...b.days)),n=es.reduce((a,e)=>a+e.days.length,0);
    return `<div class="yr-bm${n?"":" z"}"><div class="yr-bh"><b>${m}<small>월</small></b>${n?`<span>${n}번</span>`:""}</div>${n?`<div class="yr-bars">${es.map(e=>{const cm=campOf(e.sc);
      return `<a class="yr-barb" href="#c-${esc(e.sc.id)}" style="--c:${cssC(typeof hxCol==="function"?hxCol(e.sc):"#555")}">${bg(e.sc)}<span class="tx">${cm?`<em>${esc(cm.name)}</em>`:""}<b>${esc(e.sc.name)}</b></span><span class="dd">${e.days.sort((a,b)=>a-b).map(d=>m+"."+d).join(" · ")}</span></a>`;}).join("")}</div>`:`<div class="yr-be">—</div>`}</div>`;}).join("")}</div>`;}
function bindYear(){document.querySelectorAll("[data-yrby]").forEach(b=>b.onclick=()=>{S.yrBy=b.dataset.yrby;const y=window.scrollY;render();window.scrollTo(0,y);});
  {const m=document.querySelector("[data-yrimgm]"),b=document.querySelector("[data-yrimg]");if(m&&b){b.onclick=()=>{m.hidden=!m.hidden;if(!m.hidden)m.scrollIntoView({block:"nearest",behavior:"smooth"});};
    m.querySelectorAll("[data-yri]").forEach(x=>x.onclick=async()=>{const [k,t]=x.dataset.yri.split(":");x.disabled=true;await yriSave(m.dataset.yrimgm,k,t);x.disabled=false;});}}
  document.querySelectorAll("[data-yrshare]").forEach(b=>b.onclick=async()=>{const u=shareUrl("y-"+b.dataset.yrshare);try{await navigator.clipboard.writeText(u);toast("링크를 복사했어요 · 미리보기 그림은 다음 배포 때 생겨요");}catch(e){toast(u,6000);}});}
