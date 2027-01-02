// 코코 로그방 · 리플레이북 (#b-세션id): 로그를 책처럼 · 표지·등장인물·차례·본문·후기 · 책 고치기(본문/잡담/빼기)
// (js/ 파일들은 한 덩어리처럼 이어서 읽어요 · 순서는 index.html)
// 줄마다 bk 값으로 책에 어떻게 들어갈지 정해요: 0 본문 · 1 잡담(플레이어 이름으로 작게) · 2 빼기 (bkOf, log.js)
const BOOK_SIZES={b6:{n:"B6",w:484,h:688,lab:"B6 (128×182)"},a5:{n:"A5",w:559,h:794,lab:"A5 (148×210)"},b5:{n:"B5",w:687,h:971,lab:"B5 (182×257)"}};
const BOOK_ZB=true; // 줄무늬: 기본으로 켜요 (끄면 기억)
const BOOK_ACC={wa:"#b0101a",deco:"#8a2a12",dx:"#e0263d",plain:"#1c1c1b"};

function bookCan(sc){return !!sc&&(S.canAdmin||isOpen(sc.id)&&!isExt(sc.id));}
function bookOpen(scid){
  S.book={scid,noOoc:(()=>{try{return localStorage.getItem("trpg-booknoooc")==="1";}catch(e){return false;}})(),zebra:true,mode:"view",size:(()=>{try{const v=localStorage.getItem("trpg-booksize");return BOOK_SIZES[v]?v:"a5";}catch(e){return "a5";}})(),parts:null,sel:new Set(),anchor:null,editing:null,err:""};
  render();bookLoad();
}
// 세션의 모든 회차·부 로그를 순서대로 불러와요
async function bookLoad(){
  const B=S.book;if(!B)return;const sc=scenById(B.scid);
  if(!sc||!S.db||!S.loaded){B.tries=(B.tries||0)+1;if(B.tries<60)setTimeout(bookLoad,400);else render();return;}
  if(!bookCan(sc)){render();return;}
  const g=groups().find(x=>x.scen===sc.name),list=[];
  for(const d of g?g.days:[])for(const s of d.parts)list.push({s,d});
  // 1) 기억해 둔 로그 묶음이 있으면 먼저 보여줘요 (최신본이 올 때까지 고치기는 잠가요)
  const mem=NAVC.book.get(sc.id);
  if(mem&&!B.parts){B.cache=await bookCacheGet(sc.id);if(S.book!==B)return;B.parts=mem;B.stale=true;B.ver=(B.ver||0)+1;watchRevs(sc.id);watchBookCms(sc.id);render();}
  // 2) 회차들을 한꺼번에 새로 받아요
  let parts;
  try{parts=await Promise.all(list.map(async({s,d})=>{const snap=await S.db.collection(`sessions/${s.id}/chunks`).get();
      const chunks={};snap.docs.forEach(x=>{chunks[x.data().i]=x.data().b||[];});return {sid:s.id,day:d.day,part:s.part,chunks};}));}
  catch(e){if(B.parts){B.stale=false;return;}B.err=e.code==="permission-denied"?"로그가 잠겨 있어요. 세션 비밀번호로 들어와 주세요.":"로그를 불러오지 못했어요: "+(e.code||e.message);render();return;}
  if(S.book!==B)return;
  const sig=P=>JSON.stringify(P.map(p=>[p.sid,p.day,p.part,p.chunks]));
  if(B.parts&&B.stale){B.stale=false;if(sig(B.parts)===sig(parts)){NAVC.book.set(sc.id,B.parts);return;}
    NAVC.book.set(sc.id,parts);B.parts=parts;B.ver=(B.ver||0)+1;render();return;}
  NAVC.book.set(sc.id,parts);
  B.cache=await bookCacheGet(sc.id);if(S.book!==B)return;
  B.parts=parts;B.ver=(B.ver||0)+1;watchRevs(sc.id);watchBookCms(sc.id);render();
}
// 이 시나리오의 댓글 전부 → 리플북 책날개 여백에 (바뀌면 쪽을 다시 나눠요)
function watchBookCms(scid){const B=S.book;if(!B||B.cmU||!S.db||S.local)return;
  B.cmU=S.db.collection("comments").where("scid","==",scid).onSnapshot(snap=>{if(S.book!==B)return;
    const list=snap.docs.map(d=>({id:d.id,...d.data()})).sort((a,b)=>(a.created||0)-(b.created||0));
    const key=JSON.stringify(list.map(c=>[c.id,c.text,c.q||""]));if(key===B.cmKey)return;const first=B.cmKey==null;B.cmKey=key;B.cms=list;
    if(B.parts&&!(first&&!list.length)){B.ver=(B.ver||0)+1;if(typeof bookRender==="function"&&$("#bkpages"))bookRender();}},()=>{});
  S.unsub.push(()=>{if(B.cmU){B.cmU();B.cmU=null;}});}
function bookItems(P){const out=[];Object.keys(P.chunks).map(Number).sort((a,b)=>a-b).forEach(ci=>P.chunks[ci].forEach(b=>out.push({b,ci,sid:P.sid})));return out;}
// 고친 내용은 세션 로그(chunks)에 바로 저장해요 · 같은 줄을 로그 페이지에서도 보게 돼요
function bookStaleNo(){if(S.book&&S.book.stale){toast("최신 로그를 받는 중이에요 · 잠깐 뒤에 다시 해 주세요");return true;}return false;}
async function bookSet(changes,noUndo){
  const B=S.book;if(!B||!B.parts||bookStaleNo())return;const by={},inv=[];
  changes.forEach(c=>{const P=B.parts.find(p=>p.sid===c.sid);if(!P)return;const arr=P.chunks[c.ci];const b=arr&&arr.find(x=>x.id===c.id);if(!b)return;
    const f0={};Object.keys(c.f).forEach(k=>{f0[k]=b[k];});inv.push({sid:c.sid,ci:c.ci,id:c.id,f:f0});
    Object.keys(c.f).forEach(k=>{if(c.f[k]===undefined)delete b[k];else b[k]=c.f[k];});B.ver=(B.ver||0)+1;(by[c.sid+"|"+c.ci]=by[c.sid+"|"+c.ci]||[]).push({t:"set",id:c.id,f:c.f});});
  if(!noUndo&&inv.length){(B.undo=B.undo||[]).push(inv);if(B.undo.length>100)B.undo.shift();}
  bookRender();
  Object.keys(by).forEach(k=>NAVC.sess.delete(k.split("|")[0]));/* 책에서 고친 회차의 로그 기억은 비워요 */
  try{for(const key of Object.keys(by)){const [sid,ci]=key.split("|");const ref=S.db.doc(`sessions/${sid}/chunks/${ckey(+ci)}`);
    await S.db.runTransaction(async tx=>{const d=await tx.get(ref);const arr=d.exists?clone(d.data().b||[]):[];by[key].forEach(op=>applyOp(arr,op));tx.set(ref,{i:+ci,b:arr});});}
  }catch(e){writeFail(e);}
}

