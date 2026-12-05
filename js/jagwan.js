// 페어(1:1 자캐 관계) 페이지 — 고정탁 멤버가 2명이면 고정탁 페이지 대신 이 페이지
// 페어 정보: fixes/{fx_이름} = {banner:{u,p,y}, rel, colors:{bg,acc,a,b}, fields:["외모","성격",…],
//   prof:{a:{own,nm,en,rn,ren,age,ht,sex,mbti,tags:[3],icon:{u,p},cut:{u,p},sec:{항목:글}}, b:{…}}, recs:[{id,d,t,note,img}]}
const JG_F0=["외모","성격"];
function jgDoc(f){const fk=fixKey(f);fixDocWatch(fk);return S.fixDocs[fk]||{};}
// A·B: 저장된 오너 순서, 없으면 사람 목록 순서
// 이명 사용(useNm): 끄면 본명이 메인 이름 · 예전 프로필(값 없음)은 이명이 있으면 이명 사용으로 봐요
// 기타사항(에디터) 글: 굵게·기울임·밑줄·줄바꿈·그림만 남겨요 (그림은 우리 저장소·data 그림만)
function pfSafeHTML(h){const t=document.createElement("template");t.innerHTML=String(h||"");const ok=new Set(["B","STRONG","I","EM","U","BR","P","DIV","IMG","SPAN"]);
  const walk=n=>{[...n.childNodes].forEach(c=>{if(c.nodeType===1){if(!ok.has(c.tagName)){c.replaceWith(...c.childNodes);walk(n);return;}
    [...c.attributes].forEach(a=>{if(!(c.tagName==="IMG"&&a.name==="src"))c.removeAttribute(a.name);});
    if(c.tagName==="IMG"&&!/^(https:\/\/firebasestorage\.googleapis\.com\/|data:image\/(png|jpe?g|gif|webp);)/.test(c.getAttribute("src")||""))c.remove();else walk(c);}else if(c.nodeType!==3)c.remove();});};
  walk(t.content);return t.innerHTML;}
function pfUseNm(q){return !!(q&&q.nm)&&q.useNm!==false;}
function pfMain(q,fb){q=q||{};return pfUseNm(q)?q.nm:(q.rn||q.nm||fb);}
function pfMainEn(q,fb){q=q||{};return pfUseNm(q)?(q.en||q.nm||fb):(q.ren||q.rn||q.en||fb);}
function jgSides(f){const P=fixPeopleList(f),pr=(jgDoc(f).prof)||{};
  const A=P.find(p=>p.n===(pr.a||{}).own)||P[0],B=P.find(p=>p!==A&&p.n===(pr.b||{}).own)||P.find(p=>p!==A);
  const mk=(key,p)=>{const q=pr[key]||{},ch=p?[...p.ch][0]||p.n:"";return {key,p,pr:q,nm:pfMain(q,ch||(key==="a"?"A":"B")),en:pfMainEn(q,ch||""),own:p?p.n:""};};
  return [mk("a",A),mk("b",B)];}
function jgFixData(f){
  // 세션 목록이 안 보이는 사람(비밀번호 안 넣음)은 시나리오에 적힌 플레이 날짜(pdays)로
  const gs=groups().filter(g=>g.sc&&fixOfScen(g.sc)===f).map(g=>{if(g.days.length)return g;const ds=g.sc.pdays&&g.sc.pdays.length?g.sc.pdays:g.sc.lastDay?[g.sc.lastDay]:[];return ds.length?{...g,days:ds.map(d=>({day:d,parts:[],nolog:false})),last:ds.at(-1)}:g;});
  const days=gs.flatMap(g=>g.days.map(d=>d.day)).filter(Boolean).sort();
  const cs=S.camps.filter(c=>(c.fix||"")===f);
  return {gs,days,cs,stories:gs.filter(g=>!g.sc.camp).length+cs.length};}
const jgDot=d=>String(d||"").replace(/-/g,".");
function jgDaysSince(d){if(!d)return 0;const t=new Date(d.replace(/\./g,"-")+"T00:00:00");return Math.max(0,Math.round((Date.now()-t)/864e5));}
// 타임라인 날짜 맞추기: "2026.06.29" "2026-06" "2025.3" → 정렬용 "2026-06-29"
function jgNorm(d){const m=String(d||"").match(/(\d{4})\D*(\d{1,2})?\D*(\d{1,2})?/);if(!m)return "";return m[1]+(m[2]?"-"+m[2].padStart(2,"0"):"")+(m[3]?"-"+m[3].padStart(2,"0"):"");}
// 타임라인은 다 그리고, 화면에서 LOG 높이만큼만 보이게 잘라요 (bindJgPage) · 펼치면 맨 아래 '접기'
// 고정탁 타임라인: 그 세션에 나온 멤버 색 + 진행자
function jgWho(f,sc){const P=fxMembers(f),gk=gmKey(sc),seen=new Set(),cs=[];let gm="";
  (sc.sp||[]).forEach(p=>{const n=pcSplit(p.name||"").name;if(p.k===gk)gm=n;const m=P.find(x=>x.n===n);if(m&&!seen.has(n)&&!(p.chr&&!p.ch)){seen.add(n);cs.push(m);}});
  // 멤버가 다 나온 세션이면 점은 안 그려요 (빠진 사람이 있을 때만 누가 했는지 보이게)
  return `${cs.length&&cs.length<P.length?`<span class="who">${cs.map(m=>`<i style="--c:${fixC(m.c)}" title="${esc(m.n)}"></i>`).join("")}</span>`:""}${gm?`<small class="gmn">${gmAb(sc)}${/^(GM|KP|DM)$/i.test(gm)?"":" "+esc(gm)}</small>`:""}`;}
