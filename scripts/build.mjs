// 사이트 조립: 코드 + 이 저장소의 설정(GitHub Variables) + DB에서 만든 공유 페이지 → _site/
// GitHub Actions(deploy.yml)가 실행해요. 저장소에는 개인 설정이 남지 않아요.
import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import zlib from "node:zlib";

const OUT = "_site";
const env = process.env;
const repoFull = env.GITHUB_REPOSITORY || "";
const [owner, repo] = repoFull.split("/");
const BASE = owner ? `https://${owner}.github.io/${repo}/` : "./";

fs.rmSync(OUT, { recursive: true, force: true });
fs.mkdirSync(OUT, { recursive: true });
const copy = (src) => { if (!fs.existsSync(src)) return; fs.cpSync(src, path.join(OUT, src), { recursive: true }); };
["index.html", "404.html", "css", "js", "firebase"].forEach(copy);

// 1) 설정 파일
let cfg = null;
try { cfg = env.FIREBASE_CONFIG ? JSON.parse(env.FIREBASE_CONFIG) : null; } catch (e) { console.log("::warning::FIREBASE_CONFIG가 올바른 JSON이 아니에요"); }
const ownerEmail = (env.OWNER_EMAIL || "").trim();
if (!cfg) console.log("::warning::FIREBASE_CONFIG가 비어 있어요. 저장소 Settings → Secrets and variables → Actions → Variables에 넣어 주세요.");
if (!ownerEmail) console.log("::warning::OWNER_EMAIL이 비어 있어요.");
fs.writeFileSync(path.join(OUT, "firebase-config.js"),
  `// 배포할 때 자동으로 만들어지는 파일이에요 (저장소 Variables에서 가져와요)\nwindow.FIREBASE_CONFIG = ${JSON.stringify(cfg || {}, null, 2)};\nwindow.OWNER_EMAIL = ${JSON.stringify(ownerEmail)};\n`);

