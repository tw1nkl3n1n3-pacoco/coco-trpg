// 코코 로그방 · 화면 전환·로딩·움직임
// - 한 번 받은 화면 데이터는 메모리에 두고 바로 보여줘요 (뒤에서 새로 받아 바뀐 것만 갱신)
// - 페이지 바뀔 때 View Transitions로 이어 붙여요 (지원 안 하면 짧은 페이드)
// - 뒤로 가면 보던 스크롤 자리로, 새 화면은 맨 위에서
// - 메뉴·팝업·알림은 열릴 때·닫힐 때 다 움직이고, 기본 확인창 대신 사이트 모양의 창
// - 기기에서 '동작 줄이기'를 켰으면 움직임을 다 꺼요
const RM=window.matchMedia?matchMedia("(prefers-reduced-motion: reduce)"):{matches:false};
const reduced=()=>!!RM.matches;

// ---------- 데이터 기억하기 (stale-while-revalidate) ----------
// sess: 세션 로그(메타·조각) · book: 리플레이북 로그 묶음 · rev: 후기 하나 · post: 게시물 하나
const NAVC={sess:new Map(),book:new Map(),rev:new Map(),post:new Map(),uid:null,
  // 로그인 사람이 바뀌면 다 비워요 (볼 수 있는 게 달라져요)
  auth(uid){if(this.uid!==null&&this.uid!==uid)this.clear();this.uid=uid;},
  clear(){this.sess.clear();this.book.clear();this.rev.clear();this.post.clear();},
  // 세션 로그가 바뀌었을 때: 그 세션 기억과, 그 세션이 든 시나리오 책 기억을 같이 비워요
  bustSess(sid){if(!sid)return;this.sess.delete(sid);const s=(S.sessions||[]).find(x=>x.id===sid);if(s&&s.scid)this.book.delete(s.scid);},
  bustScen(scid){if(!scid)return;this.book.delete(scid);(S.sessions||[]).filter(x=>x.scid===scid).forEach(x=>this.sess.delete(x.id));}};

// ---------- 화면 전환 ----------
// 기록 칸마다 순번(history.state.nv)을 붙여서, 순번이 있는 칸으로 오면 '뒤로/앞으로', 없으면 '새로 이동'
const NAV={pos:{},n:0,cur:null,back:false,busy:false};
try{history.scrollRestoration="manual";}catch(e){}
try{NAV.pos=JSON.parse(sessionStorage.getItem("trpg-scroll")||"{}")||{};}catch(e){}
function navKey(){return (history.state&&history.state.nv)||0;}
function navMark(){if(!history.state||!history.state.nv){NAV.n=Math.max(NAV.n,+(sessionStorage.getItem("trpg-nvn")||0))+1;try{sessionStorage.setItem("trpg-nvn",NAV.n);history.replaceState({...(history.state||{}),nv:NAV.n},"");}catch(e){}}NAV.cur=navKey();}
let _scT;window.addEventListener("scroll",()=>{if(NAV.busy||!NAV.cur)return;clearTimeout(_scT);_scT=setTimeout(()=>{NAV.pos[NAV.cur]=Math.round(scrollY);try{sessionStorage.setItem("trpg-scroll",JSON.stringify(NAV.pos));}catch(e){}},120);},{passive:true});
// 뒤로 왔을 때 보던 자리로: 내용이 늦게 오면 높이가 될 때까지 잠깐 기다려요 (그 사이 사람이 스크롤하면 그만)
function navRestore(y){if(!(y>0)){window.scrollTo(0,0);return;}let tries=0,user=false;const stop=()=>{user=true;};
  addEventListener("wheel",stop,{once:true,passive:true});addEventListener("touchstart",stop,{once:true,passive:true});
  const go=()=>{if(user)return;const max=document.documentElement.scrollHeight-innerHeight;window.scrollTo(0,Math.min(y,Math.max(0,max)));if(max<y-4&&tries++<40)setTimeout(go,100);};go();}
