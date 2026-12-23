// 페어·고정탁 페이지 · 넷플릭스식 (시안 미리보기: #nf-코드)
// 어두운 바탕 고정 · 첫 화면 그림 + 왼쪽 큰 제목 + 출연 · 아래로 프로필 / 이야기 / 타임라인 / 포스트
// 타임라인·포스트·수정·비밀번호는 지금 페어·고정탁 부품을 그대로 써요
const NF_BG="#141414";
function nfStories(f,data){const out=[],seen=new Set();
  data.gs.slice().sort((a,b)=>(b.last||b.days.at(-1)?.day||"").localeCompare(a.last||a.days.at(-1)?.day||"")).forEach(g=>{const c=g.sc.camp&&campById(g.sc.camp);
    if(c){if(seen.has(c.id))return;seen.add(c.id);const es=campEps(c),gs=data.gs.filter(x=>x.sc.camp===c.id),ds=gs.flatMap(x=>x.days.map(d=>d.day)).filter(Boolean).sort(),cm=isCamp(c),done=!cm&&!!c.done;
      const fin=es.filter(e=>e.done||done).length;out.push({href:"#g-"+c.id,name:c.name,cv:(campCover(c,es)||{}).u||"",tag:cm?"캠프":`캠페인 · ${done?"완주":"진행 중"}`,sub:`${es.filter(e=>!e.gaiden).length}편${ds.length?" · "+jgDot(ds[0].slice(5))+(ds.length>1?" – "+jgDot(ds.at(-1).slice(5)):""):""}`,pg:es.length?Math.round(fin/es.length*100):0,k:ds[0]||""});}
    else{const d0=g.days[0]?.day||"",dl=g.last||d0;out.push({href:"#c-"+g.sc.id,name:g.sc.name,cv:(coverOf(g.sc)||{}).u||"",tag:"",sub:`${g.days.length}세션${d0?" · "+jgDot(d0.slice(5))+(dl&&dl!==d0?" – "+jgDot(dl.slice(5)):""):""}`,pg:g.sc.done||g.days.length?100:0,k:d0});}});
  return out;}
// 들어오는 문: 비밀번호를 아직 안 넣은 사람 · 멤버는 누구인지 고르고 비밀번호, 외부인은 비밀번호 없이 둘러보기 (탭을 닫을 때까지 기억)
function fxGuest(f){try{return (JSON.parse(sessionStorage.getItem("fxGuest")||"[]")).includes(fixKey(f));}catch(e){return !!(S.fxGuestMem||{})[fixKey(f)];}}
function fxSetGuest(f){S.fxGuestMem=S.fxGuestMem||{};S.fxGuestMem[fixKey(f)]=1;try{const L=JSON.parse(sessionStorage.getItem("fxGuest")||"[]");if(!L.includes(fixKey(f)))L.push(fixKey(f));sessionStorage.setItem("fxGuest",JSON.stringify(L));}catch(e){}}
// 밝게/어둡게: 브라우저마다 기억 · 처음엔 휴대폰은 폰 설정을 따르고 컴퓨터는 어둡게
function nfLightPref(){try{const v=localStorage.getItem("nfLight");if(v==="1"||v==="0")return v==="1";}catch(e){}
  return !!(window.matchMedia&&matchMedia("(pointer:coarse)").matches&&matchMedia("(prefers-color-scheme: light)").matches);}
document.documentElement.classList.toggle("nf-light",nfLightPref());
function nfLightBtn(){let b=document.querySelector(".nflt");if(b)return;const on=()=>document.documentElement.classList.contains("nf-light");
  b=document.createElement("button");b.type="button";b.className="nflt";const lab=()=>{b.textContent=on()?"☾":"☀";b.title=b.ariaLabel=on()?"어둡게 보기":"밝게 보기";};lab();
  b.onclick=()=>{const v=!on();document.documentElement.classList.toggle("nf-light",v);try{localStorage.setItem("nfLight",v?"1":"0");}catch(e){}lab();};document.body.appendChild(b);}
function nfGateHTML(f,mem,pair,ban){const W=fixWord(f),ext=S.fxPick==="ext";
  return `<div class="nfx nfgate">${ban?.u?`<div class="bg"><img src="${esc(ban.u)}" alt="" style="object-position:50% ${+ban.y>=0?ban.y:40}%"></div>`:""}
    <div class="gcard"><div class="k">${esc(W)}${pair?"":` · ${mem.length}명`}</div><h1>${esc(f)}</h1>
      ${pair?`<p>페어 비밀번호를 넣고 들어가요.</p>`:`<p>누구로 들어갈지 고르고 비밀번호를 넣어요.</p><div class="fxpk">${mem.map(m=>`<button type="button" class="${S.fxPick===m.n?"on":""}" data-fxpick="${esc(m.n)}" style="--c:${cssC(m.c)}">${m.q.icon?.u?`<img src="${esc(m.q.icon.u)}" alt="">`:"<i></i>"}<span><b>${esc(m.nm)}</b><small>${esc(m.n)}</small></span></button>`).join("")}<button type="button" class="ext" data-fxpick="ext"><span><b>외부인</b><small>비밀번호 없이 바로 들어가기</small></span></button></div>`}
      <form class="pwrow" id="jgunlock"><input type="text" id="jgpw" placeholder="${esc(W)} 비밀번호" autocomplete="off" autocapitalize="off" spellcheck="false"><button class="pri">들어가기</button></form>
      ${pair?`<button type="button" class="ghost gext2" data-fxguest>외부인으로 둘러보기</button>`:""}
      <div class="tip" id="jgmsg"></div></div></div>`;}
function nfPageHTML(f){const pair=jgPair(f),d=jgDoc(f),fields=d.fields&&d.fields.length?d.fields:JG_F0,data=jgFixData(f),ban=d.banner,W=fixWord(f);
  const srcs=jgSrcs(f),items=galAll(srcs,1),postsH=S.db?galHTML(srcs,{newest:1,title:"포스트",en:"POSTS"}):"";
  const sys=(()=>{const c={};data.gs.forEach(g=>{const x=sysLabel(effSys(g.sc)||"");if(x)c[x]=(c[x]||0)+1;});return Object.keys(c).sort((a,b)=>c[b]-c[a])[0]||"";})();
  let mem=[];if(pair){const [A,B]=jgSides(f);mem=[A,B].map(s=>({nm:s.nm,en:s.en,q:s.pr,own:s.own,c:s.key==="a"?"var(--ja)":"var(--jb)",n:s.own}));}
  else mem=fxMembers(f).map(m=>({...m,own:m.n}));
  const last=data.days.at(-1),lastG=last?data.gs.find(g=>g.days.some(x=>x.day===last)):null,code=fixCode(f)||encodeURIComponent(f);
  const meta=[last?`<span class="new">최근 세션 ${esc(jgDot(last.slice(5)))}</span>`:"",data.days.length?`<span>${esc(jgDot(data.days[0]).slice(0,7))} –</span>`:"",sys?`<span class="bx">${esc(sys)}</span>`:"",`<span>이야기 ${data.stories}</span>`,`<span>세션 ${data.days.length}</span>`,data.days.length?`<span>함께한 날 ${jgDaysSince(data.days[0])}</span>`:""].join("");
  const line=pair?d.rel:d.tag;
  const right=`<div class="nfcast">${mem.map(m=>`<button type="button" data-nfprof="${esc(m.n)}" style="--c:${cssC(m.c)}">${m.q.icon?.u?`<img src="${esc(m.q.icon.u)}" alt="">`:`<i>${esc(m.nm.slice(0,1))}</i>`}<b>${esc(m.nm)}</b><small>${esc(m.n)}</small><em>프로필 ›</em></button>`).join("")}</div>`;
  if(jgRO(f)&&!fxGuest(f))return nfGateHTML(f,mem,pair,ban);
  const st=nfStories(f,data);
  return `<div class="jgp nfx${pair?" pair":""}">
    <section class="nfhero">${ban?.u?`<img class="bg" src="${esc(ban.u)}" alt="" style="object-position:50% ${+ban.y>=0?+ban.y:40}%">`:`<div class="bg empty"></div>`}
      <div class="nfin"><div class="tag">${pair?`페어 · ${esc(mem[0].en)} × ${esc(mem[1].en)}`:`고정탁 · ${mem.length}명`}</div><h1>${esc(f)}</h1>
        <div class="meta">${meta}</div>${line?`<p>${esc(line)}</p>`:""}
        <div class="btns">${lastG?`<a class="b1" href="#c-${esc(lastG.sc.id)}">▶ 최근 로그</a>`:""}<button type="button" class="b2" data-nfup>＋ 포스트 올리기</button></div></div>
      ${right}</section>
    <div class="nfrow nfcastrow"><h3>출연</h3><div class="nfcastr">${mem.map(m=>`<button type="button" data-nfprof="${esc(m.n)}" style="--c:${cssC(m.c)}">${m.q.icon?.u?`<img src="${esc(m.q.icon.u)}" alt="">`:`<i>${esc([...m.nm][0])}</i>`}<span><b>${esc(m.nm)}</b><small>${esc([m.en&&m.en!==m.nm?m.en:"",m.own].filter(Boolean).join(" · "))}</small></span><em>›</em></button>`).join("")}</div></div>
    <div class="nfrow"><h3>${pair?"함께한 이야기":"이야기"} <small>${st.length} · 최신순</small><span class="nfh">${st.length>4?`<button type="button" data-nfall="st">${(S.nfAll||{}).st?"접기 ▴":"모두 보기 ›"}</button>`:""}${st.length?`<a href="#mb-f-${esc(code)}">📖 리플레이북 합본</a>`:""}${S.canWrite?`<a href="#up-f-${esc(code)}">＋ 세션 올리기</a>`:""}</span></h3>
      ${st.length?`<div class="nfscr${(S.nfAll||{}).st?" all":""}"><button type="button" class="nfarw l" data-nfarw="-1" aria-label="이전">‹</button><div class="nfcards">${st.map(s=>`<a class="nfcd" href="${esc(s.href)}">${s.cv?`<img src="${esc(s.cv)}" alt="" loading="lazy">`:""}${s.tag?`<span class="tp">${esc(s.tag)}</span>`:""}<b>${esc(s.name)}</b><small>${esc(s.sub)}</small><span class="pg"><i style="width:${s.pg}%"></i></span></a>`).join("")}</div><button type="button" class="nfarw r" data-nfarw="1" aria-label="다음">›</button></div>`:`<div class="empty">아직 세션이 없어요</div>`}</div>
    <div class="nfrow nfsplit nfrelrow">${nfRelHTML(f)}<div class="nftl">${jgTimelineHTML(f,data,items).replace("<h4>TIMELINE","<h4>타임라인")}</div></div>
    <div class="nfrow nfposts${(S.nfAll||{}).po?" all":""}">${postsH}</div>
    <div class="nfrow nfend">
      ${jgCanEdit(f)?`<div class="jgtop jgbot"><a class="ghost ownonly" href="#">← 첫 화면</a>${isNF()||isAX()?"":`<a class="ghost" href="#f-${esc(code)}">지금 디자인으로 보기</a>`}<span style="flex:1"></span><button type="button" class="jged" id="jgedit">${S.jgEdit?"✕ 수정 닫기":`✎ ${W} 수정`}</button></div>`:""}
      ${S.jgEdit&&jgCanEdit(f)?jgEditHTML(f):""}
      ${fixAccHTML(f)}${jgRO(f)?(pair?`<div class="sc-sec fxacc jgacc"><h4 data-en="ACCESS">페어 비밀번호</h4><div class="tip">페어 비밀번호를 넣으면 글을 올리고, 기록을 더하고, 댓글을 달 수 있어요.</div><form class="pwrow" id="jgunlock"><input type="text" id="jgpw" placeholder="페어 비밀번호" autocomplete="off" autocapitalize="off" spellcheck="false"><button class="pri">열기</button></form><div class="tip" id="jgmsg"></div></div>`
        :`<div class="sc-sec fxacc jgacc"><h4 data-en="ACCESS">고정탁 비밀번호</h4><div class="tip">누구로 들어갈지 고르고 비밀번호를 넣어요.</div><div class="fxpk">${mem.map(m=>`<button type="button" class="${S.fxPick===m.n?"on":""}" data-fxpick="${esc(m.n)}" style="--c:${cssC(m.c)}">${m.q.icon?.u?`<img src="${esc(m.q.icon.u)}" alt="">`:"<i></i>"}<span><b>${esc(m.nm)}</b><small>${esc(m.n)}</small></span></button>`).join("")}</div><form class="pwrow" id="jgunlock"><input type="text" id="jgpw" placeholder="고정탁 비밀번호" autocomplete="off" autocapitalize="off" spellcheck="false"><button class="pri">열기</button></form><div class="tip" id="jgmsg"></div></div>`):""}
    </div></div>`;}