// 3) DB에서 시나리오를 읽어 공유 페이지(p/) + 메인 탭 제목
const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const val = v => v == null ? undefined : v.stringValue ?? v.integerValue ?? v.doubleValue ?? v.booleanValue;
// 연말 정산 공유 그림: 그라데이션 + 가운데 큰 연도 (5x7 점 글꼴) · 외부 라이브러리 없이 PNG로
const YR_GRAD = [["#ff5f6d","#ffc371"],["#7f00ff","#e100ff"],["#00c6ff","#0072ff"],["#f7971e","#ffd200"],["#11998e","#38ef7d"],["#fc466b","#3f5efb"]];
const DIG = { "0":["01110","10001","10001","10001","10001","10001","01110"],"1":["00100","01100","00100","00100","00100","00100","01110"],"2":["01110","10001","00001","00010","00100","01000","11111"],"3":["11110","00001","00001","01110","00001","00001","11110"],"4":["00010","00110","01010","10010","11111","00010","00010"],"5":["11111","10000","11110","00001","00001","10001","01110"],"6":["00110","01000","10000","11110","10001","10001","01110"],"7":["11111","00001","00010","00100","01000","01000","01000"],"8":["01110","10001","10001","01110","10001","10001","01110"],"9":["01110","10001","10001","01111","00001","00010","01100"] };
function crc32(b) { let c, t = crc32.t; if (!t) { t = crc32.t = []; for (let n = 0; n < 256; n++) { c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; } } c = 0xffffffff; for (const x of b) c = t[(c ^ x) & 255] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; }
function yearPng(y) {
  const W = 1200, H = 630, hex = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)), [a, b] = YR_GRAD[(+y) % YR_GRAD.length].map(hex);
  const S = 26, gw = 5 * S, gap = S * 2, tw = 4 * gw + 3 * gap, x0 = (W - tw) / 2, y0 = (H - 7 * S) / 2;
  const on = (x, yy) => { for (let i = 0; i < 4; i++) { const dx = x - (x0 + i * (gw + gap)), dy = yy - y0; if (dx >= 0 && dx < gw && dy >= 0 && dy < 7 * S) { const r = DIG[String(y)[i]] || DIG["0"]; return r[Math.floor(dy / S)][Math.floor(dx / S)] === "1"; } } return false; };
  const raw = Buffer.alloc((W * 3 + 1) * H);
  for (let yy = 0; yy < H; yy++) { raw[yy * (W * 3 + 1)] = 0; for (let x = 0; x < W; x++) { const t = (x / W + yy / H) / 2, o = yy * (W * 3 + 1) + 1 + x * 3;
    const sh = on(x - 8, yy - 10), fg = on(x, yy);
    for (let k = 0; k < 3; k++) { let v = a[k] + (b[k] - a[k]) * t; if (sh) v *= 0.78; if (fg) v = 255; raw[o + k] = v; } } }
  const chunk = (tp, d) => { const l = Buffer.alloc(4); l.writeUInt32BE(d.length); const td = Buffer.concat([Buffer.from(tp), d]); const c = Buffer.alloc(4); c.writeUInt32BE(crc32(td)); return Buffer.concat([l, td, c]); };
  const ih = Buffer.alloc(13); ih.writeUInt32BE(W, 0); ih.writeUInt32BE(H, 4); ih[8] = 8; ih[9] = 2;
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk("IHDR", ih), chunk("IDAT", zlib.deflateSync(raw, { level: 9 })), chunk("IEND", Buffer.alloc(0))]);
}
async function list(col = "scenarios") {
  const out = []; let token = "";
  do {
    const u = `https://firestore.googleapis.com/v1/projects/${cfg.projectId}/databases/(default)/documents/${col}?pageSize=100&key=${cfg.apiKey}${token ? "&pageToken=" + token : ""}`;
    const r = await fetch(u);
    if (!r.ok) throw new Error("Firestore " + r.status + " " + (await r.text()).slice(0, 200));
    const j = await r.json();
    (j.documents || []).forEach(d => out.push({ id: d.name.split("/").pop(), f: d.fields || {} }));
    token = j.nextPageToken || "";
  } while (token);
  return out;
}
let siteTitle = "사이트 이름을 정해주세요", dbOk = false;
if (cfg && cfg.projectId && cfg.apiKey) {
  try {
    const docs = await list();
    const site = docs.find(d => d.id === "_site");
    siteTitle = (site && val(site.f.title)) || siteTitle;
    fs.mkdirSync(path.join(OUT, "p"), { recursive: true });
    let n = 0;
    const pages = docs.filter(d => !d.id.startsWith("_")).map(({ id, f }) => ({ id, f, name: val(f.name) || "시나리오", desc: val(f.system) || "", target: `../#c-${id}` }));
    // 캠페인·캠프 페이지도 (camps는 누구나 읽을 수 있어요)
    let camps = [];
    try { camps = await list("camps"); } catch (e) { console.log("::warning::캠페인·캠프를 읽지 못했어요: " + e.message); }
    const md = s => { const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(s || ""); return m ? `${+m[2]}월 ${+m[3]}일` : ""; };
    for (const { id, f } of camps) {
      const camp = val(f.kind) === "camp", eps = (f.eps && f.eps.arrayValue && f.eps.arrayValue.values || []).length;
      const a = val(f.start), b = val(f.end) || a;
      const when = camp && a ? (a === b ? md(a) : `${md(a)} – ${md(b).replace(a.slice(0, 7) === b.slice(0, 7) ? /^\d+월 / : /^$/, "")}`) : "";
      const desc = camp ? ["캠프", when, val(f.place), eps ? `탁 ${eps}개` : ""].filter(Boolean).join(" · ") : ["캠페인", val(f.system), eps ? `${eps}편` : ""].filter(Boolean).join(" · ");
      pages.push({ id, f, name: val(f.name) || (camp ? "캠프" : "캠페인"), desc, target: `../#g-${id}` });
    }
    // 페어·고정탁 페이지도 (fixes는 누구나 읽을 수 있어요) · 공유 이미지 = 맨 위 배너
    let fixes = [];
    try { fixes = await list("fixes"); } catch (e) { console.log("::warning::페어·고정탁을 읽지 못했어요: " + e.message); }
    const fixIds = site && site.f.fixIds && site.f.fixIds.mapValue && site.f.fixIds.mapValue.fields || {};
    for (const { id, f } of fixes) {
      if (!id.startsWith("fx_")) continue;
      let nm = ""; try { nm = decodeURIComponent(id.slice(3)); } catch (e) { continue; }
      const code = val(fixIds[nm]) || encodeURIComponent(nm);
      const ban = f.banner && f.banner.mapValue && f.banner.mapValue.fields || null, bu = ban ? val(ban.u) || "" : "";
      const pair = !!(f.prof && f.prof.mapValue) && !(f.mems && f.mems.mapValue);
      pages.push({ id: "f-" + code, f: { cover: bu ? { mapValue: { fields: { u: { stringValue: bu } } } } : null }, name: nm, desc: [pair ? "페어" : "고정탁", val(f.rel) || val(f.tag) || ""].filter(Boolean).join(" · "), target: `../#f-${code}` });
    }
    // 연말 정산 (#y-연도): 시나리오의 플레이 날짜로 해마다 · 공유 그림은 만든 PNG
    const arr = v => (v && v.arrayValue && v.arrayValue.values || []).map(x => val(x)).filter(Boolean);
    const yrs = {};
    docs.filter(d => !d.id.startsWith("_")).forEach(({ f }) => { const ds = new Set([...arr(f.pdays), ...arr(f.plays)]); ds.forEach(d => { const y = String(d).slice(0, 4); if (!/^\d{4}$/.test(y)) return; const o = yrs[y] = yrs[y] || { days: 0, sc: 0 }; o.days++; }); const ys = new Set([...ds].map(d => String(d).slice(0, 4))); ys.forEach(y => { if (yrs[y]) yrs[y].sc++; }); });
    for (const [y, o] of Object.entries(yrs)) {
      const png = yearPng(y), file = `p/y-${y}.png`; fs.writeFileSync(path.join(OUT, file), png);
      pages.push({ id: "y-" + y, f: {}, img: `${BASE}${file}?v=${crypto.createHash("md5").update(png).digest("hex").slice(0, 8)}`, name: `${y} 세션 정산`, desc: `플레이한 날 ${o.days} · 이야기 ${o.sc}`, target: `../#y-${y}` });
    }
    for (const { id, f, name, desc, target, img: pre } of pages) {
      const system = desc, og = val(f.og) || "";
      // 공유 이미지 = 카드 이미지: 갤러리 사진을 카드로 골랐으면 그 사진, 아니면 올린 그림(og)
      const cv = f.cover && f.cover.mapValue && f.cover.mapValue.fields || null, cvU = cv && !val(cv.og) ? val(cv.u) || "" : "";
      let img = pre || "", buf = null, ext = "jpg";
      if (cvU.startsWith("https://")) {
        try { const r = await fetch(cvU); if (r.ok) { buf = Buffer.from(await r.arrayBuffer()); ext = /png/.test(r.headers.get("content-type") || "") ? "png" : "jpg"; } } catch (e) {}
      }
      if (!buf && og.startsWith("https://")) {
        try { const r = await fetch(og); if (r.ok) { buf = Buffer.from(await r.arrayBuffer()); ext = /png/.test(r.headers.get("content-type") || "") ? "png" : "jpg"; } } catch (e) {}
      }
      if (!buf && og.startsWith("data:image/")) { buf = Buffer.from(og.split(",")[1], "base64"); ext = og.startsWith("data:image/png") ? "png" : "jpg"; }
      if (buf) {
        const file = `p/${id}.${ext}`;
        fs.writeFileSync(path.join(OUT, file), buf);
        img = `${BASE}${file}?v=${crypto.createHash("md5").update(buf).digest("hex").slice(0, 8)}`;
      }
      fs.writeFileSync(path.join(OUT, `p/${id}.html`), `<!DOCTYPE html>
<html lang="ko"><head><meta charset="utf-8">
<title>${esc(name)} · ${esc(siteTitle)}</title>
<meta property="og:type" content="website">
<meta property="og:site_name" content="${esc(siteTitle)}">
<meta property="og:title" content="${esc(name)}">
<meta property="og:description" content="${esc(siteTitle)}${system ? " · " + esc(system) : ""}">
<meta property="og:url" content="${BASE}p/${id}.html">
${img ? `<meta property="og:image" content="${img}">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:image" content="${img}">` : `<meta name="twitter:card" content="summary">`}
<meta http-equiv="refresh" content="0;url=${target}">
<script>location.replace(${JSON.stringify(target)}+(location.hash||""));</script>
</head><body><a href="${target}">${esc(name)} 열기</a></body></html>
`);
      n++;
    }
    console.log(`공유 페이지 ${n}개 만듦`);
    dbOk = true;
  } catch (e) { console.log("::warning::공유 페이지를 만들지 못했어요: " + e.message); }
}
const ip = path.join(OUT, "index.html");
const ih = fs.readFileSync(ip, "utf8")
  .replace(/<title>[^<]*<\/title>/, `<title>${esc(siteTitle)}</title>`)
  .replace(/<!--site-meta-->[\s\S]*?<!--\/site-meta-->/, `<!--site-meta--><meta property="og:type" content="website"><meta property="og:title" content="${esc(siteTitle)}"><meta property="og:site_name" content="${esc(siteTitle)}"><!--/site-meta-->`);
fs.writeFileSync(ip, ih);
// 4) 내용 지문: 바뀐 게 없으면 정기 배포를 건너뛰는 데 써요
const files = [];
(function walk(d) { for (const e of fs.readdirSync(d, { withFileTypes: true }).sort((a, b) => a.name < b.name ? -1 : 1)) { const f = path.join(d, e.name); e.isDirectory() ? walk(f) : files.push(f); } })(OUT);
const h = crypto.createHash("sha256");
for (const f of files) { h.update(f); h.update(fs.readFileSync(f)); }
const hash = h.digest("hex").slice(0, 16);

// 5) 버전 정보 (관리자 페이지의 업데이트 확인에 써요)
fs.writeFileSync(path.join(OUT, "build.json"), JSON.stringify({
  sha: env.GITHUB_SHA || "", time: new Date().toISOString(), repo: repoFull, upstream: env.UPSTREAM || "", hash
}, null, 2));
if (env.GITHUB_OUTPUT) fs.appendFileSync(env.GITHUB_OUTPUT, `hash=${hash}\ndb=${dbOk ? "ok" : "fail"}\n`);
console.log("조립 완료:", OUT, "·", siteTitle, "·", hash, dbOk ? "" : "(DB 못 읽음)");
