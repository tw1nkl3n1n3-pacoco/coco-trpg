// 코코 로그방 · 세션 페이지
// (js/ 파일들은 한 덩어리처럼 이어서 읽어요 · 순서는 index.html)
// ---------- scenario page ----------
// '나' 고르기용 이름칩 (잠금 화면 · 바꾸기 창): 인장 없이 이름만
function meCast(sc){return gmFirst((sc.sp||[]).filter(p=>p.k===gmKey(sc)||!isAnon(p)&&!/&/.test(p.name)||p.ch),gmKey(sc));}
function meName(sc,k){const p=(sc.sp||[]).find(x=>x.k===k);return p?pcSplit(p.name).name:"";}
function meChipsHTML(sc,sel,ext){
  const cs=meCast(sc);
  return `<div class="q">누구로 들어갈까요?</div><div class="lklist">${cs.map(p=>{const gm=p.k===gmKey(sc),q=pcSplit(p.name);
    return `<button type="button" class="lkc${p.k===sel?" mine":""}" data-mek="${esc(p.k)}" style="--c:${fixC(p.c)}">${gm?gmTag:q.n?`<span class="pcn">${q.n}</span>`:"<i></i>"}<span class="nm">${esc(gm?(p.ch||gmWord(sc)):(p.ch||q.name))}</span><span class="pl">${esc(p.ch||gm?q.name:"")}</span></button>`;}).join("")}</div>
    ${ext?`<button type="button" class="lkout${sel==="ext"?" on":""}" data-mek="ext">외부인으로 보기</button>`:""}`;
}
function mePicker(sc){
  const ov=document.createElement("div");ov.className="rvov";
  ov.innerHTML=`<div class="mepick">${meChipsHTML(sc,myK(sc.id),!S.canAdmin)}<div class="rv-btns"><button class="ghost" data-x>닫기</button></div></div>`;
  document.body.appendChild(ov);
  ov.onclick=e=>{const b=e.target.closest("[data-mek]");if(b){setMe(sc.id,b.dataset.mek);ov.remove();refreshCanWrite();render();return;}
    if(e.target===ov||e.target.closest("[data-x]"))ov.remove();};
}
// 세션방 링크 (코코포리아 등): 주인만 · secrets/rooms_<시나리오> = {main, pc:[{n,u}]}
// 온라인 탁: 수정에서 체크했거나, 코코포리아·롤20 로그가 있으면
function isOnline(sc){if(!sc)return false;if(sc.online)return true;return S.sessions.some(x=>x.scid===sc.id&&/^(ccfolia|roll20)$/.test(x.src||""));}
function roomsOf(id){return (S.rooms||{})[id]||null;}
function roomChipsHTML(id){const r=roomsOf(id);if(!r)return "";const L=[];if(safeU(r.main))L.push(`<a class="room" href="${esc(safeU(r.main))}" target="_blank" rel="noopener">메인 방 ↗</a>`);
  (r.pc||[]).forEach(x=>{if(safeU(x.u))L.push(`<a class="room pc" href="${esc(safeU(x.u))}" target="_blank" rel="noopener">${esc(x.n||"개인진행")} ↗</a>`);});return L.length?`<span class="rooms">${L.join("")}</span>`:"";}
function roomEditHTML(sc,d){if(!S.canAdmin||!(d.online||isOnline({...sc,online:d.online})))return "";const r=S.roomDraft||(S.roomDraft=JSON.parse(JSON.stringify(roomsOf(sc.id)||{main:"",pc:[]})));
  const pcs=(d.sp||[]).filter(p=>p.k!==d.gm&&!isAnon(p)&&!/&/.test(p.name||"")),max=Math.max(1,pcs.length);
  return `<div class="sc-sec"><h4 data-en="ROOMS">세션방 링크${qh("회차 옆에 나와요. 이 칸은 주인에게만 보여요.")}</h4>
    <div class="roomed"><label class="rrow"><span>메인 방</span><input type="url" id="e-room-main" value="${esc(r.main||"")}" placeholder="https://ccfolia.com/rooms/…"></label>
      ${(r.pc||[]).map((x,i)=>`<div class="rrow"><input type="text" data-roomn="${i}" value="${esc(x.n||"")}" placeholder="개인진행" list="roompcs" class="rn"><input type="url" data-roomu="${i}" value="${esc(x.u||"")}" placeholder="개인진행 방 링크"><button type="button" class="ghost" data-roomx="${i}" title="빼기">✕</button></div>`).join("")}
      ${(r.pc||[]).length<max?`<button type="button" id="e-roomadd">＋ 개인진행 방</button>`:""}
      <datalist id="roompcs">${pcs.map(p=>`<option value="${esc((p.ch||pcSplit(p.name).name)+" 개인진행")}">`).join("")}</datalist></div></div>`;}
function roomPull(){const r=S.roomDraft;if(!r)return;const m=$("#e-room-main");if(m)r.main=m.value.trim();
  document.querySelectorAll("[data-roomn]").forEach(i=>{r.pc[+i.dataset.roomn].n=i.value.trim();});document.querySelectorAll("[data-roomu]").forEach(i=>{r.pc[+i.dataset.roomu].u=i.value.trim();});}
async function roomSave(id){const r=S.roomDraft;S.roomDraft=null;if(!r||!S.canAdmin)return;
  const clean={main:(r.main||"").trim(),pc:(r.pc||[]).filter(x=>(x.u||"").trim()).map(x=>({n:(x.n||"").trim(),u:x.u.trim()}))};
  const ref=S.db.doc("secrets/rooms_"+id);if(!clean.main&&!clean.pc.length){await ref.delete().catch(()=>{});return;}await ref.set(clean);}
