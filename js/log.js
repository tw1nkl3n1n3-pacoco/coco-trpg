// 코코 로그방 · 로그 화면: 그리기·선택·글 고치기·단락·고유명사·녹음 재생·키보드
// (js/ 파일들은 한 덩어리처럼 이어서 읽어요 · 순서는 index.html)
// ---------- rendering ----------
// 테마는 룰 시스템에 따라 자동으로 정해져요
// PC 번호: 플레이어 이름이 "PC1 코코"처럼 시작하면 번호를 동그라미 안에 넣고 이름에서는 빼요
// PC A, PCB처럼 알파벳 한 글자도 번호로 봐요 (PCAdam 같은 이름은 빼고)
const PC_RE=/^\s*PC\s*(\d{1,2}|[A-Za-z](?![A-Za-z]))\s*[.:·\-]?\s*(.+)$/i;
const pcSplit=v=>{const m=String(v||"").match(PC_RE);return m?{n:m[1].toUpperCase(),name:m[2]}:{n:"",name:String(v||"")};};
// 정렬: PC1, PC2 … 다음에 PCA, PCB …, 번호 없으면 맨 뒤
const pcOrd=n=>{n=String(n||"");return /^\d+$/.test(n)?+n:/^[A-Z]$/i.test(n)?100+n.toUpperCase().charCodeAt(0):999;};
const spDot=(p,style="")=>{const q=pcSplit(p.name);return `<span class="dot${q.n?" pcn":""}"${style?` style="${style}"`:""}>${q.n}</span>`;};
const spName=p=>esc(pcSplit(p.name).name);
// 인장(동그란 캐릭터 이미지): 올린 그림 → 없으면 GM은 GM 그림, 나머지는 캐릭터 이름 첫 글자
// 인장이 없으면 이름 첫 글자 대신 상반신 실루엣 (그 사람 색으로)
const BUST_SVG='<svg viewBox="0 0 40 40" aria-hidden="true"><circle cx="20" cy="15" r="7.2" fill="currentColor"/><path d="M6.5 40c.8-9.6 6.3-15 13.5-15s12.7 5.4 13.5 15z" fill="currentColor"/></svg>';
const avHTML=(p,gm)=>safeU(p.img)?`<img src="${esc(safeU(p.img))}" alt="">`:gm?`<span class="gmav"><span class="gmw">GM</span></span>`:`<span class="ini bust" title="${esc(p.ch||pcSplit(p.name).name||"")}">${BUST_SVG}</span>`;
// 룰 이름 표기: DnD·D＆D → D&D
// 룰 관리(관리 > 룰): site().rules = [{n:표시 이름, m:[묶을 이름], a:[검색 별명], th:테마}]
function siteRules(){const r=(typeof site==="function"?site():{}).rules;return Array.isArray(r)?r:[];}
const rnorm=v=>String(v||"").toLowerCase().replace(/\s+/g,"");
function ruleOf(v){const k=rnorm(v);if(!k)return null;return siteRules().find(r=>rnorm(r.n)===k||(r.m||[]).some(x=>rnorm(x)===k))||null;}
// 세션 개요 페이지에서만: 묶기 전 원래 이름(판본까지) 그대로
function sysFull(v){return String(v||"").replace(/\bD\s*(n|＆)\s*D\b/gi,"D&D");}
function sysLabel(v){const r=ruleOf(v),raw=String(v||"").replace(/\bD\s*(n|＆)\s*D\b/gi,"D&D");return r&&!r.ed?r.n:raw;}
function ruleWords(v){const r=ruleOf(v);return r?[r.n,...(r.m||[]),...(r.a||[])].join("|"):"";}
// 완주 도장: 시나리오 이름으로 각도·위치·잉크를 정해요 (항상 같은 모양)
function stampHTML(sc,word){
  if(!sc||!sc.done&&!word)return "";
  let x=2166136261;for(const c of sc.name||sc.id||"")x=Math.imul(x^c.codePointAt(0),16777619)>>>0;
  const st=`--sr:${-26+x%23}deg;--sx:${(x>>>5)%13-6}px;--sy:${(x>>>9)%9-4}px;opacity:${(0.74+((x>>>13)%13)/100).toFixed(2)}`;
  return `<span class="donestamp${word==="종료"?" end":""}" style="${st}" title="${word||"완주"}${sc.doneAt?" · "+esc(sc.doneAt):""}">${word||"완주"}</span>`;
}
function themeOf(sc){
  {const f=typeof fixOfScen==="function"&&sc?fixOfScen(sc):"";if(f&&fixWord(f)==="페어")return "jg";}
  // 기본 사이트 테마에서는 룰 테마를 잠시 꺼요 (모두 기본 화면으로)
  if(typeof isD2==="function"&&isD2())return "plain";
  {const ru=ruleOf(typeof effSys==="function"?effSys(sc):sc&&sc.system);if(ru&&ru.th)return ru.th;}
  const r=String(effSys(sc)).toLowerCase().replace(/\s+/g,"");
  if(/인세인|insane/.test(r))return "wa";
  if(/d&d|dnd|d＆d|디앤디|던전앤드래곤|던전&드래곤|dungeons/.test(r))return "deco";
  if(/더블크로스|doublecross|덥크|^dx(\d|$)|^dx3/.test(r))return "dx";
  return "plain";
}
// 페어 두 캐릭터 색 (고정탁 문서의 colors가 있으면 그걸로)
// 페어 색 4개: 고정탁 문서 colors = {bg, acc, a, b} (없으면 두 캐릭터의 로그 색)
// 페어·고정탁 강조 폰트 · fixes 문서 font:{ko,en} · 기본(검은고딕·Anton) 말고는 고를 때 구글 폰트에서 불러와요
const JG_FONTS={ko:[["Black Han Sans","검은고딕",400],["Do Hyeon","도현",400],["Jua","주아",400],["Gugi","구기",400],["Song Myung","송명",400],["Gowun Batang","고운바탕",700],["Nanum Myeongjo","나눔명조",800],["Yeon Sung","연성",400],["Bagel Fat One","베이글",400],["Orbit","오르빗",400],["Hahmlet","함렛",800]],
  en:[["Anton","Anton",400],["Bebas Neue","Bebas Neue",400],["Oswald","Oswald",600],["Playfair Display","Playfair Display",800],["Cinzel","Cinzel",700],["Righteous","Righteous",400],["Orbitron","Orbitron",700]]};
function jgFontLoad(name){const all=[...JG_FONTS.ko,...JG_FONTS.en],x=all.find(v=>v[0]===name);if(!x||x===JG_FONTS.ko[0]||x===JG_FONTS.en[0])return;const id="jgf-"+name.replace(/\W/g,"");if(document.getElementById(id))return;
  document.head.appendChild(Object.assign(document.createElement("link"),{id,rel:"stylesheet",href:`https://fonts.googleapis.com/css2?family=${name.replace(/ /g,"+")}:wght@${x[2]===400||!JG_FONTS.ko.includes(x)?x[2]:"400;"+x[2]}&display=swap`}));}
function jgFonts(f,over){const fd=(S.fixDocs||{})[typeof fixKey==="function"?fixKey(f):""]||{},o=over||fd.font||{},st=document.body.style;
  const ok=(k,v)=>v&&JG_FONTS[k].some(x=>x[0]===v);
  if(ok("ko",o.ko)&&o.ko!=="Black Han Sans"){jgFontLoad(o.ko);st.setProperty("--jhk",`"${o.ko}","Black Han Sans","Noto Sans KR",sans-serif`);st.setProperty("--jhkw",String(JG_FONTS.ko.find(x=>x[0]===o.ko)[2]));}else{st.removeProperty("--jhk");st.removeProperty("--jhkw");}/* 굵기: 고른 폰트의 굵기 (한마디만 얇게 400) */
  if(ok("en",o.en)&&o.en!=="Anton"){jgFontLoad(o.en);st.setProperty("--jdisp",`"${o.en}",${ok("ko",o.ko)?`"${o.ko}",`:""}"Black Han Sans","Noto Sans KR",sans-serif`);}
  else if(ok("ko",o.ko)&&o.ko!=="Black Han Sans")st.setProperty("--jdisp",`"Anton","${o.ko}","Black Han Sans","Noto Sans KR",sans-serif`);else st.removeProperty("--jdisp");}
function jgColors(f,over){jgFonts(f);const fd=(S.fixDocs||{})[typeof fixKey==="function"?fixKey(f):""]||{},c=over||fd.colors||{};
  const sd=typeof jgSides==="function"?jgSides(f):[],cc=x=>x&&(typeof fixC==="function"?fixC(x):x),st=document.body.style;
  st.setProperty("--ja",c.a||cc(sd[0]&&sd[0].p&&sd[0].p.c)||"#d9577d");st.setProperty("--jb",c.b||cc(sd[1]&&sd[1].p&&sd[1].p.c)||"#2e9a8c");
  st.setProperty("--jbg",c.bg||"#1b1b1c");st.setProperty("--jacc",c.acc||"#efc11a");if(typeof jgTextColor==="function")jgTextColor();jgBox(c.box,c.bg||"#1b1b1c",c.acc||"#efc11a");document.body.classList.toggle("jnoscan",(over&&"scan" in over?over.scan:fd.scan)===false);}
