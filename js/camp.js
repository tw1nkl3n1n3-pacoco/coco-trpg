// 코코 로그방 · 캠페인·캠프
// (js/ 파일들은 한 덩어리처럼 이어서 읽어요 · 순서는 index.html)
// ---------- 캠페인: 세션 여러 개를 순서대로 엮는 묶음 ----------
// camps/{gid}: {name, system(캠페인 룰), intro, done, doneAt, eps:[세션 id… 오래된 편부터]}
// 세션(scenarios/{id})에는 camp:gid, gaiden(외전) 표시. 캠페인 비밀번호(secrets/{gid}) 하나로 모든 편이 열려요
S.camps=[];S.campMore={};
const campById=id=>S.camps.find(c=>c.id===id)||null;
const campOf=sc=>sc&&sc.camp?campById(sc.camp):null;
// 캠프(kind:"camp"): 여러 탁이 같은 때 돈 모임 · 편 번호·자동 완주·이어받기 없이 탁만 묶어요
const isCamp=c=>!!c&&c.kind==="camp";
const campWord=c=>isCamp(c)?"캠프":"캠페인";
function campEps(c){const pos=new Map((c.eps||[]).map((id,i)=>[id,i]));
  // 캠프는 넣은 순서가 아니라 플레이한 날짜 순서
  if(c.kind==="camp")return S.scens.filter(s=>s.camp===c.id).sort((a,b)=>(a.lastDay||"").localeCompare(b.lastDay||"")||(pos.has(a.id)?pos.get(a.id):1e9)-(pos.has(b.id)?pos.get(b.id):1e9));
  // 캠페인도 플레이한 날짜 순서 (첫 플레이 날 · 같은 날이면 넣은 순서) — 넣은 순서가 뒤죽박죽이어도 편 번호가 안 꼬이게
  const d0=x=>(x.pdays&&x.pdays[0])||x.lastDay||"9999";
  return S.scens.filter(s=>s.camp===c.id).sort((a,b)=>d0(a).localeCompare(d0(b))||(pos.has(a.id)?pos.get(a.id):1e9)-(pos.has(b.id)?pos.get(b.id):1e9));}
function epLabel(c,sc){if(isCamp(c))return "";if(sc.gaiden)return "외전";let n=0;for(const e of campEps(c)){if(!e.gaiden)n++;if(e.id===sc.id)return n+"편";}return "";}
function campCount(c){if(isCamp(c))return `탁 ${campEps(c).length}개`;const es=campEps(c),g=es.filter(e=>e.gaiden).length;return `${es.length-g}편${g?` + 외전 ${g}`:""}`;}
function campLast(c){return campEps(c).map(e=>e.lastDay||"").sort().pop()||"";}
function effSys(sc){return (sc&&(sc.system||campOf(sc)?.system))||"";}
function campOpen(c){return S.canAdmin||_unlockIds.includes(c.id)||campEps(c).some(e=>!!SUB.sessData[e.id]);}
function epStatus(sc){const n=groups().find(g=>g.scen===sc.name)?.days.length||sc.nDays||0;return sc.done||campOf(sc)?.done?`<span class="st">완주</span>`:`<span class="st now">진행 중${n?` · ${n}회차`:""}</span>`;}
function epRowHTML(c,sc){const cm=isCamp(c),diff=sc.system&&(cm||sysLabel(sc.system)!==sysLabel(c.system||""));
  return `<div class="cep"><span class="en${sc.gaiden&&!cm?" gai":""}">${cm?esc((sc.lastDay||"").slice(5).replace("-","/")):esc(epLabel(c,sc))}</span><a href="#c-${esc(sc.id)}" class="et">${esc(sc.name)}</a>${diff?`<span class="sys" data-th="${themeOf(sc)}">${esc(sysLabel(sc.system))}</span>`:""}${epStatus(sc)}</div>`;}
// 고정탁: 같은 인선으로 쭉 이어가는 탁에 붙이는 이름 (시나리오·캠페인에 붙여요) · 누르면 첫 화면에서 그 고정탁만
function fixLineHTML(f,cls="fixline"){return `<div class="${cls}"><a href="${fixHref(f)}" title="고정탁 ${esc(f)}">${esc(f)}</a></div>`;}
function allFixes(){return [...new Set([...S.scens.map(x=>x.fix),...S.camps.map(x=>x.fix)].map(x=>(x||"").trim()).filter(Boolean))];}
function fixListHTML(){return `<datalist id="fixlist">${allFixes().map(x=>`<option value="${esc(x)}">`).join("")}</datalist>`;}
// 아카이브 카드 안의 고정탁 태그(카드 링크 안이라 따로 잡아요) → 고정탁 페이지
document.addEventListener("click",ev=>{const a=ev.target.closest("[data-fix]");if(!a)return;ev.preventDefault();ev.stopPropagation();location.hash="f-"+encodeURIComponent(a.dataset.fix);},true);
// 고정탁 페이지: 이 고정탁의 시나리오·캠페인 카드(첫 화면과 같은 카드)와 멤버·기간
// 고정탁 비밀번호: secrets/fx_이름 하나 · 고정탁 안의 모든 세션·캠페인 비밀번호를 이걸로 맞춰요 (주인 브라우저가 자동으로)
function fixKey(f){return "fx_"+encodeURIComponent(f);}
// 고정탁·페어 짧은 주소: 사이트 문서 fixIds = {이름: 코드} · #f-코드 (예전 #f-이름 주소도 그대로 열려요)
function fixCode(f){return (site().fixIds||{})[f]||"";}
function fixHref(f){return "#f-"+(fixCode(f)||encodeURIComponent(f));}
function fixByCode(c){const m=site().fixIds||{};return Object.keys(m).find(k=>m[k]===c)||"";}
function fixFromHash(raw){return fixByCode(raw)||(()=>{try{return decodeURIComponent(raw);}catch(e){return raw;}})();}
function fixOfScen(sc){return (sc&&(sc.fix||(campOf(sc)&&campOf(sc).fix)))||"";}
function fixPwIds(f){return [...new Set([...S.scens.filter(x=>(x.fix||"")===f).map(pwOf),...S.camps.filter(c=>(c.fix||"")===f).map(c=>c.id)].filter(Boolean))];}
function fixCount(f){return S.scens.filter(x=>(x.fix||"")===f&&!(x.camp&&campById(x.camp)&&campById(x.camp).fix===f)).length+S.camps.filter(c=>(c.fix||"")===f).length;}
function fixOpen(f){if(S.canAdmin)return true;const ids=fixPwIds(f);return ids.length>0&&ids.every(id=>campById(id)?campOpen(campById(id)):isOpen(id));}
// 페어·고정탁 정렬: 최근에 플레이한 순 (마지막 플레이 날짜)
function fixLastDay(f){return S.scens.filter(x=>fixOfScen(x)===f).map(x=>x.lastDay||(x.pdays||[]).slice(-1)[0]||"").sort().slice(-1)[0]||"";}
function fixTagsHTML(){const fs=allFixes().sort((a,b)=>fixLastDay(b).localeCompare(fixLastDay(a))||a.localeCompare(b,"ko"));return fs.length?`<div class="fxtags">${fs.map(f=>`<a href="${fixHref(f)}">${esc(f)}<small>${fixCount(f)}</small></a>`).join("")}</div>`:"";}
// 멤버가 2명이면 페어(1:1 자캐 관계)으로 불러요
// 이름이 그냥 GM·KP인 화자(모르는 분이 돌려준 탁의 GM)는 페어·고정탁 사람 수에 안 세요
const fixGMOnly=p=>/^(GM|KP|DM|수호자|키퍼)$/i.test(pcSplit(p.name||"").name);
function fixPeople(f){const ns=new Set();S.scens.filter(x=>fixOfScen(x)===f).forEach(sc=>(sc.sp||[]).forEach(p=>{if(p.chr&&!p.ch||isAnon(p)||/&/.test(p.name||"")||fixGMOnly(p))return;ns.add(pcSplit(p.name).name);}));return ns;}
function fixPeopleList(f){const m={};S.scens.filter(x=>fixOfScen(x)===f).forEach(sc=>(sc.sp||[]).forEach(p=>{if(p.chr&&!p.ch||isAnon(p)||/&/.test(p.name||"")||fixGMOnly(p))return;const n=pcSplit(p.name).name;const o=m[n]=m[n]||{n,c:p.c,ch:new Set()};if(p.ch)o.ch.add(p.ch);}));
  // 고정탁 수정에서 고른 멤버 색이 있으면 그걸로 (colors["m:이름"])
  let cs={};try{cs=(typeof jgDoc==="function"?jgDoc(f).colors:null)||{};}catch(e){}return Object.values(m).map(o=>cs["m:"+o.n]?{...o,c:cs["m:"+o.n]}:o);}