function jgFold(list,key,render){return render(list)+((S.jgAll||{})[key]?`<li class="fold"><button type="button" data-jgfold="${key}">▴ 접기</button></li>`:"");}
function jgTimelineHTML(f,data,items){const d=jgDoc(f),tab=S.jgTl||"main",canRec=S.canAdmin||fixOpen(f);
  // 메인: 세션 날짜 + 갤러리 날짜 (자동)
  const M=[];data.gs.forEach(g=>{const n=g.days.filter(x=>!x.label).length;let k=0;g.days.forEach(x=>M.push({k:x.day||"",type:"s",g,i:x.label?0:++k,lb:x.label||"",n,sid:x.parts[0]?.id}));});
  const byDay={},scPosts={};items.forEach(p=>{const day=p.at?new Date(p.at).toISOString().slice(0,10):"";if(!day)return;const t=galT(p);
    if(p.kind==="sc"&&data.gs.some(g=>g.sc.id===p.src)){(scPosts[p.src]=scPosts[p.src]||[]).push(p);return;}
    if(t==="img"){const key=day+"|"+(p.by||"");(byDay[key]=byDay[key]||{k:day,type:"g",by:p.by||"",posts:[]}).posts.push(p);}else M.push({k:day,type:"p",p});});
  M.push(...Object.values(byDay));M.sort((a,b)=>b.k.localeCompare(a.k));M.forEach(e=>e.dl=jgDot(e.k.slice(0,7)));
  const lastOf={};M.forEach(e=>{if(e.type==="s"&&!lastOf[e.g.sc.id])lastOf[e.g.sc.id]=e;});
  const mainLi=list=>{let ym="";return list.map(e=>{const m=e.k.slice(0,7),mh=m!==ym?(ym=m,`<li class="m"><div class="d">${esc(jgDot(m))}</div></li>`):"";const dd=esc(jgDot(e.k.slice(5)));
    if(e.type==="s"){const sc=e.g.sc,cm=campOf(sc),last=lastOf[sc.id]===e,done=last&&(sc.done||cm&&cm.done&&!isCamp(cm)),ps=last?scPosts[sc.id]||[]:[];
      const ims=ps.filter(p=>galT(p)==="img").flatMap(p=>galImgs(p).map(q=>({p,q}))),txs=ps.filter(p=>galT(p)==="txt");
      const who=jgPair(f)?"":jgWho(f,sc);
      return mh+`<li><div class="d">${dd}</div><div class="t"><a href="#c-${esc(sc.id)}">${esc(cm?cm.name:sc.name)}</a>${who}${cm?`<span class="cp">${isCamp(cm)?"CAMP":"CAMPAIGN"}</span>`:""} <small>${cm?esc(sc.name)+" · ":""}${cm&&!isCamp(cm)?esc(epLabel(cm,sc))+" · ":""}${e.lb?esc(e.lb):e.n>1?`${e.i}회차 / ${e.n}`:"1회차"}${effSys(sc)?" · "+esc(sysLabel(effSys(sc))):""}</small>${done?"<em>완주</em>":""}</div>
        ${ims.length?`<div class="th">${ims.slice(0,8).map(x=>`<img src="${esc(x.q.u||x.q.o)}" alt="" loading="lazy" data-gal="${esc(x.p.id)}">`).join("")}${ims.length>8?`<span>+${ims.length-8}</span>`:""}</div>`:""}${txs.map(p=>`<a href="#" class="tcard sm" data-gal="${esc(p.id)}"><b>${esc(p.title||"텍스트")}</b>${esc(String(p.body||"").slice(0,70))}…</a>`).join("")}</li>`;}
    if(e.type==="g"){const ims=e.posts.flatMap(p=>galImgs(p).map(q=>({p,q})));
      return mh+`<li><div class="d">${dd}</div><div class="th gonly">${ims.slice(0,8).map(x=>`<img src="${esc(x.q.u||x.q.o)}" alt="" loading="lazy" data-gal="${esc(x.p.id)}">`).join("")}${ims.length>8?`<span>+${ims.length-8}</span>`:""}</div></li>`;}
    const p=e.p;
    return mh+`<li><div class="d">${dd}</div><div class="t"><a href="#" data-gal="${esc(p.id)}">${esc(p.title||"텍스트")}</a> <small>텍스트${p.by?" · "+esc(p.by):""}</small></div><div class="note">${esc(String(p.body||"").slice(0,90))}…</div></li>`;}).join("");};
  // 서브: 직접 쓰는 기록
  const R=(d.recs||[]).map(r=>({...r,k:jgNorm(r.d),dl:r.d})).sort((a,b)=>b.k.localeCompare(a.k));
  const subLi=list=>list.map(r=>{const p=jgRecPost(r,items),pt=p&&galT(p);
    const att=p?(pt==="txt"?`<a href="#" class="tcard" data-gal="${esc(p.id)}"><b>${esc(p.title||"텍스트")}</b>${esc(String(p.body||"").slice(0,110))}…</a>`:`<div class="th big"><img src="${esc(galImgs(p)[0].u||galImgs(p)[0].o)}" alt="" loading="lazy" data-gal="${esc(p.id)}" style="cursor:zoom-in">${galImgs(p).length>1?`<span>+${galImgs(p).length-1}</span>`:""}</div>`):r.img?`<div class="th big"><img src="${esc(r.img)}" alt="" loading="lazy"></div>`:"";
    return `<li><div class="d">${esc(r.d||"")}</div><div class="t">${esc(r.t||"")}${canRec?`<button type="button" class="rx" data-jgrecx="${esc(r.id)}" title="지우기">✕</button><button type="button" class="rx" data-jgrece="${esc(r.id)}" title="고치기">✎</button>`:""}</div>${r.note?`<div class="note">${esc(r.note).replace(/\n/g,"<br>")}</div>`:""}${att}</li>`;}).join("");
  return `<section class="jgsec jgtl"><h4>TIMELINE<span class="jgtabs"><button type="button" data-jgtl="main" class="${tab==="main"?"on":""}">메인</button><button type="button" data-jgtl="sub" class="${tab==="sub"?"on":""}">서브</button></span>${tab==="sub"&&canRec?`<button type="button" class="jgadd" id="jgaddrec">＋ 기록 더하기</button>`:""}</h4>
    ${tab==="main"?`<div class="tip2">세션 날짜와 갤러리 날짜로 자동으로 만들어져요</div>${M.length?`<ol class="tl">${jgFold(M,"main",mainLi)}</ol>`:`<div class="empty">아직 기록이 없어요</div>`}`
      :`<div class="tip2">＋ 기록 더하기로 직접 쓰는 타임라인 · 글이나 갤러리 그림을 끼워 넣어요</div>${R.length?`<ol class="tl">${jgFold(R,"sub",subLi)}</ol>`:`<div class="empty">아직 기록이 없어요</div>`}`}</section>`;}
// LOG: 단편 + 캠페인(편 목록이 접혀 들어가요 · 완주한 캠페인은 접혀서)
function jgLogHTML(f,data){const G=id=>data.gs.find(g=>g.sc.id===id),dt=d=>jgDot((d||"").slice(5));
  const one=data.gs.filter(g=>!g.sc.camp||!data.cs.some(c=>c.id===g.sc.camp)).map(g=>({k:g.last||"",h:`<li><div class="h"><a href="#c-${esc(g.sc.id)}">${esc(g.sc.name)}</a><small>${esc(jgDot(g.days[0]?.day||""))}${g.days.length>1?` – ${esc(dt(g.last))}`:""} · ${g.days.length}세션${g.sc.done?" · 완주":""}</small></div></li>`}));
  const camp=data.cs.map(c=>{const es=campEps(c),cm=isCamp(c),done=!cm&&!!c.done,fin=es.filter(e=>e.done||done).length,last=campLast(c);
    const lastEp=es.filter(e=>!e.gaiden).at(-1);const rows=es.map(e=>{const g=G(e.id),now=!cm&&!done&&!e.done&&e===lastEp;return `<li class="${now?"now":""}"><span>${cm?esc(dt(e.lastDay)):esc(epLabel(c,e).replace("편",""))||"·"}</span><a href="#c-${esc(e.id)}">${esc(e.name)}</a><small>${now?"진행 중":esc(dt(g?.last||e.lastDay))}</small></li>`;}).join("");
    const head=`<span class="tg${done?"":" c"}">${cm?"CAMP":"CAMPAIGN"}</span><a href="#g-${esc(c.id)}">${esc(c.name)}</a><small>${cm?`탁 ${es.length}개`:`${es.filter(e=>!e.gaiden).length}편 · ${done?"완주":"진행 중"}`}</small>`;
    const bar=cm?"":`<div class="jgbar${done?" full":""}"><i style="width:${es.length?Math.round(fin/es.length*100):0}%"></i></div>`;
    return {k:last,h:done||cm?`<li class="cg"><details><summary class="h">${head}<b class="car"></b></summary>${bar}<ul class="eps">${rows}</ul></details></li>`:`<li class="cg"><div class="h">${head}</div>${bar}<ul class="eps">${rows}</ul></li>`};});
  const all=[...camp,...one].sort((a,b)=>b.k.localeCompare(a.k));
  return `<section class="jgsec jglog"><h4>LOG<small class="cnt">${String(all.length).padStart(2,"0")}</small>${all.length?`<a class="jgbook" href="#mb-f-${esc(fixCode(f)||encodeURIComponent(f))}">📖 리플레이북 합본</a>`:""}${S.canWrite?`<a class="jgbook" href="#up-f-${esc(fixCode(f)||encodeURIComponent(f))}">＋ 세션 올리기</a>`:""}</h4><ul>${all.map(x=>x.h).join("")||`<li class="empty">아직 세션이 없어요</li>`}</ul></section>`;}