// 표지 카드 → 시나리오 큰 그림: 누른 카드의 시나리오 id (새 화면의 큰 그림에 같은 이름을 붙여요)
let _vtCover=null;
document.addEventListener("click",e=>{const a=e.target.closest&&e.target.closest('a[href^="#c-"],[data-vtc],[data-scen]');if(!a){_vtCover=null;return;}
  const box=a.closest("[data-vtc]")||(a.closest("section,article,li")||{querySelector:()=>null}).querySelector("[data-vtc]");
  _vtCover=box?box.dataset.vtc:(a.getAttribute("href")||"").startsWith("#c-")?a.getAttribute("href").slice(3):null;},true);
function vtName(el,n){if(el)el.style.viewTransitionName=n;}
function vtClear(){document.querySelectorAll("[style*=view-transition-name]").forEach(el=>{if(el.dataset.vtKeep==null)el.style.viewTransitionName="";});}
function navGo(fn){
  const prev=NAV.cur;if(prev)NAV.pos[prev]=Math.round(scrollY);
  const isBack=!!(history.state&&history.state.nv);navMark();
  const y=isBack?NAV.pos[NAV.cur]||0:0;
  const done=()=>{NAV.busy=true;fn();if(isBack)navRestore(y);else window.scrollTo(0,0);setTimeout(()=>{NAV.busy=false;},60);};
  if(reduced()||!document.startViewTransition||document.hidden){done();if(!reduced())pageFade();return;}
  // 이전 화면: 누른 표지(또는 시나리오 큰 그림)에 이름 붙이기
  vtClear();const cid=_vtCover;
  if(cid){const card=document.querySelector(`[data-vtc="${CSS.escape(cid)}"] img`);vtName(card,"vtcover");}
  else if(S.cid){vtName(document.querySelector(".schero img"),"vtcover");}
  document.documentElement.dataset.nav=isBack?"back":"fwd";
  let t;try{t=document.startViewTransition(()=>{done();vtClear();
      // 새 화면: 같은 시나리오의 큰 그림(또는 목록에서 그 카드)에 같은 이름
      const toScen=S.cid&&(cid===S.cid||!cid);const hero=toScen?document.querySelector(".schero img"):null;
      if(hero&&cid===S.cid)vtName(hero,"vtcover");
      else if(!cid&&prev&&_lastCid){const back=document.querySelector(`[data-vtc="${CSS.escape(_lastCid)}"] img`);if(back&&!S.cid)vtName(back,"vtcover");}
    });}catch(e){done();return;}
  _lastCid=S.cid||_lastCid;_vtCover=null;
  [t.ready,t.updateCallbackDone].forEach(p=>p&&p.catch(()=>{}));
  t.finished.catch(()=>{}).finally(()=>{vtClear();delete document.documentElement.dataset.nav;});
}
let _lastCid=null;
// View Transitions가 없는 브라우저: 새 화면을 짧게 페이드
function pageFade(){if(reduced())return;const a=document.getElementById("app");if(!a)return;a.classList.remove("pgin");void a.offsetWidth;a.classList.add("pgin");}