// 고정탁에서 고른 '나'를 안에 든 모든 세션에 (세션마다 그 사람의 화자로)
function fixSetMe(f,who){S.scens.filter(x=>fixOfScen(x)===f).forEach(sc=>{if(who==="ext"){setMe(sc.id,"ext");return;}const p=(sc.sp||[]).find(x=>pcSplit(x.name||"").name===who);if(p)setMe(sc.id,p.k);});}
// 페어: 둘 중 내 닉네임이 아닌 쪽 = 비밀번호를 받은 상대
function fixOther(f){const ns=(site().nicks||[]).map(rnorm);const o=fixPeopleList(f).filter(p=>!ns.includes(rnorm(p.n)));return o.length===1?o[0].n:"";}
function fixWord(f){return fixPeople(f).size===2?"페어":"고정탁";}
async function fixUnlock(f,pw,m){if(!pw)return;m.textContent="확인하는 중…";const ids=fixPwIds(f);
  try{if(!S.authUser&&S.auth)await S.auth.signInAnonymously();await unlockScen(ids[0],pw);await Promise.all(ids.slice(1).map(id=>unlockScen(id,pw).catch(()=>{})));
    try{await S.db.doc(`unlocks/${fixKey(f)}_${S.auth.currentUser.uid}`).set({scid:fixKey(f),uid:S.auth.currentUser.uid,pw,at:Date.now()});}catch(e){}const who=fixWord(f)==="페어"&&fixOther(f)||S.fxPick;if(who)fixSetMe(f,who);S.fxPick=null;
    m.textContent="열렸어요!";refreshCanWrite();render();}
  catch(err){m.textContent=err&&err.code==="permission-denied"?"비밀번호가 틀렸어요.":"열지 못했어요: "+(err.code||err.message);}}
// 고정탁·페어 비밀번호 칸 (주인만)
function fixAccHTML(f){if(!S.canAdmin)return "";const W=fixWord(f);
  return `<div class="sc-sec fxacc"><h4 data-en="ACCESS">${W} 비밀번호 <span class="tip" style="letter-spacing:0">· 주인만 보여요</span></h4>
      <div class="tip">이 비밀번호 하나로 ${W} 안의 모든 세션·캠페인이 열려요. ${W}에 묶인 세션은 자동으로 이 비밀번호를 따라가요. 새로 만들면 예전 비밀번호로 연 사람은 다시 잠겨요.</div>
      <div class="pwrow"><code class="pw">${esc(S.secrets?.[fixKey(f)]||"만드는 중…")}</code><button class="pri" id="fxcopy">링크+비밀번호 복사</button><button class="ghost" id="fxnewpw">새로 만들기</button></div></div>`;}
function bindFixAcc(f){const W=fixWord(f);
  const fc=$("#fxcopy");if(fc)fc.onclick=()=>copyText(`[${W} ${f}] TRPG 로그\n${shareUrl("f-"+(fixCode(f)||encodeURIComponent(f)))}\n비밀번호: ${S.secrets?.[fixKey(f)]||""}`,"링크와 비밀번호를 복사했어요");
  const fn=$("#fxnewpw");if(fn)fn.onclick=()=>confirmBox(`${W} 비밀번호를 새로 만들까요? 안의 모든 세션 비밀번호가 같이 바뀌고, 예전 비밀번호로 연 사람은 다시 잠겨요.`,"새로 만들기",async()=>{try{await S.db.doc("secrets/"+fixKey(f)).set({pw:genPw()});ownerMaintain();toast("새 비밀번호를 만들었어요");}catch(err){writeFail(err);}});}