// ---------- 책 내용 → 블록 ----------
function bookSp(sc,k){if(k===ALL)return ALLSP;return (sc.sp||[]).find(p=>p.k===k)||null;}
// 여백 코멘트가 달린 구절은 본문에서 굵게 (처음 나온 곳 하나)
function bookCq(h,q){if(!q||!q.length)return h;if(Array.isArray(q))return q.reduce((a,x)=>bookCq(a,x),h);const e=esc(q);const i=h.indexOf(e);return i<0?h:h.slice(0,i)+`<b class="bcq">${e}</b>`+h.slice(i+e.length);}
function bookTxt(x,inQ){
  // 「」 안은 대사, 밖은 행동 묘사(옅게) · 쪽이 나뉘어 「 가 앞쪽에 있으면 inQ
  x=x||"";if(!/「/.test(x)&&!inQ)return esc(x).replace(/\n/g,"<br>");
  let pre="";
  if(inQ){const i=x.indexOf("」");const h=i<0?x:x.slice(0,i+1);pre=`<span class="bq">${esc(h)}</span>`;x=i<0?"":x.slice(i+1);}
  const out=esc(x).replace(/(「[^」]*」?)/g,'\u0001$1\u0002').split(/(\u0001[^\u0002]*\u0002)/).map(t=>!t?"":t[0]==="\u0001"?`<span class="bq">${t.slice(1,-1)}</span>`:t.trim()?`<span class="ba">${t}</span>`:t).join("");
  return (pre+out).replace(/\n/g,"<br>");
}
function bookBlocks(sc,edit){
  // 장은 단락(큰 단락)으로만 나눠요 · 회차·부는 쪽 아래 날짜로만 보여요
  const B=S.book,th=themeOf(sc)||"plain",gk=gmKey(sc),gmw=gmAb(sc);
  const out=[];let n=0,show=!edit&&!!B.show;/* show: 완성본에서 뺀 줄·시작/끝 표시도 보기 */
  PRE.book=new Set();
  const nouns=nounGroupsOf(sc).filter(g=>g.d),noted=new Set();
  const noteFor=txt=>{const r=[];nouns.forEach(g=>{if(noted.has(g.n))return;if([g.n,...g.a].some(w=>nounIn(txt,w))){noted.add(g.n);r.push({k:"note",n:g.n,d:g.d});}});return r;};
  B.parts.forEach(P=>{
    const multi=B.parts.filter(q=>q.day===P.day).length>1,day=P.day;
    if(edit)out.push({k:"day",text:fmtDay(P.day)+(multi?` ${pieceNo(P.part)}`:""),day});
    // 본세션 시작 줄 앞은 따로 고르지 않으면 빼기로 (1·2로 책에 넣을 수 있어요)
    const its=bookItems(P),st=startIdOf(its.map(e=>e.b));preIds(its.map(e=>e.b)).forEach(id=>PRE.book.add(id));
    const en=endIdOf(its.map(e=>e.b));
    its.forEach(e=>{const b=e.b,bk=bkOf(b);if(st&&b.id===st&&(edit||show))out.push({k:"start",sid:P.sid,day,vis:show});
      if(bk===2&&!edit&&!show)return;if(bk===1&&!edit&&B.noOoc)return;const base={id:b.id,ci:e.ci,sid:e.sid,bk,day,...(b.bnp?{np:1}:{})};
      if(sceneEndTx(b)&&!b.st&&bk!==1&&(b.s===NOTE||(bookSp(sc,b.s)||{}).k===gk)){out.push({...base,k:"scend"});return;}
      if(b.s===SEC){if(secLv(b)<=1)out.push({...base,k:"chap",label:"CHAPTER "+(++n),title:b.x||"단락"});else out.push({...base,k:"scene",text:b.x||"",lv:secLv(b)});return;}
      if(b.s===NOTE&&b.img){out.push({...base,k:"img",u:b.img.u,w:b.img.w||4,h:b.img.h||3,big:Math.max(b.img.w||0,b.img.h||0)>=1000,fp:!!b.img.fp&&Math.max(b.img.w||0,b.img.h||0)>=1000,fw:!b.img.fp&&!!b.img.fw&&Math.max(b.img.w||0,b.img.h||0)>=1000,ft:!b.img.fp&&!b.img.fw&&!!b.img.ft&&Math.max(b.img.w||0,b.img.h||0)>=1000,text:b.x||""});return;}
      if(b.s===NOTE&&b.st){if(!b.x)return;out.push({...base,k:"stat",text:b.x});return;}
      // 여백 코멘트(b.bcm {q 굵게 할 구절, t 코멘트})와 고유명사 설명은 그 줄 앞에 넣어서 바깥 여백의 같은 높이에 떠요
      const cms=!edit?(B.cms||[]).filter(c=>c.bid===b.id):[];
      const cmN=()=>edit?[]:[...(b.bcm&&b.bcm.t?[{k:"note",cm:1,id:"",n:b.bcm.q||"",d:b.bcm.t}]:[]),...cms.map(c=>({k:"note",cm:1,id:"",n:c.q||"",d:c.text||"",who:cmWho(c).name}))];
      const cqs=[b.bcm&&b.bcm.q,...cms.map(c=>c.q)].filter(Boolean);
      if(b.s===NOTE){if(!b.x)return;out.push(...cmN(),...(edit?[]:noteFor(b.x)));out.push({...base,k:"nar",text:qfix(b.x),cq:cqs});return;}
      if(b.s===HAND){out.push({...base,k:"hand",title:b.ti||"핸드아웃",text:b.x||""});return;}
      if(b.s===DICE){const p=b.w?bookSp(sc,b.w):(b.a?bookSp(sc,gk):null),q=p?pcSplit(p.name||""):{name:""};
        // 굴린 사람: 대사와 같은 이름 규칙 (캐릭터 이름 + 아래 작게 플레이어 닉네임 · GM은 GM/닉네임)
        let who="",wsub="";if(p){if(p.k===gk){const gn=q.name&&!isAnon(p)?q.name:gmw;who=bookNm(b.a||gmw);wsub=gn!==gmw?gn:"";}else{who=bookNm(b.a||p.ch||q.name);wsub=p.ch?q.name:"";}}else if(b.a)who=bookNm(b.a);
        out.push({...base,k:"dice",who,wsub,text:b.x||"",res:b.r||"",sec:!!b.sec});return;}
      const p=bookSp(sc,b.s)||{name:"?",c:"#888"},gm=p.k===gk,q=pcSplit(p.name||""),ch=b.a||p.ch||"";
      // GM 줄은 'GM'을 캐릭터 이름처럼, 아래 회색으로 닉네임 · GM 캐릭터로 한 말은 그 캐릭터 이름
      const gn=q.name&&!isAnon(p)?q.name:gmw;
      // 타이만 캐릭터: 본문은 캐릭터 이름만 (잡담은 맡은 사람 이름)
      out.push(...cmN(),...(!edit&&bk!==1?noteFor(b.x):[]));
      if(p.chr)out.push({...base,k:"line",gm:false,tai:1,ooc:bk===1,c:p.c,pc:"",player:q.name,char:bk===1?q.name:bookNm(b.a||ch||q.name),sub:"",text:qfix(b.x||""),cq:cqs});
      else out.push({...base,k:"line",gm,ooc:bk===1,c:p.c,pc:q.n,player:gm?gn:q.name,char:gm?bookNm(b.a||gmw):bookNm(ch||q.name),sub:gm?(gn!==gmw?gn:""):(!ch?"":q.name)/* GM 캐릭터(가명) 줄은 캐릭터 이름으로 */,text:qfix(b.x||""),cq:cqs});
    });
    // 책 고치기: 본세션 끝 줄 바로 뒤에 표시
    if((edit||show)&&en){const i=out.findIndex(x=>x.id===en);if(i>=0)out.splice(i+1,0,{k:"endmk",sid:P.sid,day,vis:show});}
  });
  if(edit)return out;
  // 내용이 다 빠진 장·단락 제목은 책에서 빼요
  const keep=out.map(()=>true);
  out.forEach((x,i)=>{if(x.k!=="chap"&&x.k!=="scene")return;let has=false;
    // 아래 단계 단락 제목은 건너뛰고, 같은·위 단계 제목이 나오기 전에 내용이 있는지 봐요
    for(let j=i+1;j<out.length;j++){const y=out[j];if(y.k==="chap"||(x.k==="scene"&&y.k==="scene"&&y.lv<=x.lv))break;if(y.k!=="note"&&y.k!=="scene"){has=true;break;}}
    keep[i]=has;});
  const res=out.filter((x,i)=>keep[i]);
  // 판정 상자: 굴린 사람 이름은 상자 밖 왼쪽(대사 이름 자리)에 · 바로 앞이 같은 사람이면 생략
  return res;
}
function blockHTML(x,edit,ed){
  // ed: 완성본에서 바로 고치기 (줄마다 data-bid · 고른 줄 · 고치는 줄)
  const B=S.book,on=edit||ed,sel=on&&B&&B.sel&&B.sel.has(x.id)?" sel":"",cut=x.bk===2?" cut":"",dat=on&&x.id?` data-bid="${esc(x.id)}"`:"";
  const tag=edit||(ed&&B&&B.show)?(x.bk===1?'<span class="btag ooc">잡담</span>':x.bk===2?'<span class="btag cut">빼기</span>':""):"";
  const editing=on&&B&&B.editing===x.id&&!x.cont;
  const tbox=editing?`<textarea class="bked" id="bked">${esc(x.full!=null?x.full:x.text)}</textarea><div class="bkhint">Enter 저장 · Shift+Enter 줄바꿈 · <b>Ctrl+Enter 커서 자리에서 대사 나누기</b> · Esc 취소 · 로그에도 그대로 반영돼요</div>`:null;
  switch(x.k){
    case "chap":return `<div class="bchap"${ed&&x.id?` data-bhead="${esc(x.id)}"`:""}><small>${esc(x.label)}</small><b>${esc(x.title)}</b></div>`;
    case "day":return edit?`<div class="bday">${esc(x.text)} 회차</div>`:"";
    case "start":return edit||x.vis?`<div class="bstartmk">▶ 본세션 시작 · 책은 여기서부터</div>`:"";
    case "endmk":return edit||x.vis?`<div class="bstartmk end">■ 본세션 끝 · 책은 여기까지</div>`:"";
    case "scene":return edit?"":`<div class="bscene l${x.lv}"${ed&&x.id?` data-bhead="${esc(x.id)}"`:""}>${esc(x.text||"")}</div>`;
    case "nar":// 소설책 문단처럼: 줄바꿈마다 새 문단, 첫 줄 들여쓰기 (쪽에 걸쳐 이어지는 조각의 첫 줄은 안 들여써요)
      return `<p class="bnar${x.cont?" cont":""}${sel}${cut}"${dat}>${tbox||bookCq(x.text.split("\n").map(t=>`<span class="np">${esc(t)||"&nbsp;"}</span>`).join(""),x.cq)}${tag}</p>`;
    case "hand":{// 로그와 같은 규칙: '[검은 방] 비밀'은 이름/꼬리표로 나누고 뒷면·비밀은 색 반전 · '광기: …' 줄은 이름 네모 + 고딕
      const sb=typeof hSub==="function"?hSub({ti:x.title}):null,back=sb&&/뒷면|비밀/.test(sb.tag);
      const ti=sb?`<b class="bhti">HANDOUT · ${esc(sb.raw)}<span>${esc(sb.tag)}</span></b>`:`<b>HANDOUT · ${esc(x.title)}</b>`;
      const body=String(x.text||"").split("\n").map(l=>{const m=l.match(HKV);return m&&!/^https?$/i.test(m[2].trim())?`${esc(m[1])}<span class="bhk">${esc(m[2].trim())}</span>${m[3]?`<span class="bhv">${esc(m[3])}</span>`:""}`:esc(l);}).join("<br>");
      return `<div class="bhand${back?" back":""}${sel}${cut}"${dat}>${x.cont?"":ti}${tbox||body}${tag}</div>`;}
    case "dice":{const sk=!x.res&&!x.sec&&typeof skillCard==="function"?skillCard(x.text):"";/* 굴림 없는 상자(스킬·정보)는 '판정' 라벨 없이 · 스킬 선언은 카드로 */
      const bw=x.who&&!x.same?`<span class="bw">${esc(x.who)}${x.wsub?`<small>${esc(x.wsub)}</small>`:""}</span>`:"";
      if(sk)return `<div class="bdice bsk${x.zb?" zb":""}${sel}${cut}"${dat}>${bw}${sk}${tag}</div>`;
      // 긴 굴림 결과(눈 목록)는 아래 줄로 내려 작게, 최종값만 굵게 · 판정 라벨은 한 줄로
      const lg=!x.sec&&x.res&&x.res.length>18,rm=lg&&x.res.match(/^([\s\S]*?)\s*(?:→|＞|>)\s*([^→＞>]+)$/);
      const rr=x.sec?'<span class="r">Secret Dice</span>':!x.res?"":lg?`<span class="r">${rm?`<small>${esc(rm[1])}</small> → <b>${esc(rm[2])}</b>`:`<small>${esc(x.res)}</small>`}</span>`:`<span class="r">${esc(x.res)}</span>`;
      return `<div class="bdice${lg?" blong":""}${x.zb?" zb":""}${sel}${cut}"${dat}>${x.res||x.sec?'<b class="t">판정</b>':""}${bw}<span class="q">${esc(x.text||"")}</span>${rr}${tag}</div>`;}
    case "img":return `<figure class="bimg${x.fp?" fp":""}${x.fw||x.ft?" fw":""}${x.ft?" ft":""}${sel}${cut}"${dat}><img src="${esc(x.u)}" style="aspect-ratio:${x.w}/${x.h};${x.fw||x.ft?/* 끝까지 채우기: 종이 양끝까지 가로 꽉 · 쪽 맨 위면 위 끝까지 (너무 길면 쪽 높이에 맞춰 가운데) */`--iw:min(var(--pw),calc(var(--ph)*.8*${x.w}/${x.h}));width:var(--iw);max-width:none;margin-left:calc((var(--pw) - var(--iw))/2 - var(--pw)*var(--bl,.1))`:x.fp?`width:min(100%,calc(var(--ph)*${x.text?.72:.78}*${x.w}/${x.h}))`:/* 보통 이미지: 책날개 칸은 무시하고 종이 가운데 */`--iw:min(calc(var(--pw)*var(--bwr,.8)),calc(var(--ph)*.42*${x.w}/${x.h}));width:var(--iw);max-width:none;margin-left:calc((var(--pw) - var(--iw))/2 - var(--pw)*var(--bl,.1))`}">${x.text?`<figcaption>${esc(x.text)}</figcaption>`:""}${tag}</figure>`;
    case "stat":{const m=x.text.match(/^\[\s*(.+?)\s*\]\s*([\s\S]+)$/);return `<div class="bstat${sel}${cut}"${dat}>${m?`<b>${esc(m[1])}</b><span>${esc(m[2])}</span>`:`<span>${esc(x.text)}</span>`}${tag}</div>`;}
    case "scend":return `<div class="bscend${sel}${cut}"${dat}><span>${edit?"장면 종료":"◇"}</span>${tag}</div>`;
    case "note":return `<div class="bmemo${x.cm?" cm":""}">${x.n?`<b>${esc(x.n)}</b>`:""}${esc(x.d).replace(/\n/g,"<br>")}${x.who?`<small class="bcw">${esc(x.who)}</small>`:""}</div>`;
    case "line":
      if(x.ooc)return `<div class="bln ooc${x.zb?" zb":""}${x.same||x.cont?" same":""}${sel}${cut}"${dat}><span class="sp"${x.cont||x.same?' aria-hidden="true"':""}>${esc(x.player)}</span><span class="tx">${tbox||esc(x.text).replace(/\n/g,"<br>")}</span>${tag}</div>`;
      return `<div class="bln${x.zb?" zb":""}${x.one&&!x.cont?" one":""}${x.gm?" gm":""}${x.tai?" tai":""}${x.same||x.cont?" same":""}${sel}${cut}"${dat} style="--c:${fixC(x.c)}"><span class="sp">${x.cont||x.same?"":esc(x.char)+(x.sub?`<small>${esc(x.sub)}</small>`:"")}</span><span class="tx">${tbox||bookCq(bookTxt(x.text,x.inQ),x.cq)}</span>${tag}</div>`;
  }
  return "";
}