function jgCardHTML(s,fields){const q=s.pr,dl=[["나이",q.age&&(/\D/.test(q.age)?q.age:q.age+"세")],["키",q.ht&&(/\D/.test(q.ht)?q.ht:q.ht+"cm")],["성별",q.sex],["MBTI",q.mbti]].filter(x=>x[1]);
  const secs=fields.filter(k=>(q.sec||{})[k]);
  return `<div class="jgcd ${s.key}"><div class="hd">${q.icon?.u?`<img src="${esc(q.icon.u)}" alt="">`:`<span class="ph"></span>`}<div><b>${esc(s.nm)}</b><small>${[q.ren||q.rn,s.own].filter(Boolean).map(esc).join(" · ")}</small></div></div>
    ${q.rn&&q.ren?`<div class="rn">${esc(q.rn)}</div>`:""}
    ${dl.length?`<dl>${dl.map(([k,v])=>`<dt>${k}</dt><dd>${esc(v)}</dd>`).join("")}</dl>`:""}
    ${secs.map(k=>`<details><summary>${esc(k)}</summary><p>${esc(q.sec[k]).replace(/\n/g,"<br>")}</p></details>`).join("")}</div>`;}
// 수정: 주인 또는 그 페어·고정탁 비밀번호를 연 사람 (규칙: fixes는 openedWith로 이미 허용)
function jgCanEdit(f){return !!(S.canAdmin||fixOpen(f));}
function jgRO(f){return !(S.canAdmin||fixOpen(f));}
function jgSrcs(f){const ss=S.db?galSrcFix(f):[];return jgRO(f)?ss.map(x=>({...x,list:x.list.filter(p=>!p.nolink)})):ss;}
function jgPageHTML(f){const d=jgDoc(f),[A,B]=jgSides(f),fields=d.fields&&d.fields.length?d.fields:JG_F0,data=jgFixData(f),ban=d.banner;
  const srcs=jgSrcs(f),postsH=S.db?galHTML(srcs,{newest:1,title:"POSTS",en:"POSTS"}):"",items=galAll(srcs,1);
  return `<div class="jgp">
    <section class="jgposter">
      <div class="jgban${ban?.u?"":" empty"}">${ban?.u?`<img src="${esc(ban.u)}" alt="" style="object-position:50% ${+ban.y>=0?+ban.y:40}%">`:`<div class="fb"><span>${esc(A.en)}</span><span>${esc(B.en)}</span></div>`}</div>
      <div class="jgunder">
        ${A.pr.cut?.u?`<div class="jgcut a"><img src="${esc(A.pr.cut.u)}" alt=""></div>`:""}${B.pr.cut?.u?`<div class="jgcut b"><img src="${esc(B.pr.cut.u)}" alt=""></div>`:""}
        <div class="jgtitle"><h1>${esc(f)}</h1><p>${esc(A.en)} × ${esc(B.en)}</p></div>
      </div></section>
    <div class="jgwrap">
      <div class="jgtri">${jgCardHTML(A,fields)}
        <div class="jgmid"><div class="k">RELATION</div><div class="rel">${d.rel?esc(d.rel):`<span class="tip">관계 한 줄을 적어 주세요</span>`}</div>
          <div class="nums"><div><b>${data.stories}</b><span>이야기</span></div><div><b>${data.days.length}</b><span>세션</span></div><div><b>${jgDaysSince(data.days[0])}</b><span>함께한 날</span></div></div>
          ${data.days.length?`<div class="vs"><i></i>${esc(jgDot(data.days[0]))} — ${esc(jgDot(data.days.at(-1)))}<i></i></div>`:""}</div>
        ${jgCardHTML(B,fields)}</div>
      <div class="jgsplit">${jgTimelineHTML(f,data,items)}${jgLogHTML(f,data)}</div>
      ${postsH}
      ${jgCanEdit(f)?`<div class="jgtop jgbot"><a class="ghost ownonly" href="#">← 첫 화면</a><span style="flex:1"></span><button type="button" class="jged" id="jgedit">${S.jgEdit?"✕ 수정 닫기":"✎ 페어 수정"}</button></div>`:""}
      ${S.jgEdit&&jgCanEdit(f)?jgEditHTML(f):""}
      ${fixAccHTML(f)}${jgRO(f)?`<div class="sc-sec fxacc jgacc"><h4 data-en="ACCESS">페어 비밀번호</h4><div class="tip">페어 비밀번호를 넣으면 글을 올리고, 기록을 더하고, 댓글을 달 수 있어요. 안의 모든 세션도 같이 열려요.</div>
        <form class="pwrow" id="jgunlock"><input type="text" id="jgpw" placeholder="페어 비밀번호" autocomplete="off" autocapitalize="off" spellcheck="false"><button class="pri">열기</button></form><div class="tip" id="jgmsg"></div></div>`:""}
    </div></div>`;}
// ---------- 고정탁 페이지 (3~6명) — 페어와 같은 부품 · 같은 포스터 테마 ----------
function fxMembers(f){const d=jgDoc(f),m=d.mems||{};// 캐릭터를 한 번도 안 맡은 사람(GM·DM만 본 사람)은 출연에서 빼요 · 프로필을 따로 만들어 둔 사람은 그대로
  return fixPeopleList(f).filter(p=>!/^(GM|KP|DM|수호자|키퍼)$/i.test(p.n)&&((p.ch&&p.ch.size)||(m[p.n]&&m[p.n].nm))).map(p=>{const q=m[p.n]||{},ch=[...p.ch][0]||"";return {n:p.n,c:fixC(p.c),q,nm:pfMain(q,ch||p.n),en:pfMainEn(q,ch||p.n)};});}