// 포스트 카드의 세션 이름: 그림 위 딱지 → 캡션 맨 위 줄 (좁아도 안 잘리게)
function nfFromToCap(){document.querySelectorAll(".nfposts .galg figure,.axposts .galg figure").forEach(fg=>{const fr=fg.querySelector(".im>.from"),cap=fg.querySelector("figcaption");if(fr&&cap)cap.prepend(fr);});}
// 프로필 모달 (첫 화면 아이콘을 누르면)
function nfMem(f){if(jgPair(f)){const [A,B]=jgSides(f);return [A,B].map(s=>({pk:s.key,n:s.own||s.key,nm:s.nm,en:s.en,q:s.pr,own:s.own,c:s.key==="a"?"var(--ja)":"var(--jb)"}));}return fxMembers(f).map(m=>({...m,pk:m.n,own:m.n}));}
// 프로필 창 아래 전신 줄: 첫 장은 '기본 전신'(프로필 수정 칸에서 넣어요) · 그 뒤는 프로필 수정 중에만 ＋로 더하고 이름을 붙이고 ✕로 빼요
function nfShotsHTML(q,ed){const fulls=[q.cut,...(q.cuts||[])].filter(x=>x&&x.u);if(!(fulls.length>1||ed&&q.cut?.u))return "";const sel=Math.min(S.nfShot||0,fulls.length-1);
  return `<div class="shots${ed?" ed":""}">${fulls.map((x,j)=>`<div class="shw${j===sel?" on":""}"><button type="button" class="${j===sel?"on":""}" data-shot="${j}" data-u="${esc(x.u)}" title="${esc(j?x.n||"전신 "+(j+1):"기본 전신")}"><img src="${esc(x.u)}" alt=""><span${ed&&j?` data-shotnm="${j-1}" title="눌러서 이름 바꾸기"`:""}>${esc(j?x.n||"전신 "+(j+1):"기본 전신")}</span></button>${ed&&j?`<button type="button" class="shx" data-shotx="${j-1}" title="이 전신 빼기" aria-label="빼기">✕</button>`:""}</div>`).join("")}${ed?`<label class="shadd" title="전신 추가"><span>＋</span><small>전신 추가</small><input type="file" accept="image/*" hidden data-shotadd></label>`:""}</div>`;}
function nfShotsBind(el,f,P,redraw){
  el.querySelectorAll("[data-shot]").forEach(b=>b.onclick=ev=>{if(ev.target.closest(".edit"))return;ev.stopPropagation();S.nfShot=+b.dataset.shot;const im=el.querySelector(".pic>img.mainimg");if(im)im.src=b.dataset.u;el.querySelectorAll(".shw").forEach(w=>w.classList.toggle("on",w.contains(b)));el.querySelectorAll("[data-shot]").forEach(x=>x.classList.toggle("on",x===b));});
  if(!P)return;
  const ad=el.querySelector("[data-shotadd]");if(ad)ad.onchange=async()=>{const file=ad.files[0];if(!file)return;try{toast("올리는 중…",1500);const r=await jgUpImg(f,file);P.cuts=[...(P.cuts||[]),{...r,n:"전신 "+((P.cuts||[]).length+2)}];S.nfShot=P.cuts.length;redraw();setTimeout(()=>el.querySelector(`[data-shotnm="${P.cuts.length-1}"]`)?.click(),60);}catch(e){toast("그림을 올리지 못했어요");}};
  el.querySelectorAll("[data-shotx]").forEach(b=>b.onclick=ev=>{ev.stopPropagation();const j=+b.dataset.shotx;P.cuts=(P.cuts||[]).filter((_,k)=>k!==j);if(!P.cuts.length)delete P.cuts;S.nfShot=0;redraw();});
  el.querySelectorAll("[data-shotnm]").forEach(sp=>sp.onclick=ev=>{if(!sp.closest(".shw.on"))return;ev.stopPropagation();if(sp.isContentEditable)return;const j=+sp.dataset.shotnm,old=sp.textContent;sp.contentEditable="true";sp.classList.add("edit");sp.focus();document.getSelection().selectAllChildren(sp);
    const done=ok=>{if(!sp.isContentEditable)return;sp.contentEditable="false";sp.classList.remove("edit");const v=sp.textContent.trim().slice(0,20);if(!ok||!v){sp.textContent=old;return;}sp.textContent=v;P.cuts[j]={...P.cuts[j],n:v};};
    sp.onkeydown=e=>{if(e.key==="Enter"){e.preventDefault();done(true);}else if(e.key==="Escape"){e.stopPropagation();done(false);}};sp.onblur=()=>done(true);});}
// AU 프로필: 고정탁·페어마다 AU 목록(aus) · 멤버 프로필 안 au[AU] 에 바뀐 칸만 · 비운 칸은 기본 프로필 그대로
function auMerge(q,o){const r={...(q||{})};delete r.au;["icon","bust","cut","cuts"].forEach(k=>delete r[k]);/* 그림은 AU 것만 (기본 전신이 섞여 나오지 않게) */
  // 이름은 한 묶음: AU에 이명이나 본명을 하나라도 적었으면 이름 칸은 AU 것만 써요 (비운 이명에 기본 이명이 섞이지 않게)
  {const oo=o||{};if(String(oo.nm||"").trim()||String(oo.rn||"").trim()){["nm","en","rn","ren"].forEach(k=>{r[k]=String(oo[k]||"").trim();});r.useNm=String(oo.nm||"").trim()?!!oo.useNm||!String(oo.rn||"").trim():false;}}Object.keys(o||{}).forEach(k=>{const v=o[k];if(v==null)return;
  if(k==="sec"){r.sec={...((q||{}).sec||{})};Object.keys(v).forEach(x=>{if(String(v[x]||"").trim())r.sec[x]=v[x];});return;}
  if(typeof v==="string"&&!v.trim())return;if(Array.isArray(v)&&!v.some(Boolean))return;if(v&&typeof v==="object"&&!Array.isArray(v)&&!v.u)return;r[k]=v;});return r;}