// ---------- 쪽 나누기: 실제 크기의 빈 쪽에 블록을 채워 보며 넘치면 다음 쪽으로 ----------
function bookPaginate(blocks,host,startNo,opt){
  // opt.from: 이 블록부터 · opt.stopAt(i): 새 쪽이 i번 블록으로 깨끗이 시작하면 멈춤(뒤는 예전 쪽을 그대로 써요) · opt.ed: 고치기용 표시
  opt=opt||{};const from=opt.from||0,ED=!!opt.ed;
  // 실제 크기의 빈 쪽에 블록을 하나씩 넣어 보고, 넘치면 긴 글은 쪽 끝에서 나눠 다음 쪽으로 이어요
  const pages=[];let body=null,day=null,used=0;
  const pg=()=>pages[pages.length-1];
  // 다 채운 쪽은 측정 칸에서 떼어 둬요 (쌓인 쪽이 많을수록 매번 전체를 다시 재느라 몇 분씩 걸리던 것)
  const rawPage=()=>{used=0;const prev=pages[pages.length-1];if(prev&&prev.el.parentNode===host)host.removeChild(prev.el);const el=document.createElement("div");el.className="bpg bmain";el.innerHTML=`<div class="bbody"></div><div class="bfolio"><span></span><span></span></div><div class="brh"></div>`;host.appendChild(el);body=el.firstChild;pages.push({el,ids:[],chap:null,day:null,bi:-1,cont:false});};
  const pend=[],imgPage=it=>{pg().bi=-9;pg().ib=it.__bi;pg().ids.push(it.id);if(!pg().day&&it.day)pg().day=it.day;place(mk(it));};
  // 끝까지 채우기 이미지가 지금 쪽에 안 들어가면 뒷내용을 먼저 채우고, 이미지는 다음 쪽 맨 위에
  const pendTop=[],topImg=it=>{pg().ib=it.__bi;pg().ids.push(it.id);if(!pg().day&&it.day)pg().day=it.day;place(mk(it));usedNow();};
  const newPage=()=>{rawPage();while(pend.length){imgPage(pend.shift());rawPage();}while(pendTop.length)topImg(pendTop.shift());};
  // 넘침 판단은 1px도 봐줘요 안 해요 (반올림 탓에 마지막 줄 아래가 살짝 잘리던 것)
  const over=()=>{if(body.scrollHeight>body.clientHeight)return true;const l=body.lastElementChild,bb=body.getBoundingClientRect().bottom+.5;if(l&&l.getBoundingClientRect().bottom>bb)return true;const ms=body.querySelectorAll(".bmemo");/* 책날개 칸 메모가 쪽 아래로 넘치면 잘리니까 */return !!ms.length&&ms[ms.length-1].getBoundingClientRect().bottom>bb;};
  const mk=x=>{const t=document.createElement("div");t.innerHTML=blockHTML(x,false,ED);return t.firstElementChild;};
  const SPLIT=new Set(["nar","line","hand"]);
  const fits=x=>{const el=mk(x);if(!el)return true;body.appendChild(el);const ok=!over();body.removeChild(el);return ok;};
  const piece=(x,k)=>{const head=x.text.slice(0,k),rest=x.text.slice(k).replace(/^[ \t]+/,"").replace(/^\n/,""),full=x.full!=null?x.full:x.text;
    const qs=(x.inQ?"「":"")+head,inQ=qs.lastIndexOf("「")>qs.lastIndexOf("」");return [{...x,text:head.replace(/\s+$/,""),full},{...x,text:rest,cont:true,inQ,full}];};
  const fitLen=x=>{let lo=0,hi=x.text.length;while(lo<hi){const m=(lo+hi+1)>>1;if(fits({...x,text:x.text.slice(0,m)}))lo=m;else hi=m-1;}
    if(lo<=0||lo>=x.text.length)return lo;const h=x.text.slice(0,lo),br=Math.max(h.lastIndexOf("\n"),h.lastIndexOf(" "));return br>lo*.6?br+1:lo;};
  const place=el=>{body.appendChild(el);};
  // 바로 앞 줄과 같은 사람·같은 종류(본문/잡담)면 이름 생략 · 사이에 다른 종류가 끼거나 쪽이 바뀌면 다시 보여요
  let st={m:null,o:null,pg:-1};const spk=x=>x.k==="dice"?x.who+"|"+(x.wsub||""):x.ooc?x.player:x.char+"|"+(x.sub||"");
  const ZB=!!opt.zebra;let zb=0,zpg=-1;
  // 줄무늬: 이름이 새로 나올 때마다(말하는 사람이 바뀔 때마다) 회색 띠를 번갈아 · 쪽마다 처음은 회색부터
  const band=y=>{if(!ZB)return y;let fr=false;if(zpg!==pages.length){zpg=pages.length;zb=1;fr=true;}/* 쪽마다 첫 줄은 흰 칸(앞 쪽에서 이어지는 대사도), 두 번째부터 회색 */if(y.k==="line"&&(fr||!y.cont&&!y.same))zb^=1;else if(y.k==="dice"&&(fr||y.who&&!y.same))zb^=1;else if(y.k!=="line"&&y.k!=="dice"&&y.k!=="note"&&y.k!=="stat")zb=1;/* 단락 제목·묘사·핸드아웃 뒤 첫 줄도 흰 칸 */if(y.k!=="line"&&y.k!=="dice")return y;const o={...y};if(zb)o.zb=1;else delete o.zb;return o;};/* 쪽이 넘어가 다시 놓을 때 예전 쪽의 회색이 남던 것 */
  const withSame=x=>{if(st.pg!==pages.length)st={m:null,o:null,pg:pages.length};if(x.k==="dice"&&x.who)return band({...x,same:spk(x)===st.m});if(x.k!=="line")return band(x);if(x.cont)return band(x);return band({...x,same:spk(x)===(x.ooc?st.o:st.m)});};
  const commit=x=>{if(x.k==="dice"&&x.who){st.m=spk(x);st.o=null;}else if(x.k==="line"){if(x.ooc){st.o=spk(x);st.m=null;}else{st.m=spk(x);st.o=null;}}else if(x.k!=="note"){st.m=null;st.o=null;}};
  newPage();
  // 빠른 길: 블록 높이를 한 번에 재 두고, 쪽에 넉넉히 들어갈 때는 넘침 검사(매번 레이아웃) 없이 넣어요
  const cap=body.clientHeight,est=[];{const col=document.createElement("div");col.className="bbody";col.style.cssText="position:absolute;left:0;top:0;bottom:auto;height:auto;overflow:visible;width:"+body.clientWidth+"px";pg().el.appendChild(col);
    let st0={m:null,o:null};const MN=opt.stopAt?Math.min(blocks.length,from+500):blocks.length;const els=blocks.slice(0,MN).map((x,i)=>{if(i<from)return null;let y=x;if(x.k==="dice"&&x.who){const k=spk(x);y={...x,same:k===st0.m};st0.m=k;st0.o=null;}else if(x.k==="line"){const k=spk(x);y={...x,same:k===(x.ooc?st0.o:st0.m)};if(x.ooc){st0.o=k;st0.m=null;}else{st0.m=k;st0.o=null;}}else if(x.k!=="note"){st0.m=null;st0.o=null;}const el=mk(y);if(el)col.appendChild(el);return el;});
    const top0=col.getBoundingClientRect().top;let prevB=0,lh=0;els.forEach((el,i)=>{if(!el){est[i]=0;return;}const r=el.getBoundingClientRect(),b=r.bottom-top0;est[i]=Math.max(0,b-prevB);prevB=b;
      // 대사가 한 줄이면 이름 칸을 위아래 가운데로, 여러 줄이면 이름을 첫 줄에 맞춰요
      if(el.classList.contains("bln")&&!el.classList.contains("ooc")){const tx=el.querySelector(".tx");if(tx){if(!lh)lh=parseFloat(getComputedStyle(tx).lineHeight)||20;const one=tx.getBoundingClientRect().height<lh*1.5;if(one)blocks[i].one=1;else delete blocks[i].one;}}});col.remove();}
  const SAFE=34;const usedNow=()=>{const l=body.lastElementChild;used=l?l.getBoundingClientRect().bottom-body.getBoundingClientRect().top:0;};
  const np0=newPage;
  let stopped=-1;
  for(let bi=from;bi<blocks.length;bi++){const x0=blocks[bi];
    // '한 쪽 채우기' 이미지: 흐름에서 빼 두고 지금 쪽이 다 차면 바로 다음 쪽에 통째로 · 뒷내용은 앞 내용에 바로 이어요
    if(x0.k==="img"&&x0.fp){pend.push({...x0,__bi:bi});continue;}
    if(x0.k==="img"&&x0.fw&&body.children.length&&!fits(x0)){pendTop.push({...x0,__bi:bi});continue;}
    // 위까지 채우기: 이 쪽 맨 위 끝에 끼워 넣고(앞 대사는 그 아래로), 안 들어가면 다음 쪽 맨 위에
    if(x0.k==="img"&&x0.ft){if(body.children.length){const el=mk(x0);body.insertBefore(el,body.firstChild);if(!over()){pg().ib=bi;pg().ids.push(x0.id);usedNow();continue;}body.removeChild(el);pendTop.push({...x0,__bi:bi});continue;}}
    if(x0.np&&x0.k!=="chap"&&body.children.length){np0();used=0;}// '다음 쪽에서 시작'
    if(x0.k==="chap"&&body.children.length){np0();used=0;}
    // 회차(날짜)가 바뀌면 새 쪽부터
    else if(x0.day&&day&&x0.day!==day&&body.children.length){np0();used=0;}
    if(x0.k==="chap")pg().chap=x0.id;
    if(x0.k==="chap"||x0.k==="scene"&&x0.text)pg().hs=x0.k==="chap"?x0.title:x0.text;// 오른쪽 쪽 머리글(단락 이름)
    let x=x0,guard=0;
    while(x&&guard++<400){
      if(!body.children.length&&pg().bi<0){pg().bi=bi;pg().cont=!!x.cont;
        if(opt.stopAt&&!x.cont&&bi>from&&!pend.length&&!pendTop.length/* 쪽 채우기 이미지가 기다리는 중이면 멈추지 않아요 (멈추면 그 이미지가 사라지던 것) */&&opt.stopAt(bi)){stopped=bi;break;}}
      if(x.day&&pg().day==null)pg().day=x.day;
      x=withSame(x);
      const el=mk(x);if(!el)break;place(el);
      if(x===x0||(!x.cont&&x.id===x0.id)){if(!x.cont&&cap&&est[bi]!=null&&used+est[bi]<cap-SAFE&&body.children.length>1){used+=est[bi]||0;if(x.id)pg().ids.push(x.id);commit(x);break;}}
      if(!over()){if(x.id)pg().ids.push(x.id);commit(x);usedNow();break;}
      body.removeChild(el);
      const empty=!body.children.length;
      if(SPLIT.has(x.k)&&x.text&&x.text.length>1){const k=fitLen(x);
        // 쪽 끝에 두 줄쯤 이상 들어가면 나눠 채우고, 아니면 통째로 다음 쪽으로
        if(k>0&&(empty||k>=24&&x.text.length-k>=8)){const [a,b]=piece(x,k);place(mk(a));if(x.id)pg().ids.push(x.id);newPage();x=b;continue;}}
      if(empty){place(el);if(x.id)pg().ids.push(x.id);commit(x);usedNow();break;}
      // 단락 제목만 쪽 끝에 홀로 남지 않게 같이 넘겨요
      const last=body.lastElementChild,carry=last&&last.classList.contains("bscene")?last:null;if(carry)body.removeChild(carry);
      newPage();if(carry){place(carry);usedNow();}
    }
    if(stopped>=0)break;
    if(x0.day)day=x0.day;
  }
  if(stopped<0){while(pend.length){if(body.children.length)rawPage();imgPage(pend.shift());}if(pendTop.length){rawPage();while(pendTop.length)topImg(pendTop.shift());}}
  void day;
  if(stopped>=0){const l=pages.pop();if(l&&l.el.parentNode)l.el.remove();}
  {const lastEl=pages.length?pages[pages.length-1].el:null;if(lastEl&&lastEl.parentNode===host)pages.slice(0,-1).forEach(p=>host.insertBefore(p.el,lastEl));}/* 떼어 둔 쪽을 순서대로 다시 붙여요 */
  bookFolios(pages,startNo);pages.stopped=stopped;
  return pages;
}
// 머리글: 왼쪽(짝수) 쪽은 시나리오 이름, 오른쪽(홀수) 쪽은 그 쪽까지 나온 마지막 단락 이름
function bookFolios(pages,startNo){let d0=null,hs="";const sc=S.book&&scenById(S.book.scid),nm=sc?sc.name:"";
  pages.forEach((p,i)=>{if(p.day)d0=p.day;const f=p.el.querySelector(".bfolio");f.firstChild.textContent=d0?fmtDay(d0)+" 회차":"";f.lastChild.textContent=startNo+i;
    const h=p.el.querySelector(".brh");const rh=p.hs||hs;if(h)h.textContent=(startNo+i)%2===0?nm:(rh||(d0?fmtDay(d0)+" 회차":""));/* 단락이 아직 없으면 회차 */if(p.hs)hs=p.hs;});}
// ---------- 화면 ----------
function bookHTML(){
  const B=S.book,sc=scenById(B.scid);
  if(!sc)return `<div class="bookwrap">${loaderHTML("book")}</div>`;
  if(!bookCan(sc))return `<div class="sc-page"><div class="notice">리플레이북은 세션 비밀번호로 들어온 사람만 볼 수 있어요.</div><button class="ghost" onclick="location.hash='c-${esc(sc.id)}'">← 세션 페이지</button></div>`;
  const th=themeOf(sc)||"plain",acc=BOOK_ACC[th]||BOOK_ACC.plain,Z=BOOK_SIZES[B.size]||BOOK_SIZES.a5;
  const bar=`<div class="bkbar"><a class="ghost" href="#c-${esc(sc.id)}">← 세션 페이지</a><b>📖 ${esc(sc.name)}</b>
    ${bookCan(sc)?`<label class="bkshow" title="뺀 줄을 흐리게 보여 주고, 본세션 시작·끝 표시도 보여요 · 눌러서 다시 넣을 수 있어요"><input type="checkbox" id="bkshow"${B.show?" checked":""}> 뺀 줄·표시 보기</label>`:""}<label class="bkshow" title="잡담 줄을 책에서 숨겨요 (인쇄·PDF에도 빠져요)"><input type="checkbox" id="bknoooc"${B.noOoc?" checked":""}> 잡담 숨기기</label>${bookCan(sc)?`<button class="ghost" id="bkqt" title="모든 회차 캐릭터 대사의 큰따옴표 &quot;…&quot;를 「…」로 한꺼번에 바꿔요">「」 따옴표</button>`:""}
    <select id="bksize">${Object.entries(BOOK_SIZES).map(([k,v])=>`<option value="${k}"${k===B.size?" selected":""}>${v.lab}</option>`).join("")}</select>
    <span class="sp"></span><span class="cnt" id="bkcnt"></span><button class="pri" id="bkprint">PDF로 저장 · 인쇄</button></div>
    ${bookCan(sc)?`<div class="bktip">줄을 눌러 고르면 고치기·잡담·빼기를 할 수 있어요 · 더블클릭 고치기 · <kbd>C</kbd> 잡담 <kbd>X</kbd> 빼기 <kbd>G</kbd> GM 대사↔상황 묘사 · <kbd>M</kbd> 위 대사와 합치기 · 고치는 중 <kbd>Ctrl</kbd>+<kbd>Enter</kbd> 대사 나누기 · <kbd>Shift</kbd>+클릭 여러 줄 · <kbd>Ctrl</kbd>+<kbd>Z</kbd> 되돌리기 · 단락 제목을 누르면 단락 통째로 빼기</div>`:""}`;
  if(B.err)return `<div class="bookwrap" style="--acc:${acc}">${bar}<div class="notice">${esc(B.err)}</div></div>`;
  if(!B.parts)return `<div class="bookwrap" style="--acc:${acc}">${bar}${loaderHTML("book")}</div>`;
  if(!B.parts.length)return `<div class="bookwrap" style="--acc:${acc}">${bar}<div class="notice">이 세션에는 아직 로그가 없어요.</div></div>`;
  return `<div class="bookwrap mode-${B.mode}${B.zebra?" zebra":""}" style="--acc:${acc};--pw:${Z.w}px;--ph:${Z.h}px" data-size="${B.size}" data-th="${th}">${bar}
    ${B.mode==="edit"&&false?`<div class="bkedit"><div class="bkkeys"><span>클릭 고르기 · <kbd>Shift</kbd>+클릭/드래그 여러 줄</span><span><kbd>C</kbd>잡담</span><span><kbd>X</kbd>빼기</span><span><kbd>B</kbd>본세션 시작</span><span>더블클릭·<kbd>Enter</kbd> 고치기</span><span><kbd>Ctrl</kbd>+<kbd>Z</kbd> 되돌리기</span><span><kbd>?</kbd> 전체 조작</span></div><div class="bksheet" id="bksheet"></div></div>`:`<div class="bkinfopop" id="bkinfopop"${B.infoOpen?"":" hidden"}></div><div class="bkpages${bookCan(sc)?" ed":""}${B.show?" show":""}" id="bkpages"></div>`}
    <div class="bkmeasure" id="bkmeasure"></div></div>`;
}
function bookFront(sc){
  const th=themeOf(sc)||"plain",gk=gmKey(sc),gmw=gmAb(sc),days=[...new Set(S.book.parts.map(p=>p.day))];
  const cast=gmFirst((sc.sp||[]).filter(p=>p.k!==ALL&&(p.k===gk||!isAnon(p)&&!/&/.test(p.name)||p.ch)),gk);
  const pcn=p=>pcOrd(pcSplit(p.name).n);
  const gm=cast.find(p=>p.k===gk),pcs=cast.filter(p=>p.k!==gk).sort((a,b)=>pcn(a)-pcn(b));
  const sys=effSys(sc)?sysLabel(effSys(sc)):"";
  const cover=`<div class="bpg bcover"${safeU(sc.og)?` style="--og:url('${safeU(sc.og)}')"`:""}><div class="art${sc.og?" img":""}"></div><div class="band"></div><div class="in">
    <div class="series">${sys?`<b>${esc(sys)}</b>`:""}REPLAY BOOK</div><h1>${esc(sc.name)}</h1>${sc.orig?`<div class="bcorig">${esc(sc.orig)}</div>`:""}
    ${sc.summary?`<div class="bcsub">${esc(sc.summary.trim()).replace(/\n+/g,"<br>")}</div>`:""}
    <div class="bcwho${(sc.sp||[]).some(p=>p.chr)?" tai":""}">${gm&&!gm.chr?`<div><b>${gmw}</b>${esc(pcSplit(gm.name).name)}</div>`:""}${(sc.sp||[]).some(p=>p.chr)?gmFirst((sc.sp||[]).filter(p=>p.chr&&p.ch),gk).map(p=>`<div class="tai"><b>${esc(p.ch)}</b><span>${esc(pcSplit(p.name).name)}</span></div>`).join(""):`<div><b>PL</b>${pcs.map(p=>esc(pcSplit(p.name).name)).join(" · ")}</div>`}</div>
    <div class="bcpub"><span>${site().title===SITE_UNSET?"":esc(site().title)}</span><span>${days.length?esc(days[0].replace(/-/g,". ")):""}${days.length>1?` – ${esc(days[days.length-1].slice(5).replace(/-/g,". "))}`:""}${campOf(sc)?` · ${esc(campOf(sc).name)}`:""}</span></div></div></div>`;
  // 타이만: 메인 캐릭터 둘(GM이 맡은 캐릭터 먼저)을 크게, 나머지는 NPC로 작게
  const taiS=(sc.sp||[]).some(p=>p.chr),taiM=gmFirst((sc.sp||[]).filter(p=>p.chr&&p.ch),gk),taiN=(sc.sp||[]).filter(p=>p.chr&&!p.ch&&!/&/.test(p.name||""));
  const castP=taiS?`<div class="bpg"><div class="bbody"><h2 class="ph">CHARACTERS</h2><h3 class="pt">등장인물</h3><div class="bcast">${taiM.map(p=>`<div class="bpc" style="--c:${fixC(p.c)}"><span class="av">${p.img?`<img src="${esc(p.img)}" alt="">`:`<em>${esc(p.ch.slice(0,1))}</em>`}</span><div><b>${esc(p.ch)}</b><div class="pl">${p.k===gk?gmw+" · ":""}${esc(pcSplit(p.name).name)}</div>${p.memo?bookMemo(p.memo):""}</div></div>`).join("")}</div>
    ${taiN.length?`<div class="bnpc"><b>NPC</b>${taiN.map(p=>`<span>${esc(p.name)}${p.memo?`<small>${esc(p.memo)}</small>`:""}</span>`).join("")}</div>`:""}</div><div class="bfolio"><span>${esc(sc.name)}</span><span>2</span></div></div>`
   :`<div class="bpg"><div class="bbody"><h2 class="ph">CHARACTERS</h2><h3 class="pt">등장인물</h3><div class="bcast">${pcs.map(p=>{const q=pcSplit(p.name);return `<div class="bpc" style="--c:${fixC(p.c)}"><span class="av">${p.img?`<img src="${esc(p.img)}" alt="">`:`<em>${esc((p.ch||q.name).slice(0,1))}</em>`}${q.n?`<i>${q.n}</i>`:""}</span><div><b>${esc(p.ch||q.name)}</b><div class="pl">플레이어 · ${esc(q.name)}</div>${p.memo?bookMemo(p.memo):""}</div></div>`;}).join("")}</div>
    ${gm?`<div class="bgm"><b>${gmw}</b>${esc(pcSplit(gm.name).name)}${gm.ch?` · ${esc(gm.ch)}`:""} — 이 이야기의 진행자</div>`:""}</div><div class="bfolio"><span>${esc(sc.name)}</span><span>2</span></div></div>`;
  return {cover,castP};
}
// 등장인물 쪽: 한 쪽에 다 안 들어가면 다음 쪽으로 이어요 (소개가 길면 잘리던 것) · 쪽들을 host에 붙여서 돌려줘요
function bookCastSplit(html,host,no,title){
  const t=document.createElement("div");t.innerHTML=html;const el=t.firstElementChild;if(!el)return [];
  const fol=(p,n)=>{const f=p.querySelector(".bfolio");if(f){if(title!=null)f.firstElementChild.textContent=title;f.lastElementChild.textContent=n;}};
  host.appendChild(el);fol(el,no);const body=el.querySelector(".bbody"),cast=body&&body.querySelector(".bcast");
  const over=b=>b.scrollHeight>b.clientHeight+1;if(!cast||!over(body))return [el];
  const items=[...cast.children],extras=[...body.children].filter(x=>x!==cast&&!x.matches(".ph,.pt"));cast.innerHTML="";extras.forEach(x=>x.remove());
  const pgs=[el];let curB=body,curC=cast;
  const np=()=>{const p=el.cloneNode(false);p.innerHTML=`<div class="bbody"><div class="bcast"></div></div>`+(el.querySelector(".bfolio")?el.querySelector(".bfolio").outerHTML:"");host.appendChild(p);fol(p,no+pgs.length);pgs.push(p);curB=p.querySelector(".bbody");curC=curB.firstElementChild;};
  for(const it of [...items,...extras]){const into=()=>it.classList.contains("bpc")?curC:curB;into().appendChild(it);
    if(over(curB)&&curB.querySelectorAll(".bpc,.bgm,.bnpc").length>1){it.remove();np();into().appendChild(it);}}
  return pgs;}