// ---------- 로딩 뼈대 ----------
// 실제 배치와 같은 모양으로 반짝여요 · 0.15초 안에 끝나면 아예 안 보여요(CSS 지연)
function skelHTML(kind){
  const L=(w,h=12)=>`<i class="sk" style="width:${w};height:${h}px"></i>`;
  const row=(ws)=>`<div class="skrow"><i class="sk skt"></i><div class="skbd">${L("72px",12)}${ws.map(w=>L(w+"%",13)).join("")}</div></div>`;
  if(kind==="log")return `<div class="skel sklog" role="status" aria-label="불러오는 중">${[[92,64],[78],[88,40],[70],[95,55],[60],[84,30],[76]].map(row).join("")}</div>`;
  if(kind==="scen")return `<div class="skel skscen" role="status" aria-label="불러오는 중"><i class="sk skhero"></i><div class="skcard">${L("30%",14)}${L("90%")}${L("70%")}</div><div class="skcard">${L("40%",14)}<div class="skchips">${"<i class='sk skchip'></i>".repeat(4)}</div></div><div class="skcard">${L("25%",14)}${L("95%")}${L("95%")}</div></div>`;
  if(kind==="home")return `<div class="skel skhome" role="status" aria-label="불러오는 중"><div class="skgrid">${`<div class="skcardv"><i class="sk skcv"></i><div class="skpad">${L("55%",18)}${L("40%",11)}<div class="skchips">${"<i class='sk skchip'></i>".repeat(3)}</div></div></div>`.repeat(4)}</div></div>`;
  if(kind==="book")return `<div class="skel skbook" role="status" aria-label="불러오는 중"><div class="skpg">${L("30%",10)}${L("60%",22)}<br>${Array.from({length:9},(_,i)=>`<div class="skbl">${L("4.5em",11)}${L((60+i*7%35)+"%",14)}</div>`).join("")}</div></div>`;
  if(kind==="post")return `<div class="skel skpost" role="status" aria-label="불러오는 중">${L("45%",22)}${L("25%",11)}<i class="sk skimg"></i>${L("90%")}${L("80%")}</div>`;
  return `<div class="skel skpage" role="status" aria-label="불러오는 중">${L("40%",22)}${L("90%")}${L("85%")}${L("60%")}<br>${L("90%")}${L("70%")}</div>`;
}
// 예전 로딩 표시를 쓰던 곳은 뼈대로 (어디서 부르는지에 따라 모양을 골라요)
function loaderHTML(kind){return skelHTML(kind||"page");}

// 첫 접속 로딩 화면: index.html의 #splash (사이트 아이콘·이름) · 다 오면 서서히 사라져요
function splashDone(){const s=document.getElementById("splash");if(!s||s.dataset.out)return;s.dataset.out="1";
  if(reduced()){s.remove();return;}s.classList.add("out");setTimeout(()=>s.remove(),400);}
setTimeout(splashDone,9000);

// ---------- 그림: 자리 잡기 · 다 받으면 서서히 · 화면 밖은 가까워질 때 ----------
// 한 번 본 그림의 가로세로 비율을 기억해 뒀다가, 다음엔 받기 전부터 그 자리를 잡아요 (표지처럼 원래 비율대로 보이는 그림)
let _imgR={};try{_imgR=JSON.parse(localStorage.getItem("trpg-imgr")||"{}")||{};}catch(e){}
function imgRSave(img){const u=img.currentSrc||img.src;if(!u||u.startsWith("data:")||!img.naturalWidth)return;const r=+(img.naturalWidth/img.naturalHeight).toFixed(4);if(_imgR[u]===r)return;
  _imgR[u]=r;const k=Object.keys(_imgR);if(k.length>400)k.slice(0,k.length-400).forEach(x=>delete _imgR[x]);clearTimeout(imgRSave.t);imgRSave.t=setTimeout(()=>{try{localStorage.setItem("trpg-imgr",JSON.stringify(_imgR));}catch(e){}},500);}
function imgPrep(img){if(img.dataset.imp)return;img.dataset.imp="1";
  {const r=_imgR[img.getAttribute("src")||""];if(r&&!img.hasAttribute("width")&&!img.style.aspectRatio)img.style.aspectRatio=String(r);}
  img.addEventListener("load",()=>imgRSave(img),{once:true});if(img.complete&&img.naturalWidth)imgRSave(img);
  if(!img.hasAttribute("loading")&&!img.closest(".bkmeasure,.bcover,.schero,#splash"))img.loading="lazy";
  if(!img.hasAttribute("decoding"))img.decoding="async";
  if(img.complete&&img.naturalWidth)return;
  if(reduced())return;
  img.classList.add("imwait");const ok=()=>{img.classList.remove("imwait");};img.addEventListener("load",ok,{once:true});img.addEventListener("error",ok,{once:true});}
new MutationObserver(ms=>{for(const m of ms)for(const n of m.addedNodes){if(n.nodeType!==1)continue;if(n.tagName==="IMG")imgPrep(n);else if(n.querySelectorAll)n.querySelectorAll("img").forEach(imgPrep);}})
  .observe(document.documentElement,{childList:true,subtree:true});