function fxPageHTML(f){const d=jgDoc(f),M=fxMembers(f),fields=d.fields&&d.fields.length?d.fields:JG_F0,data=jgFixData(f),ban=d.banner,open=S.fxMem;
  const srcs=jgSrcs(f),items=galAll(srcs,1),postsH=S.db?galHTML(srcs,{newest:1,title:"POSTS",en:"POSTS"}):"";
  const sys=(()=>{const c={};data.gs.forEach(g=>{const x=sysLabel(effSys(g.sc)||"");if(x)c[x]=(c[x]||0)+1;});return Object.keys(c).sort((a,b)=>c[b]-c[a])[0]||"";})();
  const stripes=M.length?M.map((m,i)=>`${m.c} ${Math.round(i/M.length*100)}% ${Math.round((i+1)/M.length*100)}%`).join(","):"#333 0 100%";
  const card=m=>{const q=m.q,dl=[["나이",q.age&&(/\D/.test(q.age)?q.age:q.age+"세")],["키",q.ht&&(/\D/.test(q.ht)?q.ht:q.ht+"cm")],["성별",q.sex],["MBTI",q.mbti]].filter(x=>x[1]),secs=fields.filter(k=>(q.sec||{})[k]),op=open===m.n;
    return `<div class="fxcd${op?" op":""}" id="fxm-${esc(m.n)}" data-fxmem="${esc(m.n)}" style="--c:${cssC(m.c)}"><div class="lt"><div class="h">${q.icon?.u?`<img src="${esc(q.icon.u)}" alt="">`:`<i>${esc(m.nm.slice(0,1))}</i>`}<div><b>${esc(m.nm)}</b><small>${[q.ren||q.rn,m.n].filter(Boolean).map(esc).join(" · ")}</small></div></div>
      ${dl.length?`<dl>${dl.map(([k,v])=>`<dt>${k}</dt><dd>${esc(v)}</dd>`).join("")}</dl>`:""}${!op&&secs.length?`<div class="more">${secs.map(esc).join(" · ")} 펼치기 +</div>`:""}</div>
      ${op&&secs.length?`<div class="rt">${secs.map(k=>`<div class="k">${esc(k)}</div><p>${esc(q.sec[k]).replace(/\n/g,"<br>")}</p>`).join("")}</div>`:""}</div>`;};
  const pk=S.fxPick||"";
  return `<div class="jgp fxpg">
    <section class="jgposter"><div class="jgban${ban?.u?"":" empty"}"${ban?.u?"":` style="background:linear-gradient(110deg,${stripes})"`}>${ban?.u?`<img src="${esc(ban.u)}" alt="" style="object-position:50% ${+ban.y>=0?+ban.y:40}%">`:`<div class="fb" style="grid-template-columns:repeat(${Math.max(1,M.length)},1fr)">${M.map(m=>`<span>${esc(m.q.en||"")}</span>`).join("")}</div>`}</div>
      <div class="fxtt"><h1>${esc(f)}</h1>${d.tag?`<p>${esc(d.tag)}</p>`:""}</div>
      <div class="fxstrip">${M.map(m=>`<button type="button" class="mb" data-fxgo="${esc(m.n)}" style="--c:${cssC(m.c)}">${m.q.icon?.u?`<img src="${esc(m.q.icon.u)}" alt="">`:`<i>${esc(m.nm.slice(0,1))}</i>`}<b>${esc(m.nm)}</b><small>${esc(m.n)}</small></button>`).join("")}</div></section>
    <div class="jgwrap">
      <div class="fxtri"><section class="jgsec fxmems"><h4>MEMBERS<small class="cnt">${String(M.length).padStart(2,"0")}</small></h4><div class="fxcards">${M.map(card).join("")}</div></section>
        <section class="jgsec jgmid"><div class="k">TABLE</div><div class="rel">${[sys,data.days.length?jgDot(data.days[0]).slice(0,7)+" –":""].filter(Boolean).map(esc).join(" · ")||`<span class="tip">아직 세션이 없어요</span>`}</div>
          <div class="nums"><div><b>${data.stories}</b><span>이야기</span></div><div><b>${data.days.length}</b><span>세션</span></div><div><b>${jgDaysSince(data.days[0])}</b><span>함께한 날</span></div></div>
          <div class="fxbar">${M.map(m=>`<i style="--c:${cssC(m.c)}"></i>`).join("")}</div></section></div>
      <div class="jgsplit">${jgTimelineHTML(f,data,items)}${jgLogHTML(f,data)}</div>
      ${postsH}
      ${jgCanEdit(f)?`<div class="jgtop jgbot"><a class="ghost ownonly" href="#">← 첫 화면</a><span style="flex:1"></span><button type="button" class="jged" id="jgedit">${S.jgEdit?"✕ 수정 닫기":"✎ 고정탁 수정"}</button></div>`:""}
      ${S.jgEdit&&jgCanEdit(f)?jgEditHTML(f):""}
      ${fixAccHTML(f)}${jgRO(f)?`<div class="sc-sec fxacc jgacc"><h4 data-en="ACCESS">고정탁 비밀번호</h4><div class="tip">누구로 들어갈지 고르고 비밀번호를 넣으면 글을 올리고, 기록을 더하고, 댓글을 달 수 있어요. 안의 모든 세션도 같이 열려요.</div>
        <div class="fxpk">${M.map(m=>`<button type="button" class="${pk===m.n?"on":""}" data-fxpick="${esc(m.n)}" style="--c:${cssC(m.c)}"><i></i>${esc(m.nm)} · ${esc(m.n)}</button>`).join("")}<button type="button" class="${pk==="ext"?"on":""}" data-fxpick="ext">외부인으로</button></div>
        <form class="pwrow" id="jgunlock"><input type="text" id="jgpw" placeholder="고정탁 비밀번호" autocomplete="off" autocapitalize="off" spellcheck="false"><button class="pri">열기</button></form><div class="tip" id="jgmsg"></div></div>`:""}
    </div></div>`;}
function bindFxPage(f){bindJgPage(f);
  document.querySelectorAll("[data-fxmem]").forEach(c=>c.onclick=()=>{S.fxMem=S.fxMem===c.dataset.fxmem?null:c.dataset.fxmem;render();});
  document.querySelectorAll("[data-fxgo]").forEach(b=>b.onclick=()=>{S.fxMem=b.dataset.fxgo;render();document.getElementById("fxm-"+b.dataset.fxgo)?.scrollIntoView({block:"center",behavior:"smooth"});});
  document.querySelectorAll(".fxpk [data-fxpick]").forEach(b=>b.onclick=()=>{S.fxPick=b.dataset.fxpick;if(document.querySelector(".nfgate")&&S.fxPick==="ext"){fxSetGuest(f);S.fxPick=null;render();window.scrollTo(0,0);return;}/* 외부인은 고르면 바로 들어가요 */document.querySelectorAll(".fxpk button").forEach(x=>x.classList.toggle("on",x===b));$("#jgpw")?.focus();});
  document.querySelectorAll("[data-fxguest]").forEach(b=>b.onclick=()=>{fxSetGuest(f);S.fxPick=null;render();window.scrollTo(0,0);});
  {const u=$("#jgunlock");if(u)u.onsubmit=ev=>{ev.preventDefault();if(S.fxPick==="ext"){fxSetGuest(f);S.fxPick=null;render();return;}if(!S.fxPick){toast("누구로 들어갈지 먼저 골라 주세요");return;}fixUnlock(f,$("#jgpw").value.trim(),$("#jgmsg"));};}}
// fixes 문서에 합쳐 쓰고 화면 쪽 사본도 맞추기
async function jgPut(f,upd){const fk=fixKey(f);if(!S.authUser)await S.auth.signInAnonymously();await S.db.doc("fixes/"+fk).set(upd,{mergeFields:Object.keys(upd)});/* 넘긴 칸은 통째로 바꿔요 (지운 값이 남지 않게) */S.fixDocs[fk]={...(S.fixDocs[fk]||{}),...upd};}
// ---------- 페어 수정 (주인) ----------
const jgPair=f=>fixWord(f)==="페어";
// 고정탁 멤버 프로필은 fixes 문서 mems = {플레이어 이름: {nm,en,rn,ren,age,ht,sex,mbti,icon,sec}} · 페어는 prof = {a,b}
function jgDraft(f){if(!S.jgDraftF||S.jgDraftF!==f||!S.jgDraft){const d=jgDoc(f),F=d.fields&&d.fields.length?d.fields:JG_F0;S.jgDraftF=f;
  if(jgPair(f)){const [A,B]=jgSides(f);S.jgDraft=JSON.parse(JSON.stringify({scan:d.scan!==false,font:d.font||{},banner:d.banner||null,rel:d.rel||"",colors:d.colors||{},fields:F,prof:{a:{own:A.own,...(d.prof||{}).a},b:{own:B.own,...(d.prof||{}).b}}}));}
  else{const m=d.mems||{},prof={};fxMembers(f).forEach(p=>prof[p.n]={...(m[p.n]||{})});S.jgDraft=JSON.parse(JSON.stringify({scan:d.scan!==false,font:d.font||{},banner:d.banner||null,rel:d.tag||"",colors:d.colors||{},fields:F,prof}));}}
  return S.jgDraft;}