// 글상자 색(고르면): 상자 안 글자색은 상자 밝기로, 강조색은 포인트·바탕 중 상자에서 더 잘 보이는 쪽으로
function jgLum(h){const m=String(h||"").match(/^#?([0-9a-f]{6})$/i);if(!m)return 0.1;const n=parseInt(m[1],16),f=v=>{v/=255;return v<=0.03928?v/12.92:Math.pow((v+0.055)/1.055,2.4);};return 0.2126*f(n>>16)+0.7152*f(n>>8&255)+0.0722*f(n&255);}
function jgCon(a,b){const x=jgLum(a),y=jgLum(b);return (Math.max(x,y)+0.05)/(Math.min(x,y)+0.05);}
function jgBox(box,bg,acc){const st=document.body.style,on=!!(box&&/^#[0-9a-f]{6}$/i.test(box));document.body.classList.toggle("jbox",on);
  if(!on){["--jbox","--jboxtx","--jboxacc"].forEach(k=>st.removeProperty(k));return;}
  const tx=jgLum(box)>0.3?"#141414":"#f1efe9";st.setProperty("--jbox",box);st.setProperty("--jboxtx",tx);
  // 포인트·바탕 둘 다 상자에서 흐리면 글자색 쪽으로 진하게 섞어서 읽히게
  let c=jgCon(acc,box)>=jgCon(bg,box)?acc:bg;const mix=(a,b,t)=>{const p=x=>parseInt(x.slice(1),16),A=p(a),B=p(b),ch=s=>Math.round(((A>>s)&255)*(1-t)+((B>>s)&255)*t);return "#"+((ch(16)<<16)|(ch(8)<<8)|ch(0)).toString(16).padStart(6,"0");};
  if(/^#[0-9a-f]{6}$/i.test(c))for(let t=0.1;jgCon(c,box)<3&&t<1;t+=0.1)c=mix(jgCon(acc,box)>=jgCon(bg,box)?acc:bg,tx,t);st.setProperty("--jboxacc",c);}
function applyTheme(){{const sc=S.cid?scenById(S.cid):S.sid&&S.meta?curScen():S.gid?campById(S.gid):null;if(sc&&gmAb(sc)==="KP")document.body.dataset.kp="1";else delete document.body.dataset.kp;}
document.body.classList.toggle("own",!!S.canAdmin);
  document.body.classList.toggle("dskin",typeof isD2==="function"&&isD2()&&!S.book&&!S.mbook);
  // 어카이브(사이트 테마): 리플레이북·페어/고정탁(각자 디자인) 빼고 밝은 기록 보관소 테마
  const axOn=typeof isAX==="function"&&isAX()&&!S.book&&!S.mbook&&!(S.fix&&!S.sid&&!S.cid&&!S.gid);document.body.classList.toggle("axskin",axOn);
  if(axOn){if(document.body.dataset.theme!=="ax")document.body.dataset.theme="ax";["--ja","--jb","--jbg","--jacc","--jtx","--jdk","--jdisp","--jhk"].forEach(k=>document.body.style.removeProperty(k));
    const home=!S.gid&&!S.cid&&!S.sid&&!S.revPage&&!S.postPage&&!S.admin&&!S.up;document.body.classList.toggle("hxhome",home);document.documentElement.classList.toggle("hxhome",home);
    document.body.dataset.page=S.postPage?"post":S.gid?"scen":S.revPage?"scen":S.cid?"scen":S.sid?"log":S.admin?"admin":S.up?"up":"home";return;}
  // 짭플릭스(사이트 테마): 리플레이북(종이)만 빼고 모두 어두운 nf 테마 · 페어·고정탁은 jg 위에 넷플릭스 화면
  const nfOn=typeof isNF==="function"&&isNF()&&!S.book&&!S.mbook;document.body.classList.toggle("nfskin",nfOn);if(nfOn&&typeof nfLightBtn==="function")nfLightBtn();
  if(nfOn&&!(S.fix&&!S.sid&&!S.cid&&!S.gid)){if(document.body.dataset.theme!=="nf")document.body.dataset.theme="nf";["--ja","--jb","--jbg","--jacc","--jtx","--jdk","--jdisp","--jhk"].forEach(k=>document.body.style.removeProperty(k));document.body.classList.remove("hxhome");document.documentElement.classList.remove("hxhome");
    document.body.dataset.page=S.postPage?"post":S.gid?"scen":S.revPage?"scen":S.cid?"scen":S.sid?"log":S.admin?"admin":S.up?"up":"home";return;}
  {const hx=!S.gid&&!S.cid&&!S.sid&&!S.revPage&&!S.postPage&&!S.admin&&!S.up&&!S.book&&!S.mbook&&!S.fix&&isHX();if(document.body.classList.contains("hxhome")!==hx){document.body.classList.toggle("hxhome",hx);document.documentElement.classList.toggle("hxhome",hx);}}
  if(S.postPage){const t=postPageTheme();if(document.body.dataset.theme!==t)document.body.dataset.theme=t;document.body.dataset.page="post";if(t==="jg")jgColors(S.postPage.name);return;}
  if(S.fix&&!S.sid&&!S.cid&&!S.gid&&typeof fixWord==="function"){if(document.body.dataset.theme!=="jg")document.body.dataset.theme="jg";const axf=typeof isAX==="function"&&isAX()&&!S.nf,nfv=S.nf||nfOn||axf;document.body.classList.toggle("axskin",axf);document.body.dataset.page=nfv?"nf":"fix";
    if(axf){const fd=S.fixDocs[fixKey(S.fix)]||{};jgColors(S.fix,{...(fd.colors||{}),bg:"#f2f3f0",acc:"#5f7d00",box:"#ffffff"});document.body.classList.add("jnoscan");const st=document.body.style;st.setProperty("--jhk",'"Noto Sans KR",system-ui,sans-serif');st.setProperty("--jdisp",'"Chakra Petch","Noto Sans KR",system-ui,sans-serif');}
    else if(nfv){const fd=S.fixDocs[fixKey(S.fix)]||{};jgColors(S.fix,{...(fd.colors||{}),bg:NF_BG,box:"",acc:"#e50914"});document.body.classList.add("jnoscan");}else jgColors(S.fix);return;}
  if(S.gid&&!S.sid&&!S.cid){const c=campById(S.gid);const pj=c&&!isCamp(c)&&c.fix&&fixWord(c.fix)==="페어";const t=pj?"jg":c&&c.system?themeOf({system:c.system}):"plain";if(pj)jgColors(c.fix);if((document.body.dataset.theme||"")!==t)document.body.dataset.theme=t;document.body.dataset.page="scen";return;}
  const sc=S.revPage?S.revPage.sc:S.cid?(S.scEdit&&S.scDraft?S.scDraft:scenById(S.cid)):(S.sid&&S.meta?curScen():null);
  // 시나리오 정보가 아직 안 왔으면 양피지 대신 메인 화면 색으로 기다려요
  const t=S.revPage?(sc?themeOf(sc):"plain"):!S.cid&&!S.sid&&!S.local?"plain":!sc&&!S.local?"plain":themeOf(sc);
  if((document.body.dataset.theme||"")!==t){if(t)document.body.dataset.theme=t;else delete document.body.dataset.theme;}
  if(t==="jg")jgColors(fixOfScen(sc));else["--ja","--jb","--jbg","--jacc","--jtx","--jdk","--jdisp","--jhk"].forEach(k=>document.body.style.removeProperty(k));
  document.body.dataset.page=S.revPage?"scen":S.cid?"scen":S.sid?"log":"home";
}
function render(){try{bkAuto();}catch(e){}
  const app=$("#app");
  refreshCanWrite();applyTheme();if(typeof setTitle==="function")setTitle();
  {const bk=!!(S.book||S.mbook);if(document.body.classList.contains("booking")!==bk){document.body.classList.toggle("booking",bk);document.documentElement.classList.toggle("booking",bk);}}
  if(S.mbook){app.innerHTML=mbHTML();bindMbook();return;}
  if(S.year!=null&&!S.sid&&!S.cid){app.innerHTML=yearHTML(S.year);bindYear();return;}
  if(S.book){const ae=document.activeElement;if(S.book.mode==="edit"&&ae&&ae.closest&&ae.closest("#bksheet")&&$("#bksheet"))return;
    // 다른 데이터가 바뀌어 다시 그릴 때: 책 화면 틀이 그대로면 쪽은 건드리지 않아요 (스크롤이 맨 위로 튀거나 고치던 줄이 날아가지 않게)
    const h=bookHTML();if(S.book.ed&&S.book._h===h&&$("#bkpages")&&app.querySelector(".bookwrap")){if(!S.book.editing)setTimeout(bookRender,0);return;}
    S.book._h=h;app.innerHTML=h;bindBook();return;}
  if(S.revPage){app.innerHTML=revPageHTML();return;}
  if(S.postPage){app.innerHTML=postPageHTML();bindPostPage();return;}
  if(S.up&&!S.sid&&!S.cid){app.innerHTML=upHTML();bindUp();return;}
  if(S.fix&&!S.sid&&!S.cid){{const ae=document.activeElement;if(S.nfRelEd&&ae&&ae.closest&&ae.closest(".nfreled")&&/INPUT|TEXTAREA/.test(ae.tagName))return;if(S.jgEdit&&ae&&ae.closest&&ae.closest(".jgedit")&&/INPUT|TEXTAREA|SELECT/.test(ae.tagName)&&ae.type!=="file"&&$(".jgedit"))return;if(isAX()&&!S.nf){app.innerHTML=axPageHTML(S.fix);bindAxPage(S.fix);}else if(S.nf||isNF()){app.innerHTML=nfPageHTML(S.fix);bindNfPage(S.fix);}else if(fixWord(S.fix)==="페어"){app.innerHTML=jgPageHTML(S.fix);bindJgPage(S.fix);}else{app.innerHTML=fxPageHTML(S.fix);bindFxPage(S.fix);}return;}}
  if(S.gid&&!S.sid&&!S.cid){app.innerHTML=campPageHTML();bindCamp();return;}
  if(S.cid){app.innerHTML=scenHTML();bindScen();return;}
  if(!S.sid&&S.admin){app.innerHTML=adminHTML();bindAdmin();return;}
  if(!S.sid&&!S.admin&&document.activeElement&&document.activeElement.id==="hq"&&$("#sesslist")&&!S.hqFull){refreshCanWrite();homeSoft();return;}
  if(!S.sid){const ae=document.activeElement,keep=ae&&ae.id==="hq"?[ae.selectionStart,ae.selectionEnd]:null;S.hqRender=true;
    app.innerHTML=homeHTML();bindHome();if(keep){const n=$("#hq");if(n){n.focus();try{n.setSelectionRange(keep[0],keep[1]);}catch(e){}}}S.hqRender=false;return;}
  app.innerHTML=`
  <header id="hdr"></header>
  <div class="wrap ${S.canWrite?"":"ro"}">
    <aside id="side"></aside>
    <main>
      <div class="tools">
        <input type="search" id="q" placeholder="검색 (예: NPC 이름, 단서)" value="${esc(S.q)}">
        <span class="status" id="qcount"></span>
        ${S.canWrite?`<button class="ghost" id="qtconv" title="캐릭터 대사의 큰따옴표 &quot;…&quot;를 「…」로 한꺼번에 바꿔요">「」 따옴표</button>`:""}
        <button class="ghost" id="copyAll" title="보이는 로그를 텍스트로 복사">텍스트 복사</button>
      </div>
      ${S.err?`<div class="notice bad">${esc(S.err)}</div>`:""}
      ${S.local?`<div class="notice">미리보기 모드예요. 여기서 고친 내용은 저장되지 않아요.</div>`:""}
      <div class="logbox"><div id="log"></div><div id="cmcol"></div></div>
      <div id="lognext"></div>
    </main>
  </div>
  <footer id="pbar"></footer>`;
  renderHeader();renderSide();renderAllRows();renderLogNext();bindSession();
}

function renderHeader(){
  const h=$("#hdr");if(!h)return;
  const a=$("#aud");
  h.innerHTML=`
    <div class="bar">
      ${S.meta?(()=>{const i=info(S.meta);const sib=siblings();const n=dayIndex();return `
      <div class="crumb"><h1 title="세션 페이지 보기"><a class="scl" href="#c-${esc(curScen()?.id||"")}">${esc(i.scen)}</a></h1>
        <span class="status">${n?n+"회차 · ":i.label?`<b class="slbl">${esc(i.label)}</b> · `:""}${esc(fmtDay(i.day))}</span></div>
      ${sib.length>1?`<div class="pnav" title="같은 회차의 녹음 조각">${sib.map((p,j)=>`<a class="pchip${p.id===S.sid?" on":""}" href="#s-${esc(p.id)}" title="녹음 조각 ${j+1}">${j+1}</a>`).join("")}</div>`:""}
`;})():(S.local?`<h1>미리보기</h1>`:`<h1 class="skel" aria-label="불러오는 중"><i class="sk" style="width:min(240px,40vw);height:22px;margin:4px 0"></i></h1>`)}
      <span class="sp"></span>
      <span class="status" id="save"></span>
      <button class="ghost" id="help">단축키</button>
    </div>`;
  const pb=$("#pbar");
  const noA=!S.meta?.audioPath&&!S.audioUrl&&!safeUrl(S.meta?.audio);
  if(pb)pb.classList.toggle("noaud",(S.meta?.src==="ccfolia"||S.meta?.src==="roll20")&&!S.meta?.audioPath||noA&&!S.canWrite);
  if(pb)pb.innerHTML=`
    <div class="player${noA?" noa":""}">
      ${S.meta?.audioPath?`<span class="cloud" title="${esc(S.meta.audioName||"")}">${S.audioLoading?"☁ 녹음 불러오는 중…":S.audioCloud?"☁ 녹음 연결됨":"☁ 녹음 있음"}</span>`:S.canAdmin&&S.meta&&!S.local&&S.storage?`<span class="filebtn"><button class="ghost"><svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 15V4M7 8.5l5-5 5 5M5 20h14"/></svg>녹음 올리기</button><input type="file" id="upaudio" accept="audio/*,video/*,.m4a,.mp3,.wav,.ogg,.webm"></span>`:""}
      ${S.meta?.audioPath?"":safeUrl(S.meta?.audio)?`<a class="dl" href="${esc(safeUrl(S.meta.audio))}" target="_blank" rel="noopener" title="새 창에서 열려요. 받은 파일을 오른쪽 버튼으로 열면 돼요">⬇ 녹음 받기</a>`:(S.canWrite&&S.meta&&!S.local?`<button class="ghost" id="addaudio" title="구글 드라이브 같은 곳의 공유 링크를 붙여두면 멤버들이 받아갈 수 있어요">+ 녹음 링크</button>`:"")}
      <button id="pp" ${S.audioUrl?"":"disabled"}>▶</button>
      <button id="bk" class="ghost" ${S.audioUrl?"":"disabled"} title="5초 뒤로">−5s</button>
      <button id="fw" class="ghost" ${S.audioUrl?"":"disabled"} title="5초 앞으로">+5s</button>
      <span class="time" id="tm">${S.audioUrl?"0:00 / 0:00":S.meta?.audioPath?"녹음 불러오는 중…":"녹음을 올리면 대사 시간을 눌러 들을 수 있어요"}</span>
      <input type="range" id="seek" min="0" max="1000" value="0" ${S.audioUrl?"":"disabled"}>
      <select id="rate" ${S.audioUrl?"":"disabled"}><option>0.75</option><option selected>1</option><option>1.25</option><option>1.5</option><option>2</option></select>
      <label class="chk" title="재생 중인 대사로 화면이 따라가요. 직접 스크롤하거나 대사를 고치면 자동으로 꺼져요"><input type="checkbox" id="follow" ${S.follow?"checked":""}>따라가기</label>
      <button class="ghost hidden" id="jump" title="지금 재생 중인 대사로 이동">▸ 재생 위치로</button>
    </div>`;
  if(!a){const el=document.createElement("audio");el.id="aud";el.preload="metadata";document.body.appendChild(el);bindAudio(el);}
  else{ $("#rate").value=String(a.playbackRate);syncPlayer(); }
  bindHeader();renderStatus();renderAuth();
  requestAnimationFrame(()=>{document.documentElement.style.setProperty("--hdr",(h.offsetHeight)+"px");const pb=$("#pbar");if(pb)document.documentElement.style.setProperty("--pbar",(pb.offsetHeight)+"px");});
}

function renderStatus(){
  const el=$("#save");if(!el)return;
  if(S.local){el.textContent="저장 안 됨(미리보기)";el.className="status";return;}
  if(S.stale){el.textContent="최신 내용 확인 중…";el.className="status";return;}
  if(!S.canWrite){el.textContent="읽기 전용";el.className="status";return;}
  const busy=S.dirty.size||S.inflight.size||S.metaBusy||Object.values(S.scBusy).some(Boolean);
  if(S.err&&!busy){el.textContent="⚠ 저장 실패";el.className="status bad";return;}
  el.textContent=busy?"저장 중…":"✓ 모두 저장됨";el.className="status "+(busy?"":"ok");
}

// 오른쪽 목차 (노션처럼): 평소엔 단락마다 짧은 줄 · 마우스를 올리면 이름이 펼쳐지고 누르면 그 단락으로 가요
function renderToc(){
  let el=$("#ltoc");const secs=S.sid&&S.flat?S.flat.filter(e=>e.b.s===SEC&&secLv(e.b)<4):[];
  if(!S.sid||secs.length<2){if(el)el.remove();return;}
  if(!el){el=document.createElement("nav");el.id="ltoc";el.setAttribute("aria-label","단락 목차");document.body.appendChild(el);
    el.addEventListener("click",ev=>{const b=ev.target.closest("[data-tid]");if(b){gotoSec({sid:S.sid,id:b.dataset.tid});}});}
  const sig=secs.map(e=>e.b.id+":"+secLv(e.b)+":"+(e.b.x||"")).join("|");
  if(el.dataset.sig!==sig){el.dataset.sig=sig;el.innerHTML=`<div class="tcl">${secs.map(e=>`<button type="button" class="ti l${secLv(e.b)}" data-tid="${esc(e.b.id)}"><i></i><span>${esc(e.b.x||"(이름 없음)")}</span></button>`).join("")}</div>`;}
  tocSpy();
}
function tocSpy(){const el=$("#ltoc");if(!el)return;const bs=[...el.querySelectorAll("[data-tid]")];let cur=null;
  for(const b of bs){const r=document.querySelector(`.row[data-id="${b.dataset.tid}"]`);if(!r)continue;if(r.getBoundingClientRect().top<140)cur=b;else break;}
  if(!cur&&bs.length)cur=bs[0];bs.forEach(b=>b.classList.toggle("on",b===cur));}
{let tq=0;addEventListener("scroll",()=>{if(tq)return;tq=requestAnimationFrame(()=>{tq=0;tocSpy();});},{passive:true});}
addEventListener("hashchange",()=>setTimeout(()=>{if(!S.sid){const el=$("#ltoc");if(el)el.remove();}},0));
function renderSide(){
  setTimeout(renderToc,0);
  const side=$("#side");if(!side)return;
  const c=counts();
  const sp=shownSp(),tai=isTai(),firstPl=sp.findIndex(s=>!s.chr);
  const hidden=spList().filter(s=>s.k!==ALL&&!(c[s.k]>0)&&!isGM(s.k)&&!S.fresh.has(s.k)).length;
  side.innerHTML=`
    <button class="foldh${S.openSp?" open":""}" data-fold="openSp" title="${tai?"타이만이에요. 누르면 그 캐릭터 대사만 보여요":"누르면 그 사람 대사만 보여요"}"><span class="car">▸</span>${tai?"캐릭터":"플레이어"} <span class="fc">${tai?sp.filter(s=>s.chr).length:sp.length+1}</span></button>
    <div class="fold${S.openSp?" open":""}">
    ${curScen()?`<div class="tip" style="margin:-4px 0 8px">${tai?"타이만(1:1 자캐) 세션이라 대사는 캐릭터 이름으로만 나와요. 플레이어·GM 본인 이름은 잡담용이에요.":`이 목록은 '${esc(curScen().name)}'의 모든 녹음이 같이 써요. ⋯에서 캐릭터 이름을 넣으면 로그에 플레이어와 같이 나와요.`}</div>`:""}
    <div id="splist">${sp.map((s,i)=>`${tai&&i===firstPl?`<div class="spsub">플레이어 · 잡담</div>`:""}
      <div class="spk ${S.spFilter===s.k?"on":""}" data-k="${s.k}" style="--c:${fixC(s.c)}">
        <span class="key">${i<9?i+1:""}</span>${spDot(s)}
        <span class="nm" data-act="filter" title="${esc(s.name)}">${s.chr&&s.ch?`${esc(s.ch)} <small>${spName(s)}</small>`:`${isGM(s.k)?gmTag+" ":""}${spName(s)}${s.ch?` <small>${esc(s.ch)}</small>`:""}`}</span>
        <span class="cnt" data-cnt="${s.k}">${c[s.k]||0}</span>
        ${S.canWrite?`<button class="ghost more" data-act="menu" title="이름 바꾸기·합치기">⋯</button>`:""}
      </div>`).join("")}
      <div class="spk ${S.spFilter===ALL?"on":""}" data-k="${ALL}" style="--c:${ALLSP.c}">
        <span class="key">0</span><span class="dot"></span>
        <span class="nm" data-act="filter" title="여러 명이 동시에 말한 대사">${ALLSP.name}</span>
        <span class="cnt" data-cnt="${ALL}">${c[ALL]||0}</span>
      </div></div>
    ${hidden?`<button class="ghost zt" id="zerot">${S.showZero?"대사 없는 화자 숨기기":`이 녹음에 대사 없는 화자 ${hidden}명 보기`}</button>`:""}
    ${S.canWrite?`<div class="addsp"><input type="text" id="newsp" placeholder="새 플레이어 이름"><button id="addsp">추가</button></div>`:""}
    </div>
    ${(()=>{const ss=allSecs();return `<button class="foldh${S.openSec?" open":""}" data-fold="openSec" title="세션 전체 단락이에요. 누르면 그곳으로 가요"><span class="car">▸</span>단락 <span class="fc">${ss.length}</span></button>
    <div class="fold${S.openSec?" open":""}">
      <div class="secs">${(()=>{const days=[...new Set(S.sessions.map(info).filter(i=>S.meta&&i.scen===info(S.meta).scen&&!i.label).map(i=>i.day))].sort();const multi=new Set(ss.map(x=>x.day)).size>1||(ss.length&&ss[0].day!==(S.meta&&info(S.meta).day));let last=null;
        // '하' 단락은 바로 위 상·중 단락 아래에 접어 둬요
        let par=null;const kids={};ss.forEach(x=>{if(x.lv<3)par=x.id;else if(par){x.par=par;kids[par]=(kids[par]||0)+1;}});
        S.secOpen=S.secOpen||new Set();
        return ss.map(x=>{const h=multi&&x.day!==last?`<div class="secday">${days.indexOf(x.day)>=0?days.indexOf(x.day)+1+"회차 · ":""}${esc(fmtDay(x.day))}</div>`:"";last=x.day;
          if(x.par&&!S.secOpen.has(x.par))return h;
          const k=kids[x.id],open=S.secOpen.has(x.id);
          return h+`<div class="secr"><button class="secb l${x.lv}${x.sid===S.sid?"":" other"}" data-sec="${x.sid}|${x.id}">${pieceTag(x.day,x.part)?`<span class="sp">${pieceTag(x.day,x.part)}</span>`:""}${esc(x.x||"(이름 없음)")}</button>${k?`<button class="sectog${open?" open":""}" data-sectog="${x.id}" title="'하' 단락 ${k}개 ${open?"접기":"펼치기"}"><span class="car">▸</span>${k}</button>`:""}</div>`;}).join("")})()||'<div class="tip" style="padding:2px 4px 6px">아직 나눈 단락이 없어요</div>'}</div>
      ${S.canWrite?`<div class="secadd"><span>대사를 골라 두고 누르면, 그 대사 위에 단락이 생겨요</span><button class="ghost" id="addsec" data-lv="1" title="큰 단락 (예: 메인 페이즈)">＋ 상</button><button class="ghost" data-lv="2" title="중간 단락 (예: 1사이클)">＋ 중</button><button class="ghost" data-lv="3" title="작은 단락 (예: 씬)">＋ 하</button><button class="ghost" data-lv="4" title="소제목: 굵은 글씨 한 줄 (이 목록엔 안 나와요)">＋ 소제목</button></div>`:""}
    </div>`;})()}
    ${curScen()?`<button class="foldh${S.openNoun?" open":""}" data-fold="openNoun" title="로그에서 글자를 드래그해서 고유명사로 바꿔요"><span class="car">▸</span>고유명사 <span class="fc">${nounGroups().length}</span></button>
    <div class="fold${S.openNoun?" open":""}">
    <div class="nouns">${nounGroups().map(g=>`<button class="noun${g.pc?" pc":""}" data-nedit="${esc(g.n)}" title="${S.canWrite?"눌러서 유의어 고치기":""}"><b>${esc(g.n)}</b>${g.a.length?`<small>${g.a.map(esc).join(" · ")}</small>`:""}${g.pc?'<span class="pct">PC</span>':""}</button>`).join("")||'<span class="tip">아직 없어요</span>'}</div>
    ${S.canWrite?`<button class="ghost zt" id="addnoun">＋ 고유명사 묶음 추가</button>`:""}
    </div>`:""}
    ${(()=>{const hs=allHands();const days=[...new Set(S.sessions.map(info).filter(i=>S.meta&&i.scen===info(S.meta).scen&&!i.label).map(i=>i.day))].sort();const multi=new Set(hs.map(x=>x.day)).size>1;
      return `<button class="foldh${S.openHand?" open":""}" data-fold="openHand" title="세션 전체 핸드아웃이에요. 누르면 그곳으로 가요"><span class="car">▸</span>핸드아웃 <span class="fc">${hs.length}</span></button>
    <div class="fold${S.openHand?" open":""}"><div class="secs">${handPairs(hs).map(({f:h,bk})=>`<div class="hbox${h.sid===S.sid?"":" other"}"><button class="secb" data-sec="${h.sid}|${h.id}" title="${esc((h.x||"").slice(0,80))}">${multi||pieceTag(h.day,h.part)?`<span class="sp">${multi?(days.indexOf(h.day)+1)+"회 ":""}${pieceTag(h.day,h.part)}</span>`:""}${esc(h.ti||(h.x||"").split("\n")[0].slice(0,24)||"(제목 없음)")}</button>${bk.length?`<span class="hbks">${bk.map(b=>`<button class="hbk" data-sec="${b.sid}|${b.id}" title="${esc((b.ti||"")+" · "+(b.x||"").slice(0,60))}">${esc(b.tag)}</button>`).join("")}</span>`:""}</div>`).join("")||'<div class="tip" style="padding:2px 4px 6px">아직 핸드아웃이 없어요. 대사를 고르고 <kbd>H</kbd>를 눌러 넣어요.</div>'}</div></div>`;})()}

    <div class="homefoot sidefoot"><button class="ghost ownonly" id="back" title="세션 목록">← 목록</button>${S.canAdmin&&S.meta&&S.meta.raw?`<button class="ghost" id="rawreset" title="처음 올린 원본 HTML로 이 회차를 다시 만들어요 (고친 것은 사라져요)">↺ 원본으로</button>`:""}<span style="flex:1"></span><span class="authbox"></span></div>`;
  bindSide();
}
// 같은 날 녹음 조각이 여럿일 때만 ①② 표시
function pieceTag(day,part){if(!S.meta)return "";const sc=info(S.meta).scen;const n=S.sessions.filter(o=>{const i=info(o);return i.scen===sc&&i.day===day;}).length;return n>1?pieceNo(part):"";}
function renderSideCounts(){const c=counts();document.querySelectorAll("[data-cnt]").forEach(el=>el.textContent=c[el.dataset.cnt]||0);}

// 등록된 고유명사는 로그 화면에서만 블럭으로 표시 (HTML로 받을 땐 안 보여요)
let _nre={k:null,re:null};
const NOUN_PRE="(?<![가-힣ㄱ-ㅎA-Za-z0-9])";
const nounIn=(txt,w)=>!!w&&new RegExp(NOUN_PRE+w.replace(/[.*+?^${}()|[\]\\]/g,"\\$&")).test(txt||"");
function nounRe(){
  const list=S.meta?[...new Set(nouns())].filter(Boolean).sort((a,b)=>b.length-a.length):[];
  const k=list.join("\u0001");
  // 낱말 앞이 한글·영문·숫자면 다른 낱말의 일부로 봐요 (예: '록'이 '초록색' 안에서 잡히지 않게) · 뒤에 붙는 조사는 괜찮아요
  if(_nre.k!==k)_nre={k,re:list.length?new RegExp(NOUN_PRE+"(?:"+list.map(w=>w.replace(/[.*+?^${}()|[\]\\]/g,"\\$&")).join("|")+")","g"):null};
  return _nre.re;
}
function hlq(h){
  if(S.q){const q=esc(S.q).replace(/[.*+?^${}()|[\]\\]/g,"\\$&");h=h.replace(new RegExp(q,"gi"),m=>`<mark>${m}</mark>`);}
  return h;
}
// **강조** → 굵게. 별표는 숨겨 두기만 해서(글자 위치 계산이 안 틀어지게) 원문은 그대로예요
const emph=h=>h.replace(/\*\*([^*\n]+?)\*\*/g,'<strong class="em"><span class="mk">**</span>$1<span class="mk">**</span></strong>');
// 「 」 대사는 리플레이북처럼 바탕체로 (안쪽 꼬리표가 짝이 맞을 때만 감싸요)
function qwrap(h){return h.replace(/「[^」]*」/g,m=>{const o=(m.match(/<(span|mark|strong)\b/g)||[]).length,c=(m.match(/<\/(span|mark|strong)>/g)||[]).length;return o===c?`<span class="lq">${m}</span>`:m;});}
function hl(text){return qwrap(emph(hl0(text)));}
// 둥근 큰따옴표 “ ” 는 보여줄 때 낫표 「 」 로 (저장된 글은 그대로) · 짝이 안 맞게 섞인 "도 같이
function qfix(t){t=String(t??"");if(!/[“”]/.test(t))return t;
  return t.replace(/[“”"]([^“”"\n]*)[“”"]/g,(m,a)=>/[“”]/.test(m[0]+m[m.length-1])?"「"+a+"」":m).replace(/“/g,"「").replace(/”/g,"」");}
function hl0(text){text=qfix(text);
  const re=nounRe();
  if(re){let out="",last=0;text=String(text);re.lastIndex=0;let m;
    const nm=nounMap();
    while((m=re.exec(text))){const g=nm.get(m[0]),al=g&&g.n!==m[0],tip=g&&(al||g.d)?` data-nn="${esc(al?g.n:"")}" data-nd="${esc(g.d||"")}"`:"";
      out+=hlq(esc(text.slice(last,m.index)))+`<span class="nb${tip?" nbt":""}"${tip}>${hlq(esc(m[0]))}</span>`;last=m.index+m[0].length;}
    return out+hlq(esc(text.slice(last)));}
  let h=esc(text);
  if(S.q){const q=esc(S.q).replace(/[.*+?^${}()|[\]\\]/g,"\\$&");h=h.replace(new RegExp(q,"gi"),m=>`<mark>${m}</mark>`);}
  return h;
}
const NOTE="__note",DICE="__dice",HAND="__hand",SEC="__sec";
// 장면 종료: "-장면 종료-" · "【장면 끝】" 같은 짧은 줄 (상황 묘사 또는 GM 줄 · 잡담 채널 제외) → 로그는 얇은 구분선, 책은 ◇
const SCEND=/^[\s\-–—―─=~*·•◆◇【\[(（〈<「『]*장면\s*(?:종료|끝|마침|엔드|end)[\s\-–—―─=~*·•◆◇】\])）〉>」』.!。]*$/i;
function sceneEndTx(b){return !!(b&&b.x&&!b.img&&b.x.length<=24&&![SEC,DICE,HAND].includes(b.s)&&!(b.tab&&CHAT_TAB.test(b.tab))&&SCEND.test(b.x.trim()));}
function isSceneEnd(b){if(!sceneEndTx(b))return false;if(b.s===NOTE)return true;const s=spBy(b.s);return !!(s&&isGM(s.k));}
function addSceneEnd(afterId){if(!S.canWrite)return;const e=S.byId.get(afterId);if(!e)return;
  const nb={id:rid(),s:NOTE,t:e.b.t,x:"장면 종료",...(e.b.tab&&!CHAT_TAB.test(e.b.tab)?{tab:e.b.tab}:{})};
  doOps([{ci:e.ci,op:{t:"ins",after:e.b.id,b:nb}}],"장면 종료 넣기");renderAllRows(true);select(nb.id,false);}
// 리플레이북 표시: bk 0=본문 1=잡담 2=빼기 · 코코포리아 잡담 채널은 따로 안 고르면 잡담
const CHAT_TAB=/잡담|雑談|chat|other/i;
// 본세션 시작 줄: 직접 고른 줄(bstart) · 없으면 코코포리아처럼 0:00 앞 줄이 있을 때 0:00 첫 줄 · 그것도 없으면 처음부터
function startIdOf(list){
  const e=list.find(b=>b.bstart);if(e)return e.id;
  if(!list.length||!(list[0].t<0))return null;
  const f=list.find(b=>b.t>=0);return f?f.id:null;}
// 본세션 시작 줄 앞은 따로 안 고르면 빼기 (로그 페이지·리플레이북이 각자 채워요)
const PRE={log:new Set(),book:new Set()};
// 본세션 끝 줄: 직접 고른 줄(bend) · 없으면 끝까지
// 본세션 시작 표시선은 시작 줄 바로 위 단락 제목(같이 책에 들어가는 것)까지 끌어올려요
function startMkOf(list,st){if(!st)return null;const i=list.findIndex(b=>b.id===st);let mk=st;
  for(let j=i-1;j>=0;j--){const b=list[j];if(b.s===SEC){mk=b.id;continue;}if(b.tab&&CHAT_TAB.test(b.tab))continue;break;}return mk;}
function endIdOf(list){const e=list.find(b=>b.bend);return e?e.id:null;}
// 본세션 밖(시작 줄 앞 · 끝 줄 뒤)은 따로 안 고르면 빼기
function preIds(list){const out=new Set(),en=endIdOf(list);
  if(en){const j=list.findIndex(b=>b.id===en);for(let k=j+1;k<list.length;k++)out.add(list[k].id);}
  const st=startIdOf(list);if(!st)return out;
  const i=list.findIndex(b=>b.id===st),keep=new Set();
  // 시작 줄 바로 위의 단락 제목은 본세션 쪽으로 (책에 같이 들어가요) · 사이에 낀 잡담 채널 줄은 건너뛰고 봐요
  for(let j=i-1;j>=0;j--){const b=list[j];if(b.s===SEC){keep.add(b.id);continue;}if(b.tab&&CHAT_TAB.test(b.tab))continue;break;}
  for(let k=0;k<i;k++)if(!keep.has(list[k].id))out.add(list[k].id);return out;}
function bkOf(b){if(!b)return 0;if(b.bk!=null)return b.bk;if(PRE.log.has(b.id)||PRE.book.has(b.id))return 2;return b.tab&&CHAT_TAB.test(b.tab)&&![NOTE,DICE,HAND,SEC].includes(b.s)?1:0;}
const OUT={success:"Success",failure:"Failure",critical:"Critical",fumble:"Fumble"};
// 룰에 맞춘 표기: 인세인은 크리티컬 대신 스페셜
const outLabel=(o,sc)=>o==="critical"&&themeOf(sc===undefined?curScen():sc)==="wa"?"Special":OUT[o];
const RULE_PH={
  wa:{sec:["예: 메인 페이즈","예: 1사이클","예: ○○의 씬","예: 조사 결과"],judge:"판정 (선택) 예: 〈추적〉",res:"결과 예: 2D6 → 8 (목표 5)"},
  deco:{sec:["예: 1장 · 모험의 시작","예: 마을 조사","예: 전투 1라운드","예: 상자를 열다"],judge:"판정 (선택) 예: 지각(WIS)",res:"결과 예: 1d20+5 → 18 (DC 15)"},
  "":{sec:["예: 메인 페이즈","예: 1사이클","예: 씬 1","예: 조사 결과"],judge:"판정 (선택) 예: 지각",res:"결과 예: 1d20+3 → 17"}};
const rulePH=()=>RULE_PH[themeOf(curScen())]||RULE_PH[""];
// 핸드아웃의 '[정보]', '[비밀]'로 시작하는 줄은 라벨로 (원문 글자는 그대로 둬요)
const HSEC=/^(\s*[【\[]?(정보|비밀|사명|쇼크|트리거|효과)[】\]]?\s*[:：]?\s*)/;
// 핸드아웃 모양은 적은 걸 보고 정해요: 제목이 '[검은 방] 뒷면' · '[검은 방] 비밀'처럼 대괄호 + 뒷면·비밀이면 뒷면(색 반전) · 내용에 [트리거]가 있으면 광기
const hkAuto=b=>{const sb=hSub(b);if(sb&&/뒷면|비밀/.test(sb.tag))return "back";return "";};
// '[검은 방] 비밀' → 왼쪽엔 '검은 방', 머리 오른쪽 끝에 '비밀'
function hlabHTML(b){const t=String(b.ti||"").trim();if(!t)return "핸드아웃";
  let m=t.match(/^\[([^\]]+)\]\s*(.+)$/);if(!m&&hBackRe.test(t)&&t.replace(hBackRe,"").trim())m=[t,t.replace(hBackRe,"").trim(),"뒷면"];
  return m?`<b class="hti">${esc(m[1].trim())}</b><span class="htag">${esc(m[2].trim())}</span>`:`<b class="hti">${esc(t)}</b>`;}
function handBody(x){return `<span>${String(x||"").split("\n").map(l=>`<span class="ln">${handLine(l)}</span>`).join("<br>")}</span>`;}
// 핸드아웃 줄이 '광기: 니가 미친다' · '트리거: …'처럼 짧은 이름 + 쌍점이면 이름은 네모, 뒤 내용은 고딕체로
const HKV=/^(\s*)([^:：\n\[\]【】]{1,10}?)\s*[:：]\s*(.*)$/;
function handLine(l){const m=String(l).match(HKV);if(m&&!/^https?$/i.test(m[2].trim()))return `${m[1]}<span class="hkey">${esc(m[2].trim())}</span>${m[3]?`<span class="hval">${hl(m[3])}</span>`:""}`;return hl(l);}
function diceInner(b,noWho,noCard){
  const p=b.w?spBy(b.w):null;
  if(!p&&!b.r&&!b.o&&!b.x&&!b.sec)return '<span class="ph">🎲 주사위 — ✎를 눌러 입력</span>';
  const sk=noCard?"":skillCard(b.x);
  return `<span class="dd">🎲</span>${noWho?"":b.a?`<b class="dw">${esc(b.a)}</b>`:p?`<b class="dw">${esc(p.ch||p.name)}</b>`:""}${sk?sk:b.x?`<span class="dl">${hl(b.x)}</span>`:""}${b.r?diceRes(b):""}${b.sec?`<span class="dres secret">Secret Dice</span>`:""}${b.o&&OUT[b.o]?`<span class="dres ${b.o}">${outLabel(b.o)}</span>`:""}`;
}
// 줄 옆 ⋯ 메뉴: 그 줄에서 할 수 있는 일 + 단축키
function rowMenu(id,btn){
  const e=S.byId.get(id);if(!e)return;const b=e.b,k=b.s===SEC?"sec":b.s===NOTE?"note":b.s===DICE?"dice":b.s===HAND?"hand":"line";
  if(!isSel(id))select(id,false);
  const many=selIds().length>1&&isSel(id),ids=many?selIds():[id],bk=bkOf(b);
  const it=(a,label,key,on)=>`<button data-m="${a}"${on?' class="on"':""}><span>${label}</span>${key?`<kbd>${key}</kbd>`:""}</button>`,hr='<hr>';
  let h=many?`<div class="tip" style="padding:2px 10px 4px">${ids.length}줄 고름</div>`:"";
  if(k==="sec")h+=it("edit","✎ 이름 고치기","Enter")+hr+[1,2,3,4].map(l=>it("lv"+l,["대단락","중단락","하단락","소제목 (목록엔 안 나와요)"][l-1],"",secLv(b)===l)).join("")+`<div class="tip" style="padding:0 10px 4px">고른 채로 <kbd>S</kbd>를 누르면 대→중→하</div>`+hr+it("del","🗑 지우기","Del");
  else{
    if(!many)h+=it("edit",b.img?"✎ 이미지 설명 고치기":"✎ 고치기","Enter");
    if(k==="line")h+=it("who","👤 화자 바꾸기","1~9");else if(k!=="dice"&&!many)h+=it("who","👤 대사로 바꾸기","");
    {const gm=gmNoteDir(ids);if(gm)h+=it("gmn",gm==="note"?"⇄ 상황 묘사로 바꾸기":"⇄ GM 대사로 바꾸기","G");}
    if(!many){h+=hr+it("note","＋ 아래에 상황 묘사","N")+it("dice","＋ 아래에 주사위","D")+it("hand","＋ 아래에 핸드아웃","H")+it("img","🖼 아래에 이미지","")+it("scend","― 아래에 장면 종료","")+it("sec","＋ 위에 단락","S");if(mergeTarget(id))h+=it("up","⤒ 위 줄과 합치기","M");
      if(swapNb(id,-1)||swapNb(id,1))h+=hr+(swapNb(id,-1)?it("swu","↑ 위로 올리기","Alt+↑"):"")+(swapNb(id,1)?it("swd","↓ 아래로 내리기","Alt+↓"):"");}
    // 스킬·이펙트 정보처럼 주사위 단락과 같은 상자로 묶기 (굴림 결과 없는 주사위 줄로 바꿔요)
    if(k==="line")h+=hr+it("box","▣ 상자로 묶기 (스킬·정보)","");else if(k==="dice"&&!b.r&&!b.o&&b.w)h+=hr+it("unbox","💬 상자 풀기 (대사로)","");
    h+=hr+(k==="line"?it("ooc","잡담 (책에 작게)","C",bk===1):"")+it("cut","빼기 (책에서 빼기)","X",bk===2);
    if(!many&&k!=="dice")h+=it("start","▶ 여기서 본세션 시작","B",S.startId===id)+it("end","■ 여기까지 본세션","E",S.endId===id);
    h+=hr+it("del","🗑 지우기","Del");
  }
  popAt(btn,`<div class="rmenu">${h}</div>`,p=>{p.querySelectorAll("[data-m]").forEach(x=>x.onclick=()=>{const a=x.dataset.m;closePop();
    if(a==="edit")editRow(id);else if(a==="who")whoMenu(btn,id);else if(a==="note")addNote(id);else if(a==="dice")addDice(id);else if(a==="hand")addHand(id);else if(a==="scend")addSceneEnd(id);else if(a==="img")logImgPick(id);
    else if(a==="sec"){select(id,false);addSec(1);}else if(a==="up")mergePrev(id);else if(a==="gmn")gmNoteToggle(ids);else if(a==="swu")swapRow(id,-1);else if(a==="swd")swapRow(id,1);else if(a==="ooc")bkToggle(ids,1);else if(a==="cut")bkToggle(ids,2);
    else if(a==="box"||a==="unbox")boxToggle(ids,a==="box");else if(a==="start")setStart(id);else if(a==="end")setEnd(id);else if(a==="del")delMany(ids);
    else if(/^lv\d$/.test(a)){const l=+a[2];if(secLv(b)!==l){doOps([{ci:e.ci,op:{t:"set",id,f:{lv:l}}}],"단락 단계 바꾸기");updateRow(id);renderSide();loadSecs(true);}}});});
}
function setEnd(id){
  if(!S.canWrite)return;const e=S.byId.get(id);if(!e)return;
  const ops=S.flat.filter(x=>x.b.bend&&x.b.id!==id).map(x=>({ci:x.ci,op:{t:"set",id:x.b.id,f:{bend:undefined}}}));
  const on=!e.b.bend;ops.push({ci:e.ci,op:{t:"set",id,f:{bend:on?1:undefined}}});
  doOps(ops,"본세션 끝 줄 정하기");renderAllRows(true);toast(on?"이 줄까지 본세션 · 뒤는 빼기로 돼요":"본세션 끝 표시를 풀었어요");
}
function setStart(id){
  if(!S.canWrite)return;const e=S.byId.get(id);if(!e)return;
  const ops=S.flat.filter(x=>x.b.bstart&&x.b.id!==id).map(x=>({ci:x.ci,op:{t:"set",id:x.b.id,f:{bstart:undefined}}}));
  if(!e.b.bstart)ops.push({ci:e.ci,op:{t:"set",id,f:{bstart:1}}});
  if(!ops.length)return;doOps(ops,"본세션 시작 줄 정하기");renderAllRows(true);toast("이 줄부터 본세션 · 리플레이북도 여기서 시작해요");
}
function rowHTML(e,prev){
  if(e.b.s===SEC){const b=e.b;
    return `<div class="row sec l${secLv(b)}${S.startMk===b.id?" bstart":""}${isSel(b.id)?" sel":""}" data-id="${b.id}">
    <button class="ts" data-act="seek" title="여기서 재생">${fmtLog(b.t)}</button>
    <div class="body"><div class="tx"><span class="ln">${b.x?hl(b.x):'<span class="ph">단락 이름</span>'}</span></div></div>
    <div class="act"><button class="w more" data-act="more" title="고치기·화자·넣기·지우기… (단축키는 ?)">⋯</button></div></div>`;}
  if(e.b.s===HAND){const b=e.b;
    return `<div class="row${bkOf(b)===2?" bk-cut":""} hand${hkAuto(b)?" hk-"+hkAuto(b):""}${isSel(b.id)?" sel":""}${S.playingId===b.id?" playing":""}" data-id="${b.id}">
    <button class="ts" data-act="seek" title="여기서 재생">${fmtLog(b.t)}</button>
    <div class="body"><div class="hlab">${hlabHTML(b)}</div><div class="tx">${b.x?handBody(b.x):'<span class="ph">핸드아웃 내용 · [정보] / [비밀]로 시작하는 줄은 라벨이 붙어요</span>'}</div></div>
    <div class="act">${cmBtn()}<button class="w more" data-act="more" title="고치기·화자·넣기·지우기… (단축키는 ?)">⋯</button></div></div>`;}
  if(e.b.s===DICE){const b=e.b,p=b.w?spBy(b.w):(b.a&&curScen()?.gm?spBy(curScen().gm):null);/* GM 캐릭터 굴림은 w 없이 가명만 → GM으로 */
    // 스킬 카드는 굴린 사람을 일반 대사처럼 상자 위에
    // 굴린 사람 이름은 대사처럼 상자 위에 (잡담 탭 주사위는 예전처럼 상자 안에)
    const chat=!!(b.tab&&CHAT_TAB.test(b.tab)),pchat=prev&&!!(prev.b.tab&&CHAT_TAB.test(prev.b.tab));
    const sameP=prev&&!pchat&&b.t-prev.b.t<=120&&(prev.b.a||"")===(b.a||"")&&(prev.b.s===b.w||(prev.b.s===DICE&&prev.b.w===b.w))&&bkOf(prev.b)!==1;/* 바로 앞이 같은 사람이면 이름은 한 번만 */
    const skw=p&&!chat?(()=>{if(sameP)return " ";const gm=isGM(p.k),q=pcSplit(p.name);return `<div class="who skwho${gm?" gm":""}">${gm&&!p.chr?gmTag:q.n?`<span class="pcn">${q.n}</span>`:""}${esc(q.name)}${(b.a||p.ch)?`<small>${esc(b.a||p.ch)}</small>`:""}</div>`;})():"";
    return `<div class="row${bkOf(b)===2?" bk-cut":""} dice${skw?" skrow":""}${skw&&skw!==" "?" first":""}${isSel(b.id)?" sel":""}${S.playingId===b.id?" playing":""}" data-id="${b.id}" style="--c:${p?fixC(p.c):"#8a8178"}">
    <button class="ts" data-act="seek" title="여기서 재생">${fmtLog(b.t)}</button>
    <div class="body">${skw}<div class="tx">${diceInner(b,!!skw,chat)}</div></div>
    <div class="act">${cmBtn()}<button class="w more" data-act="more" title="고치기·화자·넣기·지우기… (단축키는 ?)">⋯</button></div></div>`;}
  if(isSceneEnd(e.b)&&!e.b.st){const b=e.b;
    return `<div class="row scend${bkOf(b)===2?" bk-cut":""}${S.startMk===b.id?" bstart":""}${S.endId===b.id?" bend":""}${isSel(b.id)?" sel":""}${S.playingId===b.id?" playing":""}" data-id="${b.id}">
    <button class="ts" data-act="seek" title="여기서 재생">${fmtLog(b.t)}</button>
    <div class="body"><div class="tx"><span class="ln">장면 종료</span></div></div>
    <div class="act">${cmBtn()}<button class="w more" data-act="more" title="고치기·화자·넣기·지우기… (단축키는 ?)">⋯</button></div></div>`;}
  if(e.b.s===NOTE&&e.b.img){const b=e.b,m=b.img;
    return `<div class="row limgrow${bkOf(b)===2?" bk-cut":""}${b.tab?" tabbed":""}${S.startMk===b.id?" bstart":""}${S.endId===b.id?" bend":""}${isSel(b.id)?" sel":""}${S.playingId===b.id?" playing":""}" data-id="${b.id}">
    <button class="ts" data-act="seek" title="여기서 재생">${fmtLog(b.t)}</button>
    <div class="body"><figure class="limg"><a href="${esc(m.o||m.u)}" target="_blank" rel="noopener" title="원본 크게 보기"><img src="${esc(m.u)}" loading="lazy" alt="${esc(b.x||"")}"${m.w&&m.h?` width="${m.w}" height="${m.h}"`:""}></a></figure><div class="tx">${b.x?`<span class="ln">${hl(b.x)}</span>`:'<span class="ph">이미지 설명 (⋯ → 고치기)</span>'}</div></div>
    <div class="act">${cmBtn()}<button class="w more" data-act="more" title="고치기·화자·넣기·지우기… (단축키는 ?)">⋯</button></div></div>`;}
  if(e.b.s===NOTE){const b=e.b;
    return `<div class="row${bkOf(b)===2?" bk-cut":""} note${b.st?" stat":""}${b.tab?" tabbed":""}${S.startMk===b.id?" bstart":""}${S.endId===b.id?" bend":""}${isSel(b.id)?" sel":""}${S.playingId===b.id?" playing":""}" data-id="${b.id}">
    <button class="ts" data-act="seek" title="여기서 재생">${fmtLog(b.t)}</button>
    <div class="body"><div class="tx">${b.x?`<span>${b.x.split("\n").map(l=>`<span class="ln">${hl(l)}</span>`).join("<br>")}</span>`:'<span class="ph">상황 묘사</span>'}</div></div>
    <div class="act">${cmBtn()}<button class="w more" data-act="more" title="고치기·화자·넣기·지우기… (단축키는 ?)">⋯</button></div></div>`;}
  const b=e.b,s=spBy(b.s),lines=b.x.split("\n"),gm=isGM(s.k),bk=bkOf(b);
  // 잡담은 이름과 한 줄로(캐릭터 이름 없이), 매 줄 이름을 보여요
  // 잡담은 잡담끼리, 본문은 본문끼리 이어지는지 봐요
  const pbk=prev?bkOf(prev.b):-1,first=!prev||(pbk===1)!==(bk===1)||prev.b.s!==b.s||(bk!==1&&(prev.b.a||"")!==(b.a||""))||(bk!==1&&(prev.b.tab||"")!==(b.tab||""))||b.t-prev.b.t>120;
  const tx=lines.map((l,i)=>(i?`<button class="cut" data-act="cut" data-line="${i}" tabindex="-1" title="여기서 나눠서 다른 화자로 지정할 수 있게 해요">✂</button>`:"")+`<span class="ln">${hl(l)}</span>`).join(" ");
  // 타이만 캐릭터: 본문은 캐릭터 이름만, 잡담은 맡은 사람 이름
  const tch=s.chr&&s.ch&&bk!==1&&!(b.tab&&CHAT_TAB.test(b.tab));
  const q=pcSplit(s.name),label=tch?esc(b.a||s.ch):(gm&&!s.chr?gmTag:q.n?`<span class="pcn">${q.n}</span>`:"")+esc(q.name),sub=bk===1||tch||s.chr?"":(b.a?esc(b.a):s.ch?esc(s.ch):"")+(b.tab&&!CHAT_TAB.test(b.tab)?`<span class="tabchip">${esc(b.tab)}</span>`:"");
  return `<div class="row${first?" first":""}${gm?" gm":""}${tch?" chr":""}${b.tab&&CHAT_TAB.test(b.tab)?" chat":""}${b.tab?" tabbed":""}${/^귓속말/.test(b.tab||"")?" wh":""}${bk===1?" bk-ooc":bk===2?" bk-cut":""}${S.startMk===b.id?" bstart":""}${S.endId===b.id?" bend":""}${isSel(b.id)?" sel":""}${S.playingId===b.id?" playing":""}" data-id="${b.id}" style="--c:${fixC(s.c)}">
    <button class="ts" data-act="seek" title="여기서 재생">${fmtLog(b.t)}</button>
    <div class="body">
      ${first?`<button class="who" data-act="who" title="클릭해서 화자 바꾸기">${label}${sub?`<small>${sub}</small>`:""}</button>`:""}
      <div class="tx">${tx}</div>
    </div>
    <div class="act">${cmBtn()}<button class="w more" data-act="more" title="고치기·화자·넣기·지우기… (단축키는 ?)">⋯</button></div></div>`;
}
function cmBtn(){const id=cmScid();return S.db&&!S.local&&id&&isOpen(id)&&!isExt(id)?`<button class="cmw" data-act="cm" title="이 줄에 댓글">💬</button>`:"";}
function visible(e){
  if(e.b.s===SEC)return true;
  if(S.spFilter&&e.b.s!==S.spFilter&&!(e.b.s===DICE&&e.b.w===S.spFilter))return false;
  if(S.q&&!(e.b.x+" "+(e.b.r||"")).toLowerCase().includes(S.q.toLowerCase()))return false;
  return true;
}
function renderAllRows(keepScroll){
  const log=$("#log");if(!log)return;
  let anchor=null,off=0;
  if(keepScroll){for(const r of log.children){const rc=r.getBoundingClientRect();if(rc.bottom>130){anchor=r.dataset.id;off=rc.top;break;}}}
  if(!S.flat.length){
    log.innerHTML=S.local||!S.db||(S.loaded&&S.chunksLoaded)?`<div class="notice">아직 대사가 없어요.</div>`:loaderHTML("log");
    $("#qcount")&&($("#qcount").textContent="");return;
  }
  log.classList.remove("tai");/* 상황 묘사는 타이만도 왼쪽 정렬 (가운데 정렬 없앰) */
  const vis=S.flat.filter(visible);{const all=S.flat.map(e=>e.b);S.startId=startIdOf(all);S.endId=endIdOf(all);PRE.log=preIds(all);S.startMk=startMkOf(all,S.startId);}
  // 고치는 중인 줄은 다시 그리지 않고 그대로 둬요 (다른 사람 수정이 들어와도 입력이 안 날아가게)
  const ed=log.querySelector(".row.editing"),fa=ed&&ed.contains(document.activeElement)?document.activeElement:null;
  const sel=fa&&"selectionStart" in fa?[fa.selectionStart,fa.selectionEnd]:null;
  S.rerendering=true;
  // 줄 순서가 그대로면 바뀐 줄만 갈아끼워요 (긴 로그에서 고칠 때마다 전부 다시 그리면 느려요)
  const hs=vis.map((e,i)=>rowHTML(e,vis[i-1])),kids=log.children;
  let same=hs.length>0&&kids.length===hs.length;
  if(same)for(let i=0;i<hs.length;i++){if(kids[i].dataset.id!==vis[i].b.id){same=false;break;}}
  if(same){const t=document.createElement("div");
    for(let i=0;i<hs.length;i++){const r=kids[i];if(r._h===hs[i]||r.classList.contains("editing"))continue;t.innerHTML=hs[i];const nr=t.firstElementChild;nr._h=hs[i];r.replaceWith(nr);}
  }else if(hs.length&&kids.length&&kids[0].dataset&&kids[0].dataset.id&&Math.abs(kids.length-hs.length)<200){
    // 줄이 끼어들거나 빠졌을 때(단락 나누기·지우기 등): 그대로인 줄은 두고 바뀐 자리만 넣고 빼요
    const keep=new Set(vis.map(e=>e.b.id)),old=new Map();for(const r of kids)if(r.dataset&&r.dataset.id)old.set(r.dataset.id,r);
    const t=document.createElement("div");let cur=log.firstElementChild;
    const skip=()=>{while(cur&&!(cur.dataset&&keep.has(cur.dataset.id))){const n=cur.nextElementSibling;cur.remove();cur=n;}};
    for(let i=0;i<hs.length;i++){skip();const id=vis[i].b.id;let r=old.get(id);
      if(!(r&&(r._h===hs[i]||r.classList.contains("editing")))){t.innerHTML=hs[i];const nr=t.firstElementChild;nr._h=hs[i];if(r){if(r===cur)cur=cur.nextElementSibling;r.remove();}r=nr;}
      old.delete(id);if(r===cur)cur=cur.nextElementSibling;else log.insertBefore(r,cur);}
    while(cur){const n=cur.nextElementSibling;cur.remove();cur=n;}
    same=true;/* 고치는 줄은 그대로 남았어요 */
  }else{
    log.innerHTML=hs.join("")||`<div class="notice">조건에 맞는 대사가 없어요.</div>`;
    if(hs.length)for(let i=0;i<kids.length&&i<hs.length;i++)kids[i]._h=hs[i];
  }
  if(ed&&!same){const nr=log.querySelector(`.row[data-id="${ed.dataset.id}"]`);if(nr){nr.replaceWith(ed);if(fa){fa.focus({preventScroll:true});if(sel)try{fa.setSelectionRange(...sel);}catch(e){}}}}
  S.rerendering=false;
  const qc=$("#qcount");if(qc)qc.textContent=(S.q||S.spFilter)?`${vis.length}개`:`${S.flat.length}개 대사`;
  if(anchor){const r=log.querySelector(`[data-id="${anchor}"]`);if(r)window.scrollBy(0,r.getBoundingClientRect().top-off);}
  renderCmMarks();cmLayout();
}
function updateRow(id){
  const old=document.querySelector(`.row[data-id="${id}"]`);const e=S.byId.get(id);
  if(!old||!e)return;
  if(!visible(e)){renderAllRows(true);return;}
  const t=document.createElement("div"),h=rowHTML(e,prevVis(e));t.innerHTML=h;const nr=t.firstElementChild;nr._h=h;old.replaceWith(nr);
  const nx=nr.nextElementSibling;if(nx&&nx.dataset.id&&!nx.classList.contains("editing")){const ne=S.byId.get(nx.dataset.id);if(ne){const h2=rowHTML(ne,e);t.innerHTML=h2;const n2=t.firstElementChild;n2._h=h2;nx.replaceWith(n2);}}
  renderCmMarks();clearTimeout(S.cmLt);S.cmLt=setTimeout(cmLayout,60);
}
function prevVis(e){let i=S.flat.indexOf(e)-1;while(i>=0&&!visible(S.flat[i]))i--;return i>=0?S.flat[i]:null;}

// ---------- selection & popovers ----------
// 고르기: S.sel(지금 줄) · S.anchor(Shift로 넓힐 때 기준) · S.selSet(여러 줄)
const isSel=id=>S.sel===id||!!(S.selSet&&S.selSet.has(id));
function paintSel(){document.querySelectorAll("#log .row.sel").forEach(r=>{if(!isSel(r.dataset.id))r.classList.remove("sel");});
  (S.selSet&&S.selSet.size?[...S.selSet]:[S.sel]).forEach(id=>{const r=id&&document.querySelector(`.row[data-id="${id}"]`);r&&r.classList.add("sel");});}
// 고른 줄들(로그 순서대로)
function selIds(){if(S.selSet&&S.selSet.size>1)return S.flat.filter(e=>S.selSet.has(e.b.id)).map(e=>e.b.id);return S.sel?[S.sel]:[];}
function selRange(toId){
  const from=S.anchor&&S.byId.has(S.anchor)?S.anchor:S.sel||toId;
  const vis=S.flat.filter(visible).map(e=>e.b.id),a=vis.indexOf(from),z=vis.indexOf(toId);if(a<0||z<0){select(toId);return;}
  const [i,j]=a<z?[a,z]:[z,a];S.anchor=from;S.sel=toId;S.selSet=new Set(vis.slice(i,j+1));paintSel();
  const r=document.querySelector(`.row[data-id="${toId}"]`);if(r){const rc=r.getBoundingClientRect();if(rc.top<120||rc.bottom>innerHeight-20)r.scrollIntoView({block:"nearest"});}
}
function select(id,scroll=true){
  S.sel=id;S.anchor=id;S.selSet=null;paintSel();
  const r=document.querySelector(`.row[data-id="${id}"]`);
  if(r){if(scroll){const rc=r.getBoundingClientRect();const top=(parseInt(getComputedStyle(document.documentElement).getPropertyValue("--hdr"))||110)+10;if(rc.top<top||rc.bottom>innerHeight-20)r.scrollIntoView({block:"center"});}}
}
function moveSel(d,extend){
  if(S.follow&&S.audioUrl&&!$("#aud").paused)setFollow(false);
  const rows=[...document.querySelectorAll("#log .row")];if(!rows.length)return;
  let i=rows.findIndex(r=>r.dataset.id===S.sel);
  i=i<0?0:Math.min(rows.length-1,Math.max(0,i+d));if(extend&&S.sel)selRange(rows[i].dataset.id);else select(rows[i].dataset.id);
}
function closePop(){if(window.__popOff){const f=window.__popOff;window.__popOff=null;f();}const l=$("#layer");if(!l)return;[...l.children].forEach(c=>c.classList.contains("pop")?c.remove():c.parentNode.removeChild(c));}/* 메뉴는 짧게 사라지며 닫혀요 (motion.js) */
function popAt(anchor,html,bind){
  closePop();const rc=anchor.getBoundingClientRect();
  const p=document.createElement("div");p.className="pop";p.innerHTML=html;$("#layer").appendChild(p);
  const w=p.offsetWidth,h=p.offsetHeight;
  p.style.left=Math.max(8,Math.min(innerWidth-w-8,rc.left))+"px";
  p.style.top=(rc.bottom+h+8>innerHeight?Math.max(8,rc.top-h-4):rc.bottom+4)+"px";
  bind(p);
  // 바깥을 누르면 닫혀요 · 메뉴에서 다른 메뉴를 열 때(예: ⋯ → 화자 바꾸기) 앞 메뉴의 이 감시가 새 메뉴를 닫아 버리던 것 → 닫을 때 같이 떼요
  const f=ev=>{if(!p.contains(ev.target))closePop();};let on=false;const t=setTimeout(()=>{document.addEventListener("mousedown",f);on=true;},0);
  window.__popOff=()=>{clearTimeout(t);if(on)document.removeEventListener("mousedown",f);};
}
function whoMenu(anchor,id){
  if(!S.canWrite)return;
  const cur=S.byId.get(id)?.b.s;
  const shown=shownSp(),rest=spList().filter(x=>x.k!==ALL&&!shown.includes(x));
  popAt(anchor,`<button data-k="${ALL}" style="--c:${ALLSP.c}"><span class="k">0</span><span class="dot"></span>${ALLSP.name}${cur===ALL?" ✓":""}</button>`+shown.concat(rest).map((s,i)=>`${i===shown.length&&rest.length?'<hr><div class="tip" style="padding:0 8px">이 녹음에 대사 없는 화자</div>':""}<button data-k="${s.k}" style="--c:${fixC(s.c)}"><span class="k">${i<9&&i<shown.length?i+1:""}</span><span class="dot"></span>${esc(s.name)}${s.k===cur?" ✓":""}</button>`).join("")+
    `<hr>${cur===NOTE?"":`<button data-k="${NOTE}"><span class="k"></span>▤ 상황 묘사로 바꾸기</button>`}${cur===HAND?"":`<button data-k="${HAND}"><span class="k"></span>📜 핸드아웃으로 바꾸기</button>`}<input type="text" placeholder="새 화자 입력 후 Enter" id="pnew">`,p=>{
    p.querySelectorAll("button[data-k]").forEach(b=>b.onclick=()=>{assign(id,b.dataset.k);closePop();});
    const inp=$("#pnew",p);inp.onkeydown=ev=>{if(ev.key==="Enter"){const k=addSpeaker(inp.value);if(k)assign(id,k);closePop();}if(ev.key==="Escape")closePop();};
  });
}
function spMenu(anchor,k){
  const s=spBy(k),c=counts()[k]||0;
  const others=spList().filter(x=>x.k!==k);
  popAt(anchor,`<input type="text" id="rn" value="${esc(s.name)}" placeholder="이름">
    <input type="text" id="rch" value="${esc(s.ch||"")}" placeholder="캐릭터 이름 (선택)">
    <button data-a="rename">저장</button>
    <button data-a="up">순서 위로 (숫자키 앞당기기)</button>
    ${curScen()?`<button data-a="gm">${isGM(k)?"GM 해제":"GM으로 지정 (맨 앞으로)"}</button>`:""}<hr>
    <div class="tip" style="padding:2px 8px">이 녹음에서 이 화자의 대사 ${c}개를 모두 다른 화자로 옮기기</div>
    ${others.map(o=>`<button data-to="${o.k}" style="--c:${fixC(o.c)}"><span class="dot"></span>→ ${esc(o.name)}</button>`).join("")}
    ${s.chr&&!s.ch&&others.some(o=>o.chr&&o.ch)?`<hr><div class="tip" style="padding:2px 8px">타이만 · 사실은 다른 캐릭터였다면: 대사는 그 캐릭터로 묶고, 로그·리플레이북에는 '${esc(s.name)}'(으)로 그대로 보여요 (이 세션의 모든 녹음)</div>
    ${others.filter(o=>o.chr&&o.ch).map(o=>`<button data-alias="${o.k}" style="--c:${fixC(o.c)}"><span class="dot"></span>'${esc(s.name)}'는 사실 ${esc(o.ch)}</button>`).join("")}`:""}
    ${c===0?`<hr><button data-a="del" style="color:var(--bad)">목록에서 지우기</button>`:""}`,p=>{
    const rn=$("#rn",p),rch=$("#rch",p);
    const doRename=()=>{const v=rn.value.trim(),ch=rch.value.trim();const t=spTarget().find(x=>x.k===k)||(S.meta.sp||[]).find(x=>x.k===k);
      // 같은 세션에 같은 이름이 이미 있으면 하나로 합칠지 물어봐요
      const dup=v&&t&&v!==t.name?spList().find(x=>x.k!==k&&x.name===v&&(!ch||!x.ch||x.ch===ch)):null;
      if(dup){closePop();confirmBox(`'${v}'이(가) 이미 있어요. 둘을 하나로 합칠까요? 이 세션의 모든 녹음에서 '${t.name}'의 대사를 '${v}'(으)로 옮겨요.`,"합치기",()=>mergeSpeakerAll(k,dup.k));return;}
      if(t&&v&&(v!==t.name||ch!==(t.ch||""))){const sc=curScen();
        if(sc&&sc.sp.some(x=>x.k===k))mutateScen(sc.id,d=>{const x=d.sp.find(x=>x.k===k);if(x){x.name=v;x.ch=ch;}});else{t.name=v;t.ch=ch;saveMeta();}
        renderSide();renderAllRows(true);}closePop();};
    [rn,rch].forEach(i=>i.onkeydown=ev=>{if(ev.key==="Enter")doRename();if(ev.key==="Escape")closePop();});
    p.querySelector('[data-a=rename]').onclick=doRename;
    p.querySelector('[data-a=up]').onclick=()=>{const sw=a=>{const i=a.findIndex(x=>x.k===k);if(i>0)[a[i-1],a[i]]=[a[i],a[i-1]];};const sc=curScen();
      if(sc)mutateScen(sc.id,d=>sw(d.sp));else{sw(spTarget());saveMeta();}renderSide();closePop();};
    p.querySelectorAll("[data-to]").forEach(b=>b.onclick=()=>{closePop();confirmBox(`이 녹음에서 '${s.name}'의 대사 ${c}개를 '${spBy(b.dataset.to).name}'(으)로 옮길까요?`,"옮기기",()=>mergeSpeaker(k,b.dataset.to));});
    p.querySelectorAll("[data-alias]").forEach(b=>b.onclick=()=>{const o=spBy(b.dataset.alias);closePop();confirmBox(`'${s.name}'의 대사를 ${o.ch}(으)로 묶을까요? 로그와 리플레이북에는 그 줄들이 계속 '${s.name}'(으)로 보이고, 등장인물·대사 수는 ${o.ch}(으)로 합쳐져요.`,"묶기",()=>mergeSpeakerAll(k,b.dataset.alias,s.name));});
    const d=p.querySelector('[data-a=del]');if(d)d.onclick=()=>{closePop();removeSpeakerIfUnused(k);};
    const g=p.querySelector('[data-a=gm]');if(g)g.onclick=()=>{const sc=curScen();if(!sc){closePop();return;}const on=!isGM(k);mutateScen(sc.id,d=>{if(on)d.gm=k;else delete d.gm;});closePop();renderSide();renderAllRows(true);toast(on?"GM으로 지정했어요. 숫자키 1번이 돼요":"GM을 해제했어요");};
    setTimeout(()=>rn.select(),0);
  });
}
function confirmBox(msg,ok,fn){
  const m=document.createElement("div");m.className="modal";
  m.innerHTML=`<div class="box"><div>${esc(msg)}</div><div class="btns"><button data-x>취소</button><button class="pri" data-ok>${esc(ok)}</button></div></div>`;
  document.body.appendChild(m);m.querySelector("[data-x]").onclick=()=>m.remove();m.querySelector("[data-ok]").onclick=()=>{m.remove();fn();};
  m.onclick=ev=>{if(ev.target===m)m.remove();};
}
// 로그 페이지·책 고치기 공통 조작표
const KB_HELP=`<div class="kbgrid">
  <h4>고르기</h4><div><kbd>클릭</kbd> 한 줄 · <kbd>Shift</kbd>+<kbd>클릭</kbd> 또는 줄 위로 드래그 · <kbd>Shift</kbd>+<kbd>↑</kbd><kbd>↓</kbd> 여러 줄 · <kbd>↑</kbd><kbd>↓</kbd> 옮기기 · <kbd>Esc</kbd> 풀기</div>
  <h4>글 고치기</h4><div><kbd>더블클릭</kbd> 또는 <kbd>Enter</kbd> 시작 · 고치는 중 <kbd>Enter</kbd> 저장 · <kbd>Shift</kbd>+<kbd>Enter</kbd> 줄바꿈 · <kbd>Esc</kbd> 취소</div>
  <h4>글자 드래그</h4><div>한 줄 안의 글자를 드래그하면 메뉴: <b>떼어서 다른 대사로</b> · <b>상황 묘사로 떼기</b> · <b>고유명사로 바꾸기/등록</b></div>
  <h4>화자</h4><div><kbd>1</kbd>~<kbd>9</kbd> 왼쪽 목록 순서 · <kbd>0</kbd> 전원 (여러 줄도 한 번에) · 로그 페이지만</div>
  <h4>책에 넣기</h4><div><kbd>C</kbd> 잡담 · <kbd>X</kbd> 빼기 (다시 누르면 본문으로) · <kbd>B</kbd> 여기서 본세션 시작 · <kbd>E</kbd> 여기까지 본세션</div>
  <h4>넣기</h4><div><kbd>N</kbd> 아래에 상황 묘사 · <kbd>D</kbd> 주사위 · <kbd>H</kbd> 핸드아웃 · <kbd>S</kbd> 위에 단락 (단락을 고르고 누르면 대→중→하)</div>
  <h4>정리</h4><div><kbd>M</kbd> 위 줄과 합치기 · <kbd>Delete</kbd> 지우기 · <kbd>Ctrl</kbd>+<kbd>Z</kbd> 되돌리기</div>
  <h4>재생</h4><div><kbd>Space</kbd> 재생/정지 · <kbd>P</kbd> 여기서 재생 · <kbd>[</kbd> <kbd>]</kbd> 5초 뒤로/앞으로</div>
</div><div class="tip" style="margin-top:8px">줄 옆 <b>⋯</b>를 누르면 그 줄에서 할 수 있는 일이 단축키와 함께 나와요. 한글 입력 상태에서도 같은 자리 키로 돼요. <kbd>?</kbd>로 이 표를 열어요.</div>`;
function helpBox(){
  const m=document.createElement("div");m.className="modal";
  m.innerHTML=`<div class="box kbhelp"><h2>단축키 · 조작</h2>${KB_HELP}<div class="btns"><button class="pri" data-x>닫기</button></div></div>`;
  document.body.appendChild(m);m.querySelector("[data-x]").onclick=()=>m.remove();m.onclick=ev=>{if(ev.target===m)m.remove();};
}

// ---------- text editing ----------
function editRow(id){
  if(!S.canWrite)return;
  if(S.follow&&S.audioUrl&&!$("#aud").paused)setFollow(false);
  const r=document.querySelector(`.row[data-id="${id}"]`);const e=S.byId.get(id);if(!r||!e)return;
  select(id,false);
  const tx=r.querySelector(".tx");
  if(e.b.s===DICE){editDice(r,e);return;}
  const isSec=e.b.s===SEC,isNote=e.b.s===NOTE||isSec,isHand=e.b.s===HAND;
  r.classList.add("editing");
  const hlab=isHand&&r.querySelector(".hlab");
  if(hlab)hlab.innerHTML=`<input type="text" class="htin" placeholder="핸드아웃 제목 (예: 열차 탑승권)" value="${esc(e.b.ti||"")}">`;
  const hti=hlab&&hlab.querySelector("input");
  tx.innerHTML=`<textarea placeholder="${isSec?rulePH().sec[secLv(e.b)-1]:e.b.img?"이미지 설명 (비워도 돼요)":isNote?"예: 아래층에서 소음이 들린다":isHand?"핸드아웃 내용":""}">${esc(e.b.x)}</textarea><div class="edhint">${isNote||isHand?"Enter 저장 · Shift+Enter 줄바꿈 · Esc 취소":"Enter 저장 · Shift+Enter 줄바꿈 · Esc 취소 · 글자를 드래그하면 그 부분만 다른 사람 대사로 떼어내요 · **글자**로 감싸면 굵게"}</div>`;
  const ta=tx.querySelector("textarea");ta.style.height=Math.max(isNote?44:60,ta.scrollHeight+4)+"px";ta.focus();
  let done=false;
  const finish=save=>{if(done)return;done=true;
    if(save&&isHand){const x=ta.value.replace(/\n{3,}/g,"\n\n").trim(),ti=hti.value.trim();
      if(!x&&!ti){delBlock(id);loadSecs(true);return;}
      if(x!==e.b.x||ti!==(e.b.ti||""))doOps([{ci:e.ci,op:{t:"set",id,f:{x,ti}}}],"핸드아웃 수정");
      loadSecs(true);renderSide();}
    else if(save){setText(id,isSec?ta.value.replace(/\n/g," "):ta.value);if(isSec)loadSecs(true);}
    else if((isNote||isHand)&&!e.b.x&&!e.b.ti&&!e.b.img){const x=S.byId.get(id);if(x){S.undo.pop();doOps([{ci:x.ci,op:{t:"del",id}}],null);renderAllRows(true);}return;}
    if(S.byId.has(id)){updateRow(id);select(id,false);}};
  // 어디서든 Enter 저장 · Shift+Enter 줄바꿈 · Esc 취소
  ta.onkeydown=ev=>{if(ev.key==="Escape"){ev.preventDefault();finish(false);}if(ev.key==="Enter"&&!ev.shiftKey&&!ev.isComposing){ev.preventDefault();finish(true);}ev.stopPropagation();};
  const inEd=()=>document.activeElement===ta||(hti&&document.activeElement===hti)||(hlab&&hlab.contains(document.activeElement));
  // 수정 중에 글자를 드래그하면: 그 부분만 따로 떼어 다른 사람 대사로 만들기
  if(!isNote&&!isHand){
    const pick=ev=>{const a=ta.selectionStart,z=ta.selectionEnd;if(z-a<1||!ta.value.slice(a,z).trim()){closePop();return;}
      const rc=ev&&ev.clientX?{left:ev.clientX,right:ev.clientX,top:ev.clientY,bottom:ev.clientY+6}:ta.getBoundingClientRect();
      splitMenu(rc,a,z);};
    ta.addEventListener("mouseup",ev=>setTimeout(()=>pick(ev),0));
    ta.addEventListener("keyup",ev=>{if(ev.shiftKey&&/Arrow|Home|End/.test(ev.key))pick(null);});
  }
  function splitMenu(rc,a,z){
    const shown=shownSp(),list=[...shown,...spList().filter(x=>!shown.includes(x))];
    popAt({getBoundingClientRect:()=>rc},`<div class="tip" style="padding:2px 8px 4px">고른 부분을 따로 떼어 대사로 만들기 · 누구 대사?</div>
      ${list.map(p=>`<button data-k="${p.k}" style="--c:${fixC(p.c)}"><span class="dot"></span>${esc(p.name)}${p.ch?` <small style="color:var(--faint)">${esc(p.ch)}</small>`:""}${p.k===e.b.s?" (지금 화자)":""}</button>`).join("")}
      <hr><button data-k="${NOTE}">▤ 상황 묘사로</button>`,pp=>{
      pp.addEventListener("mousedown",ev=>{if(!ev.target.closest("input"))ev.preventDefault();});
      pp.querySelectorAll("[data-k]").forEach(b=>b.onclick=()=>{closePop();doSplit(a,z,b.dataset.k);});
    });
  }
  function doSplit(a,z,k){
    const v=ta.value,parts=[[v.slice(0,a),e.b.s],[v.slice(a,z),k],[v.slice(z),e.b.s]].map(([x,sp])=>[x.replace(/\n{2,}/g,"\n").trim(),sp]).filter(([x])=>x);
    if(!parts.length)return;
    done=true;r.classList.remove("editing");
    const cur=S.byId.get(id);if(!cur)return;
    const ops=[{ci:cur.ci,op:{t:"set",id,f:{x:parts[0][0],s:parts[0][1]}}}];let prev=id;
    parts.slice(1).forEach(([x,sp])=>{const nb={id:rid(),s:sp,t:cur.b.t,x};ops.push({ci:cur.ci,op:{t:"ins",after:prev,b:nb}});prev=nb.id;});
    const selIdx=v.slice(0,a).trim()?1:0;
    doOps(ops,"대사 나누기");
    renderAllRows(true);renderSideCounts();
    const ids=[id,...ops.slice(1).map(o=>o.op.b.id)];select(ids[Math.max(0,selIdx)]||id,false);
    toast(k===NOTE?"상황 묘사로 떼어냈어요":`'${spBy(k).name}' 대사로 떼어냈어요 · Ctrl+Z로 되돌리기`);
  }
  const onBlur=()=>{if(S.rerendering)return;setTimeout(()=>{if(!inEd()&&ta.isConnected)finish(true);else if(!ta.isConnected&&!S.byId.has(id))finish(false);},0);};
  ta.onblur=onBlur;
  if(hti){hti.onblur=onBlur;hti.onkeydown=ev=>{ev.stopPropagation();if(ev.key==="Escape"){ev.preventDefault();finish(false);}if(ev.key==="Enter"){ev.preventDefault();if(ev.ctrlKey||ev.metaKey)finish(true);else ta.focus();}};
    if(!e.b.ti&&!e.b.x)hti.focus();}
}

function editDice(r,e){
  const id=e.b.id,b=e.b,tx=r.querySelector(".tx");
  r.classList.add("editing");
  let o=b.o||"",sec=!!b.sec;
  const opts=spList().map(p=>`<option value="${p.k}"${p.k===b.w?" selected":""}>${p.ch?esc(p.ch)+" ("+esc(p.name)+")":esc(p.name)}</option>`).join("");
  tx.innerHTML=`<div class="dform">
    <select data-f="w"><option value="">인물 고르기</option>${opts}</select>
    <input data-f="x" type="text" placeholder="${rulePH().judge}" value="${esc(b.x||"")}">
    <input data-f="r" type="text" placeholder="${rulePH().res}" value="${esc(b.r||"")}">
    <span class="dos"><button type="button" class="dres secret${sec?" on":""}" data-sec title="결과를 몰라도 돼요">Secret Dice</button>${Object.keys(OUT).map(k=>`<button type="button" class="dres ${k}${o===k?" on":""}" data-o="${k}">${outLabel(k)}</button>`).join("")}</span>
    <button type="button" class="pri" data-f="ok">저장</button><button type="button" data-f="no">취소</button>
  </div><div class="edhint">Enter 저장 · Esc 취소 · 성공 여부는 다시 누르면 해제돼요</div>`;
  const f=k=>tx.querySelector(`[data-f="${k}"]`);
  tx.querySelector("[data-sec]").onclick=ev=>{sec=!sec;ev.currentTarget.classList.toggle("on",sec);};
  tx.querySelectorAll("[data-o]").forEach(x=>x.onclick=()=>{o=o===x.dataset.o?"":x.dataset.o;tx.querySelectorAll("[data-o]").forEach(y=>y.classList.toggle("on",y.dataset.o===o));});
  let done=false;
  const finish=save=>{if(done)return;done=true;
    const v={w:f("w").value,x:f("x").value.trim(),r:f("r").value.trim(),o,sec};
    const empty=!v.x&&!v.r&&!v.o&&!v.sec,wasEmpty=!b.x&&!b.r&&!b.o&&!b.sec;
    if((save&&empty)||(!save&&wasEmpty)){const x=S.byId.get(id);if(x){if(wasEmpty&&S.undo.length&&S.undo[S.undo.length-1].label==="주사위 추가")S.undo.pop();doOps([{ci:x.ci,op:{t:"del",id}}],wasEmpty?null:"삭제");renderAllRows(true);}return;}
    if(save&&(v.w!==(b.w||"")||v.x!==(b.x||"")||v.r!==(b.r||"")||v.o!==(b.o||"")||v.sec!==!!b.sec))doOps([{ci:e.ci,op:{t:"set",id,f:v}}],"주사위 수정");
    if(S.byId.has(id)){updateRow(id);select(id,false);}};
  f("ok").onclick=()=>finish(true);f("no").onclick=()=>finish(false);
  tx.onkeydown=ev=>{if(ev.key==="Escape"){ev.preventDefault();finish(false);}else if(ev.key==="Enter"&&!ev.target.matches("button")){ev.preventDefault();finish(true);}ev.stopPropagation();};
  tx.onclick=ev=>ev.stopPropagation();
  (b.w?f("r"):f("w")).focus();
}

// ---------- 단락: 회차(1부·2부 전체) 안에서 이야기를 나누고 바로 이동 ----------
// S.secOther: 같은 회차의 다른 녹음에 있는 단락 {sid,part,id,x}
async function loadSecs(force){
  if(!S.db||!S.meta)return;
  const me=info(S.meta);
  const sib=S.sessions.map(x=>({...x,...info(x)})).filter(x=>x.scen===me.scen&&x.id!==S.sid),key=S.sid+"|"+sib.map(x=>x.id).join();
  if(!force&&S.secKey===key)return;S.secKey=key;
  const out=[],hands=[];
  for(const x of sib){try{const snap=await S.db.collection(`sessions/${x.id}/chunks`).get();
    snap.docs.map(d=>d.data()).sort((a,b)=>a.i-b.i).forEach(c=>(c.b||[]).forEach(b=>{if(b.s===SEC&&secLv(b)<4)out.push({sid:x.id,day:x.day,part:x.part,id:b.id,x:b.x,lv:secLv(b)});else if(b.s===HAND)hands.push({sid:x.id,day:x.day,part:x.part,id:b.id,ti:b.ti||"",x:b.x,hk:b.hk||"",hof:b.hof||""});}));}catch(e){}}
  if(S.secKey===key){S.secOther=out;S.handOther=hands;renderSide();}
}
function allSecs(){
  const me=S.meta?info(S.meta):{day:"",part:1};
  const here=S.flat.filter(e=>e.b.s===SEC&&secLv(e.b)<4).map(e=>({sid:S.sid,day:me.day,part:me.part,id:e.b.id,x:e.b.x,lv:secLv(e.b)}));
  // 안정 정렬: 같은 녹음 안에서는 로그 순서 그대로
  return [...(S.secOther||[]),...here].map((x,i)=>({...x,i})).sort((a,b)=>String(a.day).localeCompare(String(b.day))||a.part-b.part||a.i-b.i);
}
// 이어지는 핸드아웃: 제목을 '[검은 방] 2' · '[검은 방] 뒷면' · '[검은 방] 비밀'처럼 쓰면 '검은 방' 옆에 (2) (뒷면) (비밀) 버튼으로 붙어요
// 예전처럼 '검은 방 - 뒷면' · '검은 방(뒷면)'으로 쓴 것도 (뒷면)으로 붙여요
const hBackRe=/\s*[-–—·:]?\s*[(（]?\s*뒷면\s*[)）]?\s*$/;
const hNorm=t=>String(t||"").replace(/\s+/g,"").toLowerCase();
function hSub(h){const t=String(h.ti||"").trim();let m=t.match(/^\[([^\]]+)\]\s*(.+)$/);if(m)return {base:hNorm(m[1]),raw:m[1].trim(),tag:m[2].trim()};
  if(hBackRe.test(t)&&t.replace(hBackRe,"").trim())return {base:hNorm(t.replace(hBackRe,"")),raw:t.replace(hBackRe,"").trim(),tag:"뒷면"};return null;}
function handPairs(hs){
  // 로그에 나온 순서대로: 같은 이름 묶음은 그중 가장 먼저 나온 자리에 · 앞면 없이 뒷면·비밀만 있으면 이름(대괄호 안)만 칸에
  const fronts=new Map();hs.forEach(h=>{if(!hSub(h)){const k=hNorm(h.ti);if(k&&!fronts.has(k))fronts.set(k,h);}});
  const out=[],G=new Map();
  hs.forEach(h=>{const sb=hSub(h),k=sb?sb.base:(hNorm(h.ti)||"#"+h.id);
    if(!sb&&fronts.get(k)!==h&&k[0]!=="#"){/* 같은 제목 앞면이 또 있으면 따로 칸 */const o={f:h,bk:[]};out.push(o);return;}
    let o=G.get(k);if(!o){o={f:sb?(fronts.get(k)||{...h,ti:sb.raw}):h,bk:[]};G.set(k,o);out.push(o);}
    if(sb)o.bk.push({...h,tag:sb.tag});});
  return out;}
function allHands(){
  const me=S.meta?info(S.meta):{day:"",part:1};
  const here=S.flat.filter(e=>e.b.s===HAND).map(e=>({sid:S.sid,day:me.day,part:me.part,id:e.b.id,ti:e.b.ti||"",x:e.b.x,hk:e.b.hk||"",hof:e.b.hof||""}));
  return [...(S.handOther||[]),...here].map((x,i)=>({...x,i})).sort((a,b)=>String(a.day).localeCompare(String(b.day))||a.part-b.part||a.i-b.i);
}
function gotoSec(sec){
  if(sec.sid===S.sid){const r=document.querySelector(`.row[data-id="${sec.id}"]`);if(r){setFollow(false);r.scrollIntoView({block:"start",behavior:"smooth"});select(sec.id,false);}return;}
  S.gotoSec=sec.id;location.hash="s-"+sec.sid;
}
function tryGotoSec(){
  if(!S.gotoSec)return;const r=document.querySelector(`.row[data-id="${S.gotoSec}"]`);if(!r)return;
  const id=S.gotoSec;S.gotoSec=null;setFollow(false);
  [50,400,1000].forEach(ms=>setTimeout(()=>{const r2=document.querySelector(`.row[data-id="${id}"]`);if(r2){r2.scrollIntoView({block:"start"});if(ms===50)select(id,false);}},ms));
}
const secLv=b=>b.lv===2||b.lv===3||b.lv===4?b.lv:1;
// 4단계 = 소제목: 굵은 글씨 한 줄 · 사이드바 단락 목록·차례에는 안 나와요
function nextSecName(lv){
  const list=allSecs().filter(x=>x.lv===lv);const last=list[list.length-1];
  const m=last&&last.x.match(/^(\D*)(\d+)(.*)$/);
  return m?m[1]+(+m[2]+1)+m[3]:lv===2?"1사이클":"";
}
function addSec(lv=1){
  if(!S.canWrite)return;
  const e=S.byId.get(S.sel);if(!e){toast("먼저 단락이 시작될 대사를 클릭해서 골라 주세요",3000);return;}
  const idx=S.flat.indexOf(e),prev=S.flat[idx-1];
  const nb={id:rid(),s:SEC,t:e.b.t,x:nextSecName(lv),lv};
  doOps([{ci:e.ci,op:{t:"ins",after:prev&&prev.ci===e.ci?prev.b.id:null,b:nb}}],"단락 나누기");
  if(lv===3){const list=allSecs();const i=list.findIndex(x=>x.id===nb.id);for(let j=i-1;j>=0;j--)if(list[j].lv<3){(S.secOpen=S.secOpen||new Set()).add(list[j].id);break;}}
  renderAllRows(true);renderSide();select(nb.id,false);editRow(nb.id);
  const ta=document.querySelector(`.row[data-id="${nb.id}"] textarea`);if(ta)ta.select();
}

// ---------- 고유명사: 드래그한 글자를 등록된 이름으로 바꾸기 ----------
// 고유명사 묶음: {n:풀네임, a:[유의어...]} · PC 캐릭터 이름은 자동으로 들어가요
const normNoun=x=>typeof x==="string"?{n:x,a:[]}:{n:x.n,a:x.a||[],...(x.d?{d:x.d}:{})};
function nounGroups(){return nounGroupsOf(curScen());}
// 고유명사 묶음 {n, a:[유의어], d:설명(리플레이북 메모)}
function nounGroupsOf(sc){
  if(!sc)return [];
  const st=(sc.nouns||[]).map(normNoun);
  const pcs=[...new Set((sc.sp||[]).filter(p=>p.ch&&p.k!==ALL).map(p=>p.ch.trim()).filter(Boolean))];
  return [...pcs.map(n=>({...(st.find(g=>g.n===n)||{n,a:[]}),pc:true})),...st.filter(g=>!pcs.includes(g.n))];
}
const nouns=()=>nounGroups().flatMap(g=>[g.n,...g.a]);
// oldN의 묶음을 g로 바꾸기 (g=null이면 지우기, oldN=null이면 새로 추가)
function saveNoun(oldN,g,sc0){
  const sc=sc0||curScen();if(!sc)return;
  if(g){g={n:g.n.trim(),a:[...new Set(g.a.map(x=>x.trim()).filter(x=>x&&x!==g.n.trim()))],...((g.d||"").trim()?{d:g.d.trim()}:{})};if(!g.n)return;}
  mutateScen(sc.id,d=>{
    const arr=(d.nouns||[]).map(normNoun);const i=oldN==null?-1:arr.findIndex(x=>x.n===oldN);
    if(!g){if(i>=0)arr.splice(i,1);}
    else{const j=arr.findIndex(x=>x.n===g.n);
      if(i>=0){arr[i]=g;if(j>=0&&j!==i)arr.splice(j,1);}
      else if(j>=0)arr[j]={n:g.n,a:[...new Set([...arr[j].a,...g.a])],...(g.d||arr[j].d?{d:g.d||arr[j].d}:{})};
      else arr.push(g);}
    d.nouns=arr.filter(x=>x.a.length||x.d||!(d.sp||[]).some(p=>p.ch&&p.ch.trim()===x.n));
  });
  renderSide();renderAllRows(true);
}
function addAlias(full,word){const g=nounGroups().find(x=>x.n===full);if(!g)return;saveNoun(g.n,{n:g.n,a:[...g.a,word],d:g.d||""});}
function nounEdit(anchor,full){
  const g=full==null?{n:"",a:[]}:nounGroups().find(x=>x.n===full);if(!g)return;
  popAt(anchor,`<div class="nedit">
    <label>풀네임${g.pc?' <span class="pct">PC · 캐릭터 이름에서 자동</span>':""}</label>
    <input type="text" id="nfull" value="${esc(g.n)}" ${g.pc?"disabled":""} placeholder="예: 등장인물 풀네임">
    <label>유의어 · 쉼표로 구분</label>
    <input type="text" id="nalt" value="${esc(g.a.join(", "))}" placeholder="예: 줄여 부르는 이름, 별명">
    <label>설명 · 리플레이북에서 처음 나오는 곳에 메모로 붙어요</label>
    <textarea id="ndesc" rows="3" placeholder="예: 이 시나리오의 무대. 일 년 내내 안개가 걷히지 않는 산골 마을.">${esc(g.d||"")}</textarea>
    <div class="btns">${full!=null&&!g.pc?'<button data-a="del" style="color:var(--bad)">지우기</button>':""}<button class="pri" data-a="ok">저장</button></div></div>`,p=>{
    const f=$("#nfull",p),a=$("#nalt",p),dz=$("#ndesc",p);
    const ok=()=>{const n=g.pc?g.n:f.value.trim();if(!n){toast("풀네임을 넣어 주세요");return;}
      if(full==null&&nounGroups().some(x=>x.n===n)){toast("이미 있는 고유명사예요");return;}
      saveNoun(full,{n,a:a.value.split(/[,，]/),d:dz.value});closePop();};
    [f,a].forEach(i=>i.onkeydown=ev=>{ev.stopPropagation();if(ev.key==="Enter")ok();if(ev.key==="Escape")closePop();});
    dz.onkeydown=ev=>{ev.stopPropagation();if(ev.key==="Escape")closePop();if(ev.key==="Enter"&&(ev.ctrlKey||ev.metaKey))ok();};
    p.querySelector("[data-a=ok]").onclick=ok;
    const d=p.querySelector("[data-a=del]");if(d)d.onclick=()=>{closePop();confirmBox(`'${g.n}' 묶음을 지울까요?`,"지우기",()=>saveNoun(g.n,null));};
    setTimeout(()=>(g.pc?a:f).focus(),0);
  });
}
function selInfo(){
  const sel=getSelection();if(!sel||sel.isCollapsed||!sel.rangeCount)return null;
  const r=sel.getRangeAt(0);
  const ln=n=>(n.nodeType===1?n:n.parentElement)?.closest(".ln");
  const a=ln(r.startContainer),z=ln(r.endContainer);
  if(!a||a!==z)return null;
  const row=a.closest(".row");if(!row||row.classList.contains("editing"))return null;
  const e=S.byId.get(row.dataset.id);if(!e||e.b.s===DICE)return null;
  const li=[...row.querySelectorAll(".ln")].indexOf(a);
  const pre=document.createRange();pre.selectNodeContents(a);pre.setEnd(r.startContainer,r.startOffset);
  let st=pre.toString().length,en=st+r.toString().length;
  const line=(e.b.x.split("\n")[li])||"";
  while(st<en&&/\s/.test(line[st]))st++;while(en>st&&/\s/.test(line[en-1]))en--;
  if(en<=st)return null;
  return {id:e.b.id,li,st,en,word:line.slice(st,en),rect:r.getBoundingClientRect()};
}
function replaceAt(si,to){
  const e=S.byId.get(si.id);if(!e)return;
  const lines=e.b.x.split("\n");const l=lines[si.li];
  if(l==null||l.slice(si.st,si.en)!==si.word){toast("그 사이에 글이 바뀌었어요. 다시 골라 주세요");return;}
  lines[si.li]=l.slice(0,si.st)+to+l.slice(si.en);
  doOps([{ci:e.ci,op:{t:"set",id:si.id,f:{x:lines.join("\n")}}}],"고유명사 바꾸기");
  updateRow(si.id);toast(`'${si.word}' → '${to}'`);
}
// 글자 드래그 메뉴: 떼어내기(대사·상황 묘사) + 고유명사로 바꾸기·등록 — 고치는 중이든 아니든 같은 메뉴
// 글자 드래그 메뉴: 먼저 한 줄짜리 도구 막대(댓글 · 떼기 · 고유명사)만, 고르면 그 안의 선택지를 펼쳐요
function nounMenu(si){
  const e0=S.byId.get(si.id),canSplit=e0&&e0.b.s!==SEC&&e0.b.s!==HAND,cmOk=typeof cmQuoteOk==="function"&&cmQuoteOk();
  const at={getBoundingClientRect:()=>si.rect},done=()=>{closePop();getSelection().removeAllRanges();};
  const abs=()=>{const e=S.byId.get(si.id);const ls=e.b.x.split("\n");let a=0;for(let i=0;i<si.li;i++)a+=ls[i].length+1;return [a+si.st,a+si.en];};
  popAt(at,`<div class="tbar">${cmOk?`<button data-tcm title="이 구절에 댓글 · 리플북 책날개에 실려요">💬 댓글</button>`:""}${canSplit?`<button data-tsp>✂ 떼기</button>`:""}<button data-tno>🏷 고유명사</button></div>`,p=>{
    const tc=p.querySelector("[data-tcm]");if(tc)tc.onclick=()=>{done();S.cmQuote={bid:si.id,q:si.word.replace(/\s+/g," ").slice(0,80)};cmOpenAt(si.id);};
    const tp=p.querySelector("[data-tsp]");if(tp)tp.onclick=()=>splitMenu();
    p.querySelector("[data-tno]").onclick=()=>nounPick();});
  // ✂ 떼기: 상황 묘사로 · 또는 다른 사람 대사로
  function splitMenu(){const e=S.byId.get(si.id),shown=shownSp(),list=[...shown,...spList().filter(x=>!shown.includes(x))];
    popAt(at,`<div class="tip" style="padding:2px 8px 4px">떼어낸 부분을…</div><button data-tnote>▤ 상황 묘사로</button><hr><div class="tip" style="padding:2px 8px 4px">누구 대사로?</div>${list.map((sp,i)=>`<button data-k="${sp.k}" style="--c:${fixC(sp.c)}"><span class="dot"></span>${i<9&&shown.includes(sp)?`<kbd>${i+1}</kbd> `:""}${esc(sp.name)}${sp.ch?` <small style="color:var(--faint)">${esc(sp.ch)}</small>`:""}${sp.k===e.b.s?" (지금 화자)":""}</button>`).join("")}`,pp=>{
      pp.querySelector("[data-tnote]").onclick=()=>{const [a,z]=abs();done();splitAbs(si.id,a,z,NOTE);};
      pp.querySelectorAll("[data-k]").forEach(b=>b.onclick=()=>{const [a,z]=abs();done();splitAbs(si.id,a,z,b.dataset.k);});});}
  // 🏷 고유명사: 바꾸기 · 새 풀네임 · 등록
  function nounPick(){const gs=nounGroups(),known=nouns().includes(si.word);
    popAt(at,`<div class="tip" style="padding:2px 8px 4px"><b>'${esc(si.word.length>24?si.word.slice(0,24)+"…":si.word)}'</b> 고유명사로 바꾸기</div>
    ${gs.length?gs.map(g=>`<div class="ngrp">${[g.n,...g.a].map((w,i)=>`<button data-n="${esc(w)}" class="${i?"alt":"full"}">${esc(w)}</button>`).join("")}${g.pc?'<span class="pct">PC</span>':""}</div>`).join(""):'<div class="tip" style="padding:2px 8px">아직 등록된 고유명사가 없어요</div>'}
    <hr><input type="text" id="nnew" placeholder="새 풀네임 입력 후 Enter (목록에도 추가)">
    ${known?"":`<div class="nreg"><span>'${esc(si.word)}' 등록:</span><select id="nto"><option value="">새 고유명사(풀네임)로</option>${gs.map(g=>`<option value="${esc(g.n)}">${esc(g.n)}의 유의어로</option>`).join("")}</select><button data-reg>등록</button></div>`}`,p=>{
      p.querySelectorAll("[data-n]").forEach(b=>b.onclick=()=>{done();replaceAt(si,b.dataset.n);});
      const inp=$("#nnew",p);inp.onkeydown=ev=>{ev.stopPropagation();if(ev.key==="Enter"){const v=inp.value.trim();if(!v)return;closePop();if(!nounGroups().some(x=>x.n===v))saveNoun(null,{n:v,a:[]});replaceAt(si,v);}if(ev.key==="Escape")closePop();};
      const rg=p.querySelector("[data-reg]");if(rg)rg.onclick=()=>{const to=$("#nto",p).value;closePop();if(to)addAlias(to,si.word);else saveNoun(null,{n:si.word,a:[]});toast("등록했어요");};
      const sl=$("#nto",p);if(sl)sl.onkeydown=ev=>ev.stopPropagation();});}
}
// 드래그: 여러 줄에 걸치면 그 줄들을 고르고, 한 줄 안 글자면 글자 메뉴
document.addEventListener("mouseup",ev=>{
  if(!ev.target.closest||!ev.target.closest("#log")||ev.target.closest("textarea,input"))return;
  setTimeout(()=>{const sel=getSelection();if(!sel||sel.isCollapsed||!sel.rangeCount)return;
    const r=sel.getRangeAt(0),rowOf=n=>(n.nodeType===1?n:n.parentElement)?.closest("#log .row");
    const a=rowOf(r.startContainer),z=rowOf(r.endContainer);
    if(a&&z&&a!==z){select(a.dataset.id,false);selRange(z.dataset.id);sel.removeAllRanges();closePop();return;}
    if(!S.canWrite)return;const si=selInfo();if(si)nounMenu(si);},0);
});

// ---------- audio ----------
function bindAudio(a){
  a.addEventListener("timeupdate",onTime);
  a.addEventListener("play",syncPlayer);a.addEventListener("pause",syncPlayer);a.addEventListener("loadedmetadata",syncPlayer);
}
function syncPlayer(){syncJump();
  const a=$("#aud");if(!a||!$("#pp"))return;
  $("#pp").textContent=a.paused?"▶":"❚❚";
  if(S.audioUrl){$("#tm").textContent=fmt(a.currentTime)+" / "+fmt(a.duration||0);if(a.duration)$("#seek").value=Math.round(a.currentTime/a.duration*1000);}
}
function onTime(){
  const a=$("#aud");syncPlayer();
  if(!S.flat.length)return;
  const t=a.currentTime;let lo=0,hi=S.flat.length-1,ans=-1;
  while(lo<=hi){const m=(lo+hi)>>1;if(S.flat[m].b.t<=t){ans=m;lo=m+1;}else hi=m-1;}
  // first block of that timestamp group
  if(ans>=0){const tt=S.flat[ans].b.t;while(ans>0&&S.flat[ans-1].b.t===tt)ans--;}
  const id=ans>=0?S.flat[ans].b.id:null;
  if(id!==S.playingId){
    const p=S.playingId&&document.querySelector(`.row[data-id="${S.playingId}"]`);p&&p.classList.remove("playing");
    S.playingId=id;
    const r=id&&document.querySelector(`.row[data-id="${id}"]`);
    if(r){r.classList.add("playing");if(S.follow&&!a.paused&&!document.activeElement?.matches("textarea"))r.scrollIntoView({block:"center",behavior:"smooth"});}
    syncJump();
  }
}
function setFollow(v){S.follow=v;const f=$("#follow");if(f)f.checked=v;syncJump();}
function syncJump(){const j=$("#jump"),a=$("#aud");if(j)j.classList.toggle("hidden",S.follow||!S.audioUrl||!a||a.paused);}
// 사용자가 직접 스크롤하면 따라가기를 끔
["wheel","touchmove"].forEach(ev=>window.addEventListener(ev,()=>{const a=$("#aud");if(S.follow&&a&&!a.paused&&S.audioUrl)setFollow(false);},{passive:true}));
function playAt(t){
  const a=$("#aud");
  if(!S.audioUrl){toast("먼저 위에서 녹음 파일을 열어 주세요");return;}
  a.currentTime=Math.max(0,t-0.5);a.play().catch(()=>{});
}
function togglePlay(){const a=$("#aud");if(!S.audioUrl)return;a.paused?a.play().catch(()=>{}):a.pause();}

// ---------- bindings ----------
function bindHeader(){
  $("#help").onclick=helpBox;
  const aa=$("#addaudio");if(aa)aa.onclick=audioBox;
  const ua=$("#upaudio");if(ua)ua.onchange=async ev=>{const f=ev.target.files[0];if(!f)return;const s=S.sessions.find(x=>x.id===S.sid)||{id:S.sid,...S.meta};
    try{await uploadAudio(s,f,(pct,st)=>{const c=document.querySelector(".player .filebtn button");if(c)c.textContent=`${st==="zip"?"줄이는 중":"올리는 중"} ${pct}%`;});toast("녹음을 올렸어요");}catch(e){toast("올리지 못했어요: "+(e.code||e.message),4000);renderHeader();}};
  if($("#afile"))$("#afile").onchange=ev=>{const f=ev.target.files[0];if(!f)return;if(S.audioUrl&&!S.audioCloud)URL.revokeObjectURL(S.audioUrl);S.audioCloud=false;S.audioUrl=URL.createObjectURL(f);const a=$("#aud");a.src=S.audioUrl;renderHeader();toast("녹음을 열었어요. 시간을 누르면 거기서 재생돼요");};
  $("#pp").onclick=togglePlay;
  $("#bk").onclick=()=>{const a=$("#aud");a.currentTime=Math.max(0,a.currentTime-5);};
  $("#fw").onclick=()=>{const a=$("#aud");a.currentTime=a.currentTime+5;};
  $("#seek").oninput=ev=>{const a=$("#aud");if(a.duration)a.currentTime=ev.target.value/1000*a.duration;};
  $("#rate").onchange=ev=>{$("#aud").playbackRate=+ev.target.value;};
  $("#follow").onchange=ev=>{setFollow(ev.target.checked);if(S.follow){const r=S.playingId&&document.querySelector(`.row[data-id="${S.playingId}"]`);r&&r.scrollIntoView({block:"center",behavior:"smooth"});}};
  $("#jump").onclick=()=>{setFollow(true);const r=S.playingId&&document.querySelector(`.row[data-id="${S.playingId}"]`);r&&r.scrollIntoView({block:"center",behavior:"smooth"});};
}
function bindSide(){
  const bk=$("#back");if(bk)bk.onclick=()=>{location.hash="";if(S.local){S.local=false;openSession(null);}};
  renderAuth();
  document.querySelectorAll("[data-fold]").forEach(b=>b.onclick=()=>{const k=b.dataset.fold;S[k]=!S[k];b.classList.toggle("open",S[k]);b.nextElementSibling.classList.toggle("open",S[k]);});
  const zt=$("#zerot");if(zt)zt.onclick=()=>{S.showZero=!S.showZero;renderSide();};
  document.querySelectorAll("#splist .spk").forEach(el=>{
    const k=el.dataset.k;
    el.querySelector('[data-act=filter]').onclick=()=>{S.spFilter=S.spFilter===k?null:k;renderSide();renderAllRows();window.scrollTo(0,0);};
    const m=el.querySelector('[data-act=menu]');if(m)m.onclick=()=>spMenu(m,k);
  });
  document.querySelectorAll("[data-nedit]").forEach(b=>b.onclick=()=>{if(S.canWrite)nounEdit(b,b.dataset.nedit);});
  const an=$("#addnoun");if(an)an.onclick=()=>nounEdit(an,null);
  document.querySelectorAll("[data-sectog]").forEach(b=>b.onclick=()=>{const id=b.dataset.sectog;S.secOpen.has(id)?S.secOpen.delete(id):S.secOpen.add(id);renderSide();});
  document.querySelectorAll("[data-sec]").forEach(b=>b.onclick=()=>{const [sid,id]=b.dataset.sec.split("|");gotoSec({sid,id});});
  document.querySelectorAll(".secadd [data-lv]").forEach(b=>b.onclick=()=>addSec(+b.dataset.lv));
  const add=$("#addsp");if(add){const inp=$("#newsp");const go=()=>{if(addSpeaker(inp.value)){toast("추가했어요. 숫자키로 바로 지정할 수 있어요");}};add.onclick=go;inp.onkeydown=ev=>{if(ev.key==="Enter")go();ev.stopPropagation();};}
}
let qTimer;
function bindSession(){
  const q=$("#q");q.oninput=()=>{clearTimeout(qTimer);qTimer=setTimeout(()=>{S.q=q.value.trim();renderAllRows();},200);};
  q.onkeydown=ev=>{ev.stopPropagation();if(ev.key==="Escape"){q.value="";S.q="";renderAllRows();q.blur();}};
  {const qb=$("#qtconv");if(qb)qb.onclick=quoteConvSession;}
  $("#copyAll").onclick=async()=>{
    const txt=S.flat.filter(visible).map(e=>e.b.s===SEC?["\n== "+e.b.x+" ==\n","\n- "+e.b.x+" -\n","\n  · "+e.b.x+"\n","\n["+e.b.x+"]"][secLv(e.b)-1]:e.b.s===HAND?`\n[핸드아웃${e.b.ti?": "+e.b.ti:""}]\n${e.b.x}\n`:e.b.s===DICE?`🎲 ${e.b.w?(spBy(e.b.w).ch||spBy(e.b.w).name):""} ${e.b.x||""} ${e.b.r||""} ${e.b.sec?"Secret Dice":""} ${e.b.o?outLabel(e.b.o):""}`.replace(/\s+/g," ").trim():e.b.s===NOTE?`\n— ${e.b.x.replace(/\n/g," ")} —\n`:`[${fmt(e.b.t)}] ${spBy(e.b.s).name}: ${e.b.x.replace(/\n/g," ")}`).join("\n");
    try{await navigator.clipboard.writeText((S.meta?.title?S.meta.title+"\n\n":"")+txt);toast("복사했어요");}catch(e){toast("복사가 막혔어요. 브라우저 권한을 확인해 주세요");}
  };
  $("#log").onclick=ev=>{
    const row=ev.target.closest(".row");if(!row)return;const id=row.dataset.id;
    const act=ev.target.closest("[data-act]")?.dataset.act;
    if(act==="seek"){select(id,false);playAt(S.byId.get(id).b.t);return;}
    if(act==="cm"){S.cmOpen===id?cmClose():cmOpenAt(id);return;}
    if(act==="who"){select(id,false);whoMenu(ev.target.closest("[data-act]"),id);return;}
    if(act==="cut"){if(S.canWrite)splitBlock(id,+ev.target.dataset.line);return;}
    if(act==="edit"){editRow(id);return;}
    if(act==="up"){mergePrev(id);return;}
    if(act==="more"){rowMenu(id,ev.target.closest("[data-act]"));return;}
    if(act==="bstart"){setStart(id);return;}
    if(act==="del"){delBlock(id);return;}
    if(act==="note"){addNote(id);return;}
    if(act==="dice"){addDice(id);return;}
    if(act==="lv"){const e=S.byId.get(id),l=+ev.target.closest("[data-lv]").dataset.lv;if(e&&S.canWrite&&secLv(e.b)!==l){doOps([{ci:e.ci,op:{t:"set",id,f:{lv:l}}}],"단락 단계 바꾸기");updateRow(id);renderSide();loadSecs(true);}return;}
    if(!ev.target.closest("textarea")){if(ev.shiftKey&&S.sel)selRange(id);else if(!(S.selSet&&S.selSet.size>1&&getSelection&&!getSelection().isCollapsed))select(id,false);}
  };
  $("#log").onmousedown=ev=>{if(ev.shiftKey&&!ev.target.closest("textarea,input"))ev.preventDefault();};
  // 더블클릭: 글 부분을 누르면 고치기
  $("#log").ondblclick=ev=>{const row=ev.target.closest(".row");if(row&&ev.target.closest(".tx")&&!ev.target.closest("textarea,.dform"))editRow(row.dataset.id);};
}
// 로그 페이지 단축키 (한글 입력 상태에서도 같은 자리 키로 돼요)
const KO_KEY={"ㅎ":"g","ㄷ":"e","ㅊ":"c","ㅌ":"x","ㅠ":"b","ㄴ":"s","ㅡ":"m","ㅜ":"n","ㅇ":"d","ㅗ":"h","ㅔ":"p","ㅓ":"j","ㅏ":"k"};
const keyOf=k=>KO_KEY[k]||(k.length===1?k.toLowerCase():k);
document.addEventListener("keydown",ev=>{
  if(!S.sid&&!S.local)return;
  if(ev.target.matches("input,textarea,select")||document.querySelector(".modal"))return;
  if((ev.ctrlKey||ev.metaKey)&&ev.key.toLowerCase()==="z"){if(S.canWrite){ev.preventDefault();undo();}return;}
  if(ev.altKey&&!ev.ctrlKey&&!ev.metaKey&&(ev.key==="ArrowUp"||ev.key==="ArrowDown")){const ids=selIds();if(S.canWrite&&ids.length===1){ev.preventDefault();swapRow(ids[0],ev.key==="ArrowUp"?-1:1);}return;}
  if(ev.ctrlKey||ev.metaKey||ev.altKey)return;
  const k=keyOf(ev.key),W=S.canWrite;
  if(k==="ArrowDown"||k==="j"){ev.preventDefault();moveSel(1,ev.shiftKey);}
  else if(k==="ArrowUp"||k==="k"){ev.preventDefault();moveSel(-1,ev.shiftKey);}
  else if(k===" "){ev.preventDefault();togglePlay();}
  else if(k==="Escape"){closePop();if(S.selSet&&S.selSet.size>1)select(S.sel,false);}
  else if(k==="?"){ev.preventDefault();helpBox();}
  else if(k==="["){const a=$("#aud");a&&(a.currentTime=Math.max(0,a.currentTime-5));}
  else if(k==="]"){const a=$("#aud");a&&(a.currentTime+=5);}
  else if(!S.sel)return;
  else if(/^[1-9]$/.test(k)&&W){const sp=shownSp()[+k-1];if(sp)assignMany(selIds(),sp.k);}
  else if(k==="0"&&W){assignMany(selIds(),ALL);}
  else if(k==="Enter"){ev.preventDefault();editRow(S.sel);}
  else if((k==="Delete"||k==="Backspace")&&W){ev.preventDefault();delMany(selIds());}
  else if(k==="c"&&W){ev.preventDefault();bkToggle(selIds(),1);}
  else if(k==="x"&&W){ev.preventDefault();bkToggle(selIds(),2);}
  else if(k==="b"&&W){ev.preventDefault();setStart(S.sel);}
  else if(k==="e"&&W){ev.preventDefault();setEnd(S.sel);}
  else if(k==="s"&&W){ev.preventDefault();const e=S.byId.get(S.sel);if(e&&e.b.s===SEC)cycleSec(S.sel);else addSec(1);}
  else if(k==="m"&&W){ev.preventDefault();mergePrev(S.sel);}
  else if(k==="n"&&W){ev.preventDefault();addNote(S.sel);}
  else if(k==="g"&&W){const ids=selIds();if(ids.length&&gmNoteDir(ids)){ev.preventDefault();gmNoteToggle(ids);}}
  else if(k==="d"&&W){ev.preventDefault();addDice(S.sel);}
  else if(k==="h"&&W){ev.preventDefault();addHand(S.sel);}
  else if(k==="p"){const e=S.byId.get(S.sel);e&&playAt(e.b.t);}
});

// ---------- scenario / date grouping ----------
function guessInfo(title,dateLine){
  title=String(title||"").trim();
  let day="",scen=title,part=null,m;
  if((m=title.match(/^(\d{2})(\d{2})(\d{2})\s+(.+)$/))){day=`20${m[1]}-${m[2]}-${m[3]}`;scen=m[4];}
  else if((m=String(dateLine||"").match(/(\d{4})\.\s*(\d{1,2})\.\s*(\d{1,2})/))){day=`${m[1]}-${m[2].padStart(2,"0")}-${m[3].padStart(2,"0")}`;}
  if((m=scen.match(/^(.+?)\s*[-_#(]?\s*(\d{1,2})\s*\)?\s*(?:부|편|파트)?$/))){scen=m[1].trim();part=+m[2];}
  return {scen:scen||"이름 없는 시나리오",day,part:part||1};
}
// label: 회차 대신 붙이는 이름(오프닝·개인 진행 등) → 회차로 세지 않고, 같은 날이어도 따로 한 줄 (dk = 묶는 열쇠)
function info(s){const g=guessInfo(s.title,s.date),day=s.day||g.day,label=String(s.label||"").trim();return {scen:resolveScen(s.scen||g.scen),day,part:s.part||g.part,label,dk:label?day+"~"+(s.id||""):day};}
const normName=n=>String(n||"").replace(/[\s·._\-:~!?'"()\[\]]/g,"").toLowerCase();
function findScen(name){
  if(!name)return null;
  const n=normName(name);
  return S.scens.find(x=>x.name===name)||S.scens.find(x=>(x.aliases||[]).includes(name))
    ||S.scens.find(x=>normName(x.name)===n||(x.aliases||[]).some(a=>normName(a)===n))||null;
}
function resolveScen(name){return findScen(name)?.name||name;}
const WD="일월화수목금토";
function fmtDay(d){if(!d)return "날짜 없음";const [y,m,dd]=d.split("-").map(Number);const dt=new Date(y,m-1,dd);return `${y===new Date().getFullYear()?"":y+"년 "}${m}월 ${dd}일 (${WD[dt.getDay()]})`;}
function groups(){
  const by={};
  S.sessions.forEach(s=>{const i=info(s);(by[i.scen]=by[i.scen]||{scen:i.scen,days:{}});(by[i.scen].days[i.dk]=by[i.scen].days[i.dk]||[]).push({...s,...i});});
  S.scens.forEach(sc=>{if(!by[sc.name])by[sc.name]={scen:sc.name,days:{}};});
  return Object.values(by).map(g=>{
    const sc=scenByName(g.scen);
    // 녹음 없이 플레이한 날(녹음 금지 세션)도 회차로 셈해요
    (sc?.plays||[]).forEach(d=>{if(d&&!g.days[d])g.days[d]=[];});
    const days=Object.keys(g.days).map(d=>({day:d.split("~")[0],dk:d,label:(g.days[d][0]||{}).label||"",t0:(g.days[d][0]||{}).t0||0,parts:g.days[d].sort((a,b)=>a.part-b.part),nolog:!g.days[d].length})).sort((a,b)=>a.day.localeCompare(b.day)||(a.t0||0)-(b.t0||0));
    // 로그가 잠겨 있어도 정렬이 같도록, 주인이 시나리오 문서에 적어둔 마지막 플레이 날짜를 써요
    return {scen:g.scen,sc,days,last:days.length?days[days.length-1].day:(sc?.lastDay||(sc?new Date(sc.created||0).toISOString().slice(0,10):""))};
  }).sort((a,b)=>b.last.localeCompare(a.last)||a.scen.localeCompare(b.scen,"ko"));
}
function siblings(){
  if(!S.meta)return [];const me=info(S.meta);
  return S.sessions.filter(s=>{const i=info(s);return i.scen===me.scen&&i.dk===me.dk;}).map(s=>({...s,...info(s)})).sort((a,b)=>a.part-b.part);
}
function dayIndex(){ // 몇 회차인지
  if(!S.meta)return 0;const me=info(S.meta);
  if(me.label)return 0;const days=[...new Set(S.sessions.map(info).filter(i=>i.scen===me.scen&&!i.label).map(i=>i.day))].sort();
  return days.indexOf(me.day)+1;
}
function scenList(){return [...new Set(S.sessions.map(s=>info(s).scen))].sort((a,b)=>a.localeCompare(b,"ko"));}
function nextPart(scen,day){const ps=S.sessions.map(info).filter(i=>i.scen===scen&&i.day===day).map(i=>i.part);return ps.length?Math.max(...ps)+1:1;}
function infoFields(v){
  return `<div class="fields">
    <label>시나리오<input type="text" id="f-scen" list="scenlist" value="${esc(v.scen)}" placeholder="예: 시나리오 이름"></label>
    <datalist id="scenlist">${scenList().map(x=>`<option value="${esc(x)}">`).join("")}</datalist>
    <div class="two"><label>플레이한 날<input type="date" id="f-day" value="${esc(v.day)}"></label>
    <label>몇 번째 녹음<input type="number" id="f-part" min="1" max="20" value="${v.part}"></label></div>
    ${v.withAudio?`<label>녹음 파일 링크 (구글 드라이브 등, 선택)<input type="text" id="f-audio" value="${esc(v.audio||"")}" placeholder="https://drive.google.com/..."></label>`:""}
  </div>`;
}
const safeUrl=u=>{u=String(u||"").trim();return /^https?:\/\/\S+$/i.test(u)?u:"";};
function readFields(){const a=$("#f-audio");return {...(a?{audio:safeUrl(a.value)}:{}),scen:resolveScen($("#f-scen").value.trim()||"이름 없는 시나리오"),day:$("#f-day").value||"",part:Math.max(1,parseInt($("#f-part").value)||1)};}

// 대사 ↔ 상자(스킬·이펙트 정보): 주사위 단락과 같은 모양으로 보여요
function boxToggle(ids,on){const ops=[];ids.forEach(id=>{const e=S.byId.get(id);if(!e)return;const b=e.b;
  if(on&&b.s!==DICE&&b.s!==NOTE&&b.s!==HAND&&b.s!==SEC)ops.push({ci:e.ci,op:{t:"set",id,f:{s:DICE,w:b.s}}});
  else if(!on&&b.s===DICE&&b.w&&!b.r&&!b.o)ops.push({ci:e.ci,op:{t:"set",id,f:{s:b.w,w:undefined}}});});
  if(!ops.length)return;doOps(ops,on?"상자로 묶기":"상자 풀기");ids.forEach(updateRow);renderSide();}

// 스킬·이펙트 선언 카드: "《이름》 Lv1 | 메이저 | 자동 | … | 설명 | 침식치 +" 처럼 《》/【】로 시작하고 | 로 나뉜 글
function skillCard(x){let s=String(x||"").trim();if(!/[《【「]/.test(s)||!/[|│]/.test(s))return "";
  // 사람마다 쓰는 형식이 달라도: 앞의 굴림 명령(1d10·99↓ 등) / 제목(별칭·《》+《》 조합·Lv) / | 또는 │ 로 나뉜 칸 / 칸 안의 " / " 는 칩, "키: 값"은 키를 작게, 긴 문장·"효과:"는 설명으로
  let pre="";const pm=s.match(/^(\S*(?:\d*[dD]\d+|\d+[↓↑]|[↓↑]\d+|\d+\s?(?:이하|이상)|[dD][xX])\S*)\s+(?=[^|│]*[《【「])/);if(pm){pre=pm[1];s=s.slice(pm[0].length);}
  const segs=s.split(/\s*[|│]\s*/);let head=segs.shift().trim();
  const hm=head.match(/^([\s\S]*[》】」])\s*((?:lv\.?\s*)?\d+)?\s*$/i);let title=head,lv="";if(hm){title=hm[1];lv=hm[2]||"";}
  // 제목이 "별칭 《A》+《B》" 이면 별칭만 굵게, 조합한 이펙트는 아래 줄에 보통 글씨로
  let sub="";{const k=title.search(/《/);if(k>0&&title.slice(0,k).trim()){sub=title.slice(k).trim();title=title.slice(0,k).trim();}}
  if(/^\d+$/.test(lv))lv="Lv"+lv;
  const rows=[],descs=[];
  segs.forEach(sg=>{sg=sg.trim();if(!sg)return;const kv=sg.match(/^(효과|설명|내용)\s*[:：]\s*([\s\S]+)$/);if(kv){descs.push(kv[2]);return;}
    const parts=sg.split(/\s+\/\s+/).map(c=>c.trim()).filter(c=>c&&c!=="-");
    if(parts.some(c=>c.length>=26)||(parts.length===1&&sg.length>=12&&/[.。다요]\s*$/.test(sg))){descs.push(parts.join("\n"));return;}
    if(parts.length===1){const L=rows[rows.length-1];if(L&&L.loose)L.push(parts[0]);else{const r=[parts[0]];r.loose=1;rows.push(r);}}/* 한 칸짜리(│타이밍: 셋업│…)는 한 줄에 모아요 */
    else if(parts.length)rows.push(parts);});
  const chip=c=>{const m=c.match(/^([^:：]{1,8})\s*[:：]\s*(.+)$/);return m?`<i><u>${esc(m[1])}</u>${esc(m[2])}</i>`:`<i>${esc(c)}</i>`;};
  return `<span class="skc"><span class="skh">${pre?`<em class="pre">${esc(pre)}</em>`:""}<b>${esc(title)}</b>${lv?`<span class="lv">${esc(lv)}</span>`:""}${sub?`<span class="sks">${esc(sub)}</span>`:""}</span>${rows.map(r=>`<span class="skt">${r.map(chip).join("")}</span>`).join("")}${descs.map(d=>`<span class="skd">${esc(d)}</span>`).join("")}</span>`;}

// 로그 맨 아래: 다음 조각·회차 → 없으면 같은 캠페인/고정탁의 다음 세션
function logNextOf(){if(!S.meta)return null;const me={...S.meta,...info(S.meta)};
  const mine=S.sessions.map(s=>({...s,...info(s)})).filter(i=>i.scen===me.scen).sort((a,b)=>(a.day||"").localeCompare(b.day||"")||(a.part||1)-(b.part||1)||(a.created||0)-(b.created||0));
  const i=mine.findIndex(x=>x.id===S.sid);
  if(i>=0&&i<mine.length-1){const n=mine[i+1],days=[...new Set(mine.filter(x=>!x.label).map(x=>x.day))];
    const ep=n.label?n.label:(days.indexOf(n.day)+1)+"회차";const same=n.day===me.day&&n.dk===me.dk;
    return {href:"#s-"+n.id,k:same?"이어서":"다음 회차",t:same?`${ep} · ${pieceNo(mine.filter(x=>x.dk===n.dk).findIndex(x=>x.id===n.id)+1)}`:`${ep} · ${fmtDay(n.day)}`};}
  const sc=curScen();if(!sc)return null;const grp=sc.camp?S.scens.filter(x=>x.camp===sc.camp):sc.fix?S.scens.filter(x=>x.fix===sc.fix):[];
  const first=x=>(x.pdays||[])[0]||x.lastDay||"";const L=grp.filter(x=>first(x)).sort((a,b)=>first(a).localeCompare(first(b)));const j=L.findIndex(x=>x.id===sc.id);
  if(j>=0&&j<L.length-1){const n=L[j+1];const ss=S.sessions.map(s=>({...s,...info(s)})).filter(x=>x.scen===n.name).sort((a,b)=>(a.day||"").localeCompare(b.day||"")||(a.part||1)-(b.part||1));
    return {href:ss.length?"#s-"+ss[0].id:"#c-"+n.id,k:"다음 세션",t:n.name.replace(/\u2060/g,""),sub:sc.camp?(S.camps.find(c=>c.id===sc.camp)||{}).name||"":sc.fix||""};}
  return null;}
function renderLogNext(){const el=$("#lognext");if(!el)return;const n=logNextOf(),sc=curScen();
  el.innerHTML=`<div class="lognext">${n?`<a class="ln-go" href="${esc(n.href)}"><small>${esc(n.k)}${n.sub?` · ${esc(n.sub)}`:""}</small><b>${esc(n.t)}</b><span class="ar">→</span></a>`:`<div class="ln-end">마지막 로그예요</div>`}${sc?`<a class="ln-back" href="#c-${esc(sc.id)}">세션 페이지로</a>`:""}</div>`;}

// 고유명사: 낱말 → 묶음 (유의어에 마우스를 올리면 본래 이름과 설명을 보여요)
let _nmap={k:"",m:new Map()};
function nounMap(){const sc=curScen();if(_nmap.sc===sc&&_nmap.n===sc?.nouns&&_nmap.p===sc?.sp)return _nmap.m;const gs=nounGroups(),k="";const m=new Map();
  gs.forEach(g=>{if(!g.n)return;m.set(g.n,g);(g.a||[]).forEach(a=>{if(a&&!m.has(a))m.set(a,g);});});_nmap={k,m,sc,n:sc?.nouns,p:sc?.sp};return m;}
(function(){let tip=null;const hide=()=>{if(tip){tip.remove();tip=null;}};
  document.addEventListener("mouseover",ev=>{const el=ev.target.closest&&ev.target.closest(".nb.nbt");if(!el){hide();return;}if(tip&&tip._el===el)return;hide();
    const nn=el.dataset.nn,nd=el.dataset.nd;if(!nn&&!nd)return;tip=document.createElement("div");tip.className="nbtip";tip._el=el;
    tip.innerHTML=(nn?`<b>${esc(nn)}</b>`:"")+(nd?`<p>${esc(nd)}</p>`:"");document.body.appendChild(tip);
    const r=el.getBoundingClientRect(),w=tip.offsetWidth;let x=r.left+r.width/2-w/2;x=Math.max(8,Math.min(innerWidth-w-8,x));let y=r.top-tip.offsetHeight-8;if(y<8)y=r.bottom+8;
    tip.style.left=x+"px";tip.style.top=y+"px";});
  document.addEventListener("scroll",hide,true);})();

// 굴림 결과: 주사위 눈 목록은 작게, 최종값은 크게 (뒤의 성공/실패는 판정 표시가 있으면 생략)
function diceRes(b){const parts=String(b.r).split(/\s*→\s*/);
  if(parts.length<2)return `<span class="dr"><b class="drt">${hl(b.r)}</b></span>`;
  const det=parts[0],tot=parts[1],ext=parts.slice(2).join(" → ");
  return `<span class="dr${det.length>24?" drl":""}">${det!==tot?`<span class="drd">${esc(det)}</span>`:""}<b class="drt">${esc(tot)}</b>${ext&&!(b.o&&OUT[b.o])?`<span class="drx">${esc(ext)}</span>`:""}</span>`;}

// 로그에 이미지: ⋯ → 아래에 이미지 · 줄을 고른 채로 붙여넣기(Ctrl+V) · 줄 위로 파일 끌어다 놓기
// 상황 묘사 줄에 img를 달아요 (x는 설명) · 파일은 후기 사진과 같은 저장소(img/시나리오/내 칸)에, 큰 사진은 1600px JPG로 줄여요
function logImgPick(afterId){if(!S.canWrite)return;const i=document.createElement("input");i.type="file";i.accept="image/*";i.multiple=true;
  i.onchange=()=>logImgAdd(afterId,[...i.files]);i.click();}
async function logImgShrink(f){const gif=/gif/i.test(f.type||"");const img=await galImg(f);const w0=img.naturalWidth,h0=img.naturalHeight;
  if(gif||(Math.max(w0,h0)<=1600&&f.size<=900*1024&&/png|jpe?g|webp/i.test(f.type||""))){URL.revokeObjectURL(img.src);return {blob:f,w:w0,h:h0,type:f.type||"image/jpeg"};}
  const r=Math.min(1,1600/Math.max(w0,h0)),w=Math.round(w0*r),h=Math.round(h0*r);const c=document.createElement("canvas");c.width=w;c.height=h;const g=c.getContext("2d");g.fillStyle="#fff";g.fillRect(0,0,w,h);g.drawImage(img,0,0,w,h);URL.revokeObjectURL(img.src);
  const blob=await new Promise(ok=>c.toBlob(ok,"image/jpeg",.86));return {blob,w,h,type:"image/jpeg"};}
async function logImgAdd(afterId,files){if(!S.canWrite||!S.storage)return;files=(files||[]).filter(f=>/^image\//.test(f.type||"")&&!/svg/i.test(f.type));if(!files.length){toast("이미지 파일만 넣을 수 있어요");return;}
  const sc=curScen(),uid=myUid();if(!sc||!uid){toast("이미지를 올리려면 다시 로그인해 주세요");return;}
  let prev=afterId;await grantFor(sc.id);
  for(const f of files){toast("이미지 올리는 중…");
    try{const {blob,w,h,type}=await logImgShrink(f);if(blob.size>=4*1024*1024){toast("4MB가 넘는 이미지(움짤)는 넣을 수 없어요");continue;}
      const id=rid(),ext=type==="image/gif"?"gif":type==="image/png"?"png":type==="image/webp"?"webp":"jpg",ref=S.storage.ref(`img/${sc.id}/${uid}/log_${S.sid}_${id}.${ext}`);
      await ref.put(blob,{contentType:type,cacheControl:"public,max-age=31536000"});const u=await ref.getDownloadURL();
      const e=S.byId.get(prev);if(!e)break;const nb={id,s:NOTE,t:e.b.t,x:"",img:{u,p:ref.fullPath,w,h},...(e.b.tab&&!CHAT_TAB.test(e.b.tab)?{tab:e.b.tab}:{})};
      doOps([{ci:e.ci,op:{t:"ins",after:e.b.id,b:nb}}],"이미지 넣기");prev=id;renderAllRows(true);select(id,false);toast("이미지를 넣었어요 · ⋯에서 설명을 달 수 있어요");}
    catch(err){toast("이미지를 올리지 못했어요: "+(err.code||err.message||err));}}}
document.addEventListener("paste",ev=>{if(!S.canWrite||!document.querySelector("#log"))return;const t=ev.target;if(t&&(t.tagName==="TEXTAREA"||t.tagName==="INPUT"||t.isContentEditable))return;
  const fs=[...(ev.clipboardData&&ev.clipboardData.files||[])].filter(f=>/^image\//.test(f.type));if(!fs.length)return;
  const ids=selIds();if(!ids.length){toast("이미지를 넣을 줄을 먼저 하나 골라 주세요");return;}ev.preventDefault();logImgAdd(ids[ids.length-1],fs);});
document.addEventListener("dragover",ev=>{if(!S.canWrite)return;const r=ev.target.closest&&ev.target.closest("#log>.row");if(!r||![...(ev.dataTransfer.types||[])].includes("Files"))return;ev.preventDefault();
  document.querySelectorAll("#log>.row.imgdrop").forEach(x=>x!==r&&x.classList.remove("imgdrop"));r.classList.add("imgdrop");});
document.addEventListener("dragleave",ev=>{const r=ev.target.closest&&ev.target.closest("#log>.row");if(r&&!r.contains(ev.relatedTarget))r.classList.remove("imgdrop");});
document.addEventListener("drop",ev=>{const r=ev.target.closest&&ev.target.closest("#log>.row");document.querySelectorAll("#log>.row.imgdrop").forEach(x=>x.classList.remove("imgdrop"));
  if(!S.canWrite||!r||!ev.dataTransfer.files.length)return;ev.preventDefault();logImgAdd(r.dataset.id,[...ev.dataTransfer.files]);});

// 1분 안에 친 말은 순서를 바꿀 수 있어요 (코코포리아 로그가 거의 동시에 친 말 순서를 뒤바꿔 찍을 때) · 시간은 그대로, 자리만
function swapNb(id,d){const e=S.byId.get(id);if(!e)return null;const i=S.flat.indexOf(e);let n=null;for(let j=i+d;j>=0&&j<S.flat.length;j+=d){if(visible(S.flat[j])){n=S.flat[j];break;}}if(!n||n.b.t==null||e.b.t==null||Math.abs(n.b.t-e.b.t)>60)return null;return n;}
function swapRow(id,d){if(!S.canWrite)return;const e=S.byId.get(id),n=swapNb(id,d);if(!e||!n){toast("1분 안에 친 바로 옆 줄과만 바꿀 수 있어요");return;}
  // 위로: 이웃 줄 앞 자리로 · 아래로: 이웃 줄 바로 뒤로 (조각이 달라도 이웃 줄이 있는 조각으로 옮겨요)
  let after;if(d<0){const arr=S.flat.filter(x=>x.ci===n.ci);const j=arr.indexOf(n);after=j>0?arr[j-1].b.id:null;}else after=n.b.id;
  doOps([{ci:e.ci,op:{t:"del",id}},{ci:n.ci,op:{t:"ins",after,b:clone(e.b)}}],d<0?"위로 올리기":"아래로 내리기");
  renderAllRows(true);select(id,false);const r=document.querySelector(`#log>.row[data-id="${CSS.escape(id)}"]`);if(r)r.scrollIntoView({block:"nearest"});}

// GM 대사 ↔ 상황 묘사 서로 바꾸기 (고른 줄이 모두 GM 대사면 묘사로, 모두 묘사면 GM 대사로)
function gmNoteDir(ids){const es=ids.map(i=>S.byId.get(i)).filter(Boolean);if(!es.length)return null;
  if(es.every(e=>e.b.s!==NOTE&&e.b.s!==SEC&&e.b.s!==DICE&&e.b.s!==HAND&&isGM(e.b.s)))return "note";
  if(es.every(e=>e.b.s===NOTE&&!e.b.st&&!e.b.img)&&curScen()&&curScen().gm)return "gm";return null;}
function gmNoteToggle(ids){if(!S.canWrite)return;const d=gmNoteDir(ids);if(!d)return;const gk=curScen().gm;
  doOps(ids.map(i=>S.byId.get(i)).filter(Boolean).map(e=>({ci:e.ci,op:{t:"set",id:e.b.id,f:d==="note"?{s:NOTE,a:undefined}:{s:gk}}})),d==="note"?"상황 묘사로 바꾸기":"GM 대사로 바꾸기");
  renderAllRows(true);renderSideCounts();toast(d==="note"?"상황 묘사로 바꿨어요 · Ctrl+Z로 되돌리기":"GM 대사로 바꿨어요 · Ctrl+Z로 되돌리기");}

// ---------- 대사 따옴표 → 「」 한꺼번에 ----------
// 캐릭터 대사(잡담·상황 묘사·판정·단락·핸드아웃 빼고)에서 짝이 맞는 큰따옴표 "…" · “…”만 「…」로 바꿔요
function quoteConvText(x){if(!x||!/["“”]/.test(x))return null;let y=x;
  if(((y.match(/"/g)||[]).length%2)===0)y=y.replace(/"([^"\n]+?)"/g,"「$1」");
  y=y.replace(/“([^“”\n]+?)”/g,"「$1」");return y!==x?y:null;}
function quoteConvOk(b){return b&&b.x&&![NOTE,SEC,DICE,HAND].includes(b.s)&&bkOf(b)!==1&&!(b.tab&&CHAT_TAB.test(b.tab));}
async function quoteConvSession(){if(!S.canWrite)return;
  const ops=[];let ex=null;S.flat.forEach(e=>{if(!quoteConvOk(e.b))return;const y=quoteConvText(e.b.x);if(y==null)return;if(!ex)ex=[e.b.x,y];ops.push({ci:e.ci,op:{t:"set",id:e.b.id,f:{x:y}}});});
  if(!ops.length){toast("바꿀 큰따옴표 대사가 없어요");return;}
  const cut=s=>s.length>60?s.slice(0,60)+"…":s;
  if(!await uiConfirm(`이 회차 캐릭터 대사 ${ops.length}줄의 큰따옴표를 「」로 바꿀까요?\n\n예) ${cut(ex[0])}\n→ ${cut(ex[1])}\n\n잡담·상황 묘사는 그대로예요 · Ctrl+Z로 한 번에 되돌릴 수 있어요`,{ok:"바꾸기",danger:false}))return;
  doOps(ops,"따옴표를 「」로");renderAllRows(true);toast(`${ops.length}줄을 「」로 바꿨어요 · Ctrl+Z로 되돌리기`);}