// ---------- 열고 닫는 움직임 ----------
// 이 종류의 창·메뉴·알림은 지울 때 짧게 사라지는 움직임을 넣고 지워요 (코드 곳곳의 .remove()를 그대로 써도 돼요)
const LEAVE=["toast","modal","pop","rvov","nfmodal","bselpop","bsecpop","bqpop","emopop","glb","uimodal","nbtip"];
const _rm=Element.prototype.remove;
Element.prototype.remove=function(){
  if(reduced()||!this.isConnected||this.dataset.leaving||!this.classList||!LEAVE.some(c=>this.classList.contains(c)))return _rm.call(this);
  const el=this;el.dataset.leaving="1";if(el.id)el.removeAttribute("id");el.classList.add("leaving");el.style.pointerEvents="none";
  let gone=false;const fin=()=>{if(!gone){gone=true;_rm.call(el);}};el.addEventListener("animationend",e=>{if(e.target===el&&/Out$/.test(e.animationName))fin();});setTimeout(fin,260);};
// 바닥 알림: 같은 자리에 겹치지 않게 앞 알림을 위로 밀어요
function toast(msg,ms=2200){const d=document.createElement("div");d.className="toast";d.setAttribute("role","status");d.textContent=msg;
  document.querySelectorAll(".toast:not(.leaving)").forEach(t=>t.remove());document.body.appendChild(d);setTimeout(()=>d.remove(),ms);}

// ---------- 사이트 모양의 확인창·입력창 (confirm·prompt 대신) ----------
function uiDialog({title="",msg="",ok="확인",cancel="취소",danger=false,input=null,ph=""}){
  return new Promise(res=>{const m=document.createElement("div");m.className="modal uimodal";m.setAttribute("role","dialog");m.setAttribute("aria-modal","true");
    m.innerHTML=`<div class="box">${title?`<h2>${esc(title)}</h2>`:""}<div class="uimsg">${esc(msg).replace(/\n/g,"<br>")}</div>${input!==null?`<input type="text" class="uiin" value="${esc(input)}" placeholder="${esc(ph)}">`:""}
      <div class="btns">${cancel?`<button class="ghost" data-u="0">${esc(cancel)}</button>`:""}<button class="${danger?"danger":"pri"}" data-u="1">${esc(ok)}</button></div></div>`;
    document.body.appendChild(m);const inp=m.querySelector(".uiin"),prevFocus=document.activeElement;
    const close=v=>{document.removeEventListener("keydown",key,true);m.remove();try{prevFocus&&prevFocus.focus&&prevFocus.focus();}catch(e){}res(v);};
    const yes=()=>close(input!==null?inp.value:true),no=()=>close(input!==null?null:false);
    const key=e=>{if(e.key==="Escape"){e.preventDefault();e.stopPropagation();no();}else if(e.key==="Enter"&&!e.isComposing&&(input!==null?document.activeElement===inp:true)){e.preventDefault();e.stopPropagation();yes();}};
    document.addEventListener("keydown",key,true);
    m.querySelector('[data-u="1"]').onclick=yes;const c=m.querySelector('[data-u="0"]');if(c)c.onclick=no;m.onclick=e=>{if(e.target===m)no();};
    setTimeout(()=>{if(inp){inp.focus();inp.select();}else m.querySelector('[data-u="1"]').focus();},30);});}
const uiConfirm=(msg,o={})=>uiDialog({msg,ok:o.ok||"확인",danger:o.danger!==false&&/지울|삭제|덮어/.test(msg)||!!o.danger,title:o.title||""});
const uiPrompt=(msg,def="",o={})=>uiDialog({msg,input:def||"",ok:o.ok||"확인",ph:o.ph||"",title:o.title||""});
// 주소만 바꾸는 replaceState(고정탁 짧은 주소 등)에서도 기록 칸 순번을 지켜요
{const _rs=history.replaceState.bind(history);history.replaceState=function(st,t,u){const nv=history.state&&history.state.nv;if(nv&&(st===null||st===undefined||typeof st==="object"&&!st.nv))st={...(st||{}),nv};return _rs(st,t,u);};}