// 쪽 나누기는 무거워서, 내용·판형이 그대로면 지난 결과를 다시 써요
function bookPages(sc){
  const B=S.book,base=[B.size,B.show?1:0,B.ed?1:0,B.zebra?1:0,B.noOoc?1:0].join("|"),spk=bookSpKey(sc),key=(B.ver||0)+"|"+base+"|"+spk;
  if(B.pc&&B.pc.key===key)return B.pc;
  const m=$("#bkmeasure");if(!m)return B.pc||null;
  m.innerHTML="";const blocks=bookBlocks(sc,false);
  let old=B.pc&&B.pc.base===base?B.pc:null,pages=null;
  // 처음 열 때: 이 브라우저에 저장해 둔 지난 쪽 나누기가 있으면 그걸 '예전 결과'로 삼아요 → 그 뒤로 바뀐 쪽만 다시 나눠요
  if(!old&&B.cache){if(B.cache.key===bookCacheKey(sc,base))old=bookCacheRestore(B.cache);B.cache=null;}
  // 고친 곳만: 예전 블록과 앞·뒤에서부터 견줘 바뀐 구간을 찾고, 그 앞 쪽부터만 다시 나눠요 · 뒤쪽이 예전과 같은 자리에서 새 쪽을 시작하면 거기서 멈추고 예전 쪽을 이어 붙여요
  const NS=blocks.map(bookSig);
  if(old){const O=old.sigs||old.blocks.map(bookSig),N=blocks;let i0=0;while(i0<O.length&&i0<N.length&&O[i0]===NS[i0])i0++;
    if(i0===O.length&&i0===N.length){pages=old.pages;}
    else{let e=0;while(e<O.length-i0&&e<N.length-i0&&O[O.length-1-e]===NS[N.length-1-e])e++;
      const d=N.length-O.length,nTail=N.length-e;/* 새 블록 nTail부터는 예전 (nTail-d)와 같아요 */
      let k=0;old.pages.forEach((p,i)=>{if(p.bi>=0&&p.bi<=i0&&!p.cont)k=i;});
      const startOld=new Map();old.pages.forEach((p,i)=>{if(p.bi>=0&&!p.cont)startOld.set(p.bi,i);});
      const fresh=bookPaginate(N,m,4+k,{from:old.pages[k]?old.pages[k].bi:0,ed:B.ed,zebra:!!B.zebra,stopAt:bi=>bi>=nTail&&startOld.has(bi-d)&&startOld.get(bi-d)>k});
      fresh.forEach(p=>p.el.remove());
      let tail=[];if(fresh.stopped>=0){const j=startOld.get(fresh.stopped-d);tail=old.pages.slice(j);
        // 예전 쪽 중 '한 쪽 채우기' 이미지 쪽이 바뀐 구간의 이미지면 이어 붙이면 안 돼요 (이미지가 두 번 나오던 것) → 처음부터 다시
        if(tail.some(p=>p.ib!=null&&p.ib<fresh.stopped-d||p.bi<0&&p.ib==null)){tail=null;}else{tail.forEach(p=>{if(p.bi>=0)p.bi+=d;if(p.ib!=null)p.ib+=d;});}}
      if(tail===null){pages=null;}else{
      pages=[...old.pages.slice(0,k),...fresh,...tail];bookFolios(pages,4);}}}
  if(!pages){pages=bookPaginate(blocks,m,4,{ed:B.ed,zebra:!!B.zebra});pages.forEach(p=>p.el.remove());}
  const pageOf={};pages.forEach((p,i)=>p.ids.forEach(id=>{if(!pageOf[id])pageOf[id]=4+i;}));
  const same=old&&pages===old.pages;B.pc={key,base,spk,blocks,sigs:NS,pages,pageOf};if(!same)bookCacheSave(sc);return B.pc;
}
// 쪽 나누기에 영향을 주는 시나리오 정보 (등장인물 한 줄 소개는 등장인물 쪽에만 나와서 빼요)
function bookSpKey(sc){return JSON.stringify((sc.sp||[]).map(p=>[p.k,p.name,p.ch,p.c]))+JSON.stringify(sc.nouns||[]);}
function bookPcFresh(sc){const B=S.book;return !!B.pc&&B.pc.key===(B.ver||0)+"|"+[B.size,B.show?1:0,B.ed?1:0,B.zebra?1:0,B.noOoc?1:0].join("|")+"|"+bookSpKey(sc);}
// 책은 1쪽(표지)이 오른쪽 · 짝수 쪽은 왼쪽 → 쪽 번호는 늘 바깥쪽 모서리에
function bookSides(host){[...host.children].filter(x=>x.classList.contains("bpg")).forEach((el,i)=>el.classList.toggle("lp",i%2===1));}
function bookRender(){
  const B=S.book;if(!B||!B.parts)return;const sc=scenById(B.scid);if(!sc)return;
  // 글꼴이 다 불러와진 뒤에 쪽을 나눠야 글자가 잘리지 않아요
  if(document.fonts&&document.fonts.status!=="loaded"){document.fonts.ready.then(()=>{if(S.book===B)bookRender();});return;}
  const m=$("#bkmeasure");if(!m)return;
  PRE.book=new Set();B.parts.forEach(P=>preIds(bookItems(P).map(e=>e.b)).forEach(id=>PRE.book.add(id)));
  let pc;B.mode="view";B.ed=bookCan(sc);
  if(B.mode==="view")pc=bookPages(sc);
  else{pc=B.pc||{pages:[],pageOf:{},blocks:[]};
    // 책 고치기 중엔 고친 화면을 먼저 보여 주고, 쪽 번호는 잠시 뒤에 다시 맞춰요
    // 고칠 때마다 책 전체 쪽을 다시 나누면 멈칫해요 → 처음 한 번만 나누고, 고친 뒤의 쪽 번호는 '완성본'을 열 때 맞춰요
    if(!B.pc){clearTimeout(B.pgT);B.pgT=setTimeout(()=>{if(S.book!==B||B.mode!=="edit"||B.editing)return;bookPages(sc);bookRender();},B.pc?900:50);}}
  if(!pc)return;
  const {blocks,pages,pageOf}=pc;
  const revs=(S.revs[sc.id]||[]).filter(r=>r.html||r.text);
  const cnt=$("#bkcnt");const all=B.parts.flatMap(bookItems),nO=all.filter(e=>bkOf(e.b)===1).length,nC=all.filter(e=>bkOf(e.b)===2).length;
  if(cnt)cnt.textContent=`${all.length.toLocaleString()}줄 · 잡담 ${nO} · 빼기 ${nC}`+(pages.length?` · ${BOOK_SIZES[B.size].n} 약 ${pages.length+3+(revs.length?1:0)}쪽`:"");
  if(B.mode==="view"){
    const host=$("#bkpages");const {cover,castP}=bookFront(sc);
    // 차례: 장·단락 제목과 쪽
    const toc=[];blocks.forEach(x=>{if(x.k==="chap")toc.push({t:x.title,ch:1,id:x.id});else if(x.k==="scene"&&x.lv===2&&x.text)toc.push({t:x.text,id:x.id});});
    // 등장인물이 여러 쪽이면 차례·본문 쪽 번호를 그만큼 뒤로 (본문 쪽 나누기는 4쪽부터라고 보고 나눠 두고 번호만 고쳐요)
    m.innerHTML="";const castPgs=bookCastSplit(castP,m,2,null);castPgs.forEach(x=>x.remove());const nC=Math.max(1,castPgs.length),F=3+nC,off=F-4;
    if(pc.F!==F){bookFolios(pages,F);pc.F=F;}
    const revStart=F+pages.length;
    const tocP=`<div class="bpg"><div class="bbody"><h2 class="ph">CONTENTS</h2><h3 class="pt">차례</h3><ul class="btoc"><li class="ch">등장인물<span class="p">2</span></li>
      ${toc.map(t=>`<li class="${t.ch?"ch":"sc"}">${esc(t.t)}<span class="p">${pageOf[t.id]?pageOf[t.id]+off:""}</span></li>`).join("")}
      ${revs.length?`<li class="ch">플레이어 후기<span class="p">${revStart}</span></li>`:""}</ul></div><div class="bfolio"><span>${esc(sc.name)}</span><span>${2+nC}</span></div></div>`;
    // 고친 뒤 다시 그릴 때: 그대로인 쪽은 건드리지 않고, 바뀐 쪽만 빼고 넣어요 (수백 쪽을 매번 다시 붙이면 멈칫해요)
    const fr=document.createElement("div");fr.innerHTML=cover+tocP;const front=[fr.children[0],...castPgs,fr.children[1]];
    const rv=[];if(revs.length){m.innerHTML="";
      const pgs=[];let page=null;const np=()=>{page=document.createElement("div");page.className="bpg";page.innerHTML=`<div class="bbody"></div><div class="bfolio"><span>${esc(sc.name)}</span><span>${revStart+pgs.length}</span></div>`;m.appendChild(page);pgs.push(page);return page.firstChild;};
      let body=np();body.innerHTML=`<h2 class="ph">AFTERWORD</h2><h3 class="pt">플레이어 후기</h3>`;
      bookPutRevs(sc,revs,()=>np(),body);rv.push(...pgs);}
    const want=[...front,...pages.map(p=>p.el),...rv],ws=new Set(want);
    // 보고 있던 쪽이 화면에서 그 자리에 있게: 다시 붙이기 전 화면 위쪽의 쪽(또는 같은 순번의 새 쪽)을 기준으로 스크롤을 맞춰요
    let anc=null,ai=-1,at=0;{const kids=host.children;for(let i=0;i<kids.length;i++){const r=kids[i].getBoundingClientRect();if(r.bottom>60){anc=kids[i];ai=i;at=r.top;break;}}}
    [...host.children].forEach(c=>{if(!ws.has(c))c.remove();});
    want.forEach((el,i)=>{const cur=host.children[i];if(cur!==el)host.insertBefore(el,cur||null);});
    if(anc){const el=ws.has(anc)?anc:host.children[ai];if(el){const d=el.getBoundingClientRect().top-at;if(Math.abs(d)>1)window.scrollBy(0,d);}}
    m.innerHTML="";bookSides(host);
    B.flat=blocks.filter(x=>x.id&&!["scene","chap","note","start","endmk","day"].includes(x.k));
    if(B.ed){bindBookPages(sc);bookPaint();}
  }else{
    const sh=$("#bksheet");const eb=bookBlocks(sc,true);let lastPg=0,html="",secIds=[];
    {let m0=null,o0=null;eb.forEach(x=>{if(x.k==="line"){const k=x.ooc?x.player:x.char+"|"+(x.sub||"");if(x.ooc){x.same=k===o0;o0=k;m0=null;}else{x.same=k===m0;m0=k;o0=null;}}else if(x.k!=="note"){m0=null;o0=null;}});}
    // 단락별로 묶어 '통째로 빼기' · 다 뺀 단락은 접어 둬요
    const groupsArr=[];let g={head:null,items:[]};eb.forEach(x=>{if(x.k==="chap"||x.k==="scene"){groupsArr.push(g);g={head:x,items:[]};}else g.items.push(x);});groupsArr.push(g);
    groupsArr.forEach((G,gi)=>{if(!G.head&&!G.items.length)return;
      const ids=G.items.filter(x=>x.id).map(x=>x.id),allCut=ids.length&&G.items.every(x=>!x.id||x.bk===2),open=B.unfold&&B.unfold[gi];
      if(G.head){const h=G.head;const pg=G.items.map(x=>pageOf[x.id]).filter(Boolean);
        html+=`<div class="bsec${h.k==="chap"?" chap":""}${allCut?" cut":""}"><b>${h.k==="chap"?esc(h.label)+" · ":""}${esc(h.k==="chap"?h.title:(h.text||"단락"))}</b><small>${allCut?`뺀 단락 · ${ids.length}줄`:pg.length?`완성본 ${Math.min(...pg)}${Math.max(...pg)>Math.min(...pg)?"–"+Math.max(...pg):""}쪽`:""}</small>${ids.length?`<button class="ghost" data-bsec="${gi}">${allCut?"다시 넣기":"이 단락 통째로 빼기"}</button>`:""}</div>`;}
      if(allCut&&!open){html+=`<button class="bfold" data-bfold="${gi}">뺀 단락 ${ids.length}줄은 접혀 있어요 · 펼치기 ▾</button>`;return;}
      // 60줄씩 상자로 묶어 화면 밖 상자는 그리지 않아요 (content-visibility) · 수천 줄도 바로 열려요
      html+='<div class="bgrp">';G.items.forEach((x,ii)=>{if(ii&&ii%60===0)html+='</div><div class="bgrp">';
        const p=pageOf[x.id];if(p&&p!==lastPg){if(lastPg)html+=`<div class="bpbreak">완성본 ${p}쪽</div>`;lastPg=p;}html+=blockHTML(x,true);});html+='</div>';
      secIds[gi]=ids;});
    // 책 앞부분 정보: 등장인물 한 줄 소개 · 고유명사 설명(처음 나오는 쪽에 메모)
    const gk=gmKey(sc),pcs=(sc.sp||[]).filter(p=>p.k!==ALL&&p.k!==gk&&(!isAnon(p)&&!/&/.test(p.name)||p.ch));
    const ng=nounGroupsOf(sc);
    html=`<details class="bkinfo"${B.infoOpen?" open":""}><summary>등장인물 소개 · 고유명사 설명</summary>
      <div class="bki-h">등장인물 한 줄 소개</div>${pcs.map(p=>`<label class="bki"><span style="color:${fixC(p.c)}">${esc(p.ch||pcSplit(p.name).name)}</span><input type="text" data-bkmemo="${esc(p.k)}" value="${esc(p.memo||"")}" placeholder="예: 안개 속에서 길을 잃은 약초꾼"></label>`).join("")||'<div class="bki-e">플레이어가 없어요.</div>'}
      <div class="bki-h">고유명사 설명 <small>설명이 있는 낱말만 처음 나오는 쪽 여백에 메모로 붙어요</small></div>${ng.map(g=>`<label class="bki"><span>${esc(g.n)}</span><input type="text" data-bknoun="${esc(g.n)}" value="${esc(g.d||"")}" placeholder="(설명 없음)"></label>`).join("")||'<div class="bki-e">로그 페이지의 고유명사 목록에서 낱말을 먼저 묶어 주세요.</div>'}
    </details>`+html;
    sh.innerHTML=html;B.secIds=secIds;
    const det=sh.querySelector(".bkinfo");det.ontoggle=()=>{B.infoOpen=det.open;};
    sh.querySelectorAll("[data-bkmemo]").forEach(i=>{i.onkeydown=e=>{e.stopPropagation();if(e.key==="Enter")i.blur();};i.onchange=()=>{const k=i.dataset.bkmemo,v=i.value.trim();
      mutateScen(sc.id,d=>{const p=(d.sp||[]).find(x=>x.k===k);if(!p)return false;if(v)p.memo=v;else delete p.memo;});};});
    sh.querySelectorAll("[data-bknoun]").forEach(i=>{i.onkeydown=e=>{e.stopPropagation();if(e.key==="Enter")i.blur();};i.onchange=()=>{const g=nounGroupsOf(sc).find(x=>x.n===i.dataset.bknoun);if(g)saveNoun(g.n,{n:g.n,a:g.a,d:i.value},sc);};});B.flat=eb.filter(x=>x.id&&x.k!=="scene"&&x.k!=="chap");
    m.innerHTML="";bindBookEdit(sc);
  }
}
function bookSelPop(){
  document.querySelectorAll(".bselpop").forEach(e=>e.remove());const B=S.book;if(!B||!B.sel.size||B.editing)return;
  const R=bookRoot();if(!R)return;const els=[...R.querySelectorAll("[data-bid].sel")];if(!els.length)return;
  const xs=B.flat.filter(x=>B.sel.has(x.id)),speech=xs.every(x=>x.k==="line"),cur=xs.every(x=>x.bk===xs[0].bk)?xs[0].bk:-1;
  const pop=document.createElement("div");pop.className="bselpop";
  const one=xs.length===1?xs[0]:null,canEd=one&&["line","nar","hand"].includes(one.k)&&R.id==="bkpages";
  pop.innerHTML=`${xs.length>1?`<em>${xs.length}줄</em>`:""}${canEd?`<button data-bedit="1">✎ 고치기</button>`:""}${one&&R.id==="bkpages"&&one.k!=="img"||one&&one.k==="img"&&!one.fp&&R.id==="bkpages"?`<button data-bnp="1" class="${one.np?"on":""}">${one.np?"다음 쪽 시작 풀기":"⤓ 다음 쪽에서 시작"}</button>`:""}${one&&one.k==="img"&&one.big&&R.id==="bkpages"?`<button data-bfp="1" class="${one.fp?"on":""}">${one.fp?"한 쪽 채우기 풀기":"▣ 한 쪽 채우기"}</button>${one.fw||bookFwOk(one)?`<button data-bfw="1" class="${one.fw?"on":""}">${one.fw?"끝까지 채우기 풀기":"↔ 끝까지 채우기"}</button>`:""}${one.ft||bookFwOk(one)?`<button data-bft="1" class="${one.ft?"on":""}">${one.ft?"위까지 채우기 풀기":"⤒ 위까지 채우기"}</button>`:""}`:""}<button data-bk="0" class="${cur===0?"on":""}">본문</button>${speech||xs.some(x=>x.k==="line")?`<button data-bk="1" class="${cur===1?"on":""}"><kbd>C</kbd> 잡담</button>`:""}<button data-bk="2" class="${cur===2?"on":""}"><kbd>X</kbd> 빼기</button>${R.id==="bkpages"&&bookGmDir(xs)?`<button data-bgn="1"><kbd>G</kbd> ${bookGmDir(xs)==="note"?"상황 묘사로":"GM 대사로"}</button>`:""}${one&&R.id==="bkpages"&&bookPrevOf(one)?`<button data-bmg="1"><kbd>M</kbd> 위 대사와 합치기</button>`:""}${one&&R.id==="bkpages"&&bookSwapNb(one,-1)?`<button data-bsw="-1" title="Alt+↑">↑ 올리기</button>`:""}${one&&R.id==="bkpages"&&bookSwapNb(one,1)?`<button data-bsw="1" title="Alt+↓">↓ 내리기</button>`:""}`;
  // 고른 줄 안에 넣으면 빼기 줄의 흐림이 같이 먹어서, 시트 위에 따로 띄워요
  const first=els[els.length-1],sh=R,rr=first.getBoundingClientRect(),rs=sh.getBoundingClientRect();pop.style.top=(rr.bottom-rs.top+4)+"px";if(R.id==="bkpages")pop.style.left=Math.max(0,rr.left-rs.left)+"px";sh.appendChild(pop);
  pop.onmousedown=e=>{const st=e.target.closest("[data-bst]");if(st){e.preventDefault();e.stopPropagation();bookSetStart(xs[0]);return;}
    {const sw=e.target.closest("[data-bsw]");if(sw){e.preventDefault();e.stopPropagation();bookSwap(xs[0],+sw.dataset.bsw);return;}}
    if(e.target.closest("[data-bgn]")){e.preventDefault();e.stopPropagation();bookGmToggle(xs);return;}
    if(e.target.closest("[data-bmg]")){e.preventDefault();e.stopPropagation();bookMergeUp(xs[0]);return;}
    if(e.target.closest("[data-ben]")){e.preventDefault();e.stopPropagation();bookSetEnd(xs[0]);return;}
    if(e.target.closest("[data-bnp]")){e.preventDefault();e.stopPropagation();const x=xs[0],on=!x.np;B.sel=new Set();bookSet([{sid:x.sid,ci:x.ci,id:x.id,f:{bnp:on?1:undefined}}]);toast(on?"이 줄부터 다음 쪽에서 시작해요":"다음 쪽 시작을 풀었어요");return;}
    if(e.target.closest("[data-bfp]")){e.preventDefault();e.stopPropagation();bookFullPage(xs[0]);return;}
    if(e.target.closest("[data-bft]")){e.preventDefault();e.stopPropagation();bookFullPage(xs[0],"ft");return;}
    if(e.target.closest("[data-bfw]")){e.preventDefault();e.stopPropagation();bookFullPage(xs[0],"fw");return;}
    if(e.target.closest("[data-bedit]")){e.preventDefault();e.stopPropagation();bookEditAt(xs[0].id);return;}
    const b=e.target.closest("[data-bk]");if(!b)return;e.preventDefault();e.stopPropagation();bookSetBk(+b.dataset.bk);};
}
// 여백 코멘트: 줄 하나에 {q: 본문에서 굵게 할 구절(없어도 돼요), t: 바깥 여백에 나올 코멘트}
function bookCmOf(x){const B=S.book,P=B.parts.find(p=>p.sid===x.sid),b=P&&P.chunks[x.ci]&&P.chunks[x.ci].find(y=>y.id===x.id);return b&&b.bcm||null;}
function bookCmForm(pop,x,sel){const old=bookCmOf(x),cur={};sel=sel||"";
  pop.classList.add("cmf");pop.innerHTML=`<div class="bcmf"><label>본문에서 굵게 할 구절 <small>(대사 안의 낱말 · 비워도 돼요)</small><input id="bcmq" value="${esc(sel||cur.q||"")}"></label>
    <label>코멘트 <small>책날개 여백에 나오고, 로그 페이지 댓글로도 보여요</small><textarea id="bcmt" rows="3">${esc(cur.t||"")}</textarea></label>
    <div class="row"><button class="pri" data-cms="1">저장</button>${old?`<button data-cmd="1">예전 코멘트 지우기</button>`:""}<button data-cmx="1">닫기</button></div></div>`;
  pop.onmousedown=e=>e.stopPropagation();pop.onkeydown=e=>{e.stopPropagation();if(e.key==="Escape"){bookSelPop();}if(e.key==="Enter"&&(e.ctrlKey||e.metaKey))save();};
  // 여백 코멘트 = 댓글: 로그 페이지 댓글로도 보이고, 리플북에서는 책날개에
  const save=async()=>{const q=pop.querySelector("#bcmq").value.trim(),t=pop.querySelector("#bcmt").value.trim();if(!t)return;const B=S.book,scid=B.scid,me=meSp(scid);
    if(!me){toast("먼저 세션 페이지에서 내가 누구인지 골라 주세요");return;}
    try{if(!S.authUser)await S.auth.signInAnonymously();
      await S.db.collection("comments").add({scid,sid:x.sid,bid:x.id,k:me.k,name:pcSplit(me.name||"").name,uid:myUid(),text:t.slice(0,2000),created:Date.now(),updated:Date.now(),...(q?{q:q.slice(0,80)}:{})});
      B.sel=new Set();document.querySelectorAll(".bselpop").forEach(p=>p.remove());toast("여백 코멘트를 달았어요 · 로그 페이지 댓글에도 보여요");}
    catch(e){toast("달지 못했어요"+(e.code==="permission-denied"?" (권한이 없어요)":""));}};
  pop.onclick=e=>{e.stopPropagation();if(e.target.closest("[data-cms]"))save();else if(e.target.closest("[data-cmd]")){const B=S.book;B.sel=new Set();bookSet([{sid:x.sid,ci:x.ci,id:x.id,f:{bcm:undefined}}]);toast("여백 코멘트를 지웠어요");}else if(e.target.closest("[data-cmx]")){S.book.sel=new Set();bookPaint();document.querySelectorAll(".bselpop").forEach(p=>p.remove());}};
  setTimeout(()=>pop.querySelector(sel||cur.q?"#bcmt":"#bcmq").focus(),0);}
