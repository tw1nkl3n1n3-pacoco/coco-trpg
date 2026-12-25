// 기본 테마 첫 화면 (시안 2 · 표지형): 가장 최근 세션을 크게, 나머지는 표지 바둑판
function isD2(){return !isNF()&&!isHX();}
function d2Players(sc){if(!sc)return "";const gk=gmKey(sc);
  const ps=(sc.sp||[]).filter(p=>p.k!==gk&&!isAnon(p)&&!/&/.test(p.name||"")).slice(0,5);
  return ps.length?`<span class="d2pp">${ps.map(p=>`<span style="--c:${fixC(p.c)}"><i></i>${esc(p.ch||pcSplit(p.name).name)}</span>`).join("")}</span>`:"";}
function d2Cover(x,cls){const c=coverOf(x);return c?`<span class="${cls} cv"${x&&x.id?` data-vtc="${esc(x.id)}"`:""}><img src="${esc(c.u)}" alt="" loading="lazy" decoding="async" style="object-position:50% ${+c.y>=0?+c.y:50}%"></span>`:`<span class="${cls} d2ph" style="${typeof nfGrad==="function"?nfGrad(x&&x.name||""):""}"><b>${esc((x&&x.name||"").replace(/\u2060/g,""))}</b></span>`;}
const D2LOCK='<svg class="d2ic" viewBox="0 0 24 24" aria-label="비밀번호가 필요해요"><rect x="5" y="11" width="14" height="9" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/></svg>';
function d2Meta(g){const sc=g.sc,sys=sc&&effSys(sc)?sysLabel(effSys(sc)):"",n=g.days.length||sc?.nDays||0,last=g.last||sc?.lastDay||"";
  return [sys,n?`${n}회차`:"",last?fmtDay(last):""].filter(Boolean).join(" · ");}
function d2Card(g){const sc=g.sc,href=sc?`#c-${esc(sc.id)}`:"#",lock=sc&&!isOpen(sc.id);
  return `<a class="d2card" href="${href}"${sc?"":` data-scen="${esc(g.scen)}"`}>${d2Cover(sc||{name:g.scen},"d2cv")}<b>${esc(g.scen.replace(/\u2060/g,""))}${lock?D2LOCK:""}${sc?.done?`<em class="d2done">완주</em>`:""}</b><small>${esc(d2Meta(g))}</small>${d2Players(sc)}</a>`;}
function d2CampCard(c){const es=campEps(c),last=campLast(c),cv=coverOf(c)?c:(es.find(e=>coverOf(e))||c);
  return `<a class="d2card" href="#g-${esc(c.id)}">${d2Cover({...cv,name:c.name,id:c.id},"d2cv")}<b>${esc(c.name)}${c.done&&!isCamp(c)?`<em class="d2done">완주</em>`:""}</b><small>${esc([isCamp(c)?"캠프":"캠페인",campCount(c),last?fmtDay(last):""].filter(Boolean).join(" · "))}</small></a>`;}
function d2Lead(g){const sc=g.sc;if(!sc)return "";const open=isOpen(sc.id);
  const ss=S.sessions.filter(s=>s.scid===sc.id||info(s).scen===sc.name).map(s=>({...s,...info(s)})).sort((a,b)=>(b.day||"").localeCompare(a.day||"")||(b.part||1)-(a.part||1));
  return `<section class="d2lead"><a class="d2leadcv" href="#c-${esc(sc.id)}" data-vtc="${esc(sc.id)}">${d2Cover(sc,"d2cv big")}</a><div class="d2leadt"><h2><a href="#c-${esc(sc.id)}">${esc(sc.name.replace(/\u2060/g,""))}</a></h2>
    <div class="d2lmeta">${esc(d2Meta(g))}</div>${d2Players(sc)}${sc.summary?`<p class="d2sum">${esc(sc.summary)}</p>`:""}
    <div class="d2acts">${open&&ss[0]?`<a class="btnlike pri" href="#s-${esc(ss[0].id)}">로그 보기</a>`:""}<a class="btnlike" href="#c-${esc(sc.id)}">세션 페이지</a></div></div></section>`;}
function d2HomeHTML(o){
  // o: {gs, cs, live, terms, can, notices, search, emptyMsg, adminBtn}
  const q=o.terms.length>0||!!S.homePerson;
  const items=[...o.gs.map(g=>({k:g.last||g.sc?.lastDay||"",g})),...o.cs.filter(c=>c.done||isCamp(c)).map(c=>({k:campKey(c),c}))].sort((a,b)=>b.k.localeCompare(a.k));
  const leadI=!q?items.findIndex(x=>x.g&&x.g.sc):-1,lead=leadI>=0?items.splice(leadI,1)[0]:null;
  const years=[];items.forEach(x=>{const y=(x.k||"").slice(0,4)||"날짜 없음";let b=years.find(z=>z.y===y);if(!b)years.push(b={y,xs:[]});b.xs.push(x);});
  const grid=xs=>`<div class="d2grid">${xs.map(x=>x.g?d2Card(x.g):d2CampCard(x.c)).join("")}</div>`;
  return `<div class="home hmain d2home">
    <div class="d2top"><h1>${iconHTML(site().icon)}${esc(site().title)}</h1><span class="d2sp"></span>${o.search}${o.can?`<a class="btnlike pri upbtn" href="#up">＋ 세션 올리기</a>`:""}</div>
    ${site().sub?`<div class="d2sub">${esc(site().sub).replace(/\n/g,"<br>")}</div>`:""}
    ${o.notices}
    <div id="sesslist" class="d2list">
    ${lead?d2Lead(lead.g):""}
    ${o.live.length?`<section class="d2sec"><h3>진행 중인 캠페인</h3><div class="d2grid">${o.live.map(d2CampCard).join("")}</div></section>`:""}
    ${years.map(b=>`<section class="d2sec"><h3>${q?"검색 결과":esc(b.y)}</h3>${grid(b.xs)}</section>`).join("")||(lead||o.live.length?"":o.emptyMsg)}
    </div>
    ${S.loaded&&S.scens.length?(t=>`<div class="d2stats"><span><b>${t.scen}</b>시나리오</span><span><b>${t.ses}</b>세션</span>${t.cpn?`<span><b>${t.cpn}</b>캠페인</span>`:""}<span><b>${t.ppl}</b>함께한 사람</span></div>`)(homeStats(o.all)):""}
    ${S.loaded&&typeof yrLinksHTML==="function"?yrLinksHTML():""}
    ${fixTagsHTML()}
    <div class="homefoot"><span class="hright">${o.adminBtn}<span class="authbox"></span></span></div>
  </div>`;}