function nfAus(f){return (jgDoc(f).aus||[]).filter(a=>a&&a.id);}
function nfModalOpen(f,n){const d=jgDoc(f),fields=d.fields&&d.fields.length?d.fields:JG_F0,M=nfMem(f),i=Math.max(0,M.findIndex(m=>m.n===n)),m0=M[i],AUS=nfAus(f);
  if(S.nfAuFor!==f){S.nfAu="";S.nfAuFor=f;}const au=AUS.find(a=>a.id===S.nfAu)?S.nfAu:"";
  const auq=au?auMerge(m0.q,((m0.q||{}).au||{})[au]):null,m=au?{...m0,q:auq,nm:pfMain(auq,m0.nm),en:pfMainEn(auq,m0.en)}:m0,q=m.q||{};
  document.querySelector(".nfmodal")?.remove();
  // 전신은 여러 장일 수 있어요 (cut + cuts) · 흉상·두상은 오른쪽에 같이
  const fulls=[q.cut,...(q.cuts||[])].filter(x=>x&&x.u);if(S.nfShotFor!==f+"|"+n){S.nfShot=0;S.nfShotFor=f+"|"+n;}const main=fulls[Math.min(S.nfShot||0,Math.max(0,fulls.length-1))]||q.bust||q.icon||null,dl=[q.age&&(/\D/.test(q.age)?q.age:q.age+"세"),q.ht&&(/\D/.test(q.ht)?q.ht:q.ht+"cm"),q.sex,q.mbti].filter(Boolean);
  const side=[[q.icon,"두상","face"]].filter(x=>x[0]&&x[0].u&&x[0]!==main);/* 흉상은 왼쪽 그림 아래에 크게 겹쳐요 */
  const el=document.createElement("div");el.className="nfmodal";el.style.setProperty("--c",m.c);
  el.innerHTML=`<div class="box" role="dialog" aria-label="${esc(m.nm)} 프로필"><button type="button" class="x" aria-label="닫기">✕</button>
    <div class="pic${fulls.length?" cut":""}${q.bust?.u&&main!==q.bust?" hasbust":""}">${main?`<img class="mainimg" src="${esc(main.u)}" alt="">`:`<i>${esc([...(m.nm||"?")][0])}</i>`}${q.bust?.u&&main!==q.bust?`<img class="bustov" src="${esc(q.bust.u)}" alt="">`:""}${nfShotsHTML(q,false)}</div>
    <div class="info">${jgCanEdit(f)?`<button type="button" class="nfpfed-b" data-nfed title="프로필 수정" aria-label="프로필 수정">✎</button>`:""}${AUS.length||jgCanEdit(f)?`<button type="button" class="nfau-b${au?" on":""}${jgCanEdit(f)?"":" solo"}" data-nfau title="AU 프로필" aria-label="AU 프로필">✦</button>`:""}${q.say?`<div class="ptop"><div class="say">“&nbsp;${esc(q.say)}&nbsp;”</div></div>`:""}${side.length?`<div class="busts">${side.map(([x,lab,k])=>`<figure class="${k}"><img src="${esc(x.u)}" alt=""><figcaption>${lab}</figcaption></figure>`).join("")}</div>`:""}<div class="phd"><div class="pht"><div class="tag">${esc(m.en||"")}</div><h2>${esc(m.nm)}${au?`<span class="aubadge">AU</span>`:""}</h2>${pfUseNm(q)?(q.rn||q.ren?`<div class="rn">${[q.rn,q.ren].filter(Boolean).map(esc).join(" · ")}</div>`:""):(q.nm||q.en)&&q.rn?`<div class="rn">${[q.nm,q.en].filter(Boolean).map(esc).join(" · ")}</div>`:""}${(q.cls||[]).some(Boolean)?`<div class="cls">${q.cls.filter(Boolean).map(esc).join(" · ")}</div>`:""}
      <div class="meta">${dl.map(x=>`<span>${esc(x)}</span>`).join("")}${m.own?`<span class="own">플레이어 ${esc(m.own)}</span>`:""}</div>
      ${!jgPair(f)&&(q.tags||[]).length?`<div class="tags">${q.tags.slice(0,5).map(t=>`<span>${esc(t)}</span>`).join("")}</div>`:""}</div></div>
      ${fields.filter(k=>(q.sec||{})[k]).map(k=>`<h4>${esc(k)}</h4><p>${esc(q.sec[k]).replace(/\n/g,"<br>")}</p>`).join("")}${q.etc?`<h4>기타사항</h4><div class="etc rv-body rich">${richView(q.etc)}</div>`:""}${au?(()=>{const ids=((d.ausc||{})[au]||[]),L=ids.map(scenById).filter(Boolean);return L.length?`<div class="auses"><h4>이 AU의 세션</h4><div class="l">${L.map(sc=>{const cv=coverOf(sc),cu=cv&&(cv.u||(typeof cv==="string"?cv:""));return `<a href="#c-${esc(sc.id)}">${cu?`<img src="${esc(cu)}" alt="" style="object-position:50% ${cv&&+cv.y>=0?cv.y:40}%">`:`<span class="th" style="${nfGrad(sc.name)}"></span>`}<span><b>${esc(sc.name)}</b><small>${esc([effSys(sc)?sysLabel(effSys(sc)):"",(sc.pdays||[]).length?(sc.pdays||[]).length+"세션":""].filter(Boolean).join(" · "))}</small></span></a>`;}).join("")}</div></div>`:"";})():""}</div>
    </div>`;
  document.body.appendChild(el);document.body.classList.add("nfmodal-on");
  // 뒤로가기로 닫혀요: 열 때 기록을 하나 쌓고, ✕로 닫으면 그 기록을 되돌려요 (다시 여는 경우 keep)
  if(!(history.state&&history.state.nfm))try{history.pushState(Object.assign({},history.state,{nfm:1}),"",location.href);}catch(e){}
  const close=(keep,fromPop)=>{el.remove();document.body.classList.remove("nfmodal-on");document.removeEventListener("keydown",esc_);S.nfmClose=null;
    if(!keep&&!fromPop&&history.state&&history.state.nfm)try{history.back();}catch(e){}};
  S.nfmClose=close;if(!S.nfmPop){S.nfmPop=1;addEventListener("popstate",()=>{if(S.nfmClose&&!(history.state&&history.state.nfm))S.nfmClose(false,true);});}const esc_=e=>{if(e.key==="Escape")close();};
  // 프로필 수정: 오른쪽 칸이 이 사람 고치는 칸으로 바뀌어요 (아래 고정탁 수정과 같은 칸)
  const edit=()=>{const D0=jgDraft(f),info=el.querySelector(".info");el.classList.add("editing");
    // AU를 보고 있으면 그 AU 프로필을 고쳐요 (같은 칸 · 저장은 같이)
    const B=D0.prof[m.pk]=D0.prof[m.pk]||{};let PA=null;if(au){B.au=B.au||{};PA=B.au[au]=B.au[au]||{};}
    const D=au?new Proxy(D0,{get:(t,k)=>k==="prof"?{...t.prof,[m.pk]:PA}:t[k],set:(t,k,v)=>{t[k]=v;return true;}}):D0;
    if(au&&!S.nfAuD)S.nfAuD={aus:JSON.parse(JSON.stringify(AUS)),ausc:JSON.parse(JSON.stringify(d.ausc||{}))};const AD=S.nfAuD,A0=au&&AD.aus.find(a=>a.id===au);
    const fsc=S.scens.filter(x=>fixOfScen(x)===f).sort((a,b)=>String(b.lastDay||"").localeCompare(String(a.lastDay||"")));
    info.innerHTML=`<div class="nfpfed"><div class="hd"><b>${esc(m.nm)} ${au?"AU ":""}프로필 수정</b><span class="tip" id="jgupmsg"></span></div>
      ${au?`<div class="auedit"><label><span>AU 이름</span><input id="auname" value="${esc(A0?A0.name:"")}" maxlength="30"></label><div class="ausl"><span>이 AU의 세션 <small>· 고른 세션이 프로필 아래에 떠요 (멤버 모두 같이)</small></span><div class="auchips"></div><div class="aufind"><input id="ausq" placeholder="세션 이름으로 찾아서 더하기" autocomplete="off"><div class="aures"></div></div></div><div class="autip">비워 둔 칸은 기본 프로필 내용이 그대로 나와요.</div><button type="button" class="ghost audel" data-audel>이 AU 지우기</button></div>`:""}
      ${jgPfHTML(f,D,m.pk,{nm:m.nm})}
      <div class="eft"><button type="button" class="ghost" data-nfedx>취소</button><button type="button" class="pri" data-nfeds>저장</button></div></div>`;
    bindJgPf(f,info,D,edit);
    if(au){const nm=info.querySelector("#auname");nm.oninput=()=>{const a=AD.aus.find(x=>x.id===au);if(a)a.name=nm.value.trim().slice(0,30)||a.name;};
      // 세션 고르기: 이름으로 찾아서 더하고, 고른 건 칩으로 (✕로 빼기)
      const chips=info.querySelector(".auchips"),qi=info.querySelector("#ausq"),res=info.querySelector(".aures");
      const drawChips=()=>{const L=(AD.ausc[au]||[]).map(scenById).filter(Boolean);chips.innerHTML=L.length?L.map(sc=>`<span>${esc(sc.name)}<button type="button" data-ausx="${esc(sc.id)}" aria-label="빼기">✕</button></span>`).join(""):`<small>아직 고른 세션이 없어요</small>`;
        chips.querySelectorAll("[data-ausx]").forEach(b=>b.onclick=()=>{AD.ausc[au]=(AD.ausc[au]||[]).filter(x=>x!==b.dataset.ausx);drawChips();find();});};
      const find=()=>{const v=qi.value.trim().toLowerCase(),have=new Set(AD.ausc[au]||[]);if(!v){res.innerHTML="";return;}const L=fsc.filter(sc=>!have.has(sc.id)&&(sc.name+" "+(campOf(sc)?.name||"")).toLowerCase().includes(v)).slice(0,8);
        res.innerHTML=L.length?L.map(sc=>`<button type="button" data-ausa="${esc(sc.id)}"><b>${esc(sc.name)}</b><small>${esc([campOf(sc)?.name,sc.lastDay].filter(Boolean).join(" · "))}</small></button>`).join(""):`<small>맞는 세션이 없어요</small>`;
        res.querySelectorAll("[data-ausa]").forEach(b=>b.onclick=()=>{AD.ausc[au]=[...(AD.ausc[au]||[]),b.dataset.ausa];qi.value="";drawChips();find();qi.focus();});};
      qi.oninput=find;qi.onkeydown=e=>{if(e.key==="Enter"){e.preventDefault();res.querySelector("[data-ausa]")?.click();}};drawChips();
      info.querySelector("[data-audel]").onclick=async()=>{if(!await uiConfirm(`"${A0?A0.name:"AU"}" AU를 지울까요? 멤버들의 이 AU 프로필도 함께 안 보이게 돼요.`))return;
        try{await jgPut(f,{aus:AD.aus.filter(a=>a.id!==au),ausc:Object.fromEntries(Object.entries(AD.ausc).filter(([k])=>k!==au))});S.nfAu="";S.nfAuD=null;S.jgDraft=null;close(true);render();nfModalOpen(f,n);}catch(e){writeFail(e);}};}
    // 수정 중에는 아래 전신 줄에 ＋·이름·✕가 생겨요 (저장을 눌러야 남아요)
    const P=au?PA:B;const drawShots=()=>{el.querySelector(".pic .shots")?.remove();const h=nfShotsHTML(P,true);if(h){el.querySelector(".pic").insertAdjacentHTML("beforeend",h);nfShotsBind(el.querySelector(".pic .shots"),f,P,drawShots);const fl=[P.cut,...(P.cuts||[])].filter(x=>x&&x.u),im=el.querySelector(".pic>img.mainimg"),x=fl[Math.min(S.nfShot||0,fl.length-1)];if(im&&x)im.src=x.u;}};drawShots();
    info.querySelector("[data-nfedx]").onclick=()=>{S.jgDraft=null;S.nfAuD=null;close(true);nfModalOpen(f,n);};
    info.querySelector("[data-nfeds]").onclick=async()=>{try{await jgSaveProf(f,D0);if(au&&AD)await jgPut(f,{aus:AD.aus,ausc:AD.ausc});S.nfAuD=null;toast("저장했어요");close(true);render();nfModalOpen(f,n);}catch(e){writeFail(e);}};};
  {const eb=el.querySelector("[data-nfed]");if(eb)eb.onclick=ev=>{ev.stopPropagation();edit();};}
  // ✦ AU: 누르면 프로필 고르기 메뉴 (기본 · AU들 · ＋ AU 만들기)
  {const ab=el.querySelector("[data-nfau]");if(ab)ab.onclick=ev=>{ev.stopPropagation();const old=el.querySelector(".aumenu");if(old){old.remove();ab.classList.toggle("open",false);return;}
    const ic=x=>{const qq=x?auMerge(m0.q,((m0.q||{}).au||{})[x.id]):m0.q||{};return qq.icon?.u||qq.bust?.u||(m0.q||{}).icon?.u||"";};
    const row=(x)=>{const qq=x?auMerge(m0.q,((m0.q||{}).au||{})[x.id]):m0.q||{},u=ic(x),on=(x?x.id:"")===au;return `<button type="button" data-aupick="${x?esc(x.id):""}" class="${on?"on":""}">${u?`<img src="${esc(u)}" alt="">`:`<i>${esc([...(pfMain(qq,m0.nm)||"?")][0])}</i>`}<span>${esc(pfMain(qq,m0.nm))}<small>${x?esc(x.name)+" AU":"기본"}</small></span></button>`;};
    ab.classList.add("open");ab.insertAdjacentHTML("afterend",`<div class="aumenu"><div class="t">프로필 고르기</div>${row(null)}${AUS.map(row).join("")}${jgCanEdit(f)?`<form class="auadd"><input placeholder="＋ 새 AU 이름 (예: 학원 AU)" maxlength="30"><button>만들기</button></form>`:""}</div>`);
    const mn=el.querySelector(".aumenu");mn.onclick=e=>e.stopPropagation();
    mn.querySelectorAll("[data-aupick]").forEach(b=>b.onclick=()=>{S.nfAu=b.dataset.aupick;S.nfAuFor=f;S.nfAuD=null;S.nfShot=0;close(true);nfModalOpen(f,n);});
    const fa=mn.querySelector(".auadd");if(fa)fa.onsubmit=async e=>{e.preventDefault();const v=fa.querySelector("input").value.trim().slice(0,30);if(!v)return;const id="au"+Date.now().toString(36);
      try{await jgPut(f,{aus:[...AUS,{id,name:v}],ausc:d.ausc||{}});S.nfAu=id;S.nfAuFor=f;S.nfAuD=null;S.jgDraft=null;close(true);render();nfModalOpen(f,n);document.querySelector(".nfmodal [data-nfed]")?.click();toast(`"${v}" AU를 만들었어요 · 이 AU의 프로필을 채워 주세요`);}catch(err){writeFail(err);}};};}
  nfShotsBind(el,f,null);
  el.onclick=e=>{
    if(e.target.closest(".x")||e.target===el&&!el.classList.contains("editing"))close();const b=e.target.closest("[data-nfp]");if(b){close(true);nfModalOpen(f,b.dataset.nfp);}};document.addEventListener("keydown",esc_);}