// 끝까지 채우기는 가로로 꽉 채웠을 때 쪽 높이 안에 들어가는(가로가 넉넉한) 이미지만
function bookFwOk(x){const Z=BOOK_SIZES[S.book.size]||BOOK_SIZES.a5;return x.w>=1000&&Z.w*x.h/x.w<=Z.h*.8;}
// k: fp 한 쪽 채우기 · fw 끝까지(가로 꽉) 채우기 · 둘 중 하나만
function bookFullPage(x,k="fp"){const B=S.book,P=B.parts.find(p=>p.sid===x.sid);if(!P)return;const b=P.chunks[x.ci]&&P.chunks[x.ci].find(y=>y.id===x.id);if(!b||!b.img)return;
  const on=!b.img[k],img={...b.img};delete img.fp;delete img.fw;delete img.ft;if(on)img[k]=1;B.sel=new Set();bookSet([{sid:x.sid,ci:x.ci,id:x.id,f:{img}}]);
  toast(on?({fp:"이 이미지는 다음 쪽을 통째로 써요",fw:"이 이미지는 종이 가로를 꽉 채워요",ft:"이 이미지는 쪽 맨 위 끝에 붙어요"})[k]:"풀었어요");}
function bookSetStart(x){
  const B=S.book,P=B.parts.find(p=>p.sid===x.sid);if(!P)return;
  const ch=bookItems(P).filter(e=>e.b.bstart&&e.b.id!==x.id).map(e=>({sid:e.sid,ci:e.ci,id:e.b.id,f:{bstart:undefined}}));
  const cur=bookItems(P).find(e=>e.b.id===x.id);if(cur&&!cur.b.bstart)ch.push({sid:x.sid,ci:x.ci,id:x.id,f:{bstart:1}});
  B.sel=new Set();if(ch.length)bookSet(ch);toast("이 줄부터 본세션 · 앞은 빼기로 돼요");
}
// v: 0 본문 · 1 잡담(C) · 2 빼기(X) · toggle이면 이미 다 그 상태일 때 본문으로
function bookSetEnd(x){
  const B=S.book,P=B.parts.find(p=>p.sid===x.sid);if(!P)return;
  const ch=bookItems(P).filter(e=>e.b.bend&&e.b.id!==x.id).map(e=>({sid:e.sid,ci:e.ci,id:e.b.id,f:{bend:undefined}}));
  const cur=bookItems(P).find(e=>e.b.id===x.id),on=cur&&!cur.b.bend;ch.push({sid:x.sid,ci:x.ci,id:x.id,f:{bend:on?1:undefined}});
  B.sel=new Set();bookSet(ch);toast(on?"이 줄까지 본세션 · 뒤는 빼기로 돼요":"본세션 끝 표시를 풀었어요");
}
function bookSetBk(v,toggle){
  const B=S.book;let xs=B.flat.filter(x=>B.sel.has(x.id));if(v===1)xs=xs.filter(x=>x.k==="line");if(!xs.length)return;
  if(toggle&&xs.every(x=>x.bk===v))v=0;
  const changes=xs.map(x=>{const P=B.parts.find(p=>p.sid===x.sid),b=P.chunks[x.ci].find(y=>y.id===x.id);
    // 따로 안 고른 값(시작 줄 앞은 빼기, 코코포리아 잡담 채널은 잡담)과 같으면 표시를 지워 둬요
    const def=PRE.book.has(b.id)?2:b.tab&&CHAT_TAB.test(b.tab)&&x.k==="line"?1:0;return {sid:x.sid,ci:x.ci,id:x.id,f:{bk:v===def?undefined:v}};});
  bookSet(changes);
}
function bindBookEdit(sc){
  const B=S.book,sh=$("#bksheet");if(!sh)return;
  sh.onclick=e=>{
    const sb=e.target.closest("[data-bsec]");if(sb){const ids=B.secIds[+sb.dataset.bsec]||[];const xs=B.flat.filter(x=>ids.includes(x.id));const allCut=xs.every(x=>x.bk===2);
      B.sel=new Set(ids);bookSetBk(allCut?0:2);B.sel=new Set();return;}
    const fb=e.target.closest("[data-bfold]");if(fb){B.unfold={...(B.unfold||{}),[fb.dataset.bfold]:true};bookRender();return;}
    const el=e.target.closest("[data-bid]");if(!el||B.editing)return;const id=el.dataset.bid;
    if(B.dragged){B.dragged=false;return;}
    if(e.shiftKey&&B.anchor)bookRangeTo(id);else{B.sel=new Set([id]);B.anchor=id;B.cur=id;}
    bookPaint();
  };
  // 줄 위로 드래그하면 여러 줄 고르기 (로그 페이지와 같아요)
  sh.onmousedown=e=>{if(e.button!==0||B.editing||e.target.closest("input,textarea,button,summary"))return;const el=e.target.closest("[data-bid]");B.dragFrom=el?el.dataset.bid:null;B.dragged=false;if(e.shiftKey)e.preventDefault();};
  sh.onmouseover=e=>{if(!B.dragFrom||!(e.buttons&1))return;const el=e.target.closest("[data-bid]");if(!el||el.dataset.bid===(B.cur||B.dragFrom)&&!B.dragged)return;
    if(!B.dragged){B.anchor=B.dragFrom;B.dragged=true;}bookRangeTo(el.dataset.bid);document.querySelectorAll("#bksheet [data-bid]").forEach(n=>n.classList.toggle("sel",B.sel.has(n.dataset.bid)));document.querySelectorAll(".bselpop").forEach(p=>p.remove());};
  sh.onmouseup=()=>{const d=B.dragged;B.dragFrom=null;if(d){bookSelPop();setTimeout(()=>{B.dragged=false;},0);}};
  sh.ondblclick=e=>{const el=e.target.closest("[data-bid]");if(!el)return;const x=B.flat.find(y=>y.id===el.dataset.bid);if(!x||x.k==="dice")return;
    // 고치는 줄 하나만 바꿔 그려요 (책 전체를 다시 그리면 긴 책에서 멈칫해요)
    const swap=()=>{const cur=document.querySelector(`#bksheet [data-bid="${CSS.escape(x.id)}"]`);if(cur)cur.outerHTML=blockHTML(x,true);};
    B.editing=x.id;B.sel=new Set([x.id]);swap();bookPaint();const t=$("#bked");if(t){t.focus();t.setSelectionRange(t.value.length,t.value.length);t.style.height=t.scrollHeight+"px";
      t.oninput=()=>{t.style.height="auto";t.style.height=t.scrollHeight+"px";};
      t.onkeydown=ev=>{ev.stopPropagation();if(ev.key==="Escape"){B.editing=null;swap();bookPaint();}
        else if(ev.key==="Enter"&&!ev.shiftKey&&!ev.isComposing){ev.preventDefault();const v=t.value.replace(/\s+$/,"");B.editing=null;if(v!==x.text)bookSet([{sid:x.sid,ci:x.ci,id:x.id,f:{x:v}}]);else bookRender();}};}};
  bookSelPop();
}
function bindBook(){
  const B=S.book;renderAuth&&renderAuth();
  const shw=$("#bkshow");if(shw)shw.onchange=()=>{B.show=shw.checked;B.sel=new Set();B.editing=null;toast("쪽을 다시 나누는 중…");setTimeout(render,30);};
  const nox=$("#bknoooc");if(nox)nox.onchange=()=>{B.noOoc=nox.checked;try{localStorage.setItem("trpg-booknoooc",B.noOoc?"1":"0");}catch(e){}B.sel=new Set();toast("쪽을 다시 나누는 중…");setTimeout(render,30);};
  const zbx=$("#bkzb");if(zbx)zbx.onchange=()=>{B.zebra=zbx.checked;try{localStorage.setItem("trpg-bookzb",B.zebra?"1":"0");}catch(e){}toast("쪽을 다시 나누는 중…");setTimeout(render,30);};
  const qb=$("#bkqt");if(qb)qb.onclick=bookQuoteConv;
  const ib=$("#bkinfobtn");if(ib)ib.onclick=()=>{B.infoOpen=!B.infoOpen;const p=$("#bkinfopop");if(p){p.hidden=!B.infoOpen;if(B.infoOpen)bookInfoFill();}};
  if(B.infoOpen)setTimeout(bookInfoFill,0);
  const sz=$("#bksize");if(sz)sz.onchange=()=>{B.size=sz.value;try{localStorage.setItem("trpg-booksize",B.size);}catch(e){}render();};
  const pr=$("#bkprint");if(pr)pr.onclick=()=>{if(B.show){toast("'뺀 줄·표시 보기'를 끄고 인쇄해 주세요 (뺀 줄까지 인쇄돼요)");return;}B.sel=new Set();bookPaint();const st=document.getElementById("bkpage-style")||document.head.appendChild(Object.assign(document.createElement("style"),{id:"bkpage-style"}));const Z=BOOK_SIZES[B.size];st.textContent=`@page{size:${Z.w/559*148}mm ${Z.h/794*210}mm;margin:0}`;window.print();};
  if(B.parts)setTimeout(bookRender,0);
}
// 책 고치기 단축키: 로그 페이지와 같은 규칙 (C 잡담 · X 빼기 · B 시작 · Enter 고치기 · Shift+↑↓ 여러 줄 · Ctrl+Z 되돌리기)
function bookRoot(){return $("#bksheet")||$("#bkpages");}
function bookPaint(){const B=S.book,R=bookRoot();if(!R)return;
  if(R.id==="bksheet")R.querySelectorAll("[data-bid]").forEach(n=>n.classList.toggle("sel",B.sel.has(n.dataset.bid)));
  else{R.querySelectorAll("[data-bid].sel").forEach(n=>{if(!B.sel.has(n.dataset.bid))n.classList.remove("sel");});[...B.sel].slice(0,800).forEach(id=>R.querySelectorAll(`[data-bid="${CSS.escape(id)}"]`).forEach(n=>n.classList.add("sel")));}
  bookSelPop();}