function campTagHTML(c){return c.system?`<span class="sys" data-th="${themeOf({system:c.system})}">${esc(sysLabel(c.system))}</span>`:"";}
function campCardHTML(c){
  const es=campEps(c).slice().reverse(),last=campLast(c);
  // 일반 세션 카드와 같은 머리 모양: 제목 · 오른쪽에 룰 태그와 편 수 (캠페인인 건 '진행 중인 캠페인' 칸과 굵은 테두리로 보여요)
  const head=(!isCamp(c)&&c.fix?fixLineHTML(c.fix):"")+`<div class="scen-h"><h3><a href="#g-${esc(c.id)}">${esc(c.name)} ›</a>${c.orig&&!isCamp(c)?`<span class="orig">${esc(c.orig)}</span>`:""}</h3>${campTagHTML(c)}<span class="d${c.done&&!isCamp(c)||isCamp(c)&&campEnded(c)?" dstamp":""}">${isCamp(c)?`캠프 · ${campWhen(c)?esc(campWhen(c).replace(/ · 당일치기$/,"")):""}${campWhen(c)?" · ":""}${campCount(c)}`:`${campCount(c)}${last?` · 마지막 ${esc(fmtDay(last))}`:""}`}${isCamp(c)?(campEnded(c)?stampHTML(c,"종료"):""):stampHTML(c)}</span></div>`;
  const more=!!S.campMore[c.id],shown=more?es:es.slice(0,3);
  return `<section class="scen camp${c.done&&!isCamp(c)?" done":""}">${coverHTML(c,"ogtop")}${head}${shown.map(e=>epRowHTML(c,e)).join("")||`<div class="tip" style="margin-top:8px">아직 ${isCamp(c)?"탁이":"편이"} 없어요</div>`}
    ${es.length>3?`<button class="cmore" data-cmore="${esc(c.id)}">${more?"▴ 접기":`▾ ${isCamp(c)?"탁":"이전 편"} ${es.length-3}개 더 보기`}</button>`:""}</section>`;
}
// 플레이어별 캐릭터: 같은 캐릭터로 이어진 편을 한 줄로
function campRuns(c){
  const es=campEps(c),labs=es.map(e=>epLabel(c,e)),P=new Map();
  es.forEach((e,i)=>{const gk=gmKey(e);(e.sp||[]).forEach(p=>{if(isAnon(p)&&!p.ch&&p.k!==gk)return;if(p.chr&&!p.ch&&p.k!==gk)return;if(/&/.test(p.name||""))return;
    const gm=p.k===gk,q=pcSplit(p.name||""),who=gm?"GM":q.name;if(!who)return;
    if(!P.has(who))P.set(who,[]);P.get(who).push({i,ch:gm?(p.ch?`${q.name} · ${p.ch}`:q.name):(p.ch||""),pc:q.n||"",c:fixC(p.c)});
});});
  const rng=ix=>{const out=[];let s=null,prev=null;const flush=()=>{if(s==null)return;const a=labs[s],b=labs[prev];out.push(s===prev?a:(/편$/.test(a)&&/편$/.test(b)?`${a.replace("편","")}–${b}`:`${a}–${b}`));};
    ix.forEach(i=>{if(s!=null&&i===prev+1){prev=i;return;}flush();s=i;prev=i;});flush();return out.join(", ");};
  const rows=[...P.entries()].map(([who,list])=>{
    const byCh=new Map();list.forEach(x=>{const k=x.ch||"";if(!byCh.has(k))byCh.set(k,[]);byCh.get(k).push(x);});
    const runs=[...byCh.entries()].map(([ch,xs])=>({ch,c:xs[xs.length-1].c,last:xs[xs.length-1].i,ix:xs.map(x=>x.i),r:rng(xs.map(x=>x.i)),pc:xs.some(x=>x.pc)?"PC "+xs.filter(x=>x.pc).map(x=>x.pc).join("·"):""})).sort((a,b)=>b.last-a.last);
    const seen=new Set(list.map(x=>x.i)),miss=es.map((_,i)=>i).filter(i=>!seen.has(i)&&i>Math.min(...seen));
    return {who,runs,miss:miss.length?rng(miss):"",first:Math.min(...seen)};
  }).sort((a,b)=>(a.who==="GM")-(b.who==="GM")||a.first-b.first||a.who.localeCompare(b.who,"ko"));
  return rows;
}
// 캠페인 페이지 (보기): 커버 · 소개 · 편 목록 · 캐스트(플레이어만) · 모든 편 갤러리 · 관리(주인)
function campCover(c,es){if(c.og)return {u:c.og,y:50};for(const e of es.slice().reverse()){const v=coverOf(e);if(v)return v;}return null;}
function campViewHTML(c,es,rows,open){const W=campWord(c),dt=d=>(d||"").replace(/-/g,"."),G=e=>groups().find(g=>g.sc&&g.sc.id===e.id);
  const main=es.filter(e=>!e.gaiden),fin=es.filter(e=>e.done||c.done).length,days=es.flatMap(e=>G(e)?.days.map(x=>x.day)||[]).filter(Boolean).sort();
  const posts=es.reduce((a,e)=>a+galRaw(e).length,0),players=rows.filter(r=>r.who!=="GM").length,cv=campCover(c,es);
  const lastEp=main.at(-1);
  const chap=es.map(e=>{const g=G(e),ds=(g?.days||[]).map(x=>x.day).filter(Boolean),done=e.done||c.done,lab=epLabel(c,e),th=coverOf(e);
    return `<a class="cep2${e.gaiden?" gai":""}" href="#c-${esc(e.id)}"><div class="n">${e.gaiden?"외전":esc(lab.replace("편","").padStart(2,"0"))}${e.gaiden?"":`<small>${esc(lab)}</small>`}</div>
      <div class="th"${th?` style="background-image:url('${esc(th.u)}');background-position:50% ${+th.y>=0?th.y:50}%"`:""}>${/* 넷플릭스처럼: 완주는 빨간 띠가 꽉, 진행 중은 반 */done?'<i class="pbar"><b style="width:100%"></b></i>':ds.length?'<i class="pbar"><b style="width:50%"></b></i>':""}</div>
      <div class="t"><b>${esc(e.name)}${(()=>{const gp=(e.sp||[]).find(x=>x.k===gmKey(e)),gn=gp?pcSplit(gp.name||"").name:"";return gn?`<span class="cgm"><span class="gmk">${esc(gmAb(e))}</span>${esc(gn)}</span>`:"";})()}</b>${e.summary?`<p>${esc(e.summary)}</p>`:""}<div class="m">${ds.length?esc(dt(ds[0]))+(ds.length>1?` – ${esc(dt(ds.at(-1)).slice(5))}`:""):e.lastDay?esc(dt(e.lastDay)):"아직 플레이 전"}${ds.length?` · ${ds.length}세션`:""}${effSys(e)&&sysLabel(effSys(e))!==sysLabel(c.system||"")?` · ${esc(sysLabel(effSys(e)))}`:""}</div></div>
      ${done?`<span class="st">완주</span>`:e===lastEp||e.gaiden?`<span class="st now">진행 중</span>`:"<span></span>"}</a>`;}).join("");
  const labs=es.map(e=>e.gaiden?"외전":epLabel(c,e));
  const pcn=v=>pcOrd(String(v.x.pc||"").replace(/^PC\s*/i,"").split("·")[0]);
  const cast=rows.flatMap(r=>r.runs.map(x=>({r,x}))).sort((a,b)=>(b.r.who==="GM")-(a.r.who==="GM")||pcn(a)-pcn(b)||a.r.who.localeCompare(b.r.who,"ko")).map(({r,x})=>`<div class="pc2${r.who==="GM"?" gm":""}" style="--c:${cssC(x.c)}"><div class="p">${r.who==="GM"?gmAb({system:c.system}):`${x.pc?esc(x.pc.replace("PC ","PC"))+" · ":""}${esc(r.who)}`}</div>
      <div class="c">${x.ch?esc(x.ch):`<span class="tip">${r.who==="GM"?"":"캐릭터 이름 없음"}</span>`}</div><div class="eps">${es.map((_,i)=>x.ix.includes(i)?`<i>${esc(labs[i])}</i>`:"").join("")}</div></div>`).join("");
  const srcs=es.map(e=>({id:e.id,kind:"sc",label:e.gaiden?"외전":epLabel(c,e)||e.name,list:galRaw(e),read:isOpen(e.id),up:false}));
  const free=S.canAdmin&&S.db?S.scens.filter(x=>!x.camp||!campById(x.camp)).sort((a,b)=>(b.lastDay||"").localeCompare(a.lastDay||"")):[];
  // 세션 페이지와 같은 머리: 위 작은 줄(캠페인 · 룰 · 진행 중) + 표지 위 큰 제목 + 오른쪽 위 동그란 버튼(리플레이북 합본 · 수정)
  const acts=(es.length||S.canAdmin)?`<div class="scacts">${es.length?`<button type="button" title="리플레이북 합본" aria-label="리플레이북 합본" onclick="location.hash='mb-g-${esc(c.id)}'"><svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 6.5C10.3 5.2 7.9 4.6 4 4.8v13.4c3.9-.2 6.3.4 8 1.7 1.7-1.3 4.1-1.9 8-1.7V4.8c-3.9-.2-6.3.4-8 1.7z"/><path d="M12 6.5v13.4"/></svg></button>`:""}${S.canAdmin?`<button id="g-edit" type="button" title="${W} 수정" aria-label="${W} 수정"><svg viewBox="0 0 24 24" width="19" height="19" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15.5 4.5l4 4L8.5 19.5 4 20l.5-4.5z"/><path d="M13.5 6.5l4 4"/></svg></button>`:""}</div>`:"";
  const line=`<div class="campline cpline">📚 ${W}${c.fix?` · <a href="${fixHref(c.fix)}">${esc(c.fix)}</a>`:""} · ${c.done?"완주":"진행 중"}</div>`;
  const facts=[days.length?`${dt(days[0]).slice(0,7)} – ${c.done?dt(days.at(-1)).slice(0,7):"지금"}`:"",`${main.length}편`,days.length?`세션 ${days.length}번`:"",players?`플레이어 ${players}명`:"",posts?`게시물 ${posts}개`:""].filter(Boolean).map(esc).join(" · ");
  const t=`<h2${[...c.name].length>16?' class="lt"':""}>${esc(c.name)}${c.orig?`<span class="orig">${esc(c.orig)}</span>`:""}</h2>`,m=`${c.system?`<span class="sys" data-th="${themeOf({system:c.system})||"pa"}">${esc(sysFull(c.system))}</span>`:""}<span class="cpfacts">${facts}</span>`;
  return `${line}${cv?`<div class="schero"><img src="${esc(cv.u)}" alt="" style="object-position:50% ${+cv.y>=0?cv.y:30}%">${acts}<div class="schero-t">${t}<span class="scmeta">${m}</span></div></div>`:`<div class="sc-top">${t}<span class="scmeta">${m}</span>${acts}</div>`}
    ${c.intro?`<div class="sc-sec cpsec"><h4 data-en="STORY">소개</h4><div class="sc-text">${emoize(esc(c.intro)).replace(/\n/g,"<br>")}</div></div>`:""}
    <div class="sc-sec cpsec"><h4 data-en="CHAPTERS">편 목록</h4>${chap||`<div class="sc-text empty">아직 편이 없어요.</div>`}</div>
    ${(()=>{const h=campCastHTML(c,es);return h?`<div class="sc-sec cpsec"><h4 data-en="CAST">플레이어 · 캐릭터</h4><div class="cast3">${h}</div></div>`:"";})()}
    ${S.db?campRevHTML(c,es,open):""}
    ${S.db&&posts?galHTML(srcs,{newest:1,title:"모든 편의 게시물",en:"GALLERY"}):""}
    ${S.canAdmin?`<details class="cpown"${es.length?"":" open"}><summary>${W} 관리 <span class="tip">· 주인만</span></summary>
      <div class="gadd">${c.done?"":`<a class="btnlike pri" href="#up-${esc(c.id)}">＋ 다음 편 올리기</a>`}
        ${free.length?`<span class="gadd-ex"><select id="g-addsel"><option value="">이미 있는 세션 넣기…</option>${free.map(x=>`<option value="${esc(x.id)}">${esc(x.name)}${x.system?` · ${esc(sysLabel(x.system))}`:""}</option>`).join("")}</select><label class="chk"><input type="checkbox" id="g-addgai"> 외전</label><button class="ghost" id="g-addgo">넣기</button></span>`:""}</div>
      <div class="tip" style="margin:6px 0 12px">넣은 세션은 마지막 플레이 날짜 순서에 맞춰 들어가요. 순서는 그 세션의 ✎ 수정 → 캠페인 칸에서 바꿔요.</div>
      <div class="tip">이 비밀번호 하나로 캠페인의 모든 편이 열려요. 새로 만들면 예전 비밀번호로 연 사람은 다시 잠겨요.</div>
      <div class="pwrow"><code class="pw">${esc(S.secrets?.[c.id]||"…")}</code><button class="pri" id="g-copy">링크+비밀번호 복사</button><button class="ghost" id="g-newpw">새로 만들기</button></div></details>`
      :!open?`<div class="sc-sec"><h4 data-en="ACCESS">${W} 열기</h4><div class="tip">같이 플레이한 친구에게 받은 ${W} 비밀번호를 넣으면 모든 편의 로그가 열려요.</div>
      <form id="g-unlock" class="pwrow"><input type="text" id="g-pw" placeholder="${W} 비밀번호" autocomplete="off"><button class="pri">열기</button></form><div class="tip" id="g-msg"></div></div>`:""}`;}