function bindNfPage(f){if(jgPair(f))bindJgPage(f);else bindFxPage(f);nfRelBind(f);
  nfFromToCap();
  // 포스트: 6×2 격자를 가로로 넘기기 (양옆 화살표 · 폰은 밀기)
  {const gg=document.querySelector(".nfposts .galsec .galg");if(gg&&!gg.parentElement.classList.contains("nfscr")){const w=document.createElement("div");w.className="nfscr nfpscr";gg.before(w);
    w.append(Object.assign(document.createElement("button"),{type:"button",className:"nfarw l",textContent:"‹"}),gg,Object.assign(document.createElement("button"),{type:"button",className:"nfarw r",textContent:"›"}));
    const up=()=>{w.classList.toggle("atl",gg.scrollLeft<4);w.classList.toggle("atr",gg.scrollLeft+gg.clientWidth>=gg.scrollWidth-4);};gg.addEventListener("scroll",up,{passive:true});up();
    w.querySelector(".l").onclick=()=>gg.scrollBy({left:-gg.clientWidth-8,behavior:"smooth"});w.querySelector(".r").onclick=()=>gg.scrollBy({left:gg.clientWidth+8,behavior:"smooth"});}}
  // 타임라인은 왼쪽 멤버 칸 높이만큼 보여 주고 더 보기 (모바일은 520px)
  {const tl=document.querySelector(".nftl .jgtl"),pf=document.querySelector(".nfsplit>div:first-child"),key=S.jgTl||"main";
    if(tl&&pf&&!(S.jgAll||{})[key]){const two=getComputedStyle(tl.closest(".nfsplit")).gridTemplateColumns.split(" ").length>1,cap=two?Math.max(pf.offsetHeight,420):520;
      if(tl.scrollHeight>cap+60){tl.style.maxHeight=cap+"px";tl.classList.add("clamp");tl.querySelector(".jgmore")?.remove();
        const b=document.createElement("button");b.type="button";b.className="jgmore";b.textContent="타임라인 더 보기 ▾";b.onclick=()=>{S.jgAll={...(S.jgAll||{}),[key]:true};render();};tl.appendChild(b);}}}
  document.querySelectorAll("[data-nfall]").forEach(b=>b.onclick=()=>{S.nfAll={...(S.nfAll||{}),[b.dataset.nfall]:!(S.nfAll||{})[b.dataset.nfall]};render();});
  document.querySelectorAll(".nfscr").forEach(w=>{const sc=w.querySelector(".nfcards,.galg");if(!sc)return;const up=()=>{w.classList.toggle("atl",sc.scrollLeft<4);w.classList.toggle("atr",sc.scrollLeft+sc.clientWidth>=sc.scrollWidth-4);};
    sc.addEventListener("scroll",up,{passive:true});up();w.querySelectorAll("[data-nfarw]").forEach(b=>b.onclick=()=>sc.scrollBy({left:+b.dataset.nfarw*sc.clientWidth*.9,behavior:"smooth"}));});
  document.querySelectorAll("[data-nfprof]").forEach(b=>b.onclick=()=>nfModalOpen(f,b.dataset.nfprof));
  // 첫 화면 두 번째 버튼: 올릴 수 있으면 포스트 올리기, 아니면 프로필
  {const b=document.querySelector("[data-nfup]");if(b){const up=document.querySelector(".nfposts .galup");
    if(up)b.onclick=()=>{document.querySelector(".nfposts").scrollIntoView({block:"start",behavior:"smooth"});setTimeout(()=>up.click(),350);};
    else b.remove();/* 올릴 수 없는 사람(외부인)은 버튼을 빼요 */}}
  // 가로 타임라인: 양옆 화살표로 넘겨요 (포스트 줄과 같은 방식)
  {const tw=document.querySelector(".nftl.wide .tl");if(tw&&!tw.parentElement.classList.contains("nfscr")){const w=document.createElement("div");w.className="nfscr nftlscr";tw.before(w);
    w.append(Object.assign(document.createElement("button"),{type:"button",className:"nfarw l",textContent:"‹"}),tw,Object.assign(document.createElement("button"),{type:"button",className:"nfarw r",textContent:"›"}));
    const up=()=>{w.classList.toggle("atl",tw.scrollLeft<4);w.classList.toggle("atr",tw.scrollLeft+tw.clientWidth>=tw.scrollWidth-4);};tw.addEventListener("scroll",up,{passive:true});up();
    w.querySelector(".l").onclick=()=>tw.scrollBy({left:-tw.clientWidth*.85,behavior:"smooth"});w.querySelector(".r").onclick=()=>tw.scrollBy({left:tw.clientWidth*.85,behavior:"smooth"});}}}