function bookRangeTo(id){const B=S.book,order=B.flat.map(x=>x.id),a=order.indexOf(B.anchor),z=order.indexOf(id);if(a<0||z<0){B.sel=new Set([id]);B.anchor=id;return;}const [i,j]=a<z?[a,z]:[z,a];B.sel=new Set(order.slice(i,j+1));B.cur=id;}
function bookEditAt(id){const R=bookRoot();const el=R&&R.querySelector(`[data-bid="${CSS.escape(id)}"]`);if(el)el.dispatchEvent(new MouseEvent("dblclick",{bubbles:true}));}
document.addEventListener("keydown",e=>{
  const B=S.book;if(!B||!(B.mode==="edit"||B.ed)||B.editing)return;if(/INPUT|TEXTAREA|SELECT/.test((e.target.tagName||""))||document.querySelector(".modal"))return;
  if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==="z"){e.preventDefault();const inv=B.undo&&B.undo.pop();if(inv){if(inv.ops)bookOps(inv.ops,true);else bookSet(inv,true);toast("되돌렸어요");}return;}
  if(e.altKey&&!e.ctrlKey&&!e.metaKey&&(e.key==="ArrowUp"||e.key==="ArrowDown")){if(B.ed&&B.sel.size===1){e.preventDefault();const x=B.flat.find(y=>B.sel.has(y.id));if(x)bookSwap(x,e.key==="ArrowUp"?-1:1);}return;}
  if(e.ctrlKey||e.metaKey||e.altKey)return;
  const k=keyOf(e.key);
  if(k==="?"){e.preventDefault();helpBox();return;}
  if(!B.sel.size)return;
  if(k==="c"){e.preventDefault();bookSetBk(1,true);return;}
  if(k==="x"){e.preventDefault();bookSetBk(2,true);return;}
  if(k==="g"&&B.sel.size&&B.ed){const xs=B.flat.filter(y=>B.sel.has(y.id));if(bookGmDir(xs)){e.preventDefault();bookGmToggle(xs);return;}}
  if(k==="m"&&B.sel.size===1&&B.ed){e.preventDefault();const x=B.flat.find(y=>B.sel.has(y.id));if(x)bookMergeUp(x);return;}
  if(k==="Enter"){e.preventDefault();bookEditAt(B.cur||B.anchor);return;}
  if(k==="Escape"){B.sel=new Set();bookPaint();return;}
  if((k==="ArrowDown"||k==="ArrowUp"||k==="j"||k==="k")&&B.flat&&B.flat.length){e.preventDefault();const d=k==="ArrowDown"||k==="j"?1:-1,order=B.flat.map(x=>x.id);let i=order.indexOf(B.cur||B.anchor);i=i<0?0:Math.max(0,Math.min(order.length-1,i+d));
    if(e.shiftKey)bookRangeTo(order[i]);else{B.anchor=order[i];B.cur=order[i];B.sel=new Set([order[i]]);}
    bookPaint();const R=bookRoot(),el=R&&R.querySelector(`[data-bid="${CSS.escape(order[i])}"]`);if(el)el.scrollIntoView({block:"nearest"});}
});
// 리플레이북 후기 쪽 채우기: 길면 문단 단위로 다음 쪽에 이어서 · 한 문단이 한 쪽보다 길면 글자 단위로 나눠요
function bookPutRevs(sc,revs,newPage,first){
        let body=first;const np=()=>{body=newPage();};const over=()=>body.scrollHeight>body.clientHeight+1;
        revs.forEach(r=>{const w=revWho(sc,r);const head=`<b>${esc(w.name)}</b><small>${esc(w.gm?gmWord(sc):w.ch?w.ch+" 역":"")}</small>`;
          const tmp=document.createElement("div");tmp.innerHTML=r.html?richView(r.html):esc(r.text||"").replace(/\n/g,"<br>");
          // 낱개 글·<br>로 이어진 줄은 문단으로 묶어요
          const blocks=[];let cur=null;[...tmp.childNodes].forEach(nd=>{const inl=nd.nodeType===3||(nd.nodeType===1&&/^(B|I|U|S|EM|STRONG|SPAN|A|BR|SMALL|MARK)$/.test(nd.tagName));
            if(inl){if(nd.nodeName==="BR"&&cur&&cur.lastChild&&cur.lastChild.nodeName==="BR"){blocks.push(cur);cur=null;return;}if(!cur){if(nd.nodeName==="BR")return;cur=document.createElement("p");}cur.appendChild(nd);}else{if(cur){blocks.push(cur);cur=null;}blocks.push(nd);}});if(cur)blocks.push(cur);
          let el=document.createElement("div");el.className="brv";el.innerHTML=head+`<div class="rb"></div>`;let rb=el.lastChild;body.appendChild(el);
          if(over()&&body.children.length>1){body.removeChild(el);np();body.appendChild(el);}
          const cont=()=>{np();el=document.createElement("div");el.className="brv cont";el.innerHTML=`<b>${esc(w.name)}</b><small>후기 이어서</small><div class="rb"></div>`;rb=el.lastChild;body.appendChild(el);};
          blocks.forEach(b=>{rb.appendChild(b);if(!over())return;rb.removeChild(b);
            /* 긴 글 문단은 남은 자리부터 채우고, 그림·인용·제목은 통째로 다음 쪽으로 */
            const spl=b.nodeType===1&&/^(P|DIV)$/.test(b.tagName)&&!b.querySelector("figure,blockquote,h1,h2,h3,h4,img")&&b.textContent.length>60;
            if(rb.childNodes.length&&!spl){cont();rb.appendChild(b);if(!over())return;rb.removeChild(b);}
            else if(!rb.childNodes.length&&body.querySelectorAll(".brv").length>1){body.removeChild(el);np();body.appendChild(el);rb.appendChild(b);if(!over())return;rb.removeChild(b);}/* 이름만 쪽 끝에 남지 않게 */
            // 한 문단이 한 쪽보다 길어요: 줄바꿈·굵게 같은 꾸밈은 그대로 두고 쪽마다 나눠 채워요
            if(b.nodeType!==1||b.tagName==="IMG"){rb.appendChild(b);return;}
            let q=b.cloneNode(false);rb.appendChild(q);
            const fresh=()=>{cont();q=b.cloneNode(false);rb.appendChild(q);};
            [...b.childNodes].forEach(nd=>{
              if(nd.nodeName==="BR"&&!q.childNodes.length&&rb.childNodes.length===1)return;/* 새 쪽 첫머리 빈 줄은 버려요 */
              q.appendChild(nd);if(!over())return;q.removeChild(nd);
              const isTxt=nd.nodeType===3||(nd.nodeType===1&&/^(B|I|U|S|EM|STRONG|SPAN|A|SMALL|MARK)$/.test(nd.tagName)&&!nd.querySelector("img,br,div,figure"));
              if(!isTxt){if(q.childNodes.length)fresh();q.appendChild(nd);return;}
              let txt=nd.textContent;
              while(txt.length){const pc=nd.nodeType===3?document.createTextNode(""):nd.cloneNode(false);q.appendChild(pc);
                let lo=1,hi=txt.length,best=0;while(lo<=hi){const mid=(lo+hi)>>1;pc.textContent=txt.slice(0,mid);if(over())hi=mid-1;else{best=mid;lo=mid+1;}}
                if(!best){q.removeChild(pc);if(q.childNodes.length||rb.childNodes.length>1){fresh();continue;}pc.textContent=txt;q.appendChild(pc);break;}
                let cut=best;if(cut<txt.length){const sp=txt.lastIndexOf(" ",cut);if(sp>cut*0.6)cut=sp+1;}pc.textContent=txt.slice(0,cut);txt=txt.slice(cut);if(txt.length)fresh();}
            });});});}