function campPageHTML(){
  const c=campById(S.gid);
  if(c&&isCamp(c))return campPgHTML(c);
  if(!c)return S.loaded?`<div class="sc-page"><div class="notice">캠페인·캠프를 찾을 수 없어요.</div><button class="ghost ownonly" onclick="location.hash=''">← 목록</button></div>`:`<div class="sc-page">${loaderHTML("page")}</div>`;
  const cm=isCamp(c),W=campWord(c),es=campEps(c),open=campOpen(c),ed=S.campEdit&&S.canAdmin;
  // 캠페인도 캠프처럼 들어올 때부터 잠가요: 캠페인 비밀번호를 넣으면 페이지와 모든 편 로그가 열려요
  if(!open)return campLockHTML(c);
  const rows=cm?[]:campRuns(c);
  // 페어·고정탁에 묶인 캠페인이면 누구에게나 그 페이지로 돌아가는 버튼 (목록으로는 주인만)
  const cpFix=c.fix||es.map(e=>fixOfScen(e)).find(Boolean)||"";
  // 캠프 목록은 날짜 최신순 (같은 날이면 이름순)
  const list=cm?es.slice().sort((a,b)=>(b.lastDay||"").localeCompare(a.lastDay||"")||a.name.localeCompare(b.name,"ko")):es.slice().reverse();
  return `<div class="sc-page campage">
    ${cpFix&&!ed?`<a class="cpfixtop" href="${esc(fixHref(cpFix))}">← ${esc(cpFix)} ${esc(fixWord(cpFix))}</a>`:""}
    ${ed?`<div class="sc-top"><h2>${W} 수정</h2><button class="ghost" id="g-x">취소</button><button class="pri" id="g-save">저장</button></div>
      <div class="sc-sec"><div class="fields" style="margin:0">
        <label>${W} 이름<input type="text" id="g-name" value="${esc(c.name)}"></label>
        <label>원어 제목 <span class="tip" style="display:inline">· 선택</span><input type="text" id="g-orig" value="${esc(c.orig||"")}" placeholder="해외 캠페인이면 원래 제목 (없으면 비워 두세요)"></label>
        <div class="g-cponly fields" style="margin:0${cm?";display:none":""}"><label>캠페인 룰 <span class="tip" style="display:inline">· 각 편은 룰을 비워 두면 이 룰을 따라가요</span><input type="text" id="g-sys" value="${esc(c.system||"")}" placeholder="예: 더블크로스 3rd, 인세인, D&D 5.5e" list="g-syslist"></label>
        <label>고정탁 <span class="tip" style="display:inline">· 같은 인선으로 이어가는 탁이면 이름을 붙여요 (예: ㄹㅈㅅ)</span><input type="text" id="g-fix" value="${esc(c.fix||"")}" placeholder="비워 두면 없음" list="fixlist"></label>${fixListHTML()}
        <datalist id="g-syslist">${[...new Set(S.scens.map(x=>(x.system||"").trim()).filter(Boolean))].map(x=>`<option value="${esc(x)}">`).join("")}</datalist>
        <div class="donerow"><label class="chk"><input type="checkbox" id="g-done"${c.done?" checked":""}> 캠페인 완주</label><span class="tip">첫 화면에 캠페인 완주 도장이 찍히고, 진행 중인 캠페인 칸에서 빠져요</span></div></div>
      </div></div>
      <div class="sc-sec"><h4 data-en="INTRO">소개</h4><textarea id="g-intro" placeholder="${cm?"언제 어디서 모인 캠프인지 적어 주세요 (선택)":"어떤 캠페인인지 적어 주세요 (선택)"}">${esc(c.intro||"")}</textarea></div>
      ${es.length?"":`<div class="sc-sec"><h4 data-en="DELETE">${W} 지우기</h4><div class="tip" style="margin-bottom:8px">${cm?"탁이":"편이"} 하나도 없을 때만 지울 수 있어요.</div><button class="ghost" id="g-del">이 ${W} 지우기</button></div>`}`
      :campViewHTML(c,es,rows,open)}
    <div class="homefoot">${cpFix?`<a class="ghost cpfixback" href="${esc(fixHref(cpFix))}">← ${esc(cpFix)} ${esc(fixWord(cpFix))} 페이지</a>`:""}<button class="ghost ownonly" onclick="location.hash=''">← 목록</button><span style="flex:1"></span><span class="authbox"></span></div>
  </div>`;
}
// ---------- 캠프: 날짜가 정해진 모임 (당일치기·며칠) · 여러 탁 · 캠프 후기 ----------
// camps/{gid} 중 kind:"camp" · {name, place, start, end, intro, eps:[탁 세션 id]}
function campWhen(c){const a=c.start||"",b=c.end||a;if(!a)return "";
  const [y1,m1,d1]=a.split("-").map(Number),[y2,m2,d2]=b.split("-").map(Number);
  const n=Math.round((new Date(y2,m2-1,d2)-new Date(y1,m1-1,d1))/864e5);
  if(n<=0)return `${fmtDay(a)} · 당일치기`;
  const tail=y1!==y2?`${y2}년 ${m2}월 ${d2}일`:m1!==m2?`${m2}월 ${d2}일`:`${d2}일`;
  return `${fmtDay(a).replace(/ \(.\)$/,"")} – ${tail} · ${n}박 ${n+1}일`;}