// ===== 짭플릭스: 사이트 전체 테마 (관리 → 사이트 테마) · 끄면 원래 테마 그대로 =====
function isNF(){return site().skin==="nf";}
// 그림 없는 카드: 연말 정산 카드처럼 이름마다 정해진 그라데이션
function nfGrad(name){const g=YR_GRAD[[...String(name||"")].reduce((a,c)=>(a*31+c.charCodeAt(0))>>>0,7)%YR_GRAD.length];return `--g1:${g[0]};--g2:${g[1]}`;}
function nfGCard(g,o={}){const sc=g.sc||{name:g.scen},open=!g.sc||isOpen(g.sc.id),cv=coverOf(sc),d0=g.days[0]?.day||sc.lastDay||"",dl=g.last||d0;
  const fx=g.sc?fixOfScen(g.sc):"",cm=g.sc?campOf(g.sc):null,ep=cm&&!isCamp(cm)?epLabel(cm,g.sc):"";
  return `<a class="nfcd${g.sc&&myGM(g.sc)?" isgm":""}" href="${g.sc?"#c-"+esc(g.sc.id):"#"}">${cv?`<img src="${esc(cv.u)}" alt="" loading="lazy" style="object-position:50% ${+cv.y>=0?cv.y:50}%">`:`<span class="ph g" style="${nfGrad(sc.name)}"><i>${esc(sc.name||"?")}</i></span>`}
    ${g.sc&&myGM(g.sc)?`<span class="gmb">GM</span>`:""}${o.isNew?`<span class="tp r">NEW</span>`:!open?`<span class="tp">🔒 잠김</span>`:""}${cm?`<em class="cmn${o.isNew||!open?" low":""}">${esc(cm.name)}${ep?" · "+esc(ep):""}</em>`:""}<b>${esc(sc.name)}</b><small>${esc([g.sc&&effSys(g.sc)?sysLabel(effSys(g.sc)):"",dl?jgDot(dl.slice(2)):"",`${g.days.length||sc.nDays||1}회차`,fx?"◆ "+fx:""].filter(Boolean).join(" · "))}</small><span class="pg"><i style="width:${sc.done?100:g.days.length?60:0}%"></i></span></a>`;}
function nfCCard(c){const es=campEps(c),cm=isCamp(c),done=cm?campEnded(c):!!c.done,cv=campCover(c,es),fin=es.filter(e=>e.done||done).length;
  return `<a class="nfcd" href="#g-${esc(c.id)}">${cv?`<img src="${esc(cv.u)}" alt="" loading="lazy">`:`<span class="ph g" style="${nfGrad(c.name)}"><i>${esc(c.name||"?")}</i></span>`}
    <span class="tp">${cm?"캠프":"캠페인"} · ${cm?(done?"종료":esc(c.place||"진행")):(done?"완주":"진행 중")}</span><b>${esc(c.name)}</b><small>${es.length}${cm?"탁":"편"}${c.system?" · "+esc(sysLabel(c.system)):""}</small><span class="pg"><i style="width:${es.length?Math.round(fin/es.length*100):0}%"></i></span></a>`;}
function nfRow(title,cards,o={}){if(!cards.length)return "";return `<div class="nfrow nfhrow"${o.id?` id="${o.id}"`:""}><h3>${title}${o.sub?` <small>${o.sub}</small>`:""}</h3><div class="nfscr"><button type="button" class="nfarw l" data-nfarw="-1" aria-label="이전">‹</button><div class="nfcards${o.cls?" "+o.cls:""}">${cards.join("")}</div><button type="button" class="nfarw r" data-nfarw="1" aria-label="다음">›</button></div></div>`;}
function nfHomeHTML(o){const all=o.all.filter(g=>g.sc),byLast=all.slice().sort((a,b)=>(b.last||b.sc.lastDay||"").localeCompare(a.last||a.sc.lastDay||""));
  const top=byLast[0],t=homeStats(o.all),pad=n=>String(n).padStart(2,"0");
  let hero="";if(top){const sc=top.sc,cv=coverOf(sc),open=isOpen(sc.id),ld=top.days.at(-1),sid=ld&&ld.parts[0]?.id,gm=(sc.sp||[]).find(p=>p.k===gmKey(sc));
    hero=`<section class="nfhero nfhome">${cv?`<img class="bg" src="${esc(cv.u)}" alt="" style="object-position:50% ${+cv.y>=0?cv.y:40}%">`:`<div class="bg empty"></div>`}
      <div class="nfin"><div class="tag">최근 세션${effSys(sc)?" · "+esc(sysLabel(effSys(sc))):""}${fixOfScen(sc)?" · ◆ "+esc(fixOfScen(sc)):""}</div><h1>${esc(sc.name)}</h1>${sc.orig?`<div class="orig">${esc(sc.orig)}</div>`:""}
        <div class="meta">${top.last?`<span class="new">새 세션 ${esc(jgDot(top.last.slice(5)))}</span>`:""}<span>${top.days.length||sc.nDays||1}회차</span>${effSys(sc)?`<span class="bx">${esc(sysLabel(effSys(sc)))}</span>`:""}${gm?`<span>${gmAb(sc)} ${esc(pcSplit(gm.name).name)}</span>`:""}${sc.done?"<span>완주</span>":""}</div>
        ${sc.summary?`<p class="sum">${esc(sc.summary)}</p>`:""}
        <div class="btns">${open&&sid?`<a class="b1" href="#s-${esc(sid)}">▶ 로그 보기</a>`:""}<a class="b2" href="#c-${esc(sc.id)}">ⓘ 상세 정보</a></div></div>
      <div class="nfstat"><div><b>${pad(t.scen)}</b><small>시나리오</small></div><div><b>${pad(t.ses)}</b><small>세션</small></div><div><b>${pad(t.cpn)}</b><small>캠페인</small></div><div><b>${pad(t.ppl)}</b><small>함께한 사람</small></div></div></section>`;}
  const newIds=new Set(byLast.slice(0,1).map(g=>g.sc.id));
  const recent=byLast.slice(0,15).map(g=>nfGCard(g,{isNew:newIds.has(g.sc.id)}));
  const topN=all.slice().sort((a,b)=>(b.days.length||b.sc.nDays||0)-(a.days.length||a.sc.nDays||0)).slice(0,5);
  const top5=topN.map((g,i)=>{const cv=coverOf(g.sc);return `<a class="nftop" href="#c-${esc(g.sc.id)}"><span class="n">${i+1}</span><span class="pt">${cv?`<img src="${esc(cv.u)}" alt="" loading="lazy">`:`<i class="g" style="${nfGrad(g.sc.name)}">${esc(g.sc.name)}</i>`}</span>${campOf(g.sc)?`<em>${esc(campOf(g.sc).name)}</em>`:""}</a>`;});
  const camps=S.camps.slice().sort((a,b)=>(campLast(b)||"").localeCompare(campLast(a)||"")).map(nfCCard);
  const fixes=[...new Set(all.map(g=>fixOfScen(g.sc)).filter(Boolean))].map(f=>{const gs=all.filter(g=>fixOfScen(g.sc)===f),lg=gs.slice().sort((a,b)=>(b.last||"").localeCompare(a.last||""))[0],cv=lg&&coverOf(lg.sc),n=nfMem(f).length;/* 캐릭터 없이 GM·DM만 본 사람은 빼고 세요 */
    return {k:lg?.last||"",h:`<a class="nfcd" href="${esc(fixHref(f))}">${cv?`<img src="${esc(cv.u)}" alt="" loading="lazy">`:`<span class="ph g" style="${nfGrad(f)}"><i>${esc(f)}</i></span>`}<span class="tp">${esc(fixWord(f))}${fixWord(f)==="페어"?"":` · ${n}명`}</span><b>${esc(f)}</b><small>이야기 ${gs.length}</small></a>`};}).sort((a,b)=>b.k.localeCompare(a.k)).map(x=>x.h);
  const sysm={};all.forEach(g=>{const s=effSys(g.sc)?sysLabel(effSys(g.sc)):"기타";(sysm[s]=sysm[s]||[]).push(g);});
  const sysRows=Object.entries(sysm).sort((a,b)=>b[1].length-a[1].length).map(([s,gs])=>nfRow(esc(s),gs.sort((a,b)=>(b.last||"").localeCompare(a.last||"")).map(g=>nfGCard(g)),{sub:`${gs.length}`})).join("");
  // 함께한 사람: 세션 수 순
  const ns=new Set((site().nicks||[]).map(x=>String(x).trim().toLowerCase())),P={};
  all.forEach(g=>(g.sc.sp||[]).forEach(p=>{if(p.chr&&!p.ch||/&/.test(p.name||"")||isAnon(p))return;const n0=pcSplit(p.name||"").name;if(!n0||ns.has(n0.toLowerCase())||/^(GM|KP|DM)$/i.test(n0))return;const n=pplCanon(n0);const q=P[n]=P[n]||{n,c:fixC(p.c),s:0,gm:0,g:new Set()};if(q.g.has(g))return;q.g.add(g);q.s+=hxDays(g)||1;if(p.k===gmKey(g.sc))q.gm++;}));
  const ppl=Object.values(P).sort((a,b)=>b.s-a.s);
  return `<div class="nfx nfsite">
    <nav class="nfnav"><a class="logo" href="#">${esc(site().title)}</a><a href="#nfr-recent">세션</a>${camps.length?`<a href="#nfr-camp">캠페인</a>`:""}${fixes.length?`<a href="#nfr-fix">페어 · 고정탁</a>`:""}<span class="sp"></span>
      ${o.search?`<button type="button" class="nfsrchbtn" data-nfsrch aria-label="검색"><svg width="22" height="22" fill="none" stroke="currentColor" stroke-width="2.2" viewBox="0 0 24 24"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg></button>`:""}
      ${o.can?`<a class="up" href="#up">＋ 세션 올리기</a>`:""}</nav>
    ${o.search?`<div class="nfsrch${S.nfSrch?" on":""}" role="dialog" aria-label="검색"><button type="button" class="x" data-nfsrchx aria-label="닫기">✕</button><div class="in"><div class="lb">무엇을 찾으세요?</div><div class="nfsearchw">${o.search}</div><div class="hint">제목 · 룰 · 플레이어 · 캐릭터 · 캠페인 · Enter로 결과 전체 보기</div></div></div>`:""}
    ${o.q?"":hero}
    <div class="nfnotice">${o.notices}</div>
    ${o.q?`<div class="nfrow nfres"><h3>${S.homeQc&&S.homeQc.trim()?`'${esc(S.homeQc.trim())}' `:""}${S.homePerson?`👤 ${esc(S.homePerson)} `:""}검색 결과 <small>${(o.gs||[]).length+(o.cs||[]).length}</small><button type="button" class="clr" data-nfclr>✕ 검색 지우기</button></h3><div id="sesslist" class="nfresg">${[...(o.gs||[]).map(g=>({k:g.last||"",h:nfGCard(g)})),...(o.cs||[]).map(c=>({k:campKey(c),h:nfCCard(c)}))].sort((a,b)=>b.k.localeCompare(a.k)).map(x=>x.h).join("")||o.emptyMsg}</div></div>`:`<div id="sesslist" hidden></div>`}
    <div class="nfhrows"${o.q?" hidden":""}>
    ${nfRow("최근 올라온 세션",recent,{id:"nfr-recent"})}
    ${top5.length>=3?`<div class="nfrow nfhrow"><h3>세션 수 TOP ${top5.length} <small>회차가 많은 이야기</small></h3><div class="nftops">${top5.join("")}</div></div>`:""}
    ${nfRow("캠페인 · 캠프",camps,{id:"nfr-camp"})}
    ${nfRow("페어 · 고정탁",fixes,{id:"nfr-fix"})}
    ${sysRows}
    ${typeof yrCards==="function"?nfRow("연말 정산",yrCards(),{sub:String(yrYears().length)}):""}
    ${ppl.length?`<div class="nfrow nfhrow nfppl"><h3>함께한 사람 <small>${ppl.length}</small></h3><div class="nfpplw">${ppl.map(p=>`<button type="button" data-nfwho="${esc(p.n)}" style="--c:${cssC(p.c)}"><i>${esc([...p.n][0])}</i><b>${esc(p.n)}${pplAliases(p.n).length?`<em class="als">${esc(pplAliases(p.n).join(" · "))}</em>`:""}</b><small>${p.s}세션${p.gm?` · GM ${p.gm}`:""}</small></button>`).join("")}</div></div>`:""}
    </div>
    <div class="nfrow nffoot"><span>${esc(site().title)} © ${new Date().getFullYear()}</span><span class="sp"></span>${o.adminBtn}<span class="authbox"></span></div>
  </div>`;}