// 등장인물 소개: "PC1 | 커버: 자율 | … | 긴 설명"처럼 |로 나뉘면 짧은 칸은 상자(칩)로, 긴 문장은 아래 본문으로
function bookMemo(m){m=String(m||"");if(!/[|│]/.test(m))return `<p>${esc(m)}</p>`;
  const chips=[],descs=[];m.split(/\s*[|│]\s*/).forEach(sg=>{sg=sg.trim();if(!sg)return;if(sg.length>=34||/[.。다요]\s*$/.test(sg)&&sg.length>=14)descs.push(sg);else chips.push(sg);});
  const chip=c=>{const k=c.match(/^([^:：]{1,8})\s*[:：]\s*(.+)$/);return k?`<i><u>${esc(k[1])}</u>${esc(k[2])}</i>`:`<i>${esc(c)}</i>`;};
  return `${chips.length?`<span class="bmchips">${chips.map(chip).join("")}</span>`:""}${descs.map(d=>`<p>${esc(d)}</p>`).join("")}`;}

// '"구멍 탐구자" 타케우치 나오키'처럼 따옴표 이명이 앞에 붙은 이름은 책에선 이명만
function bookNm(n){n=String(n||"");const m=n.match(/^\s*(["“「『][^"”」』]+["”」』])\s*\S/);return m?m[1]:n;}

// ---------- 완성본에서 바로 고치기 ----------
function bindBookPages(sc){
  const B=S.book,host=$("#bkpages");if(!host)return;
  host.onclick=e=>{if(e.target.closest("textarea,.bselpop,.bsecpop,.bqpop,a"))return;
    {const gs=window.getSelection&&window.getSelection();if(gs&&!gs.isCollapsed&&host.contains(gs.anchorNode))return;}
    document.querySelectorAll(".bsecpop").forEach(p=>p.remove());
    const h=e.target.closest("[data-bhead]");if(h&&!B.editing){bookSecPop(h);return;}
    const el=e.target.closest("[data-bid]");
    if(!el){if(B.sel.size&&!B.editing){B.sel=new Set();bookPaint();}return;}
    if(B.editing)return;const id=el.dataset.bid;
    if(e.shiftKey&&B.anchor){bookRangeTo(id);window.getSelection&&window.getSelection().removeAllRanges();}else{B.sel=new Set([id]);B.anchor=id;B.cur=id;}
    bookPaint();};
  host.ondblclick=e=>{const el=e.target.closest("[data-bid]");if(!el||B.editing||bookStaleNo())return;const x=B.flat.find(y=>y.id===el.dataset.bid);if(!x||!["line","nar","hand"].includes(x.k))return;
    window.getSelection&&window.getSelection().removeAllRanges();
    // 그 줄(쪽에 나뉘어 있으면 첫 조각)만 고치는 칸으로 바꿔요 · 나머지 조각은 잠깐 숨겨요
    const pcs=[...host.querySelectorAll(`[data-bid="${CSS.escape(x.id)}"]`)];if(!pcs.length)return;
    B.editing=x.id;B.sel=new Set([x.id]);document.querySelectorAll(".bselpop").forEach(p=>p.remove());
    const t=document.createElement("div");t.innerHTML=blockHTML(x,false,true);const ne=t.firstElementChild;const orig=pcs[0];orig.replaceWith(ne);pcs.slice(1).forEach(p=>p.style.display="none");
    const pg=ne.closest(".bpg");if(pg)pg.classList.add("editing");
    const ta=ne.querySelector("textarea");const done=()=>{if(pg)pg.classList.remove("editing");};
    const cancel=()=>{B.editing=null;ne.replaceWith(orig);pcs.slice(1).forEach(p=>p.style.display="");done();bookPaint();};
    if(!ta){cancel();return;}
    ta.focus();ta.setSelectionRange(ta.value.length,ta.value.length);const fit=()=>{ta.style.height="auto";ta.style.height=ta.scrollHeight+"px";};fit();ta.oninput=fit;
    ta.onkeydown=ev=>{ev.stopPropagation();if(ev.key==="Escape"){ev.preventDefault();cancel();}
      else if(ev.key==="Enter"&&(ev.ctrlKey||ev.metaKey)&&!ev.isComposing){ev.preventDefault();
        // 대사 나누기: 커서 앞은 이 줄, 뒤는 같은 화자의 새 줄로 (고친 글도 같이 저장)
        const v=ta.value,pos=ta.selectionStart,a=v.slice(0,pos).replace(/\s+$/,""),b=v.slice(pos).replace(/^\s+/,"").replace(/\s+$/,"");
        if(!a||!b){toast("나눌 자리에 커서를 두고 눌러 주세요 (앞뒤에 글자가 있어야 해요)");return;}
        const raw=bookRaw(x.sid,x.ci,x.id);if(!raw)return;const nb={...clone(raw),id:rid(),x:b};
        B.editing=null;done();B.sel=new Set([nb.id]);B.anchor=B.cur=nb.id;
        bookOps([{sid:x.sid,ci:x.ci,op:{t:"set",id:x.id,f:{x:a}}},{sid:x.sid,ci:x.ci,op:{t:"ins",after:x.id,b:nb}}]);return;}
      else if(ev.key==="Enter"&&!ev.shiftKey&&!ev.isComposing){ev.preventDefault();const v=ta.value.replace(/\s+$/,"");
        if(v===x.text||!v){cancel();return;}B.editing=null;done();bookSet([{sid:x.sid,ci:x.ci,id:x.id,f:{x:v}}]);}};
    ta.onblur=()=>{setTimeout(()=>{if(B.editing===x.id&&document.activeElement!==ta)cancel();},150);};};
}
// 단락 제목을 누르면: 이 단락(아래 단계 단락 포함) 통째로 빼기 / 다시 넣기
function bookSecIds(hid){const B=S.book,bl=(B.pc&&B.pc.blocks)||[];const i=bl.findIndex(x=>x.id===hid&&(x.k==="chap"||x.k==="scene"));if(i<0)return [];
  const h=bl[i],lv=h.k==="chap"?0:h.lv,ids=[];
  for(let j=i+1;j<bl.length;j++){const y=bl[j];if(y.k==="chap"||(y.k==="scene"&&lv>0&&y.lv<=lv))break;if(y.id&&!["scene","chap","note","start","endmk"].includes(y.k))ids.push(y.id);}
  return [...new Set(ids)];}
function bookSecPop(h){const B=S.book,host=$("#bkpages");document.querySelectorAll(".bsecpop,.bselpop").forEach(p=>p.remove());
  const ids=bookSecIds(h.dataset.bhead);if(!ids.length)return;const xs=B.flat.filter(x=>ids.includes(x.id)),allCut=xs.length&&xs.every(x=>x.bk===2);
  const pop=document.createElement("div");pop.className="bselpop bsecpop";pop.innerHTML=`<em>이 단락 ${ids.length}줄</em><button data-sc="1">${allCut?"다시 넣기":"통째로 빼기"}</button>`;
  const rr=h.getBoundingClientRect(),rs=host.getBoundingClientRect();pop.style.top=(rr.bottom-rs.top+4)+"px";pop.style.left=Math.max(0,rr.left-rs.left)+"px";host.appendChild(pop);
  pop.onmousedown=e=>{if(!e.target.closest("[data-sc]"))return;e.preventDefault();e.stopPropagation();pop.remove();B.sel=new Set(ids);bookSetBk(allCut?0:2);B.sel=new Set();
    if(!allCut&&!B.show)toast("단락을 뺐어요 · 되돌리려면 Ctrl+Z 또는 '뺀 줄·표시 보기'");};}
// 등장인물 한 줄 소개 · 고유명사 설명 (예전 '책 고치기' 화면 위쪽에 있던 것)
function bookInfoFill(){const B=S.book,sc=scenById(B.scid),box=$("#bkinfopop");if(!sc||!box)return;
  const gk=gmKey(sc),pcs=(sc.sp||[]).filter(p=>p.k!==ALL&&p.k!==gk&&(!isAnon(p)&&!/&/.test(p.name)||p.ch)),ng=nounGroupsOf(sc);
  box.innerHTML=`<div class="bki-h">등장인물 한 줄 소개 <small>등장인물 쪽에 나와요 · | 로 나누면 칸마다 상자로</small></div>${pcs.map(p=>`<label class="bki"><span style="color:${fixC(p.c)}">${esc(p.ch||pcSplit(p.name).name)}</span><input type="text" data-bkmemo="${esc(p.k)}" value="${esc(p.memo||"")}" placeholder="예: 안개 속에서 길을 잃은 약초꾼"></label>`).join("")||'<div class="bki-e">플레이어가 없어요.</div>'}
    <div class="bki-h">고유명사 설명 <small>설명이 있는 낱말만 처음 나오는 쪽 바깥 여백에 메모로 붙어요</small></div>${ng.map(g=>`<label class="bki"><span>${esc(g.n)}</span><input type="text" data-bknoun="${esc(g.n)}" value="${esc(g.d||"")}" placeholder="(설명 없음)"></label>`).join("")||'<div class="bki-e">로그 페이지의 고유명사 목록에서 낱말을 먼저 묶어 주세요.</div>'}`;
  box.querySelectorAll("[data-bkmemo]").forEach(i=>{i.onkeydown=e=>{e.stopPropagation();if(e.key==="Enter")i.blur();};i.onchange=()=>{const k=i.dataset.bkmemo,v=i.value.trim();
    mutateScen(sc.id,d=>{const p=(d.sp||[]).find(x=>x.k===k);if(!p)return false;if(v)p.memo=v;else delete p.memo;});};});
  box.querySelectorAll("[data-bknoun]").forEach(i=>{i.onkeydown=e=>{e.stopPropagation();if(e.key==="Enter")i.blur();};i.onchange=()=>{const g=nounGroupsOf(sc).find(x=>x.n===i.dataset.bknoun);if(g)saveNoun(g.n,{n:g.n,a:g.a,d:i.value},sc);};});}

// 위 대사와 합치기: 책에 보이는 바로 위 줄(같은 회차)에 띄어쓰기 하나 두고 글을 이어 붙이고 이 줄은 지워요 · 로그 페이지의 '위 줄과 합치기'와 같아요
function bookPrevOf(x){const B=S.book;if(!x||!["line","nar"].includes(x.k))return null;const i=B.flat.findIndex(y=>y.id===x.id);
  for(let j=i-1;j>=0;j--){const y=B.flat[j];if(y.sid!==x.sid)return null;if(y.k===x.k&&(y.k!=="line"||y.bk===x.bk))return y;if(y.k!=="note")return null;}return null;}
function bookRaw(sid,ci,id){const P=S.book.parts.find(p=>p.sid===sid);return P&&(P.chunks[ci]||[]).find(b=>b.id===id);}
function bookMergeUp(x){const B=S.book,y=bookPrevOf(x);if(!y){toast("위에 합칠 대사가 없어요");return;}
  const a=bookRaw(y.sid,y.ci,y.id),b=bookRaw(x.sid,x.ci,x.id);if(!a||!b)return;
  B.sel=new Set([y.id]);B.anchor=B.cur=y.id;
  bookOps([{sid:y.sid,ci:y.ci,op:{t:"set",id:y.id,f:{x:(a.x||"").replace(/\s+$/,"")+" "+(b.x||"").replace(/^\s+/,"")}}},{sid:x.sid,ci:x.ci,op:{t:"del",id:x.id}}]);}
// 여러 가지 고치기(set·del·ins)를 한 번에: 화면에 바로 · 되돌리기 쌓기 · 로그 조각에 저장
async function bookOps(list,noUndo){const B=S.book;if(!B||!B.parts||bookStaleNo())return;const by={},inv=[];
  list.forEach(({sid,ci,op})=>{const P=B.parts.find(p=>p.sid===sid);if(!P)return;const arr=P.chunks[ci]=P.chunks[ci]||[];
    if(op.t==="set"){const b=arr.find(z=>z.id===op.id);if(!b)return;const f0={};Object.keys(op.f).forEach(k=>{f0[k]=b[k];});inv.unshift({sid,ci,op:{t:"set",id:op.id,f:f0}});}
    else if(op.t==="del"){const i=arr.findIndex(z=>z.id===op.id);if(i<0)return;inv.unshift({sid,ci,op:{t:"ins",after:i?arr[i-1].id:null,b:clone(arr[i])}});}
    else if(op.t==="ins")inv.unshift({sid,ci,op:{t:"del",id:op.b.id}});
    applyOp(arr,op);(by[sid+"|"+ci]=by[sid+"|"+ci]||[]).push(op);});
  B.ver=(B.ver||0)+1;if(!noUndo&&inv.length){(B.undo=B.undo||[]).push({ops:inv});if(B.undo.length>100)B.undo.shift();}
  bookRender();
  Object.keys(by).forEach(k=>NAVC.sess.delete(k.split("|")[0]));/* 책에서 고친 회차의 로그 기억은 비워요 */
  try{for(const key of Object.keys(by)){const [sid,ci]=key.split("|");const ref=S.db.doc(`sessions/${sid}/chunks/${ckey(+ci)}`);
    await S.db.runTransaction(async tx=>{const d=await tx.get(ref);const arr=d.exists?clone(d.data().b||[]):[];by[key].forEach(op=>applyOp(arr,op));tx.set(ref,{i:+ci,b:arr});});}
  }catch(e){writeFail(e);}}

// 1분 안에 친 바로 옆 줄(책에 보이는 줄, 같은 회차)과 자리 바꾸기 · 시간은 그대로
function bookSwapNb(x,d){const B=S.book;if(!x||!x.id)return null;const i=B.flat.findIndex(y=>y.id===x.id),n=B.flat[i+d];if(!n||n.sid!==x.sid)return null;
  const a=bookRaw(x.sid,x.ci,x.id),b=bookRaw(n.sid,n.ci,n.id);if(!a||!b||a.t==null||b.t==null||Math.abs(a.t-b.t)>60)return null;return n;}
function bookSwap(x,d){const B=S.book,n=bookSwapNb(x,d);if(!n){toast("1분 안에 친 바로 옆 줄과만 바꿀 수 있어요");return;}
  const P=B.parts.find(p=>p.sid===x.sid),raw=bookRaw(x.sid,x.ci,x.id);let after;
  if(d<0){const arr=P.chunks[n.ci]||[];const j=arr.findIndex(z=>z.id===n.id);after=j>0?arr[j-1].id:null;if(after===x.id)after=j>1?arr[j-2].id:null;}else after=n.id;
  B.sel=new Set([x.id]);B.anchor=B.cur=x.id;
  bookOps([{sid:x.sid,ci:x.ci,op:{t:"del",id:x.id}},{sid:n.sid,ci:n.ci,op:{t:"ins",after,b:clone(raw)}}]);}

// ---------- 발췌 카드: 책에서 글자를 드래그하면 '발췌 카드'로 이미지를 만들어 저장·공유 ----------
document.addEventListener("mouseup",()=>setTimeout(bookQuotePop,10));
document.addEventListener("touchend",()=>setTimeout(bookQuotePop,300));
document.addEventListener("selectionchange",()=>{const gs=getSelection();if(gs&&gs.isCollapsed)document.querySelectorAll(".bqpop").forEach(p=>p.remove());});
function bookQuotePop(){const host=$("#bkpages");document.querySelectorAll(".bqpop").forEach(p=>p.remove());if(!host||(S.book&&S.book.editing))return;
  const gs=getSelection();if(!gs||gs.isCollapsed||!host.contains(gs.anchorNode)||!host.contains(gs.focusNode))return;
  const txt=gs.toString().replace(/\s+\n/g,"\n").trim();if(txt.length<2)return;
  const r=gs.getRangeAt(0).getBoundingClientRect(),rs=host.getBoundingClientRect();
  // 고른 글자가 한 줄(대사·묘사) 안이면 '여백 코멘트'도 (그 글자가 본문에서 굵어지고 책날개 칸에 코멘트)
  const blk=n=>(n&&(n.nodeType===1?n:n.parentElement)||{closest:()=>null}).closest("[data-bid]");const be=blk(gs.anchorNode),bid=be&&be===blk(gs.focusNode)?be.dataset.bid:null;
  const cx=bid&&S.book&&S.book.flat&&bookCan(scenById(S.book.scid))?S.book.flat.find(y=>y.id===bid&&(y.k==="line"&&!y.ooc||y.k==="nar")):null;
  const pop=document.createElement("div");pop.className="bselpop bqpop";pop.innerHTML=`<button data-bq="1">✂ 발췌</button>${cx?`<button data-bcm="1">💬 여백 코멘트</button>`:""}`;
  pop.style.top=(r.bottom-rs.top+6)+"px";pop.style.left=Math.max(0,r.left-rs.left)+"px";host.appendChild(pop);
  pop.onmousedown=e=>{e.preventDefault();e.stopPropagation();};
  pop.onclick=e=>{e.stopPropagation();if(cx&&e.target.closest("[data-bcm]")){pop.classList.remove("bqpop");const q=txt.replace(/\s+/g," ").slice(0,60);gs.removeAllRanges();bookCmForm(pop,cx,q);return;}const el=(gs.anchorNode.nodeType===1?gs.anchorNode:gs.anchorNode.parentElement).closest("[data-bid],.bln,.bnar,.bdice");
    const id=el&&el.dataset&&el.dataset.bid,x=id&&S.book.flat?S.book.flat.find(y=>y.id===id):null;
    pop.remove();bookQuoteCard(txt,x);};}
async function bookQuoteCard(txt,x){const B=S.book,sc=scenById(B.scid);if(!sc)return;
  try{await Promise.all([document.fonts.load(`400 50px "Noto Serif KR"`,txt),document.fonts.load(`700 30px "Noto Sans KR"`,"가나다GM")]);}catch(e){}
  const who=x&&x.k==="line"&&!x.ooc?x.char:x&&x.k==="dice"?x.who:"",day=x&&x.day?fmtDay(x.day)+" 회차":"";
  const acc=BOOK_ACC[themeOf(sc)]||BOOK_ACC.plain;
  const W=1080,P=110,c=document.createElement("canvas"),g=c.getContext("2d");
  const serif='"Noto Serif KR","Noto Serif CJK KR","Nanum Myeongjo",serif',sans='"Noto Sans KR","Pretendard",sans-serif';
  const clean=txt.replace(/[ \t]+/g," ").replace(/\n{3,}/g,"\n\n");
  // 글자 크기는 글 길이에 맞춰 (짧으면 크게)
  const L=clean.length,fs=L<40?62:L<90?54:L<180?46:L<320?40:34,lh=Math.round(fs*1.75);
  g.font=`400 ${fs}px ${serif}`;const maxW=W-P*2,lines=[];
  clean.split("\n").forEach(par=>{let cur="";const words=par.split(/(\s+)/);
    words.forEach(w=>{if(!w)return;const t=cur+w;if(g.measureText(t).width<=maxW){cur=t;return;}
      if(cur.trim())lines.push(cur.trim());cur="";
      // 낱말 하나가 너무 길면 글자 단위로
      let piece="";for(const ch of w.replace(/^\s+/,"")){if(g.measureText(piece+ch).width>maxW){lines.push(piece);piece="";}piece+=ch;}cur=piece;});
    lines.push(cur.trim());});
  const textH=lines.length*lh,H=Math.max(1080,P+230+textH+260),top=Math.max(P+230,Math.round((H-textH)/2-40));
  c.width=W;c.height=H;
  g.fillStyle="#fbfaf7";g.fillRect(0,0,W,H);
  g.fillStyle=acc;g.fillRect(P,P,64,6);
  g.font=`700 28px ${sans}`;g.fillStyle="#8a8a8a";g.textBaseline="top";
  g.fillText((sc.name||"").replace(/\u2060/g,""),P,P+30);
  g.font=`700 150px ${serif}`;g.fillStyle=acc;g.globalAlpha=.18;g.fillText("“",P-14,top-150);g.globalAlpha=1;
  g.font=`400 ${fs}px ${serif}`;g.fillStyle="#1c1c1b";g.textBaseline="alphabetic";
  lines.forEach((t,i)=>g.fillText(t,P,top+fs+i*lh));
  const by=H-P-40;g.textBaseline="alphabetic";
  if(who){g.font=`700 36px ${sans}`;g.fillStyle="#1c1c1b";g.fillText("— "+who,P,by);}
  g.font=`400 26px ${sans}`;g.fillStyle="#9a9a9a";if(day)g.fillText(day,P,by+48);
  g.font=`700 22px ${sans}`;g.fillStyle="#b5b5b5";const rb="REPLAY BOOK";g.fillText(rb,W-P-g.measureText(rb).width,by+48);
  const url=c.toDataURL("image/png"),fn=`발췌_${(sc.name||"리플레이북").replace(/[\u2060\\/:*?"<>|]/g,"")}.png`;
  const m=document.createElement("div");m.className="modal bqmodal";
  m.innerHTML=`<div class="box"><h2>발췌 카드</h2><img src="${url}" alt="발췌 카드"><div class="btns">${navigator.canShare?'<button class="ghost" data-q="share">공유</button>':""}<button class="pri" data-q="save">이미지 저장</button><button class="ghost" data-q="close">닫기</button></div></div>`;
  document.body.appendChild(m);
  m.onclick=async e=>{if(e.target===m||e.target.closest("[data-q=close]")){m.remove();return;}
    if(e.target.closest("[data-q=save]")){const a=document.createElement("a");a.href=url;a.download=fn;document.body.appendChild(a);a.click();a.remove();return;}
    if(e.target.closest("[data-q=share]")){try{const bl=await (await fetch(url)).blob(),f=new File([bl],fn,{type:"image/png"});if(navigator.canShare({files:[f]}))await navigator.share({files:[f]});else toast("이 브라우저는 이미지 공유를 못 해요 · 저장해서 올려 주세요");}catch(err){}}};
  getSelection().removeAllRanges();}

// GM 대사 ↔ 상황 묘사 (로그 페이지의 G와 같아요)
function bookGmDir(xs){if(!xs||!xs.length)return null;const sc=scenById(S.book.scid);if(!sc)return null;const gk=gmKey(sc);
  const raws=xs.map(x=>bookRaw(x.sid,x.ci,x.id));if(raws.some(r=>!r))return null;
  if(raws.every(r=>r.s===gk))return "note";if(raws.every(r=>r.s===NOTE&&!r.st&&!r.img)&&gk)return "gm";return null;}
function bookGmToggle(xs){const d=bookGmDir(xs);if(!d)return;const gk=gmKey(scenById(S.book.scid));
  bookOps(xs.map(x=>({sid:x.sid,ci:x.ci,op:{t:"set",id:x.id,f:d==="note"?{s:NOTE,a:undefined}:{s:gk}}})));
  toast(d==="note"?"상황 묘사로 바꿨어요 · Ctrl+Z로 되돌리기":"GM 대사로 바꿨어요 · Ctrl+Z로 되돌리기");}

// ---------- 쪽 나누기 저장 (이 브라우저 IndexedDB) ----------
// 큰 책은 처음 쪽 나누기가 수십 초 걸려서, 나눈 결과(쪽 HTML)를 저장해 두고 다음에 열 때 다시 써요
// 판형·보기 설정·테마·사이트 버전이 같을 때만 쓰고, 로그가 바뀌었으면 바뀐 쪽만 다시 나눠요
function bookSig(x){return x.k+"\u0001"+(x.id||"")+"\u0001"+(x.text||x.title||"")+"\u0001"+(x.bk||0)+"\u0001"+(x.who||"")+(x.wsub||"")+(x.res||"")+(x.char||"")+(x.sub||"")+(x.player||"")+(x.c||"")+(x.n||"")+(x.d||"")+(x.lv||"")+(x.u||"")+(x.fp?"\u0002fp":"")+(x.fw?"\u0002fw":"")+(x.np?"\u0002np":"")+(x.ft?"\u0002ft":"")+(x.cq&&x.cq.length?"\u0002"+[].concat(x.cq).join("|"):"")+(x.who?"\u0004"+x.who:"")+(x.cm?"\u0003":"");}
const BOOK_APPV=(()=>{try{const m=(document.querySelector('script[src*="js/book.js"]')||{}).src.match(/v=(\d+)/);return m?m[1]:"0";}catch(e){return "0";}})();
function bookCacheKey(sc,base){return [sc.id,base,themeOf(sc)||"plain",BOOK_APPV].join("|");}
function bookIDB(){if(bookIDB.p)return bookIDB.p;bookIDB.p=new Promise((ok,no)=>{try{const r=indexedDB.open("cocolog-book",1);r.onupgradeneeded=()=>r.result.createObjectStore("pc");r.onsuccess=()=>ok(r.result);r.onerror=()=>no(r.error);}catch(e){no(e);}});return bookIDB.p;}
async function bookCacheGet(scid){try{const db=await bookIDB();return await new Promise(ok=>{const q=db.transaction("pc").objectStore("pc").get(scid);q.onsuccess=()=>ok(q.result||null);q.onerror=()=>ok(null);});}catch(e){return null;}}
function bookCacheRestore(c){const pages=c.pages.map(p=>{const t=document.createElement("div");t.innerHTML=p.html;const el=t.firstElementChild;el.classList.remove("editing");return {el,ids:p.ids,bi:p.bi,ib:p.ib,hs:p.hs,cont:p.cont,chap:p.chap,day:p.day};});return {sigs:c.sigs,pages};}
function bookCacheSave(sc){const B=S.book;clearTimeout(bookCacheSave.t);bookCacheSave.t=setTimeout(async()=>{
  try{if(S.book!==B||!B.pc)return;const pc=B.pc,val={key:bookCacheKey(sc,pc.base),sigs:pc.sigs,at:Date.now(),
      pages:pc.pages.map(p=>({html:p.el.outerHTML,ids:p.ids,bi:p.bi,ib:p.ib,hs:p.hs,cont:p.cont,chap:p.chap,day:p.day}))};
    const db=await bookIDB();db.transaction("pc","readwrite").objectStore("pc").put(val,sc.id);}catch(e){}},2500);}

// 모든 회차 대사의 큰따옴표 → 「」 (로그 페이지의 '「」 따옴표'와 같은 규칙) · Ctrl+Z로 한 번에 되돌려요
async function bookQuoteConv(){const B=S.book;if(!B||!B.parts||bookStaleNo())return;const ops=[];let ex=null;
  B.parts.forEach(P=>Object.keys(P.chunks).forEach(ci=>(P.chunks[ci]||[]).forEach(b=>{if(!quoteConvOk(b))return;const y=quoteConvText(b.x);if(y==null)return;if(!ex)ex=[b.x,y];ops.push({sid:P.sid,ci:+ci,op:{t:"set",id:b.id,f:{x:y}}});})));
  if(!ops.length){toast("바꿀 큰따옴표 대사가 없어요");return;}
  const cut=s=>s.length>60?s.slice(0,60)+"…":s,ns=new Set(ops.map(o=>o.sid)).size;
  if(!await uiConfirm(`회차 ${ns}개, 캐릭터 대사 ${ops.length}줄의 큰따옴표를 「」로 바꿀까요?\n\n예) ${cut(ex[0])}\n→ ${cut(ex[1])}\n\n잡담·상황 묘사는 그대로예요 · Ctrl+Z로 한 번에 되돌릴 수 있어요`,{ok:"바꾸기",danger:false}))return;
  await bookOps(ops);toast(`${ops.length}줄을 「」로 바꿨어요 · Ctrl+Z로 되돌리기`);}