function campEnded(c){const e=c.end||c.start;if(!e)return false;return e<new Date(Date.now()+9*3600e3).toISOString().slice(0,10);}
function campKey(c){return isCamp(c)?(c.end||c.start||campLast(c)):campLast(c);}
function campDays(c){const es=campEps(c);if(!c.start)return [{lab:"",eps:es.slice().sort((a,b)=>(a.lastDay||"").localeCompare(b.lastDay||""))}];
  const a=c.start,b=c.end||a,out=[];const [y,m,d]=a.split("-").map(Number);
  for(let i=0;;i++){const dt=new Date(y,m-1,d+i);const ds=`${dt.getFullYear()}-${String(dt.getMonth()+1).padStart(2,"0")}-${String(dt.getDate()).padStart(2,"0")}`;if(ds>b||i>30)break;
    out.push({lab:`${i+1}일차`,day:ds,eps:es.filter(e=>(e.plays||[]).includes(ds)||groups().find(g=>g.scen===e.name)?.days.some(x=>x.day===ds)||e.lastDay===ds)});}
  const placed=new Set(out.flatMap(x=>x.eps.map(e=>e.id))),rest=es.filter(e=>!placed.has(e.id));
  if(rest.length)out.push({lab:"그 밖의 탁",eps:rest});return out.filter(x=>x.eps.length||out.length<=4);}
// 캠페인 플레이어·캐릭터: 편마다 따로가 아니라 캐릭터 한 명당 카드 하나 (페어·고정탁은 프로필의 코드네임·이름으로 묶어요)
function campCastHTML(c,es){const M=new Map(),labs=es.map(e=>e.gaiden?"외전":epLabel(c,e));
  es.forEach((e,i)=>{const gk=gmKey(e);(e.sp||[]).forEach(p=>{if(/&/.test(p.name||""))return;/* GM은 편 목록에 적어서 여기선 빼요 */if(p.k===gk)return;if(isAnon(p)&&!p.ch)return;if(p.chr&&!p.ch)return;
    const pl=pcSplit(p.name||"").name;if(!pl)return;const gm=p.k===gk;let key,big,small;
    if(p.ch){const id=typeof charIdent==="function"?charIdent(e,p):{key:"ch:"+p.ch,code:"",rn:""};key=id.key;big=id.code||p.ch;small=id.code?(id.rn||(p.ch!==id.code?p.ch:"")):"";}
    // 캐릭터 이름이 없는 사람: GM이면 GM 카드, 아니면 플레이어 이름 카드 (예전엔 모두 GM으로 보였어요)
    else if(gm){key="gm:"+pl;big=pl;small="";}else{key="pl:"+pl;big=pl;small="";}
    const o=M.get(key)||{big,small,pl:new Set(),gm:false,pcOnly:!!p.ch||!gm,plOnly:!p.ch&&!gm,img:"",c:"",ix:new Set(),first:i};
    o.pl.add(pl);if(gm)o.gm=true;if(safeU(p.img))o.img=p.img;o.c=fixC(p.c);o.ix.add(i);if(p.ch&&!o.small&&small)o.small=small;M.set(key,o);});});
  const L=[...M.values()].sort((a,b)=>(!b.pcOnly)-(!a.pcOnly)||a.first-b.first);if(!L.length)return "";
  const role=gmAb({system:c.system});
  // 편 표시: 모두가 모든 편에 나왔으면 안 붙여요 (같은 인선으로 이어가는 캠페인) · 빠진 편이 있는 사람만 나온 편을 붙여요
  const played=new Set();L.forEach(o=>o.ix.forEach(i=>played.add(i)));const full=o=>[...played].every(i=>o.ix.has(i));
  const epc=o=>es.length>1&&!full(o)?es.map((_,i)=>o.ix.has(i)?`<i>${esc(labs[i])}</i>`:"").join(""):"";
  const avh=(o,r)=>`<span class="av">${o.img?`<img src="${esc(safeU(o.img))}" alt="">`:o.pcOnly?`<span class="ini bust" style="background:none">${BUST_SVG}</span>`:`<i>${esc([...r][0]||"?")}</i>`}</span>`;
  const one=o=>`<div class="cc3${o.pcOnly?"":" gmo"}" style="--c:${cssC(o.c)}">${avh(o,role)}
    <div class="tx">${o.pcOnly?`<b>${esc(o.big)}</b>${o.small?`<em>${esc(o.small)}</em>`:""}`:`<b>${esc(role)}</b>`}<small>${o.gm&&o.pcOnly?`<span class="kp">${esc(role)}</span>`:""}${o.plOnly?"플레이어":esc([...o.pl].join(" · "))}</small></div>
    <div class="eps">${epc(o)}</div></div>`;
  // 한 플레이어가 캐릭터를 여럿 굴렸으면 그 플레이어 카드 하나로 묶어요
  const ownerOf=o=>o.pcOnly&&!o.plOnly&&o.pl.size===1?[...o.pl][0]:"";
  const cnt=new Map();L.forEach(o=>{const w=ownerOf(o);if(w)cnt.set(w,(cnt.get(w)||0)+1);});
  const done=new Set();
  return L.map(o=>{const w=ownerOf(o);if(!w)return one(o);/* 캐릭터가 하나여도 같은 모양: 플레이어 이름 아래 캐릭터 */if(done.has(w))return "";done.add(w);
    const cs=L.filter(x=>ownerOf(x)===w);
    return `<div class="cc3g" style="--c:${cssC(cs[0].c)}"><div class="gph"><b>${esc(w)}</b></div>${cs.map(x=>`<div class="gpr" style="--c:${cssC(x.c)}">${avh(x,role)}<div class="tx"><b>${esc(x.big)}</b>${x.small?`<em>${esc(x.small)}</em>`:""}</div><div class="eps">${epc(x)}</div></div>`).join("")}</div>`;}).join("");}