function nfScrollBind(){document.querySelectorAll(".nfscr").forEach(w=>{const sc=w.querySelector(".nfcards,.galg");if(!sc||w.dataset.b)return;w.dataset.b=1;const up=()=>{w.classList.toggle("atl",sc.scrollLeft<4);w.classList.toggle("atr",sc.scrollLeft+sc.clientWidth>=sc.scrollWidth-4);};
  sc.addEventListener("scroll",up,{passive:true});up();w.querySelectorAll("[data-nfarw]").forEach(b=>b.onclick=()=>sc.scrollBy({left:+b.dataset.nfarw*sc.clientWidth*.9,behavior:"smooth"}));});}
// 그림 없는 카드: 이름 글자를 카드에 꽉 차게 (칸 크기에 맞춰 가장 큰 글자 크기를 찾아요)
function nfFitPh(root=document){root.querySelectorAll(".nfcd .ph.g i").forEach(i=>{const b=i.parentElement,cs=getComputedStyle(b);
  const W=b.clientWidth-parseFloat(cs.paddingLeft)-parseFloat(cs.paddingRight),H=b.clientHeight-parseFloat(cs.paddingTop)-parseFloat(cs.paddingBottom);if(W<=0||H<=0)return;
  let lo=12,hi=120;while(lo<hi){const m=Math.ceil((lo+hi)/2);i.style.fontSize=m+"px";if(i.scrollWidth<=W+1&&i.scrollHeight<=H+1)lo=m;else hi=m-1;}i.style.fontSize=lo+"px";});}
function bindNfHome(){nfScrollBind();setTimeout(()=>nfFitPh(),30);document.fonts&&document.fonts.ready.then(()=>nfFitPh());setTimeout(()=>nfFitPh(),800);if(!window._nfFitRO){window._nfFitRO=1;let t;addEventListener("resize",()=>{clearTimeout(t);t=setTimeout(()=>nfFitPh(),150);});}
  // 검색: 구석 돋보기 → 풀페이지 검색 창 (입력·추천은 기본 테마와 같은 부품)
  const ov=document.querySelector(".nfsrch");
  const open=()=>{S.nfSrch=true;ov?.classList.add("on");document.body.classList.add("nfsrch-on");setTimeout(()=>{const i=$("#hq");if(i){i.focus();try{i.setSelectionRange(i.value.length,i.value.length);}catch(e){}}},30);};
  const close=()=>{S.nfSrch=false;S.hqOpen=false;ov?.classList.remove("on");document.body.classList.remove("nfsrch-on");};
  document.body.classList.toggle("nfsrch-on",!!S.nfSrch);
  document.querySelectorAll("[data-nfsrch]").forEach(b=>b.onclick=open);
  document.querySelectorAll("[data-nfsrchx]").forEach(b=>b.onclick=close);
  if(ov)ov.onclick=e=>{if(e.target===ov)close();};
  document.querySelectorAll("[data-nfclr]").forEach(b=>b.onclick=()=>{S.homeQ="";S.homeQc="";S.homePerson="";render();});
  if(!window._nfSrchKey){window._nfSrchKey=1;
    // Enter로 결과 보기·추천 고르기·Esc로 닫기 (입력칸 자체 처리보다 먼저)
    document.addEventListener("keydown",e=>{if(!S.nfSrch||!document.querySelector(".nfsrch.on"))return;
      if(e.key==="Escape"&&!S.hqOpen){e.preventDefault();S.nfSrch=false;document.querySelector(".nfsrch")?.classList.remove("on");document.body.classList.remove("nfsrch-on");}
      else if(e.key==="Enter"&&e.target.id==="hq"&&!e.isComposing)S.nfSrch=false;},true);
    window.addEventListener("hashchange",()=>{S.nfSrch=false;document.body.classList.remove("nfsrch-on");});}
  // 검색은 기본 테마와 같은 부품(.hsearch · 드롭다운 · Enter로 결과 · 사람 칩) · 결과만 넷플릭스 카드로
  document.querySelectorAll("[data-nfwho]").forEach(b=>b.onclick=()=>{S.homePerson=b.dataset.nfwho;S.homeQ="";S.homeQc="";render();window.scrollTo({top:0,behavior:"smooth"});});
  document.querySelectorAll('.nfnav a[href^="#nfr-"]').forEach(a=>a.onclick=ev=>{ev.preventDefault();const id=a.getAttribute("href").slice(1);
    // 검색·사람 결과를 보고 있으면 먼저 지우고 그 줄로 가요
    if(S.homeQ||S.homeQc||S.homePerson){S.homeQ="";S.homeQc="";S.homePerson="";render();}
    setTimeout(()=>document.getElementById(id)?.scrollIntoView({behavior:"smooth",block:"start"}),30);});
  {const lg=document.querySelector(".nfnav a.logo");if(lg)lg.onclick=ev=>{if(S.homeQ||S.homeQc||S.homePerson){ev.preventDefault();S.homeQ="";S.homeQc="";S.homePerson="";render();window.scrollTo(0,0);}};}}