function scenHTML(){
  const sc=scenById(S.cid);
  if(!sc){
    if(!S.loaded||!S.authUser)return `<div class="sc-page">${loaderHTML("scen")}</div>`;
    return `<div class="sc-page"><button class="ghost ownonly" id="scback">← 목록</button><div class="notice">이 세션을 찾을 수 없어요.</div></div>`;
  }
  // 비밀번호를 넣기 전에는 시나리오 페이지 대신 잠금 화면만: 누구로 들어갈지 고르고 비밀번호
  if(!isOpen(sc.id))return `<div class="sc-page lockpage"><div class="lkwrap"><div class="lkbox">
      <div class="lockicon">🔒</div><h2>${esc(sc.name)}</h2><div class="tip">잠긴 세션이에요</div>
      ${meChipsHTML(sc,S.lockPick,true)}
      ${S.lockPick?`<div class="lkpw"><div class="who">${S.lockPick==="ext"?`외부인은 로그를 <span class="me">읽기만</span> 할 수 있어요`:`<span class="me">${esc(meName(sc,S.lockPick))}</span>(으)로 들어가요`}</div>
        <form id="unlockf"><input type="text" id="unlockpw" placeholder="열람 비밀번호" autocomplete="off" autocapitalize="off" spellcheck="false"><button class="pri">열기</button></form>
        <div class="tip" id="unlockmsg" style="margin-top:8px"></div></div>`:`<div class="guest">같이 플레이한 친구에게 받은 비밀번호가 필요해요</div>`}
      <div class="homefoot"><button class="ghost ownonly" id="scback">← 목록</button><span style="flex:1"></span><span class="authbox"></span></div>
    </div></div></div>`;
  const days=(groups().find(g=>g.scen===sc.name)||{days:[]}).days;
  const txt=(v,ph)=>v?`<div class="sc-text">${esc(v)}</div>`:`<div class="sc-text empty">${ph}</div>`;
  if(S.scEdit){
    if(!S.scDraft||S.scDraft.id!==sc.id){S.scDraft=JSON.parse(JSON.stringify(sc));S.scDraft.sp=gmFirst(S.scDraft.sp,gmKey(S.scDraft));S.scBase=clone(S.scDraft);}
    const d=S.scDraft;
    return `<div class="sc-page">
      <div class="sc-top"><h2>세션 수정</h2><button class="ghost" data-x>취소</button><button class="pri" data-ok>저장</button></div>
      <div class="sc-sec"><div class="fields" style="margin:0">
        <label>시나리오 이름<input type="text" id="e-name" value="${esc(d.name)}"></label>
        <label>원어 제목<input type="text" id="e-orig" value="${esc(d.orig||"")}" placeholder="해외 시나리오면 원래 제목"></label>
        <label>룰 시스템<input type="text" id="e-sys" value="${esc(d.system||"")}" placeholder="예: D&D 5.5e, 더블크로스 3rd, CoC 7판, 인세인" list="syslist"></label>
        <label><span class="lbt">고정탁${qh("같은 인선으로 이어가는 탁이면 이름을 붙여요 (예: ㄹㅈㅅ)")}</span><input type="text" id="e-fix" value="${esc(d.fix||"")}" placeholder="비워 두면 없음" list="fixlist"></label>${fixListHTML()}
        <label class="chk"><input type="checkbox" id="e-online"${d.online||isOnline(sc)?" checked":""}${!d.online&&isOnline(sc)?" disabled title=\"코코포리아·롤20 로그가 있어서 온라인이에요\"":""}> 온라인 탁${qh("체크하면 세션방 링크를 넣을 수 있어요")}</label>
        <div class="donerow"><label class="chk"><input type="checkbox" id="e-done"${d.done?" checked":""}> 완주했어요</label><label class="donedate">완주한 날 <input type="date" id="e-doneat" value="${esc(d.doneAt||"")}"></label></div>
        <datalist id="syslist">${[...new Set(S.scens.map(x=>(x.system||"").trim()).filter(Boolean))].map(x=>`<option value="${esc(x)}">`).join("")}</datalist>
      </div></div>
      ${cvEditHTML(d,sc)}
      ${roomEditHTML(sc,d)}
      <div class="sc-sec"><h4 data-en="NO-LOG DAYS">녹음 없이 플레이한 날${qh("녹음이 금지된 세션처럼 로그가 없는 날이에요. 회차로만 보여요.")}</h4>
        <div class="plays">${(d.plays||[]).map((v,i)=>`<span class="playd"><input type="date" data-play="${i}" value="${esc(v)}"><button type="button" class="ghost" data-playdel="${i}" title="빼기">✕</button></span>`).join("")}<button type="button" id="e-playadd">＋ 날짜 추가</button></div>
      </div>
      ${S.canAdmin&&S.db?(()=>{const others=d.camp&&campById(d.camp)?campEps(campById(d.camp)).filter(e=>e.id!==sc.id):[];
        const dc=campById(d.camp);
        return `<div class="sc-sec"><h4 data-en="CAMPAIGN">캠페인이나 캠프${qh(dc&&isCamp(dc)?"캠프는 여러 탁이 같이 돈 모임이에요. 탁은 플레이 날짜 순서로 보여요.":"캠페인은 이어지는 시나리오예요. 룰을 비워 두면 캠페인 룰을 따라가고, 외전은 편 번호 없이 '외전'으로 표시돼요. 캠프는 여러 탁이 같이 돈 모임이에요(편 번호 없이 탁별로 보여요).")}</h4><div class="campfld">
        <select id="e-camp"><option value="">없음</option>${S.camps.map(c=>`<option value="${esc(c.id)}"${c.id===d.camp?" selected":""}>${esc(c.name)}${isCamp(c)?" · 캠프":c.done?" (완주)":""}</option>`).join("")}<option value="__new">＋ 새 캠페인…</option><option value="__newcamp">＋ 새 캠프…</option></select>
        ${dc&&!isCamp(dc)?`<span>순서</span><select id="e-campafter">${(()=>{/* 지금 자리를 기본으로 골라 둬요 (예전엔 아무것도 안 골라져서 저장할 때마다 '맨 앞'으로 옮겨졌어요) */if(d.campAfter===undefined){const all=dc?campEps(dc):[],ix=all.findIndex(e=>e.id===sc.id);d.campAfter=ix>0?all[ix-1].id:ix===0?"__first":"";}return "";})()}<option value=""${!d.campAfter?" selected":""}>날짜 순서대로</option><option value="__first"${d.campAfter==="__first"?" selected":""}>맨 앞</option>${others.map(e=>`<option value="${esc(e.id)}"${d.campAfter===e.id?" selected":""}>${esc(epLabel(campById(d.camp),e))} ${esc(e.name)} 뒤</option>`).join("")}</select>
        <label class="chk"><input type="checkbox" id="e-gaiden"${d.gaiden?" checked":""}> 외전</label>`:""}</div>
        </div>`;})():""}
      <div class="sc-sec"><h4 data-en="SUMMARY">개요</h4><textarea id="e-sum" placeholder="배경, 도입, 목표, 등장 NPC 등">${esc(d.summary||"")}</textarea></div>
      <div class="sc-sec"><h4 data-en="CAST">등장인물${qh("동그라미를 누르면 인장을 올려요(정사각형으로 잘려요). ×로 지우면 GM은 GM 그림, 나머지는 캐릭터 이름 첫 글자가 나와요. ↑↓로 바꾼 순서가 로그 화면의 숫자키 순서예요(GM은 늘 1번). 휴지통 버튼은 대사가 하나도 없는 플레이어만 지울 수 있어요. 바꾼 내용은 저장을 눌러야 반영돼요.")}</h4>
        ${(()=>{const c=SCC[sc.id];const zero=c?d.sp.filter(p=>p.k!==d.gm&&!(c[p.k]>0)).length:0;return `
        <div class="roster ed"><span></span><span class="h">인장</span><span class="h">플레이어 (로그에 나오는 이름)</span><span class="h">등장인물</span><span class="h">GM</span><span class="h" style="text-align:right">대사</span><span class="h" style="text-align:right">순서 · 지우기</span>
        ${d.sp.map((p,i)=>{const n=c?(c[p.k]||0):null;return `<button class="swatch" data-sw="${i}" style="--c:${fixC(p.c)}" title="색 바꾸기"></button>
          <button type="button" class="avb${d.gm===p.k?" gm":""}" data-av="${i}" style="--c:${fixC(p.c)}" title="눌러서 인장 올리기">${avHTML(p,d.gm===p.k)}${p.img?`<span class="avx" data-avx="${i}" title="인장 지우기">×</span>`:""}</button>
          <input type="text" data-nm="${i}" value="${esc(p.name)}"><input type="text" data-ch="${i}" value="${esc(p.ch||"")}" placeholder="등장인물 (선택)">
          <label class="gmr" title="GM으로 지정"><input type="radio" name="gm" data-gm="${p.k}" ${d.gm===p.k?"checked":""}><span>GM</span></label>
          <span class="cnum"><small>대사 </small>${n===null?"…":n}</span>
          <span class="mgb"><button type="button" class="ghost" data-emv="${i}" data-d="-1" title="위로" ${i===0?"disabled":""}>↑</button><button type="button" class="ghost" data-emv="${i}" data-d="1" title="아래로" ${i===d.sp.length-1?"disabled":""}>↓</button><button type="button" class="ghost" data-edel="${i}" title="${n===0?"목록에서 지우기":"대사가 있어서 못 지워요 (로그 화면에서 다른 플레이어로 옮긴 뒤 지울 수 있어요)"}" ${n===0?"":"disabled"} aria-label="지우기"><svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 7h16M9 7V4.5h6V7M6.5 7l1 12.5h9l1-12.5M10 11v5M14 11v5"/></svg></button></span><input type="text" class="memoin" data-memo="${i}" value="${esc(p.memo||"")}" placeholder="소개 (선택) · 세션 페이지와 리플레이북 등장인물에 나와요 · | 로 나누면 상자로 (예: PC1 | 커버: 학생 | 길을 잃은 약초꾼)">`;}).join("")}
        </div>
        <div style="margin-top:6px;display:flex;gap:12px;align-items:center;flex-wrap:wrap"><button type="button" id="e-spadd">＋ 플레이어 추가</button><label class="chk"><input type="radio" name="gm" data-gm="" ${d.gm?"":"checked"}>GM 없음</label>
          ${zero&&!(sc.plays||[]).length?`<button type="button" class="ghost" id="ezero">대사 없는 플레이어 ${zero}명 한꺼번에 지우기</button>`:""}</div>
        <input type="file" id="e-avfile" accept="image/*" style="display:none">
        `;})()}
      </div>

      ${S.canAdmin&&!days.some(x=>x.parts.length)?`<button id="scdel" style="color:var(--bad)">이 세션 지우기</button>`:""}
    </div>`;
  }
  return `<div class="sc-page">
    ${sc.fix?fixLineHTML(sc.fix,"campline"):""}
    ${campOf(sc)?isCamp(campOf(sc))?`<div class="campline">캠프 · <a href="#g-${esc(sc.camp)}">${esc(campOf(sc).name)}</a></div>`:`<div class="campline">📚 <a href="#g-${esc(sc.camp)}">${esc(campOf(sc).name)}</a> · ${esc(epLabel(campOf(sc),sc))}${sc.gaiden?"":` <span class="tip">(전체 ${campCount(campOf(sc))})</span>`}</div>`:""}
    ${(()=>{const t=`<h2${[...sc.name].length>16?' class="lt"':""}>${esc(sc.name)}${sc.orig?`<span class="orig">${esc(sc.orig)}</span>`:""}</h2>`,m=`${effSys(sc)?`<span class="sys" data-th="${themeOf(sc)||"pa"}">${esc(sysFull(effSys(sc)))}</span>`:""}`,a=(bookCan(sc)||S.canWrite)?`<div class="scacts">${bookCan(sc)?`<button id="scbook" type="button" title="리플레이북" aria-label="리플레이북" onclick="location.hash='b-${esc(sc.id)}'"><svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 6.5C10.3 5.2 7.9 4.6 4 4.8v13.4c3.9-.2 6.3.4 8 1.7 1.7-1.3 4.1-1.9 8-1.7V4.8c-3.9-.2-6.3.4-8 1.7z"/><path d="M12 6.5v13.4"/></svg></button>`:""}${S.canWrite?`<button id="scedit" type="button" title="세션 수정" aria-label="세션 수정"><svg viewBox="0 0 24 24" width="19" height="19" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15.5 4.5l4 4L8.5 19.5 4 20l.5-4.5z"/><path d="M13.5 6.5l4 4"/></svg></button>`:""}</div>`:"";
      const hv=coverOf(sc);return hv?`<div class="schero"><img src="${esc(hv.u)}" alt="" style="object-position:50% ${+hv.y>=0?hv.y:50}%">${a}<div class="schero-t">${t}<span class="scmeta">${m}</span></div></div>`
        :`<div class="sc-top">${t}<span class="scmeta">${m}</span>${a}</div>`;})()}
    ${(sc.summary||"").trim()?`<div class="sc-sec"><h4 data-en="SUMMARY">개요</h4>${txt(sc.summary,"")}</div>`:S.canWrite?`<div class="sc-sec"><h4 data-en="SUMMARY">개요</h4><div class="sc-empty"><span>개요를 쓰면 처음 보는 사람도 어떤 이야기인지 알 수 있어요.</span><button type="button" class="ghost" id="scsumw">개요 쓰기</button></div></div>`:""}
    <div class="sc-sec"><h4 data-en="CAST">등장인물${sc.sp.length?`<button type="button" class="mepk" id="mepick" title="내가 누구인지 바꾸기" aria-label="내가 누구인지 바꾸기"><svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M19.5 9A8 8 0 0 0 5.2 7.2L4 8.5"/><path d="M4 4v4.5h4.5"/><path d="M4.5 15a8 8 0 0 0 14.3 1.8l1.2-1.3"/><path d="M20 20v-4.5h-4.5"/></svg></button>`:""}</h4>${sc.sp.length?`<div class="castrow">${(sc.sp.some(p=>p.chr)?gmFirst(sc.sp.filter(p=>p.chr&&p.ch),gmKey(sc)):gmFirst(sc.sp.filter(p=>p.k===gmKey(sc)||!isAnon(p)&&!/&/.test(p.name)||p.ch),gmKey(sc))).map(p=>{const gm=p.k===gmKey(sc),q=pcSplit(p.name);return `<div class="cc${gm?" gm":""}${p.k===myK(sc.id)?" mine":""}" style="--c:${fixC(p.c)}"><div class="av">${avHTML(p,gm&&!p.chr)}</div><div class="cn">${esc(gm?(p.ch||gmWord(sc)):(p.ch||q.name))}</div><div class="cp">${gm?gmTag:q.n?`<span class="pcn">${q.n}</span>`:""}${p.ch||gm?esc(q.name):""}</div>${p.memo?ccMemo(p.memo):""}</div>`;}).join("")}</div>`:`<div class="sc-text empty">녹음을 올리면 화자가 여기 모여요.</div>`}</div>
    <div class="sc-sec"><h4 data-en="SESSIONS">${days.length&&days.every(x=>x.nolog||x.parts.every(p=>p.src==="ccfolia"||p.src==="roll20"))?"회차":"녹음"}${S.canAdmin&&isOnline(sc)?roomChipsHTML(sc.id):""}</h4>${days.length?daysHTML(days):`<div class="sc-text empty">아직 올린 회차가 없어요.</div>`}${S.db&&S.canWrite&&!sc.done?`<div class="upadd"><a class="btnlike" href="#up-${esc(sc.id)}">＋ 회차 올리기</a></div>`:""}</div>
    ${S.db?revSectionHTML(sc):""}
    ${S.db?galHTML(galSrcScen(sc)):""}
    ${S.canAdmin?(()=>{const help=(campOf(sc)?`이 비밀번호 하나로 ${campOf(sc).name}의 모든 ${isCamp(campOf(sc))?"탁이":"편이"} 열려요.`:"링크와 비밀번호를 같이 받은 사람만 이 세션을 보고 고칠 수 있어요.")+(fixOfScen(sc)?` 고정탁 ${fixOfScen(sc)}의 비밀번호와 같아요(새로 만들면 고정탁 전체가 바뀌어요).`:"")+" 비밀번호를 새로 만들면 예전 비밀번호로 연 사람은 다시 잠겨요. 이 칸은 주인에게만 보여요.";
      return `<div class="sc-sec"><h4 data-en="ACCESS">${campOf(sc)?campWord(campOf(sc))+" 비밀번호":"세션 비밀번호"}${qh(help)}</h4>
      ${S.secrets&&S.secrets[pwOf(sc)]?`<div class="pwrow"><code class="pw">${esc(S.secrets[pwOf(sc)])}</code>
        <button id="copyshare" type="button" title="${esc(shareUrl(sc.id))}">링크와 비밀번호 복사</button><button id="regenpw" class="ghost" type="button">새로 만들기</button></div>`:`<div class="tip">비밀번호를 만드는 중…</div>`}
    </div>`;})():""}
    ${(()=>{const c=campOf(sc);if(!c)return "";const es=campEps(c),i=es.findIndex(e=>e.id===sc.id),pv=es[i-1],nx=es[i+1];
      return pv||nx?`<div class="epnav">${pv?`<a href="#c-${esc(pv.id)}">◀ ${esc(epLabel(c,pv)||"이전 탁")}<small>${esc(pv.name)}</small></a>`:"<span></span>"}${nx?`<a class="r" href="#c-${esc(nx.id)}">${esc(epLabel(c,nx)||"다음 탁")} ▶<small>${esc(nx.name)}</small></a>`:"<span></span>"}</div>`:"";})()}
    <div class="homefoot"><button class="ghost ownonly" id="scback">← 목록</button><span style="flex:1"></span><span class="authbox"></span></div>
  </div>`;
}
// 시나리오 페이지에서 플레이어 순서 바꾸기·안 쓰는 플레이어 지우기
// SCC: 시나리오별 플레이어 대사 수 (모든 녹음 합계), 맨 위에 선언
async function loadScenCounts(sc){
  const m={};
  for(const s of S.sessions.filter(x=>info(x).scen===sc.name)){
    const snap=await S.db.collection(`sessions/${s.id}/chunks`).get();
    snap.docs.forEach(d=>(d.data().b||[]).forEach(b=>{m[b.s]=(m[b.s]||0)+1;}));
  }
  SCC[sc.id]=m;
}
// 녹음 목록을 다 받아온 뒤에만 대사 수를 세요 (빈 목록으로 세면 모두 0이 돼요)
function sessionsReady(id){return S.canAdmin?!!SUB.sessData.all:!!SUB.sessData[id];}
// 수정 창에서 바꾼 부분만 최신 시나리오에 적용 (다른 사람이 그 사이에 바꾼 건 그대로 둬요)
// 카드 이미지 = 공유 이미지 (첫 화면 카드 + 링크 미리보기에 같이) · 직접 올린 그림(og) 또는 갤러리 사진 + 보여줄 위치
function cvEditHTML(d,sc){const G=galRaw(sc).filter(p=>galT(p)!=="txt"),opts=[...(d.og?[{id:"og",u:d.og,lb:"올린 그림"}]:[]),...G.slice().sort((a,b)=>(a.at||0)-(b.at||0)).flatMap((p,i)=>{const im=galImgs(p);return im.map((q,k)=>({id:p.id+"|"+k,u:q.u||q.o,lb:"갤러리 "+(i+1)+(im.length>1?"-"+(k+1):"")}));})];
  const c=d.cover||{},cur=c.og?"og":c.id?c.id+"|"+(c.k||0):(d.og?"og":""),y=+c.y>=0?+c.y:50,cu=coverOf(d);
  return `<div class="sc-sec cvsec"><h4 data-en="CARD IMAGE">표지 그림${qh("첫 화면 카드, 세션 페이지 위, 링크 미리보기에 같이 쓰여요. 그림을 위아래로 끌거나 막대를 움직여서 보여줄 부분을 골라요 (4:3보다 긴 그림만 움직여요).")}</h4>
    <div class="cvpick"><button type="button" class="cvup" id="e-ogup"><span>＋</span><small>새로 올리기</small></button><input type="file" id="e-ogfile" accept="image/*" style="display:none">${opts.map(o=>`<button type="button" class="${o.id===cur?"on":""}" data-cvpick="${esc(o.id)}"><img src="${esc(o.u)}" alt="" loading="lazy"><small>${esc(o.lb)}</small></button>`).join("")}</div>
    ${cu?`<div class="cvprev cv" id="e-cvprev"><img src="${esc(cu.u)}" alt="" style="object-position:50% ${y}%" draggable="false"></div>
    <div class="cvrng">위 <input type="range" id="e-cvy" min="0" max="100" value="${y}"> 아래${cur==="og"?`<button type="button" class="ghost" id="e-ogdel" style="margin-left:auto">올린 그림 빼기</button>`:""}</div>`:`<div class="tip">그림을 올리거나 갤러리 사진을 고르면 첫 화면 카드와 링크 미리보기에 나와요.</div>`}</div>`;}
// 올린 그림: 비율은 그대로, 긴 쪽 1200px
// 공유 그림(세션 수정에서 올리는 것)은 갤러리처럼 중요하지 않아서 작게·많이 압축
function bindCvEdit(){const d=S.scDraft;if(!d)return;const sc=scenById(S.cid);
  document.querySelectorAll("[data-cvpick]").forEach(b=>b.onclick=()=>{const pl=window.__scPull;pl&&pl();const id=b.dataset.cvpick,y=+(d.cover&&d.cover.y)>=0?+d.cover.y:50;
    if(id==="og")d.cover={og:1,y};else{const [pid,k]=id.split("|");const p=galRaw(sc).find(x=>x.id===pid);const q=p&&galImgs(p)[+k||0];if(q)d.cover={id:pid,k:+k||0,u:q.u||q.o,w:q.w||0,h:q.h||0,y};}render();});
  const r=$("#e-cvy"),pv=$("#e-cvprev"),im=pv&&pv.querySelector("img");if(!r||!im)return;
  const setY=v=>{v=Math.max(0,Math.min(100,Math.round(v)));r.value=v;im.style.objectPosition=`50% ${v}%`;if(!d.cover)d.cover={og:1,y:v};else d.cover={...d.cover,y:v};};
  r.oninput=()=>setY(+r.value);
  let sy=null,s0=0;pv.onpointerdown=e=>{sy=e.clientY;s0=+r.value;pv.setPointerCapture(e.pointerId);};
  pv.onpointermove=e=>{if(sy==null)return;const ex=im.naturalHeight&&im.naturalWidth?im.clientWidth*im.naturalHeight/im.naturalWidth-im.clientHeight:0;if(ex<=0)return;setY(s0-(e.clientY-sy)/ex*100);};
  pv.onpointerup=pv.onpointercancel=()=>{sy=null;};}
function mergeScenEdit(L,base,d){
  if(JSON.stringify(d.cover||null)!==JSON.stringify(base.cover||null)){if(d.cover)L.cover=d.cover;else delete L.cover;}
  ["name","system","summary","orig","doneAt"].forEach(f=>{if((d[f]||"")!==(base[f]||""))L[f]=d[f];});
  if(!!d.done!==!!base.done)L.done=!!d.done;
  if(!!d.online!==!!base.online){if(d.online)L.online=true;else delete L.online;}
  if((d.theme||"")!==(base.theme||"")){if(d.theme)L.theme=d.theme;else delete L.theme;}
  if((d.og||"")!==(base.og||"")){if(d.og)L.og=d.og;else delete L.og;}
  if((d.fix||"")!==(base.fix||"")){if(d.fix)L.fix=d.fix;else delete L.fix;}
  if(JSON.stringify(d.aliases||[])!==JSON.stringify(base.aliases||[]))L.aliases=d.aliases;
  if((d.gm||null)!==(base.gm||null)){if(d.gm)L.gm=d.gm;else delete L.gm;}
  {const pl=[...new Set((d.plays||[]).filter(x=>/^\d{4}-\d\d-\d\d$/.test(x)))].sort();if(JSON.stringify(pl)!==JSON.stringify(base.plays||[])){if(pl.length)L.plays=pl;else delete L.plays;}}
  d.sp=(d.sp||[]).filter(p=>(p.name||"").trim());
  const bk=new Map((base.sp||[]).map(p=>[p.k,p])),dk=new Map((d.sp||[]).map(p=>[p.k,p]));
  let arr=(L.sp||[]).filter(p=>!(bk.has(p.k)&&!dk.has(p.k)));
  (d.sp||[]).forEach(p=>{if(!bk.has(p.k)&&!arr.some(x=>x.k===p.k))arr.push(JSON.parse(JSON.stringify(p)));});
  (d.sp||[]).forEach(p=>{const b=bk.get(p.k)||{},l=arr.find(x=>x.k===p.k);if(!l)return;["name","ch","c"].forEach(f=>{if((p[f]||"")!==(b[f]||""))l[f]=p[f];});if((p.memo||"")!==(b.memo||"")){if(p.memo)l.memo=p.memo;else delete l.memo;}if((p.img||"")!==(b.img||"")){if(p.img)l.img=p.img;else delete l.img;}if(!!p.noimg!==!!b.noimg){if(p.noimg)l.noimg=true;else delete l.noimg;}});
  if((d.sp||[]).map(p=>p.k).join()!==(base.sp||[]).map(p=>p.k).join()){
    const pos=new Map(d.sp.map((p,i)=>[p.k,i]));
    arr=[...arr.filter(p=>pos.has(p.k)).sort((a,b)=>pos.get(a.k)-pos.get(b.k)),...arr.filter(p=>!pos.has(p.k))];
  }
  L.sp=arr;
}
// 공유 링크는 p/시나리오.html (미리보기 이미지가 들어간 페이지) → 열면 바로 시나리오로 넘어가요
function shareUrl(id){return location.origin+location.pathname.replace(/index\.html$/,"")+"p/"+id+".html";}
function bindScen(){
  bindPartEdit();renderAuth();
  {const up=$("#e-ogup"),fi=$("#e-ogfile");
    if(up&&fi){up.onclick=()=>fi.click();
      fi.onchange=async ev=>{const f=ev.target.files[0];if(!f||!S.scDraft)return;
        try{const pl=window.__scPull;pl&&pl();toast("올리는 중…",1500);const prev=S.scDraft.og;S.scDraft.og=await upOg(S.scDraft.id,f);delOg(prev,(scenById(S.scDraft.id)||{}).og);S.scDraft.cover={og:1,y:50};render();toast("저장을 눌러야 적용돼요");}catch(e){toast("이미지를 읽지 못했어요");}};}
    const del=$("#e-ogdel");if(del)del.onclick=()=>{const pl=window.__scPull;pl&&pl();delete S.scDraft.og;if(S.scDraft.cover&&S.scDraft.cover.og)delete S.scDraft.cover;render();};}
  document.querySelectorAll("[data-theme-set]").forEach(b=>b.onclick=()=>{if(!S.scDraft)return;const k=b.dataset.themeSet;
    if(k)S.scDraft.theme=k;else delete S.scDraft.theme;
    document.querySelectorAll("[data-theme-set]").forEach(x=>x.classList.toggle("on",x===b));
    if(k)document.body.dataset.theme=k;else delete document.body.dataset.theme;});
  {const sc0=scenById(S.cid);if(sc0&&S.canWrite&&sessionsReady(sc0.id)&&(!SCC[sc0.id]||SCC["_s"+sc0.id])&&!SCC["_l"+sc0.id]){SCC["_l"+sc0.id]=1;delete SCC["_s"+sc0.id];loadScenCounts(sc0).then(()=>{delete SCC["_l"+sc0.id];if(S.cid===sc0.id){if(S.scEdit){const pl=window.__scPull;pl&&pl();}render();}}).catch(()=>{delete SCC["_l"+sc0.id];});}}
  document.querySelectorAll(".lkwrap [data-mek]").forEach(b=>b.onclick=()=>{S.lockPick=b.dataset.mek;render();});
  const uf=$("#unlockf");if(uf){const inp=$("#unlockpw");setTimeout(()=>inp.focus(),0);uf.onsubmit=async ev=>{ev.preventDefault();const pw=inp.value.trim();if(!pw)return;const msg=$("#unlockmsg");msg.textContent="확인하는 중…";
    const id=S.cid,pick=S.lockPick;
    try{await unlockScen(pwOf(scenById(id))||id,pw);setMe(id,pick);S.lockPick=null;msg.textContent="열렸어요!";refreshCanWrite();}catch(e){msg.textContent=e&&e.code==="permission-denied"?"비밀번호가 틀렸어요.":"열지 못했어요: "+(e.code||e.message);}};}
  const mep=$("#mepick");if(mep)mep.onclick=()=>mePicker(scenById(S.cid));
  const scx=scenById(S.cid);
  const cs=$("#copyshare");if(cs)cs.onclick=async()=>{const t=`[${campOf(scx)?campOf(scx).name+" · ":""}${scx.name}] TRPG 로그\n${shareUrl(scx.id)}\n비밀번호: ${S.secrets[pwOf(scx)]}`;try{await navigator.clipboard.writeText(t);toast("복사했어요. 친구들에게 붙여넣어 보내면 돼요");}catch(e){toast("복사가 막혔어요");}};
  const rg=$("#regenpw");if(rg)rg.onclick=()=>confirmBox("비밀번호를 새로 만들까요? 예전 비밀번호로 연 사람은 모두 다시 잠겨요.","새로 만들기",async()=>{try{const fx=fixOfScen(scx);await S.db.doc("secrets/"+(fx?fixKey(fx):pwOf(scx))).set({pw:genPw()});if(fx)ownerMaintain();toast("새 비밀번호를 만들었어요");}catch(e){toast("바꾸지 못했어요");}});
  const b=$("#scback");if(b)b.onclick=()=>{location.hash="";};
  const e=$("#scedit");if(e)e.onclick=()=>{S.scEdit=true;S.roomDraft=null;render();};
  const sw=$("#scsumw");if(sw)sw.onclick=()=>{S.scEdit=true;S.roomDraft=null;render();setTimeout(()=>{const t=$("#e-sum");if(t){t.scrollIntoView({block:"center"});t.focus();}},60);};
  if(!S.scEdit){const sc0=scenById(S.cid);if(sc0){bindRevs(sc0);bindGal(galSrcScen(sc0));}}
  if(!S.scEdit)return;
  const sc=scenById(S.cid);if(!sc){S.scEdit=false;return;}
  const d=S.scDraft;
  {const eo=$("#e-online");if(eo)eo.onchange=()=>{pull();render();};}
  {const ra=$("#e-roomadd");if(ra)ra.onclick=()=>{pull();const pcs=(d.sp||[]).filter(p=>p.k!==d.gm&&!isAnon(p)&&!/&/.test(p.name||""));S.roomDraft.pc.push({n:pcs.length===1?(pcs[0].ch||pcSplit(pcs[0].name).name)+" 개인진행":"",u:""});render();};
   document.querySelectorAll("[data-roomx]").forEach(b=>b.onclick=()=>{pull();S.roomDraft.pc.splice(+b.dataset.roomx,1);render();});}
  const pull=()=>{roomPull();{const eo=$("#e-online");if(eo&&!eo.disabled)d.online=eo.checked;}d.name=$("#e-name").value.trim()||d.name;d.system=$("#e-sys").value.trim();d.fix=($("#e-fix")?.value||"").trim();d.orig=$("#e-orig").value.trim();d.done=$("#e-done").checked;d.doneAt=d.done?$("#e-doneat").value:"";d.summary=$("#e-sum").value.replace(/\s+$/,"");
    document.querySelectorAll("[data-nm]").forEach(i=>{const v=i.value.trim();if(v)d.sp[+i.dataset.nm].name=v;});
    document.querySelectorAll("[data-ch]").forEach(i=>{d.sp[+i.dataset.ch].ch=i.value.trim();});
    document.querySelectorAll("[data-memo]").forEach(i=>{const v=i.value.trim(),q=d.sp[+i.dataset.memo];if(!q)return;if(v)q.memo=v;else delete q.memo;});
    const g=document.querySelector("[data-gm]:checked");if(g){if(g.dataset.gm)d.gm=g.dataset.gm;else delete d.gm;}
    if(document.querySelector(".plays"))d.plays=[...document.querySelectorAll("[data-play]")].map(i=>i.value);
    const ec=$("#e-camp");if(ec&&!/^__new/.test(ec.value))d.camp=ec.value;const ea=$("#e-campafter");if(ea)d.campAfter=ea.value;const eg=$("#e-gaiden");if(eg)d.gaiden=eg.checked;if(isCamp(campById(d.camp)))d.gaiden=false;};
  {const ec=$("#e-camp");if(ec)ec.onchange=async()=>{if(ec.value==="__new"||ec.value==="__newcamp"){const cm=ec.value==="__newcamp";const n=(await uiPrompt(cm?"새 캠프 이름":"새 캠페인 이름")||"").trim();if(!n){ec.value=d.camp||"";return;}
      if(cm){try{pull();const id=await newCamp(n,"","camp");d.camp=id;d.campAfter="";d.gaiden=false;S.camps.push({id,name:n,system:"",kind:"camp",eps:[]});toast("캠프를 만들었어요");render();}catch(e){writeFail(e);}return;}
      try{pull();const id=await newCamp(n,d.system||"");d.camp=id;d.campAfter="";d.system="";S.camps.push({id,name:n,system:sc.system||"",eps:[]});toast("캠페인을 만들었어요. 캠페인 룰은 캠페인 페이지에서 바꿀 수 있어요",3500);render();}catch(e){writeFail(e);}return;}
    pull();d.campAfter="";render();};}
  {const pa=$("#e-playadd");if(pa)pa.onclick=()=>{pull();d.plays=[...(d.plays||[]),new Date(Date.now()+9*3600e3).toISOString().slice(0,10)];render();};}
  document.querySelectorAll("[data-playdel]").forEach(b=>b.onclick=()=>{pull();d.plays.splice(+b.dataset.playdel,1);render();});
  {const sa=$("#e-spadd");if(sa)sa.onclick=()=>{pull();d.sp.push({k:"k"+rid(),name:"",c:COLORS[d.sp.length%COLORS.length]});render();setTimeout(()=>{const i=document.querySelector(`[data-nm="${d.sp.length-1}"]`);i&&i.focus();},0);};}
  document.querySelectorAll("[data-sw]").forEach(btn=>btn.onclick=()=>{pull();const p=d.sp[+btn.dataset.sw];p.c=COLORS[(COLORS.indexOf(p.c)+1)%COLORS.length];render();});
  window.__scPull=pull;bindCvEdit();
  {const fi=$("#e-avfile");let at=-1;
    const upload=i=>{at=i;if(fi){fi.value="";fi.click();}};
    document.querySelectorAll("[data-av]").forEach(btn=>btn.onclick=async ev=>{if(ev.target.closest("[data-avx]")){pull();const q=d.sp[+btn.dataset.av];delete q.img;q.noimg=true;render();return;}
      const i=+btn.dataset.av,L=prevAvs(sc,d);if(!L.length){upload(i);return;}
      const r=await avPick(L,d.sp[i]);if(r==="up")upload(i);else if(r){pull();d.sp[i].img=r;delete d.sp[i].noimg;render();toast("저장을 눌러야 적용돼요");}});

    if(fi)fi.onchange=async ev=>{const f=ev.target.files[0];if(!f||at<0)return;try{const cr=await cropImage(f);if(!cr)return;pull();d.sp[at].img=cr;delete d.sp[at].noimg;render();toast("저장을 눌러야 적용돼요");}catch(e){toast("이미지를 읽지 못했어요");}};}
  document.querySelectorAll("[data-emv]").forEach(btn=>btn.onclick=()=>{pull();const i=+btn.dataset.emv,j=i+(+btn.dataset.d);if(j<0||j>=d.sp.length)return;[d.sp[i],d.sp[j]]=[d.sp[j],d.sp[i]];render();});
  document.querySelectorAll("[data-edel]").forEach(btn=>btn.onclick=()=>{pull();const p=d.sp[+btn.dataset.edel];if(!p)return;d.sp=d.sp.filter(x=>x!==p);if(d.gm===p.k)delete d.gm;render();});
  const ez=$("#ezero");if(ez)ez.onclick=()=>{pull();const c=SCC[sc.id]||{};d.sp=d.sp.filter(p=>p.k===d.gm||c[p.k]>0);render();};
  document.querySelectorAll(".sc-page textarea").forEach(t=>{const fit=()=>{t.style.height="auto";t.style.height=Math.max(140,t.scrollHeight+4)+"px";};fit();t.oninput=fit;});
  document.querySelector("[data-x]").onclick=()=>{if(S.scDraft&&S.scDraft.og!==sc.og)delOg(S.scDraft.og,sc.og);S.scEdit=false;S.scDraft=null;S.roomDraft=null;render();};
  document.querySelector("[data-ok]").onclick=async()=>{
    pull();if(S.canAdmin)roomSave(sc.id).catch(e=>writeFail(e));
    const old=sc.name;
    const other=findScen(d.name);
    if(d.name!==old&&other&&other.id!==sc.id){/* 같은 시나리오를 다른 판으로 또 간 경우: 보이는 이름은 같게, 안쪽 이름만 보이지 않는 글자로 달리해요 (녹음 올리기와 같은 방식) */
      if(!await uiConfirm(`'${other.name.replace(/\u2060/g,"")}' 세션이 이미 있어요.\n같은 이름의 다른 세션으로 둘까요? 두 세션의 회차는 섞이지 않아요.`,{ok:"같은 이름으로 두기"}))return;
      let m=d.name;while(S.scens.some(x=>x.id!==sc.id&&(x.name===m||normName(x.name)===normName(m)||(x.aliases||[]).includes(m))))m+="\u2060";d.name=m;}
    const mine=S.sessions.filter(x=>info(x).scen===old);
    if(d.name!==old){d.aliases=[...new Set([...(d.aliases||[]),old])].filter(a=>a!==d.name);}
    const base=S.scBase||clone(sc),dd=clone(d);
    if((base.og||"")!==(dd.og||""))delOg(base.og,dd.og);
    S.scEdit=false;S.scDraft=null;S.scBase=null;render();
    await mutateScen(sc.id,L=>mergeScenEdit(L,base,dd));
    if(S.canAdmin&&("camp" in dd||"gaiden" in dd)){const cur=campOf(sc)?campEps(campOf(sc)).map(e=>e.id):[];const curAfter=cur.indexOf(sc.id)>0?cur[cur.indexOf(sc.id)-1]:(cur.indexOf(sc.id)===0?"__first":"");
      if((dd.camp||"")!==(base.camp||"")||!!dd.gaiden!==!!base.gaiden||(dd.campAfter&&dd.campAfter!==curAfter)){try{await setEpCamp(sc.id,dd.camp||"",dd.campAfter||"",dd.gaiden);}catch(e){writeFail(e);}}}
    if(d.name!==old){
      for(const s of mine){
        try{await retry(()=>S.db.doc("sessions/"+s.id).update({scen:d.name}));}catch(e){writeFail(e);}
        await sleep(120);
      }
    }
    toast("저장했어요");
  };
  const del=$("#scdel");if(del)del.onclick=()=>confirmBox(`'${sc.name}' 세션과 개요를 지울까요?`,"삭제",async()=>{S.scEdit=false;location.hash="";try{await retry(()=>S.db.doc("scenarios/"+sc.id).delete());}catch(e){toast("지우지 못했어요");}});
}

// ---------- 캠페인 이전 편 인장 ----------
const avKey=v=>String(v||"").replace(/\s+/g,"").toLowerCase();
// 같은 캠페인의 다른 편에 있는 인장들 (같은 그림은 한 번만, 가까운 편 것이 앞에)
function prevAvs(sc,d){const c=campOf(sc);if(!c||isCamp(c))return [];const out=[],seen=new Set(),eps=campEps(c).filter(e=>e.id!==sc.id);
  for(const e of eps.reverse())for(const p of e.sp||[]){const sk=p.img+"|"+avKey(p.ch||p.name);if(!safeU(p.img)||seen.has(sk))continue;seen.add(sk);
    out.push({img:p.img,ch:p.ch||"",name:pcSplit(p.name||"").name,gm:p.k===gmKey(e),ep:epLabel(c,e)||e.name,c:p.c});}
  return out;}
// 인장이 빈 캐릭터는 같은 캠페인의 이전 편(없으면 다른 편)에서 같은 캐릭터 인장을 자동으로 써요
// 같은 캐릭터 = 등장인물 이름이 같음 · 등장인물 이름이 없으면 플레이어 이름과 GM 여부가 같음 · ×로 지운 칸(noimg)은 빼요
function inheritAv(){(S.camps||[]).forEach(c=>{if(isCamp(c))return;const eps=campEps(c);
  eps.forEach((e,i)=>(e.sp||[]).forEach(p=>{if(p.img||p.noimg)return;const gm=p.k===gmKey(e),pn=avKey(pcSplit(p.name||"").name);
    const hit=q=>safeU(q.img)&&(p.ch?q.ch&&avKey(q.ch)===avKey(p.ch):!q.ch&&(q.k===gmKey(eps[j]))===gm&&avKey(pcSplit(q.name||"").name)===pn);
    let j,m=null;const order=[...Array(i).keys()].reverse().concat([...Array(eps.length).keys()].slice(i+1));
    for(j of order){m=(eps[j].sp||[]).find(hit);if(m)break;}
    if(m)p.img=m.img;}));});}
function avPick(L,p){return new Promise(res=>{const m=document.createElement("div");m.className="modal uimodal avpickm";m.setAttribute("role","dialog");m.setAttribute("aria-modal","true");
  const who=p.ch||pcSplit(p.name||"").name||"이 사람";
  m.innerHTML=`<div class="box"><h2>${esc(who)} 인장</h2><div class="uimsg">이전 편 인장에서 고르거나 새로 올려요</div><div class="avpick">
    <button type="button" class="avp up" data-pv="up"><span class="av">＋</span><b>새로 올리기</b></button>
    ${L.map((x,i)=>`<button type="button" class="avp${avKey(x.ch)&&avKey(x.ch)===avKey(p.ch)?" same":""}" data-pv="${i}" style="--c:${fixC(x.c)}"><span class="av"><img src="${esc(safeU(x.img))}" alt=""></span><b>${esc(x.ch||x.name)}</b><small>${esc(x.ep)}${x.ch?` · ${esc(x.name)}`:""}</small></button>`).join("")}
    </div><div class="btns"><button class="ghost" data-u="0">취소</button></div></div>`;
  document.body.appendChild(m);const close=v=>{document.removeEventListener("keydown",key,true);m.remove();res(v);};
  const key=e=>{if(e.key==="Escape"){e.preventDefault();e.stopPropagation();close(null);}};document.addEventListener("keydown",key,true);
  m.onclick=e=>{if(e.target===m)close(null);const b=e.target.closest("[data-pv]");if(b)close(b.dataset.pv==="up"?"up":L[+b.dataset.pv].img);if(e.target.closest('[data-u="0"]'))close(null);};
  setTimeout(()=>{(m.querySelector(".avp.same")||m.querySelector(".avp")).focus();},30);});}
// 등장인물 소개: 리플레이북과 같은 글 (| 로 나눈 짧은 칸은 작은 상자, 긴 문장은 글로)
function ccMemo(m){m=String(m||"").trim();if(!m)return "";const chips=[],descs=[];
  (/[|│]/.test(m)?m.split(/\s*[|│]\s*/):[m]).forEach(sg=>{sg=sg.trim();if(!sg)return;if(!/[|│]/.test(m)||sg.length>=34||/[.。다요]\s*$/.test(sg)&&sg.length>=14)descs.push(sg);else chips.push(sg);});
  return `<div class="cm">${chips.length?`<span class="cmchips">${chips.map(c=>`<i>${esc(c)}</i>`).join("")}</span>`:""}${descs.map(d=>`<span class="cmt">${esc(d)}</span>`).join("")}</div>`;}