// 프로필 한 사람 고치는 칸 (아래 수정 칸 · 프로필 창 둘 다 써요)
function jgPfHTML(f,D,key,s){const pair=jgPair(f),P=fixPeopleList(f),ppl=P.map(p=>p.n);const q=D.prof[key]||{},v=k=>esc(q[k]||""),pp=P.find(x=>x.n===key);return `<div class="jgpf ${pair?key:""}"${pp?` style="--c:${fixC(pp.c)}"`:""}><div class="pft">${pair?`<b>${key.toUpperCase()} 캐릭터 프로필</b><select data-jgp="${key}.own">${ppl.map(n=>`<option${n===q.own?" selected":""}>${esc(n)}</option>`).join("")}</select>`:`<b>${esc(s.nm)}</b><small>${esc(key)}</small>`}</div>
    <div class="pfg">${isNF()?`<div class="pimgs plist">${[["icon","두상","동그란 아이콘 · 목록·타임라인에 쓰여요"],["bust","흉상","프로필 창 두상 칸 · 오른쪽 아래에 겹쳐요"],["cut","기본 전신","프로필 창 왼쪽 큰 그림 · 투명 PNG"]].map(([fl,t,d])=>`<div class="pr"><span class="th">${q[fl]?.u?`<img src="${esc(q[fl].u)}" alt="">`:"<i>＋</i>"}</span><span class="tx"><b>${t}</b><small>${d}</small></span><label class="pb">${q[fl]?.u?"바꾸기":"올리기"}<input type="file" accept="image/*" hidden data-jgimg="${key}.${fl}"></label>${q[fl]?.u?`<button type="button" class="pdl" data-jgimgx="${key}.${fl}">빼기</button>`:""}</div>`).join("")}</div>`:`<div class="pimgs"><label class="pi">${q.icon?.u?`<img src="${esc(q.icon.u)}">`:`<span class="ph">＋</span>`}<small>두상 · 아이콘</small><input type="file" accept="image/*" hidden data-jgimg="${key}.icon"></label>
      <label class="pi bustbg">${q.bust?.u?`<img src="${esc(q.bust.u)}">`:`<span class="ph mid">＋</span>`}<small>흉상</small><input type="file" accept="image/*" hidden data-jgimg="${key}.bust"></label>
      <label class="pi cutbg">${q.cut?.u?`<img src="${esc(q.cut.u)}">`:`<span class="ph tall">＋</span>`}<small>${isNF()?"기본 전신":"전신"} (투명 PNG)</small><input type="file" accept="image/*" hidden data-jgimg="${key}.cut"></label>
      ${isNF()?"":(q.cuts||[]).map((x,j)=>`<span class="pi cutbg more"><img src="${esc(x.u)}"><small>전신 ${j+2}</small><button type="button" class="pix" data-jgcutx="${key}|${j}" title="빼기">✕</button></span>`).join("")}
      ${isNF()?"":`<label class="pi cutbg add"><span class="ph tall">＋</span><small>전신 더</small><input type="file" accept="image/*" hidden data-jgimg="${key}.cuts"></label>`}</div>`}
    <div class="pff"><label class="pfchk"><input type="checkbox" data-jgnm="${esc(key)}"${pfUseNm(q)?" checked":""}> 이명 사용 <small>· 끄면 본명이 메인 이름으로 떠요</small></label><div class="f2"><span>이명<input data-jgp="${key}.nm" value="${v("nm")}"></span><span>이명 영문<input data-jgp="${key}.en" value="${v("en")}"></span></div>
      <div class="f2"><span>본명<input data-jgp="${key}.rn" value="${v("rn")}"></span><span>본명 영문<input data-jgp="${key}.ren" value="${v("ren")}"></span></div>
      ${pair?"":`<div class="f1"><span>멤버 색 <small>· 세션 로그·타임라인 색</small><label class="mcol"><input type="color" data-jgmc="${esc(key)}" value="${esc((D.colors||{})["m:"+key]||(pp?fixC(pp.c):"#888888"))}"><code>${esc(((D.colors||{})["m:"+key]||(pp?fixC(pp.c):"")).toUpperCase())}</code></label></span></div>`}<div class="f4"><span>나이<input data-jgp="${key}.age" value="${v("age")}"></span><span>키<input data-jgp="${key}.ht" value="${v("ht")}"></span><span>성별<input data-jgp="${key}.sex" value="${v("sex")}"></span><span>MBTI<input data-jgp="${key}.mbti" value="${v("mbti")}"></span></div>
      <div class="f3">${[0,1,2].map(j=>`<span>클래스${j+1}<input data-jgcls="${esc(key)}|${j}" value="${esc((q.cls||[])[j]||"")}"></span>`).join("")}</div>
      <div class="f1 say"><span>한마디<input data-jgp="${key}.say" value="${v("say")}" placeholder="프로필 그림 위에 크게 들어가요"></span></div>
</div></div>
    <div class="pfs">${D.fields.map((k,i)=>`<div><div class="fh"><b>${esc(k)}</b>${D.fields.length>1?`<button type="button" data-jgfdel="${i}" title="이 항목 지우기 (모두)">✕</button>`:""}</div><textarea rows="3" data-jgsec="${key}|${esc(k)}">${esc((q.sec||{})[k]||"")}</textarea></div>`).join("")}
      <div class="pfetc"><div class="fh"><b>기타사항</b></div>${wedHTML("etc-"+[...String(key)].map(c=>c.charCodeAt(0).toString(36)).join(""),q.etc||"").replace('data-ph="후기를 적어 주세요. 저장하면 이 후기만 따로 볼 수 있는 링크가 생겨요."','data-ph="자유롭게 적어 주세요. 사진도 넣을 수 있어요." data-etced="'+esc(key)+'"')}</div>
      <div class="addf"><input id="jgfnew-${key}" placeholder="새 항목 이름 (예: 능력)"><button type="button" data-jgfadd="${key}">＋ 항목 더하기</button><small>${pair?"양쪽에":"모든 멤버에"} 같이 생겨요</small></div></div></div>`;}
function jgEditHTML(f){const D=jgDraft(f),pair=jgPair(f),[A,B]=jgSides(f),c=D.colors||{},W=fixWord(f),P=fixPeopleList(f);
  const cv=(k,def,lb)=>`<label class="jgsw"><input type="color" data-jgc="${k}" value="${esc(c[k]||def)}"><b>${lb}</b><code>${esc((c[k]||def).toUpperCase())}</code></label>`;
  const ppl=fixPeopleList(f).map(p=>p.n);
  const pf=(key,s)=>jgPfHTML(f,D,key,s);
  return `<section class="jgedit"><div class="eh">${W} 수정 <small>· ${S.canAdmin?"주인":esc(W)+" 비밀번호로 들어온 사람"}</small></div>
    <div class="erow"><label>첫 화면 그림<span>가로로 긴 그림</span></label><label class="eup">${D.banner?.u?"바꾸기":"＋ 올리기"}<input type="file" accept="image/*" hidden data-jgimg="banner"></label>
      ${(()=>{const ims=galAll(galSrcFix(f),1).filter(p=>galT(p)==="img").flatMap(p=>galImgs(p).map(q=>q.o||q.u)).filter(Boolean);return ims.length?`<div class="jgbpick"><span class="tip">또는 갤러리에서</span>${ims.map(u=>`<button type="button" class="${D.banner&&(D.banner.o===u||D.banner.u===u)?"on":""}" data-jgbpick="${esc(u)}"><img src="${esc(u)}" alt="" loading="lazy"></button>`).join("")}</div>`:"";})()}
      ${D.banner?.u?`<span class="eup2">위치 <input type="range" min="0" max="100" value="${+D.banner.y>=0?+D.banner.y:40}" data-jgby></span><button type="button" class="ghost" data-jgbandel>빼기</button>`:""}<span class="tip" id="jgupmsg"></span></div>
    <div class="erow"><label>${pair?"관계 한 줄":"한 줄 문구"}</label><input class="ein" data-jgrel value="${esc(D.rel||"")}" placeholder="${pair?"두 캐릭터가 어떤 사이인지":"이름 아래에 들어가는 한 줄"}"></div>
    <div class="erow"><label>색<span>${pair?"테마 · 글상자 · 캐릭터 2":"테마 · 글상자 · 멤버 색은 세션 로그 색"}</span></label>${cv("bg","#1b1b1c","테마 바탕")}${cv("acc","#efc11a","테마 포인트")}<label class="jgsw${c.box?"":" auto"}"><input type="color" data-jgc="box" value="${esc(c.box||"#ffffff")}"><b>글상자</b><code>${esc(c.box?c.box.toUpperCase():"자동")}</code></label>${c.box?`<button type="button" class="ghost" data-jgboxauto title="바탕색에 맞춰 자동으로">글상자 자동</button>`:""}${pair?cv("a",fixC(A.p?.c)||"#d9577d","A")+cv("b",fixC(B.p?.c)||"#2e9a8c","B"):""}<button type="button" class="ghost" data-jgcreset>기본으로</button><label class="jgscan"><input type="checkbox" data-jgscan${D.scan!==false?" checked":""}> 줄무늬 효과 <span class="tip">첫 화면 그림·바탕의 자글자글한 가로줄</span></label></div>
    ${["ko","en"].map(k=>{const cur=(D.font||{})[k]||JG_FONTS[k][0][0];return `<div class="erow jgfrow"><label>${k==="ko"?"한글 강조 폰트<span>페이지 제목 · 이름 아이콘</span>":"영문 · 숫자 강조 폰트<span>LOG 같은 소제목 · 영문 이명 · 날짜·숫자</span>"}</label><div class="jgfch">${JG_FONTS[k].map(([n,lb,w],i)=>{jgFontLoad(n);return `<button type="button" class="${n===cur?"on":""}" data-jgfont="${k}|${esc(n)}" style="font-family:'${esc(n)}';font-weight:${w}">${esc(lb)}${i?"":"<small>기본</small>"}</button>`;}).join("")}</div></div>`;}).join("")}
    ${typeof isNF==="function"&&isNF()?"":`<div class="jgpfs${pair?"":" fx"}">${pair?pf("a",A)+pf("b",B):fxMembers(f).map(m=>pf(m.n,{nm:m.nm})).join("")}</div>`}<!-- 짭플에선 캐릭터 프로필을 프로필 창에서만 고쳐요 -->
    <div class="eft"><span>비워 둔 칸은 페이지에 안 나와요${pair?" · 이 색은 페어에 묶인 모든 세션 페이지·로그에도 적용돼요":""}</span><button type="button" class="pri" id="jgsave">저장</button></div></section>`;}
async function jgUpImg(f,file){const fk=fixKey(f);if(!S.authUser)await S.auth.signInAnonymously();
  const q=await galPut(fk,file,"jg"+Date.now().toString(36)+rid4());return {u:q.o,o:q.o,p:q.p,op:q.op,w:q.w,h:q.h};}
// 프로필 칸 묶기 · rr = 다시 그리기
function bindJgPf(f,box,D,rr){
  const setPath=(path,val)=>{const [k,fld]=path.split(".");D.prof[k]=D.prof[k]||{};if(val)D.prof[k][fld]=val;else delete D.prof[k][fld];};
  box.querySelectorAll("[data-jgp]").forEach(i=>i.oninput=i.onchange=()=>setPath(i.dataset.jgp,i.value.trim()));
  box.querySelectorAll(".pfetc .wed").forEach(w=>{const ed=w.querySelector("[data-etced]"),k=ed.dataset.etced;bindWed(w,"fx_"+fixKey(f));
    const sync=()=>{D.prof[k]=D.prof[k]||{};const h=cleanHTML(ed.innerHTML);if(ed.textContent.trim()||/<img/i.test(h))D.prof[k].etc=h;else delete D.prof[k].etc;};
    ed.addEventListener("input",sync);new MutationObserver(sync).observe(ed,{childList:true,subtree:true,characterData:true});});
  box.querySelectorAll("[data-jgnm]").forEach(i=>i.onchange=()=>{const k=i.dataset.jgnm;D.prof[k]=D.prof[k]||{};D.prof[k].useNm=i.checked;});
  box.querySelectorAll("[data-jgcls]").forEach(i=>i.oninput=()=>{const [k,j]=i.dataset.jgcls.split("|");D.prof[k]=D.prof[k]||{};const a=(D.prof[k].cls||["","",""]).slice();while(a.length<3)a.push("");a[+j]=i.value.trim();D.prof[k].cls=a;if(!a.some(Boolean))delete D.prof[k].cls;});
  box.querySelectorAll("[data-jgmc]").forEach(i=>i.oninput=()=>{D.colors={...(D.colors||{}),["m:"+i.dataset.jgmc]:i.value};const c=i.nextElementSibling;if(c)c.textContent=i.value.toUpperCase();i.closest(".jgpf")?.style.setProperty("--c",i.value);});
  box.querySelectorAll("[data-jgsec]").forEach(t=>t.oninput=()=>{const [k,fld]=t.dataset.jgsec.split("|");D.prof[k].sec=D.prof[k].sec||{};D.prof[k].sec[fld]=t.value;});
  box.querySelectorAll("[data-jgimgx]").forEach(b=>b.onclick=()=>{const [k,fl]=b.dataset.jgimgx.split(".");if(D.prof[k])delete D.prof[k][fl];rr();});
  box.querySelectorAll("[data-jgcutx]").forEach(b=>b.onclick=()=>{const [k,j]=b.dataset.jgcutx.split("|");const c=(D.prof[k].cuts||[]).slice();c.splice(+j,1);D.prof[k].cuts=c;rr();});
  box.querySelectorAll("[data-jgimg]").forEach(i=>i.onchange=async()=>{const file=i.files[0];i.value="";if(!file)return;const m=$("#jgupmsg");if(m)m.textContent="올리는 중…";
    try{const q=await jgUpImg(f,file),k=i.dataset.jgimg;if(k==="banner")D.banner={...q,y:40};else{const [s,fld]=k.split(".");if(fld==="cuts")D.prof[s].cuts=[...(D.prof[s].cuts||[]),q];else D.prof[s][fld]=q;}rr();}catch(e){toast("그림을 올리지 못했어요");if(m)m.textContent="";}});
  box.querySelectorAll("[data-jgfadd]").forEach(b=>b.onclick=()=>{const i=$("#jgfnew-"+b.dataset.jgfadd),v=(i.value||"").trim();if(!v)return;if(D.fields.includes(v)){toast("이미 있는 항목이에요");return;}D.fields=[...D.fields,v];rr();});
  box.querySelectorAll("[data-jgfdel]").forEach(b=>b.onclick=()=>{const k=D.fields[+b.dataset.jgfdel];confirmBox(`'${k}' 항목을 모두에게서 지울까요? 적어 둔 글도 같이 지워져요.`,"지우기",()=>{D.fields=D.fields.filter(x=>x!==k);Object.keys(D.prof).forEach(s=>{if(D.prof[s]?.sec)delete D.prof[s].sec[k];});rr();});});
}
// 프로필 창에서 저장: 항목 목록 + 프로필만 (첫 화면 그림·색·폰트는 그대로)
async function jgSaveProf(f,D){const clean=JSON.parse(JSON.stringify(D));
  Object.keys(clean.prof).forEach(s=>{const q=clean.prof[s]||{};if(q.sec)Object.keys(q.sec).forEach(k=>{if(!clean.fields.includes(k)||!String(q.sec[k]).trim())delete q.sec[k];});if(q.tags&&!q.tags.some(Boolean))delete q.tags;if(q.cls&&!q.cls.some(Boolean))delete q.cls;});
  await jgPut(f,jgPair(f)?{fields:clean.fields,prof:clean.prof}:{fields:clean.fields,mems:{...(jgDoc(f).mems||{}),...clean.prof},colors:clean.colors||{}});S.jgDraft=null;applyFixColors();}
function bindJgEdit(f){const box=document.querySelector(".jgedit");if(!box)return;const D=jgDraft(f);
  bindJgPf(f,box,D,render);
  const rel=box.querySelector("[data-jgrel]");rel.oninput=()=>D.rel=rel.value;
  box.querySelectorAll("[data-jgc]").forEach(i=>i.oninput=()=>{D.colors={...D.colors,[i.dataset.jgc]:i.value};i.nextElementSibling.nextElementSibling.textContent=i.value.toUpperCase();
    const st=document.body.style,m={bg:"--jbg",acc:"--jacc",a:"--ja",b:"--jb"};if(m[i.dataset.jgc])st.setProperty(m[i.dataset.jgc],i.value);jgTextColor();i.closest(".jgsw").classList.remove("auto");jgBox(D.colors.box,D.colors.bg||st.getPropertyValue("--jbg").trim(),D.colors.acc||st.getPropertyValue("--jacc").trim());});
  const ba=box.querySelector("[data-jgboxauto]");if(ba)ba.onclick=()=>{D.colors={...D.colors};delete D.colors.box;jgColors(f,D.colors);render();};
  box.querySelectorAll("[data-jgfont]").forEach(b=>b.onclick=()=>{const [k,n]=b.dataset.jgfont.split("|");D.font={...(D.font||{}),[k]:n};if(n===JG_FONTS[k][0][0])delete D.font[k];
    box.querySelectorAll(`[data-jgfont^="${k}|"]`).forEach(x=>x.classList.toggle("on",x===b));jgFonts(f,D.font);});
  const sc=box.querySelector("[data-jgscan]");if(sc)sc.onchange=()=>{D.scan=sc.checked;document.body.classList.toggle("jnoscan",!sc.checked);};
  const cr=box.querySelector("[data-jgcreset]");cr.onclick=()=>{D.colors={};jgColors(f,D.colors);render();};
  const by=box.querySelector("[data-jgby]");if(by)by.oninput=()=>{D.banner={...D.banner,y:+by.value};const im=document.querySelector(".jgban img");if(im)im.style.objectPosition=`50% ${by.value}%`;};
  box.querySelectorAll("[data-jgbpick]").forEach(b=>b.onclick=()=>{const u=b.dataset.jgbpick,on=D.banner&&(D.banner.o===u||D.banner.u===u);D.banner=on?null:{u,o:u,y:40};render();});
  const bd=box.querySelector("[data-jgbandel]");if(bd)bd.onclick=()=>{D.banner=null;render();};
  $("#jgsave").onclick=async()=>{const clean=JSON.parse(JSON.stringify(D));
    Object.keys(clean.prof).forEach(s=>{const q=clean.prof[s]||{};if(q.sec)Object.keys(q.sec).forEach(k=>{if(!clean.fields.includes(k)||!String(q.sec[k]).trim())delete q.sec[k];});if(q.tags&&!q.tags.some(Boolean))delete q.tags;});
    const upd=jgPair(f)?{scan:clean.scan!==false,font:clean.font||{},rel:clean.rel||"",colors:clean.colors||{},fields:clean.fields,prof:clean.prof,banner:clean.banner||null}
      :{scan:clean.scan!==false,font:clean.font||{},tag:clean.rel||"",colors:clean.colors||{},fields:clean.fields,mems:{...(jgDoc(f).mems||{}),...clean.prof},banner:clean.banner||null};
    try{await jgPut(f,upd);S.jgEdit=false;S.jgDraft=null;toast("저장했어요");render();}catch(e){writeFail(e);}};}
// ---------- 서브 타임라인 기록 ----------
// 서브 타임라인 기록: 날짜·제목·메모 + 게시물 하나(이미지·텍스트 다) 끼워 넣기 · rec.post={src,id}
function jgRecPost(r,items){return r.post?items.find(p=>p.id===r.post.id&&p.src===r.post.src):null;}
function jgRecBox(f,rec){const w=document.createElement("div");w.className="gedit";const items=galAll(jgSrcs(f),1);
  let pick=rec?.post||null;const today=jgDot(galYmd());
  const tile=p=>{const on=pick&&pick.id===p.id&&pick.src===p.src,t=galT(p),q=galImgs(p)[0];
    return `<button type="button" class="jrt${on?" on":""}${t==="txt"?" tx":""}" data-src="${esc(p.src)}" data-id="${esc(p.id)}">${t==="txt"?`<span class="tt"><b>${esc(p.title||"텍스트")}</b>${esc(String(p.body||"").slice(0,60))}</span>`:`<img src="${esc(q.u||q.o)}" alt="" loading="lazy">${galImgs(p).length>1?`<i>${galImgs(p).length}</i>`:""}`}<span class="cap">${esc(galTitle(p)||GAL_T[t])}<small>${galDate(p.at)}</small></span></button>`;};
  w.innerHTML=`<div class="gebox jgrec"><div class="geh"><b>${rec?"기록 고치기":"기록 더하기"}</b><button type="button" class="x" data-x>✕</button></div>
    <div class="jrf"><label><span>날짜</span><input type="text" id="jrd" value="${esc(rec?.d||today)}" placeholder="2026.06.29"><small>2026.06.29 · 2025.03 처럼</small></label>
      <label class="w"><span>제목</span><input type="text" id="jrt" maxlength="80" value="${esc(rec?.t||"")}" placeholder="그날 있었던 일"></label></div>
    <label class="jrm"><span>메모</span><textarea id="jrn" rows="3" placeholder="(선택)">${esc(rec?.note||"")}</textarea></label>
    <div class="jrh"><b>게시물 끼워 넣기</b><span class="tip">이미지 · 텍스트 중 하나 (다시 누르면 빼기)</span></div>
    <div class="jrgrid">${items.map(tile).join("")||`<span class="tip">아직 게시물이 없어요</span>`}</div>
    <div class="gefoot"><span class="tip" id="jrsel"></span><span style="flex:1"></span><button type="button" class="ghost" data-x>취소</button><button type="button" class="pri" id="jrs">저장</button></div></div>`;
  document.body.appendChild(w);w.querySelectorAll("[data-x]").forEach(b=>b.onclick=()=>w.remove());w.onclick=e=>{if(e.target===w)w.remove();};
  const sel=()=>{const p=pick&&items.find(x=>x.id===pick.id&&x.src===pick.src);w.querySelector("#jrsel").textContent=p?`끼워 넣을 게시물: ${galTitle(p)||GAL_T[galT(p)]}`:"";};sel();
  w.querySelectorAll(".jrt").forEach(b=>b.onclick=()=>{const k={src:b.dataset.src,id:b.dataset.id};const same=pick&&pick.id===k.id&&pick.src===k.src;pick=same?null:k;
    w.querySelectorAll(".jrt").forEach(x=>x.classList.toggle("on",!!pick&&x.dataset.id===pick.id&&x.dataset.src===pick.src));
    if(pick){const p=items.find(x=>x.id===k.id&&x.src===k.src),ti=w.querySelector("#jrt");if(p&&!ti.value.trim())ti.value=galTitle(p);}sel();});
  w.querySelector("#jrs").onclick=async()=>{const d=w.querySelector("#jrd").value.trim(),t=w.querySelector("#jrt").value.trim(),note=w.querySelector("#jrn").value.trim();
    if(!jgNorm(d)){toast("날짜를 2026.06.29 처럼 써 주세요");return;}if(!t&&!note&&!pick){toast("제목이나 메모를 써 주세요");return;}
    const cur=(jgDoc(f).recs||[]).slice(),r={id:rec?.id||Date.now().toString(36)+rid4(),d,t,note,...(pick?{post:pick}:{})};
    const recs=rec?cur.map(x=>x.id===rec.id?r:x):[...cur,r];
    try{await jgPut(f,{recs});w.remove();render();}catch(e){toast("저장하지 못했어요"+(e.code==="permission-denied"?" (페어 비밀번호로 다시 열어 주세요)":""));}};}
function bindJgPage(f){
  const e=$("#jgedit");if(e)e.onclick=()=>{S.jgEdit=!S.jgEdit;S.jgDraft=null;if(!S.jgEdit)jgColors(f);render();if(S.jgEdit)document.querySelector(".jgedit")?.scrollIntoView({block:"start",behavior:"smooth"});};
  if(S.jgEdit)bindJgEdit(f);
  document.querySelectorAll("[data-jgtl]").forEach(b=>b.onclick=()=>{S.jgTl=b.dataset.jgtl;render();});
  document.querySelectorAll("[data-jgfold]").forEach(b=>b.onclick=()=>{S.jgAll={...(S.jgAll||{}),[b.dataset.jgfold]:!(S.jgAll||{})[b.dataset.jgfold]};render();});
  // 타임라인 높이를 LOG에 맞춰 접기 (한 줄로 쌓이는 모바일은 560px)
  {const tl=document.querySelector(".jgtl"),lg=document.querySelector(".jglog"),key=S.jgTl||"main";
    if(tl&&lg&&!(S.jgAll||{})[key]){const two=getComputedStyle(tl.parentElement).gridTemplateColumns.split(" ").length>1,cap=two?Math.max(lg.offsetHeight,380):560;
      if(tl.scrollHeight>cap+60){tl.style.maxHeight=cap+"px";tl.classList.add("clamp");const n=tl.querySelectorAll(".tl>li:not(.m)").length;
        const b=document.createElement("button");b.type="button";b.className="jgmore";b.textContent="▾ 타임라인 더 보기";b.onclick=()=>{S.jgAll={...(S.jgAll||{}),[key]:true};render();};tl.appendChild(b);}}}
  const ar=$("#jgaddrec");if(ar)ar.onclick=()=>jgRecBox(f);
  document.querySelectorAll("[data-jgrece]").forEach(b=>b.onclick=()=>jgRecBox(f,(jgDoc(f).recs||[]).find(r=>r.id===b.dataset.jgrece)));
  document.querySelectorAll("[data-jgrecx]").forEach(b=>b.onclick=()=>confirmBox("이 기록을 지울까요?","지우기",async()=>{const recs=(jgDoc(f).recs||[]).filter(r=>r.id!==b.dataset.jgrecx);
    try{await jgPut(f,{recs});render();}catch(err){toast("지우지 못했어요");}}));
  document.querySelectorAll(".jgtl [data-gal]").forEach(x=>x.onclick=ev=>{ev.preventDefault();galOpenAt(x.dataset.gal);});
  if(S.db)bindGal(jgSrcs(f));
  {const u=$("#jgunlock");if(u)u.onsubmit=ev=>{ev.preventDefault();fixUnlock(f,$("#jgpw").value.trim(),$("#jgmsg"));};}
  document.querySelectorAll("[data-fxguest]").forEach(b=>b.onclick=()=>{fxSetGuest(f);render();window.scrollTo(0,0);});
  bindFixAcc(f);
}
// 바탕색 밝기에 맞춰 글자색
function jgTextColor(){const st=document.body.style,bg=(st.getPropertyValue("--jbg")||"#1b1b1c").trim();const m=bg.match(/^#?([0-9a-f]{6})$/i);let lum=0.1;
  if(m){const n=parseInt(m[1],16),r=(n>>16)/255,g=(n>>8&255)/255,b=(n&255)/255;lum=0.2126*r+0.7152*g+0.0722*b;}
  st.setProperty("--jtx",lum>0.55?"#141414":"#f1efe9");st.setProperty("--jdk",lum>0.55?"1":"0");}
// 페어·고정탁 캐릭터 색 = 그 페이지 테마 색 (페어는 A·B 색, 고정탁은 멤버 색) · 모든 세션 화면·정산에서 같은 색으로
function fixMemberColors(f){const out={};try{const d=jgDoc(f);
    if(d.prof&&!d.mems){const c=d.colors||{},sd=jgSides(f);sd.forEach((s,i)=>{if(!s.own)return;const v=(i?c.b:c.a)||(s.p&&fixC(s.p.c));if(v)out[String(s.own).trim().toLowerCase()]=cssC(v);});}
    else fxMembers(f).forEach(m=>{if(m.n&&m.c)out[String(m.n).trim().toLowerCase()]=cssC(m.c);});}catch(e){}
  return out;}
function applyFixColors(){if(!S.db||!S.scens)return false;let ch=false;const fs=new Set(S.scens.map(sc=>fixOfScen(sc)).filter(Boolean));
  fs.forEach(f=>{const M=fixMemberColors(f);if(!Object.keys(M).length)return;
    S.scens.forEach(sc=>{if(fixOfScen(sc)!==f)return;(sc.sp||[]).forEach(p=>{if(p.k===gmKey(sc)&&!p.ch)return;const n=String(pcSplit(p.name||"").name).trim().toLowerCase(),v=M[n];if(v&&p.c!==v){p.c=v;ch=true;}});});});
  return ch;}