// 관계도: 멤버만 · 방향별 관계(A→B, B→A 따로) · 라벨에 마우스(폰은 누르기)로 자세히 · 편집에서 순서만 바꿔요
// fixes/{f}.rel = {ord:[pk...], e:[{f,t,l,d}]}
function nfRelData(f){const M=nfMem(f),r=jgDoc(f).rel||{},pks=M.map(m=>m.pk);
  const ord=[...(r.ord||[]).filter(k=>pks.includes(k)),...pks.filter(k=>!(r.ord||[]).includes(k))];
  // 캐릭터마다 따로 저장(rel.by[pk]) → 여럿이 동시에 고쳐도 겹치지 않아요 · 예전 rel.e는 그 캐릭터 몫이 따로 없을 때만
  const by=r.by||{},all=[...(r.e||[]).filter(x=>!by[x.f]),...Object.keys(by).flatMap(k=>(by[k]||[]).map(x=>({...x,f:k})))];
  return {M,ord,e:all.filter(x=>pks.includes(x.f)&&pks.includes(x.t)&&(x.l||x.d))};}
function nfRelSVG(f,ord,E){const M=nfMem(f),by=k=>M.find(m=>m.pk===k),n=ord.length,C=160,R=n<=2?108:n<=4?110:118,NR=n<=2?36:n<=4?31:26,P={};
  ord.forEach((k,i)=>{const a=n===2?(i?0:Math.PI):-Math.PI/2+i*2*Math.PI/n;P[k]={x:C+R*Math.cos(a),y:C+R*Math.sin(a)};});
  let ed="",lb="",defs="";const mks=[],uid=Math.random().toString(36).slice(2,7);E.forEach((x,i)=>{const A=P[x.f],B=P[x.t];if(!A||!B)return;const dx=B.x-A.x,dy=B.y-A.y,L=Math.hypot(dx,dy)||1,ux=dx/L,uy=dy/L,px=-uy,py=ux,o=11,rr=NR+5;/* 오가는 두 화살표는 22 떨어져서 나란히 · 글자는 각 화살표 한가운데 위에 */
    const cA=cssC(by(x.f).c);
    const mk="nfrah"+uid+"_"+ord.indexOf(x.f);if(!mks.includes(x.f)){mks.push(x.f);defs+=`<marker id="${mk}" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="5" markerHeight="5" orient="auto"><path d="M0,0L10,5L0,10z" style="fill:${cA}"/></marker>`;}
    ed+=`<line x1="${(A.x+ux*rr+px*o).toFixed(1)}" y1="${(A.y+uy*rr+py*o).toFixed(1)}" x2="${(B.x-ux*rr+px*o).toFixed(1)}" y2="${(B.y-uy*rr+py*o).toFixed(1)}" style="stroke:${cA}" marker-end="url(#${mk})"/>`;
    const l=[...(x.l||"·")].slice(0,10).join(""),w=Math.max(26,[...l].length*10.5+14),tt=(n>2&&L>R*1.6)?.3:.5,bx=A.x+dx*tt+px*o,by0=A.y+dy*tt+py*o;/* 가운데를 가로지르는 긴 선은 글자를 출발점 쪽(30%)에 · 가운데에서 서로 안 겹치게 */
    let ang=Math.atan2(dy,dx)*180/Math.PI;if(ang>90)ang-=180;if(ang<-90)ang+=180;const steep=Math.abs(ang)>60;/* 거의 세로인 선은 글자를 눕히지 않고 옆에 가로로 */
    if(steep)ang=0;const lx=steep?bx:bx+px*8,ly=by0+(steep?0:py*8),ch=[...l],vh=ch.length*12;/* 글자는 화살표 바깥쪽 바로 위 (오가는 두 줄의 글자가 서로 반대편) */
    lb+=steep?`<g class="rl" data-rel="${i}" tabindex="0"><rect class="hit" x="${(lx-9).toFixed(1)}" y="${(ly-vh/2-2).toFixed(1)}" width="18" height="${vh+4}"/><text style="--lc:${cA}">${ch.map((c,j)=>`<tspan x="${lx.toFixed(1)}" y="${(ly-vh/2+j*12+10).toFixed(1)}">${esc(c)}</tspan>`).join("")}</text></g>`/* 거의 세로인 선: 한 글자씩 세로로 쌓아요 */
      :`<g class="rl" data-rel="${i}" tabindex="0" transform="rotate(${ang.toFixed(1)} ${lx.toFixed(1)} ${ly.toFixed(1)})"><rect class="hit" x="${(lx-w/2).toFixed(1)}" y="${(ly-9).toFixed(1)}" width="${w.toFixed(1)}" height="18"/><text x="${lx.toFixed(1)}" y="${(ly+3.8).toFixed(1)}" style="--lc:${cA}">${esc(l)}</text></g>`;});
  const nd=ord.map(k=>{const m=by(k),p=P[k],u=m.q?.icon?.u;return `<g class="nd" data-relprof="${esc(m.n)}" style="--c:${cssC(m.c)}"><clipPath id="nfrc-${esc(k).replace(/[^\w가-힣-]/g,"_")}"><circle cx="${p.x.toFixed(1)}" cy="${p.y.toFixed(1)}" r="${NR}"/></clipPath><circle class="bg" cx="${p.x.toFixed(1)}" cy="${p.y.toFixed(1)}" r="${NR}"/>${u?`<image href="${esc(u)}" x="${(p.x-NR).toFixed(1)}" y="${(p.y-NR).toFixed(1)}" width="${NR*2}" height="${NR*2}" preserveAspectRatio="xMidYMid slice" clip-path="url(#nfrc-${esc(k).replace(/[^\w가-힣-]/g,"_")})"/>`:`<text class="ini" x="${p.x.toFixed(1)}" y="${(p.y+6).toFixed(1)}">${esc([...m.nm][0]||"")}</text>`}<circle class="ring" cx="${p.x.toFixed(1)}" cy="${p.y.toFixed(1)}" r="${NR}"/><title>${esc(m.nm)}</title></g>`;}).join("");
  const h=n===2?250:320,vy=n===2?35:0;
  return `<svg viewBox="0 ${vy} 320 ${h}" role="img" aria-label="캐릭터 관계도"><defs>${defs}</defs><g class="ed">${ed}</g><g class="lb">${lb}</g>${nd}</svg>`;}
function nfRelHTML(f){const {M,ord,e}=nfRelData(f),can=jgCanEdit(f),ed=S.nfRelEd===f&&can;
  const D=ed?(S.nfRelDraft||(S.nfRelDraft={ord:[...ord],ord0:ord.join("|"),e:e.map(x=>({...x})),me:nfRelMe(f),touched:[]})):null,O=ed?D.ord:ord,E=ed?D.e:e;
  const by=k=>M.find(m=>m.pk===k),ic=m=>m.q?.icon?.u?`<img src="${esc(m.q.icon.u)}" alt="">`:`<i>${esc([...m.nm][0]||"")}</i>`;
  let edH="";if(ed){const get=(a,b)=>D.e.find(x=>x.f===a&&x.t===b)||{},me=D.me;
    edH=`<div class="nfreled">
      ${me?`<div class="rels">${[me].map(a=>{const A=by(a);return `<div class="grp" style="--c:${cssC(A.c)}"><h5>${esc(A.nm)} →</h5>${O.filter(b=>b!==a).map(b=>{const x=get(a,b);return `<div class="rw"><span class="to">${esc(by(b).nm)}</span><input type="text" maxlength="10" data-relf="${esc(a)}" data-relt="${esc(b)}" data-relk="l" value="${esc(x.l||"")}" placeholder="관계 (예: 견제)"><textarea rows="2" maxlength="300" data-relf="${esc(a)}" data-relt="${esc(b)}" data-relk="d" placeholder="자세히 · 라벨을 누르면 보여요">${esc(x.d||"")}</textarea></div>`;}).join("")}</div>`;}).join("")}</div>`:`<div class="nome">페이지 맨 아래에서 누구인지 고르면 내 캐릭터의 관계를 적을 수 있어요</div>`}
      <details class="ord"${D.ordOpen?" open":""}><summary><b>순서 바꾸기</b><small>끌어서 바꿔요</small></summary><ol>${O.map((k,i)=>{const m=by(k);return `<li draggable="true" data-relpk="${esc(k)}" style="--c:${cssC(m.c)}"><span class="gr">⋮⋮</span>${ic(m)}<b>${esc(m.nm)}</b><span class="mv"><button type="button" data-relmv="${i}|-1" aria-label="위로"${i?"":" disabled"}>↑</button><button type="button" data-relmv="${i}|1" aria-label="아래로"${i<O.length-1?"":" disabled"}>↓</button></span></li>`;}).join("")}</ol></details>
      <div class="bt"><button type="button" class="pri" id="nfrelsave">저장</button><button type="button" id="nfrelx">취소</button><span class="msg" id="nfrelmsg"></span></div></div>`;}
  return `<div class="nfrel"><h3>관계도${can&&!ed?`<button type="button" class="nfreledb" id="nfreledb">✎ 편집</button>`:""}</h3>${E.length||ed?`<div class="tip2">관계에 마우스를 올리면 자세히 나와요</div>`:can?`<div class="tip2">✎ 편집에서 서로에 대한 관계를 적어요</div>`:""}
    <div class="nfrelw">${nfRelSVG(f,O,E)}<div class="nfreltip" id="nfreltip"></div></div>${edH}</div>`;}