// 캠페인 후기: 캠페인 자체 후기 + 편(세션) 후기를 끌어와 같이 보기
function campRevHTML(c,es,open){if(!open)return "";const sc=campSc(c);
  const own=revSectionHTML(sc);const E=[];es.forEach(e=>{watchRevs(e.id);(S.revs[e.id]||[]).forEach(r=>E.push({e,r}));});
  // 편 후기는 접지 않고 캠페인 후기 아래에 다 보여요
  const eps=E.length?`<div class="cprev-eps"><div class="cprev-h">편 후기 <small>${E.length}</small></div>
    ${true?`<div class="rvlist">${E.map(({e,r})=>{const w=revWho(e,r);return `<div class="rvr"><span class="av${w.gm?" gm":""}" style="--c:${fixC(w.p?.c||"#888")}">${w.p?avHTML(w.p,w.gm):`<span class="ini">${esc((w.ch||w.name).slice(0,1))}</span>`}</span>
      <span class="nm"><b>${esc(w.name)}</b><small><span class="epchip">${esc(e.gaiden?"외전":epLabel(c,e))}</span>${esc(w.gm?gmWord(e):w.ch||"")}</small></span>
      ${r.url?`<a class="ext" href="${esc(r.url)}" target="_blank" rel="noopener noreferrer">외부 후기 ↗</a>`:`<button class="go" data-eprv="${esc(e.id)}|${esc(r.id)}">후기 보기</button>`}</div>`;}).join("")}</div>`:""}</div>`:"";
  if(!own&&!E.length)return "";
  if(!own)return `<div class="sc-sec rvsec"><h4 data-en="REVIEWS">캠페인 후기</h4>${eps}</div>`;
  return own.replace(/<\/div>\s*$/,eps+"</div>");}
// 캠프 후기용: 모든 탁의 참가자를 이름으로 한 번씩
function campSc(c){const sp=[],by=new Map();
  campEps(c).forEach(e=>{const g=gmKey(e);(e.sp||[]).forEach(p=>{if(/&/.test(p.name||"")||(isAnon(p)&&!p.ch&&p.k!==g))return;const q=pcSplit(p.name||""),n=q.name;if(!n)return;
    const role=p.k===g?gmAb(e):q.n?"PC"+q.n:"PL";
    if(!by.has(n)){const o={k:"n_"+n,name:n,c:p.c,rl:[]};by.set(n,o);sp.push(o);}by.get(n).rl.push(`${e.name} ${role}`);});});
  sp.forEach(o=>{o.roles=o.rl.join(" · ");delete o.rl;});
  return {id:c.id,name:c.name,sp,isCampSc:true,revWord:isCamp(c)?"캠프 후기":"캠페인 후기",place:c.place||"",when:isCamp(c)?campWhen(c):""};}
function campScById(id){const c=campById(id);return c&&isCamp(c)?campSc(c):null;}
function campSelfK(id){const c=campById(id);if(!c||!isCamp(c))return "";for(const e of campEps(c)){const p=meSp(e.id);if(p)return "n_"+pcSplit(p.name||"").name;}return "";}
// 캠프는 들어올 때부터 잠겨 있어요: 이름을 고르고 캠프 비밀번호 → 모든 탁 로그가 열려요
// 잠금 화면에서 고르는 사람: 모든 편의 플레이어를 이름으로 한 번씩 (캐릭터는 이름 아래 작게)
function campPeople(c){const M=new Map();campEps(c).forEach(e=>{const gk=gmKey(e);(e.sp||[]).forEach(p=>{if(/&/.test(p.name||"")||isAnon(p)&&!p.ch&&p.k!==gk)return;const n=pcSplit(p.name||"").name.trim();if(!n)return;
  const o=M.get(n)||{n,c:p.c,gm:false,chs:[]};if(p.k===gk)o.gm=true;if(p.ch&&!o.chs.includes(p.ch))o.chs.push(p.ch);M.set(n,o);});});
  return [...M.values()].sort((a,b)=>b.gm-a.gm);}
function campSetMe(c,who){campEps(c).forEach(e=>{if(who==="ext"){setMe(e.id,"ext");return;}const p=(e.sp||[]).find(x=>pcSplit(x.name||"").name.trim()===who);if(p)setMe(e.id,p.k);});}
function campLockHTML(c){const ppl=campPeople(c),sel=S.gPick&&S.gPick.id===c.id?S.gPick.who:"";
  const chips=ppl.length?`<div class="q">누구로 들어갈까요?</div><div class="lklist">${ppl.map(o=>`<button type="button" class="lkc${o.n===sel?" mine":""}" data-gpk="${esc(o.n)}" style="--c:${fixC(o.c)}">${o.gm?gmTag:"<i></i>"}<span class="nm">${esc(o.n)}</span><span class="pl">${esc(o.chs.join(" · "))}</span></button>`).join("")}</div>
    <button type="button" class="lkout${sel==="ext"?" on":""}" data-gpk="ext">외부인으로 보기</button>`:"";
  const form=`<div class="lkpw">${sel?`<div class="who">${sel==="ext"?`외부인은 로그를 <span class="me">읽기만</span> 할 수 있어요`:`<span class="me">${esc(sel)}</span>(으)로 들어가요`}</div>`:""}<form id="g-unlock"><input type="text" id="g-pw" placeholder="${campWord(c)} 비밀번호" autocomplete="off" autocapitalize="off" spellcheck="false"><button class="pri">열기</button></form>
      <div class="tip" id="g-msg" style="margin-top:8px">${isCamp(c)?"같이 간 사람에게 받은 캠프 비밀번호를 넣어 주세요":"캠페인 비밀번호를 넣으면 모든 편이 열려요"}</div></div>`;
  return `<div class="sc-page lockpage"><div class="lkwrap"><div class="lkbox">
    <div class="lockicon">🔒</div><h2>${esc(c.name)}</h2><div class="tip">잠긴 ${campWord(c)}예요${isCamp(c)&&campWhen(c)?` · ${esc(campWhen(c))}`:!isCamp(c)?` · ${campCount(c)}`:""}</div>
    ${chips}${!ppl.length||sel?form:`<div class="guest">같이 플레이한 친구에게 받은 비밀번호가 필요해요</div>`}
    <div class="homefoot"><button class="ghost ownonly" onclick="location.hash=''">← 목록</button><span style="flex:1"></span><span class="authbox"></span></div>
  </div></div></div>`;}
