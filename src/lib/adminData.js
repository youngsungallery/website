// Data editor: no authenticated GitHub writes. GitHub main remains authoritative.
export const kinds = ["exhibitions", "lectures", "works"];
export const labels = { exhibitions: "전시", lectures: "특강", works: "작품" };
const root = "https://raw.githubusercontent.com/youngsungallery/website/main/public/data/";
const imageRoot = "https://raw.githubusercontent.com/youngsungallery/IMG_DB/main/youngsungallery/";
export const copy = value => JSON.parse(JSON.stringify(value));
const empty = () => ({ exhibitions: {}, lectures: {}, works: {} });
export const initial = () => ({ base: empty(), changes: empty(), envelope: null, worksEnvelope: null, ready: false, loadedAt: null, revision: 0 });
const stable = v => v === undefined ? "undefined" : v === null || typeof v !== "object" ? JSON.stringify(v) : Array.isArray(v) ? "[" + v.map(stable).join(",") + "]" : "{" + Object.keys(v).sort().map(k => JSON.stringify(k) + ":" + stable(v[k])).join(",") + "}";
export const same = (a,b) => stable(a) === stable(b);
const own = (obj,key) => Object.hasOwn(obj,key) ? obj[key] : undefined;
function indexRows(rows) {
  if (!Array.isArray(rows)) throw Error("자료 배열 형식이 올바르지 않습니다.");
  const out = {};
  for (const item of rows) {
    if (!item || typeof item.id !== "string" || !item.id || ["__proto__","constructor","prototype"].includes(item.id) || Object.hasOwn(out,item.id)) throw Error("자료 ID 누락 또는 중복");
    out[item.id] = item;
  }
  return out;
}
async function readJSON(file,optional=false) {
  const response = await fetch(root + file + "?v=" + Date.now(), {cache:"no-store"});
  if(optional && response.status===404) return null;
  if(!response.ok) throw Error(file + " HTTP " + response.status);
  return response.json();
}
export async function fetchOriginal() {
  const [ex,works] = await Promise.all([readJSON("exhibitions.json"),readJSON("works.json",true)]);
  const rows = works===null ? [] : Array.isArray(works) ? works : works.data?.works ?? works.works;
  return {base:{exhibitions:indexRows(ex.data?.exhibitions),lectures:indexRows(ex.data?.lectures),works:indexRows(rows)},envelope:ex,worksEnvelope:works};
}
export function reconcile(state, incoming) {
  const next = copy(state);
  for(const k of kinds) {
    const changes = {};
    for(const [id,ch] of Object.entries(state.changes[k])) {
      const remote = own(incoming.base[k],id) ?? null;
      if(same(remote,ch.value)) continue;
      changes[id] = {...ch, conflict:!same(remote,ch.original)};
    }
    next.changes[k] = changes;
  }
  next.base = copy(incoming.base);
  next.envelope = copy(incoming.envelope);
  next.worksEnvelope = copy(incoming.worksEnvelope);
  next.ready = true;
  next.loadedAt = new Date().toISOString();
  return next;
}
export function rowsFor(state,k) {
  const ids = new Set([...Object.keys(state.base[k]),...Object.keys(state.changes[k])]);
  return [...ids].map(id => {
    const ch = own(state.changes[k],id);
    const item = ch ? ch.value ?? ch.original ?? own(state.base[k],id) : own(state.base[k],id);
    const status = !ch ? "clean" : ch.conflict ? "conflict" : ch.value === null ? "deleted" : ch.original === null ? "new" : "modified";
    return {id,item,status};
  }).filter(x=>x.item);
}
export function editRecord(state,k,id,value) {
  const next=copy(state);
  const original=own(state.base[k],id)??null;
  if(same(original,value)) delete next.changes[k][id];
  else next.changes[k][id]={original:copy(original),value:copy(value),conflict:false};
  return next;
}
export function revertRecord(state,k,id) {
  const next=copy(state);delete next.changes[k][id];return next;
}
export function statsFor(state,k) {
  const stats={registered:Object.keys(state.base[k]).length,clean:0,new:0,modified:0,deleted:0,conflict:0};
  for(const r of rowsFor(state,k)) stats[r.status]++;
  return stats;
}
export const hasChanges = s => kinds.some(k=>Object.keys(s.changes[k]).length);
export const hasConflicts = s => kinds.some(k=>Object.values(s.changes[k]).some(x=>x.conflict));
export function exportFiles(s) {
  if(!s.ready||hasConflicts(s)) throw Error("원본과 충돌하는 자료를 먼저 해결해 주세요.");
  const files={};
  const json=v=>JSON.stringify(v,null,2)+"\n";
  const output=k=>rowsFor(s,k).filter(x=>own(s.changes[k],x.id)?.value!==null).map(x=>x.item);
  if(Object.keys(s.changes.exhibitions).length||Object.keys(s.changes.lectures).length) {
    const ex=copy(s.envelope);
    ex.data.exhibitions=output("exhibitions");
    ex.data.lectures=output("lectures");
    files["exhibitions.json"]=json(ex);
  }
  if(Object.keys(s.changes.works).length) {
    const w=s.worksEnvelope, arr=output("works");
    files["works.json"]=json(w&&!Array.isArray(w)?w.data?{...w,data:{...w.data,works:arr}}:{...w,works:arr}:arr);
  }
  return files;
}
export function fileName(item) {
  if(item.imageFileName) return item.imageFileName;
  try{return decodeURIComponent(new URL(item.imageUrl).pathname.split("/").pop())}catch{return ""}
}
export function imagePath(kind,name) {
  return name ? imageRoot+(kind==="works"?"art/":"exh/")+encodeURIComponent(name) : "";
}
export function imageOf(kind,item) {
  if(item.imageUrl) {
    try {
      const u=new URL(item.imageUrl);
      const prefix="/youngsungallery/IMG_DB/";
      if(u.protocol==="https:"&&u.pathname.toLowerCase().startsWith(prefix.toLowerCase())) {
        if(u.hostname==="github.com"&&u.pathname.startsWith(prefix+"blob/main/")) return "https://raw.githubusercontent.com"+u.pathname.replace("/blob/main/","/main/");
        if(u.hostname==="raw.githubusercontent.com") return u.href;
      }
    }catch{}
  }
  return imagePath(kind,item.imageFileName||"");
}
export function kstDate(value,time=false) {
  if(!value) return "";
  if(!time&&/^\d{4}-\d{2}-\d{2}$/.test(value)) return value;
  const d=new Date(value);
  if(!Number.isFinite(+d)) return "";
  const p=new Intl.DateTimeFormat("sv-SE",{timeZone:"Asia/Seoul",year:"numeric",month:"2-digit",day:"2-digit",...(time?{hour:"2-digit",minute:"2-digit",hourCycle:"h23"}:{})}).format(d);
  return p;
}
let dbPromise;
function openDB() {
  if(!dbPromise) dbPromise=new Promise((res,rej)=>{
    const req=indexedDB.open("youngsun-admin-v1",1);
    req.onupgradeneeded=()=>req.result.createObjectStore("state");
    req.onsuccess=()=>res(req.result);
    req.onerror=()=>rej(req.error);
    req.onblocked=()=>rej(Error("임시 저장소가 다른 탭에서 사용 중입니다."));
  }).catch(e=>{dbPromise=null;throw e});
  return dbPromise;
}
export async function restore() {
  const db=await openDB();
  return new Promise((res,rej)=>{
    const r=db.transaction("state").objectStore("state").get("current");
    r.onsuccess=()=>res(r.result||initial());r.onerror=()=>rej(r.error);
  });
}
export async function persist(next,expectedRevision) {
  const db=await openDB();
  return new Promise((res,rej)=>{
    const t=db.transaction("state","readwrite"), store=t.objectStore("state");
    const req=store.get("current");
    let error, saved;
    req.onsuccess=()=>{
      if((req.result?.revision||0)!==expectedRevision){error=Error("다른 탭에서 자료가 변경되었습니다. 페이지를 새로고침해 주세요.");t.abort();return}
      saved=copy(next);saved.revision=expectedRevision+1;store.put(saved,"current");
    };
    t.oncomplete=()=>res(saved);
    t.onabort=()=>rej(error||t.error||Error("임시 저장 실패"));
    t.onerror=()=>rej(t.error);
  });
}
// Standard ZIP store (no compression), all file names and JSON encoded in UTF-8.
export function zipFiles(files) {
  const parts=[],centers=[],enc=new TextEncoder();let offset=0,total=0;
  function crc(a){let c=0xffffffff;for(const b of a){c^=b;for(let i=0;i<8;i++)c=(c>>>1)^((c&1)?0xedb88320:0)}return(c^0xffffffff)>>>0}
  function head(n){const b=new Uint8Array(n),v=new DataView(b.buffer);return[b,(o,x)=>v.setUint16(o,x,true),(o,x)=>v.setUint32(o,x,true)]}
  for(const [name,value] of Object.entries(files)){
    const fn=enc.encode(name),a=enc.encode(value),sum=crc(a);
    const [l,s16,s32]=head(30);s32(0,0x04034b50);s16(4,20);s16(6,0x800);s32(14,sum);s32(18,a.length);s32(22,a.length);s16(26,fn.length);parts.push(l,fn,a);
    const [c,c16,c32]=head(46);c32(0,0x02014b50);c16(4,20);c16(6,20);c16(8,0x800);c32(16,sum);c32(20,a.length);c32(24,a.length);c16(28,fn.length);c32(42,offset);centers.push(c,fn);total+=c.length+fn.length;offset+=l.length+fn.length+a.length;
  }
  const [end,e16,e32]=head(22);e32(0,0x06054b50);e16(8,Object.keys(files).length);e16(10,Object.keys(files).length);e32(12,total);e32(16,offset);
  return new Blob([...parts,...centers,end],{type:"application/zip"});
}