function nfRelBind(f){const w=document.querySelector(".nfrelw");if(!w)return;const tip=w.querySelector("#nfreltip");
  const ed=S.nfRelEd===f,src=ed?S.nfRelDraft.e:nfRelData(f).e,M=nfMem(f),nm=k=>(M.find(m=>m.pk===k)||{}).nm||"";
  let pin=null;const show=g=>{const x=src[+g.dataset.rel];if(!x)return;if(!x.d){tip.classList.remove("on");return;}tip.innerHTML=`<p>${esc(x.d).replace(/\n/g,"<br>")}</p>`;
    const r=g.getBoundingClientRect(),wr=w.getBoundingClientRect(),tw=Math.min(240,wr.width);let left=r.left-wr.left+r.width/2-tw/2;left=Math.max(0,Math.min(wr.width-tw,left));
    tip.style.width=tw+"px";tip.style.left=left+"px";tip.style.top=(r.bottom-wr.top+6)+"px";tip.classList.add("on");};
  const hide=()=>{tip.classList.remove("on");pin=null;};
  w.querySelectorAll("g.rl").forEach(g=>{g.addEventListener("mouseenter",()=>{if(!pin)show(g);});g.addEventListener("mouseleave",()=>{if(!pin)tip.classList.remove("on");});
    g.addEventListener("click",ev=>{ev.stopPropagation();if(pin===g){hide();return;}pin=g;show(g);});g.addEventListener("focus",()=>show(g));g.addEventListener("blur",()=>{if(!pin)tip.classList.remove("on");});});
  w.addEventListener("click",ev=>{if(!ev.target.closest("g.rl"))hide();});
  w.querySelectorAll("g.nd").forEach(g=>g.onclick=()=>{if(!S.nfRelEd)nfModalOpen(f,g.dataset.relprof);});
  const eb=document.getElementById("nfreledb");if(eb)eb.onclick=()=>{S.nfRelEd=f;S.nfRelDraft=null;render();};
  if(!ed)return;const D=S.nfRelDraft;
  // 입력은 초안에만 담고, 그림은 저장 전에도 바로 바뀌게
  const redraw=()=>{const sv=w.querySelector("svg");if(sv){const t=document.createElement("div");t.innerHTML=nfRelSVG(f,D.ord,D.e);sv.replaceWith(t.firstChild);nfRelBindLite(f);}};
  document.querySelectorAll(".nfreled [data-relf]").forEach(inp=>inp.addEventListener("input",()=>{const a=inp.dataset.relf,b=inp.dataset.relt,k=inp.dataset.relk;let x=D.e.find(y=>y.f===a&&y.t===b);
    if(!x){x={f:a,t:b,l:"",d:""};D.e.push(x);}x[k]=inp.value;if(!D.touched.includes(a))D.touched.push(a);if(k==="l")redraw();}));
  const od=document.querySelector(".nfreled details.ord");if(od)od.ontoggle=()=>{D.ordOpen=od.open;};
  const mv=(i,j)=>{if(j<0||j>=D.ord.length||i===j)return;const [k]=D.ord.splice(i,1);D.ord.splice(j,0,k);D.ordOpen=true;render();};
  document.querySelectorAll("[data-relmv]").forEach(b=>b.onclick=()=>{const [i,d]=b.dataset.relmv.split("|").map(Number);mv(i,i+d);});
  let dragI=-1;document.querySelectorAll(".nfreled li[data-relpk]").forEach((li,i)=>{li.addEventListener("dragstart",ev=>{dragI=i;li.classList.add("drag");ev.dataTransfer.effectAllowed="move";try{ev.dataTransfer.setData("text/plain",String(i));}catch(e){}});
    li.addEventListener("dragend",()=>li.classList.remove("drag"));li.addEventListener("dragover",ev=>{ev.preventDefault();li.classList.add("over");});li.addEventListener("dragleave",()=>li.classList.remove("over"));
    li.addEventListener("drop",ev=>{ev.preventDefault();li.classList.remove("over");if(dragI>=0)mv(dragI,i);dragI=-1;});});
  document.getElementById("nfrelx").onclick=()=>{S.nfRelEd=null;S.nfRelDraft=null;render();};
  document.getElementById("nfrelsave").onclick=async()=>{const msg=document.getElementById("nfrelmsg"),b=document.getElementById("nfrelsave");b.disabled=true;msg.textContent="저장하는 중…";
    // 고친 캐릭터 몫(rel.by[pk])과 바뀐 순서만 덮어써요
    const R={};D.touched.forEach(pk=>{(R.by=R.by||{})[pk]=D.e.filter(x=>x.f===pk).map(x=>({t:x.t,l:String(x.l||"").trim().slice(0,10),d:String(x.d||"").trim().slice(0,300)})).filter(x=>x.l||x.d);});
    if(D.ord.join("|")!==D.ord0)R.ord=[...D.ord];
    try{if(Object.keys(R).length){if(!S.authUser)await S.auth.signInAnonymously();await S.db.doc("fixes/"+fixKey(f)).set({rel:R},{merge:true});}S.nfRelEd=null;S.nfRelDraft=null;render();}catch(err){b.disabled=false;msg.textContent="";writeFail(err);}};}
// 편집 중 그림만 다시 그렸을 때: 라벨 마우스만 다시 묶어요
function nfRelBindLite(f){const ed=S.nfRelEd;S.nfRelEd=null;try{const w=document.querySelector(".nfrelw");if(!w)return;const tip=w.querySelector("#nfreltip"),src=S.nfRelDraft.e,M=nfMem(f),nm=k=>(M.find(m=>m.pk===k)||{}).nm||"";
  w.querySelectorAll("g.rl").forEach(g=>{g.onmouseenter=()=>{const x=src[+g.dataset.rel];if(!x)return;if(!x.d){tip.classList.remove("on");return;}tip.innerHTML=`<p>${esc(x.d).replace(/\n/g,"<br>")}</p>`;const r=g.getBoundingClientRect(),wr=w.getBoundingClientRect(),tw=Math.min(240,wr.width);tip.style.width=tw+"px";tip.style.left=Math.max(0,Math.min(wr.width-tw,r.left-wr.left+r.width/2-tw/2))+"px";tip.style.top=(r.bottom-wr.top+6)+"px";tip.classList.add("on");};g.onmouseleave=()=>tip.classList.remove("on");});}finally{S.nfRelEd=ed;}}
// 프로필 전신: 그림 파일의 투명한 여백을 빼고 실제 그림이 칸 위아래를 채우게 (여백이 큰 정사각 PNG도)
const NF_BB=new Map();
async function nfCutBox(src){if(NF_BB.has(src))return NF_BB.get(src);const pr=(async()=>{try{const b=await (await fetch(src,{mode:"cors"})).blob(),bm=await createImageBitmap(b),W=bm.width,H=bm.height,k=Math.min(1,400/Math.max(W,H)),w=Math.max(1,Math.round(W*k)),h=Math.max(1,Math.round(H*k));
  const c=document.createElement("canvas");c.width=w;c.height=h;const x=c.getContext("2d",{willReadFrequently:true});x.drawImage(bm,0,0,w,h);const d=x.getImageData(0,0,w,h).data;let x0=w,y0=h,x1=-1,y1=-1;
  for(let y=0;y<h;y++)for(let i=0;i<w;i++)if(d[(y*w+i)*4+3]>10){if(i<x0)x0=i;if(i>x1)x1=i;if(y<y0)y0=y;if(y>y1)y1=y;}
  if(x1<0)return null;return {x0:x0/w,y0:y0/h,x1:(x1+1)/w,y1:(y1+1)/h,r:W/H};}catch(e){return null;}})();NF_BB.set(src,pr);return pr;}
async function nfFitCut(img){const pic=img.closest(".pic.cut");if(!pic||!img.src)return;const bb=await nfCutBox(img.src);if(!bb||!img.isConnected)return;
  const fit=()=>{const W=pic.clientWidth,H=pic.clientHeight;if(!W||!H)return;const bust=pic.classList.contains("hasbust"),aw=W*(bust?.78:.92),cx=W*(bust?.4:.5);
    const bw=(bb.x1-bb.x0)*bb.r,bh=bb.y1-bb.y0,s=H*.94/bh;/* 위아래는 늘 꽉 · 창이 좁아지면 양옆이 잘려요 *//* s = 그림 높이 1당 픽셀 */const ih=s,iw=s*bb.r;
    const left=cx-((bb.x0+bb.x1)/2)*iw,top=H*.985-bb.y1*ih;
    img.style.cssText=`position:absolute!important;inset:auto!important;left:${left}px!important;top:${top}px!important;width:${iw}px!important;height:${ih}px!important;max-width:none!important;max-height:none!important;transform:none!important;object-fit:fill!important;padding:0!important`;};
  pic._nffit=fit;fit();if(!pic._nfro){pic._nfro=new ResizeObserver(()=>{if(pic._nffit)pic._nffit();});pic._nfro.observe(pic);}}
new MutationObserver(ms=>{for(const m of ms){if(m.type==="attributes"){if(m.target.matches&&m.target.matches(".nfmodal .pic.cut img.mainimg")){m.target.style.cssText="";nfFitCut(m.target);}continue;}
  m.addedNodes.forEach(n=>{if(n.nodeType!==1)return;(n.matches(".nfmodal .pic.cut img.mainimg")?[n]:[...n.querySelectorAll(".nfmodal .pic.cut img.mainimg")]).forEach(nfFitCut);});}})
  .observe(document.documentElement,{childList:true,subtree:true,attributes:true,attributeFilter:["src"]});

// 관계도에서 '나': 페이지 맨 아래에서 고른 사람(세션마다 저장된 나)의 캐릭터
function nfRelMe(f){const M=nfMem(f);for(const sc of S.scens.filter(x=>fixOfScen(x)===f)){const p=meSp(sc.id);if(!p)continue;const n=pcSplit(p.name||"").name;const m=M.find(m=>m.n===n||m.own===n);if(m)return m.pk;}return "";}