function campPgHTML(c){
  if(!campOpen(c))return campLockHTML(c);
  const ed=S.campEdit&&S.canAdmin,es=campEps(c),open=campOpen(c),when=campWhen(c);
  if(ed)return `<div class="sc-page campage"><div class="sc-top"><h2>캠프 수정</h2><button class="ghost" id="g-x">취소</button><button class="pri" id="g-save">저장</button></div>
    <div class="sc-sec"><div class="fields" style="margin:0">
      <label>캠프 이름<input type="text" id="g-name" value="${esc(c.name)}"></label>
      <label>장소 (선택)<input type="text" id="g-place" value="${esc(c.place||"")}" placeholder="예: 가평 펜션"></label>
      <div class="gdates"><label>시작일<input type="date" id="g-start" value="${esc(c.start||"")}"></label><span>–</span><label>끝나는 날<input type="date" id="g-end" value="${esc(c.end&&c.end!==c.start?c.end:"")}"></label></div><div class="tip" style="margin-top:-4px">당일치기면 끝나는 날은 비워 두세요</div>
    </div></div>
    <div class="sc-sec"><h4 data-en="SHARE IMAGE">대표 이미지 <span class="tip" style="letter-spacing:0">· 세션 페이지처럼 캠프 페이지 맨 위에 크게 나와요 (1200×630으로 맞춰져요)</span></h4>
      ${(()=>{const og=S.campOg!==undefined?S.campOg:c.og||"";return `<div class="ogcard${og?"":" empty"}" id="g-ogprev">${og?`<img src="${esc(og)}" alt="">`:`<span>아직 이미지가 없어요</span>`}</div>
      <div style="display:flex;gap:6px;margin-top:8px"><button type="button" id="g-ogup">이미지 올리기</button><button type="button" class="ghost" id="g-ogdel"${og?"":' style="display:none"'}>지우기</button><input type="file" id="g-ogfile" accept="image/*" style="display:none"></div>`;})()}</div>
    ${es.length?"":`<div class="sc-sec"><h4 data-en="DELETE">캠프 지우기</h4><div class="tip" style="margin-bottom:8px">탁이 하나도 없을 때만 지울 수 있어요.</div><button class="ghost" id="g-del">이 캠프 지우기</button></div>`}
    <div class="homefoot"><button class="ghost ownonly" onclick="location.hash=''">← 목록</button><span style="flex:1"></span><span class="authbox"></span></div></div>`;
  const days=campDays(c).filter(d=>d.eps.length),sc=campSc(c);
  const sub=[when,c.place,`탁 ${es.length}개`].filter(Boolean).map(x=>`<span>${esc(x)}</span>`).join('<i class="dot">·</i>');
  const row=e=>`<div class="ctab"><div class="ct-h"><a href="#c-${esc(e.id)}">${esc(e.name)}</a>${effSys(e)?`<span class="sys" data-th="${themeOf(e)}">${esc(sysLabel(effSys(e)))}</span>`:""}</div>${e.summary?`<div class="sum">${esc(e.summary)}</div>`:""}${castHTML(e)||`<div class="tip">참가자를 아직 안 적었어요</div>`}</div>`;
  const edb=S.canAdmin?`<button id="g-edit" title="캠프 수정" aria-label="캠프 수정">✎<span class="lbl"> 수정</span></button>`:"";
  const add=S.canAdmin&&S.db?(()=>{const free=S.scens.filter(x=>!x.camp||!campById(x.camp)).sort((a,b)=>(b.lastDay||"").localeCompare(a.lastDay||""));
    return `<div class="cadd"><a class="btnlike${es.length?"":" pri"}" href="#up-${esc(c.id)}">＋ 탁 올리기</a>
      ${free.length?`<span class="gadd-ex"><select id="g-addsel"><option value="">이미 있는 세션 넣기…</option>${free.map(x=>`<option value="${esc(x.id)}">${esc(x.name)}${x.system?` · ${esc(sysLabel(x.system))}`:""}</option>`).join("")}</select><button class="ghost" id="g-addgo">넣기</button></span>`:""}</div>`;})():"";
  return `<div class="sc-page campage camp-k">
    ${c.og?`<div class="campline">캠프</div><div class="schero"><img src="${esc(safeU(c.og))}" alt=""><div class="schero-t"><h2>${esc(c.name)}<small class="hsub">${sub}</small></h2><span class="scmeta">${edb}</span></div></div>`
      :`<div class="ckick"><span class="cbadge">캠프</span></div><div class="sc-top"><h2>${esc(c.name)}<small class="hsub">${sub}</small></h2><span class="scmeta">${edb}</span></div>`}
    ${!when&&S.canAdmin?`<div class="notice" style="margin:12px 0">✎ 수정에서 캠프 날짜를 넣으면 탁이 일차별로 나뉘어요.</div>`:""}
    ${days.length?days.map((d,i)=>`<div class="sc-sec cday-sec"><h4 data-en="${d.day?`DAY ${i+1}`:"ETC"}">${esc(d.lab||"탁")}${d.day?` <span class="tip" style="letter-spacing:0">${esc(fmtDay(d.day))}</span>`:""}</h4>${d.eps.map(row).join("")}</div>`).join("")
      :`<div class="sc-sec"><h4 data-en="TABLES">탁</h4><div class="sc-text empty">아직 탁이 없어요.</div></div>`}
    ${add}
    ${S.db?revSectionHTML(sc):""}
    ${S.canAdmin?`<div class="sc-sec"><h4 data-en="ACCESS">캠프 비밀번호 <span class="tip" style="letter-spacing:0">· 주인만 보여요</span></h4>
      <div class="tip">이 비밀번호 하나로 캠프의 모든 탁 로그가 열리고, 캠프 후기를 쓸 수 있어요. 새로 만들면 예전 비밀번호로 연 사람은 다시 잠겨요.</div>
      <div class="pwrow"><code class="pw">${esc(S.secrets?.[c.id]||"…")}</code><button class="pri" id="g-copy">링크+비밀번호 복사</button><button class="ghost" id="g-newpw">새로 만들기</button></div></div>`
      :""}
    <div class="homefoot"><button class="ghost ownonly" onclick="location.hash=''">← 목록</button><span style="flex:1"></span><span class="authbox"></span></div>
  </div>`;
}
// 배포 때 만드는 미리보기 페이지(p/{id}.html)로 보내야 카톡·디스코드에 대표 이미지가 떠요
function campLink(c){return shareUrl(c.id);}
function bindCamp(){
  const c=campById(S.gid);renderAuth&&renderAuth();if(!c)return;
  if(!campOpen(c)){const inp=$("#g-pw");if(inp)setTimeout(()=>inp.focus(),0);}
  document.querySelectorAll(".lkwrap [data-gpk]").forEach(b=>b.onclick=()=>{S.gPick={id:c.id,who:b.dataset.gpk};render();});
  if(!S.campEdit&&campOpen(c))bindRevs(campSc(c));
  document.querySelectorAll("[data-eprv]").forEach(b=>b.onclick=()=>{const [sid,rid]=b.dataset.eprv.split("|");const e=scenById(sid);const r=(S.revs[sid]||[]).find(x=>x.id===rid);if(e&&r)revPopup(e,r);});
  if(!isCamp(c)&&!S.campEdit&&S.db&&document.querySelector('.campage .galsec'))bindGal(campEps(c).map(e=>({id:e.id,kind:"sc",label:e.gaiden?"외전":epLabel(c,e)||e.name,list:galRaw(e),read:isOpen(e.id),up:false})));
  const e=$("#g-edit");if(e)e.onclick=()=>{S.campEdit=true;render();};
  const x=$("#g-x");if(x)x.onclick=()=>{if(S.campOg)delOg(S.campOg,c.og);S.campEdit=false;S.campOg=undefined;render();};
  {const up=$("#g-ogup"),fi=$("#g-ogfile"),pv=$("#g-ogprev"),dl=$("#g-ogdel");
    const show=og=>{pv.className="ogcard"+(og?"":" empty");pv.innerHTML=og?`<img src="${esc(og)}" alt="">`:`<span>아직 이미지가 없어요</span>`;dl.style.display=og?"":"none";};
    if(up&&fi){up.onclick=()=>fi.click();fi.onchange=async ev=>{const f=ev.target.files[0];if(!f)return;try{toast("올리는 중…",1500);const prev=S.campOg;S.campOg=await upOg(c.id,f);delOg(prev,c.og);show(S.campOg);toast("저장을 눌러야 적용돼요");}catch(e){toast("이미지를 읽지 못했어요");}fi.value="";};}
    if(dl)dl.onclick=()=>{S.campOg="";show("");};}
  const sv=$("#g-save");if(sv)sv.onclick=async()=>{const name=$("#g-name").value.trim();if(!name){toast("이름을 넣어 주세요");return;}
    const cm=isCamp(c);let v;
    if(cm){const a=$("#g-start").value,b=$("#g-end").value||a;if(a&&b<a){toast("끝나는 날이 시작일보다 빨라요");return;}v={name,place:$("#g-place").value.trim(),start:a,end:b};if(S.campOg!==undefined)v.og=S.campOg||firebase.firestore.FieldValue.delete();}
    else{v={name,orig:$("#g-orig").value.trim(),system:$("#g-sys").value.trim(),fix:($("#g-fix")?.value||"").trim(),intro:$("#g-intro").value.trim(),done:$("#g-done").checked};}const done=!cm&&v.done;if(done&&!c.done)v.doneAt=new Date(Date.now()+9*3600e3).toISOString().slice(0,10);
    try{const oldOg=c.og;await S.db.doc("camps/"+c.id).update(v);if(S.campOg!==undefined&&S.campOg!==oldOg)delOg(oldOg,S.campOg);S.campEdit=false;const og=S.campOg;S.campOg=undefined;Object.assign(c,v);if(og==="")delete c.og;
      if(done){const es=campEps(c);if(es.length)await closePrevEps(c.id,"__all");}
      render();toast("저장했어요");}catch(err){writeFail(err);}};
  const dl=$("#g-del");if(dl)dl.onclick=()=>confirmBox(`'${c.name}' ${campWord(c)}을(를) 지울까요?`,"삭제",async()=>{try{await S.db.doc("camps/"+c.id).delete();S.db.doc("secrets/"+c.id).delete().catch(()=>{});location.hash="";}catch(err){writeFail(err);}});
  const cp=$("#g-copy");if(cp)cp.onclick=()=>copyText(`${c.name}\n${campLink(c)}\n비밀번호: ${S.secrets?.[c.id]||""}`,"링크와 비밀번호를 복사했어요");
  const np=$("#g-newpw");if(np)np.onclick=()=>confirmBox(campWord(c)+" 비밀번호를 새로 만들까요? 예전 비밀번호로 연 사람은 다시 잠겨요.","새로 만들기",async()=>{try{await S.db.doc("secrets/"+(c.fix?fixKey(c.fix):c.id)).set({pw:genPw()});if(c.fix)ownerMaintain();}catch(err){writeFail(err);}});
  const ag=$("#g-addgo");if(ag)ag.onclick=async()=>{const id=$("#g-addsel").value;if(!id){toast("넣을 세션을 골라 주세요");return;}
    ag.disabled=true;try{await setEpCamp(id,c.id,"",!!$("#g-addgai")?.checked);toast(isCamp(c)?"캠프에 넣었어요":"캠페인에 넣었어요");}catch(err){ag.disabled=false;writeFail(err);}};
  const uf=$("#g-unlock");if(uf)uf.onsubmit=async ev=>{ev.preventDefault();const pw=$("#g-pw").value.trim();if(!pw)return;const m=$("#g-msg");m.textContent="확인하는 중…";
    try{await unlockScen(c.id,pw);if(S.gPick&&S.gPick.id===c.id){campSetMe(c,S.gPick.who);S.gPick=null;}const f=fixOfScen(campEps(c)[0])||c.fix||"";const who=f&&(fixWord(f)==="페어"&&fixOther(f)||S.fxPick);if(who)fixSetMe(f,who);S.fxPick=null;
      m.textContent="열렸어요!";refreshCanWrite();render();}catch(err){m.textContent=err&&err.code==="permission-denied"?"비밀번호가 틀렸어요.":"열지 못했어요: "+(err.code||err.message);}};
}
// 세션을 캠페인에 넣기·빼기·순서 (주인)
async function setEpCamp(scid,gid,afterId,gaiden){
  const sc=scenById(scid);if(!sc)return;const old=sc.camp||"";const FV=firebase.firestore.FieldValue;
  await S.db.doc("scenarios/"+scid).update(gid?{camp:gid,gaiden:!!gaiden}:{camp:FV.delete(),gaiden:FV.delete()});
  if(old&&old!==gid){const oc=campById(old);if(oc)await S.db.doc("camps/"+old).update({eps:(oc.eps||[]).filter(x=>x!==scid)});}
  if(gid){const nc=campById(gid);const cur=campEps(nc).map(e=>e.id).filter(x=>x!==scid);
    // 자리를 정하지 않으면 마지막 플레이 날짜 순서에 맞는 자리로 넣어요
    const byDay=()=>{const d=sc.lastDay||"";if(!d)return cur.length;let k=0;cur.forEach((id,i)=>{const x=scenById(id);if(x&&(x.lastDay||"")<=d)k=i+1;});return k;};
    let at=afterId==="__first"?0:afterId?cur.indexOf(afterId)+1:byDay();if(at<0)at=cur.length;cur.splice(at,0,scid);
    await S.db.doc("camps/"+gid).update({eps:cur});}
}
// 캠페인에 새 편(외전 말고)이 올라오면 그 앞의 편은 자동으로 완주 처리 (완주한 날 = 그 편 마지막 플레이 날)
async function closePrevEps(gid,newId){
  const c=campById(gid);if(!c||isCamp(c))return;const es=campEps(c),i=newId==="__all"?es.length:es.findIndex(e=>e.id===newId);if(i<=0)return;
  const today=new Date(Date.now()+9*3600e3).toISOString().slice(0,10);
  for(const e of es.slice(0,i)){if(e.done)continue;try{await S.db.doc("scenarios/"+e.id).update({done:true,doneAt:e.lastDay||today});}catch(err){}}
}
async function newCamp(name,system,kind){const id="g"+Date.now().toString(36)+rid4();
  await S.db.doc("camps/"+id).set({name,system:kind==="camp"?"":(system||""),intro:"",done:false,eps:[],created:Date.now(),...(kind==="camp"?{kind:"camp",place:"",start:"",end:""}:{})});
  try{await S.db.doc("secrets/"+id).set({pw:genPw()});}catch(e){}
  return id;}
// 같은 캠페인의 다른 편에서 고른 '나'와 같은 플레이어를 자동으로
function campMeK(id){const sc=scenById(id),c=campOf(sc);if(!c)return "";
  for(const e of campEps(c)){if(e.id===id)continue;const k=_me[e.id];if(!k||k==="ext")continue;const p=(e.sp||[]).find(x=>x.k===k);if(!p)continue;
    const nm=pcSplit(p.name||"").name;const q=(sc.sp||[]).find(x=>pcSplit(x.name||"").name===nm);if(q)return q.k;}
  return "";}
