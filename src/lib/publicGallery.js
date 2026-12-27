export async function loadGallery(){
  const valid=d=>d&&Array.isArray(d.exhibitions)&&Array.isArray(d.lectures);
  const controller=new AbortController();
  const timeout=setTimeout(()=>controller.abort(),3500);
  try{
    const r=await fetch("https://youngsungallery-api.evepoi.workers.dev/api/public/gallery",{cache:"no-store",credentials:"omit",signal:controller.signal});
    if(r.ok){const result=await r.json();if(result.source==="d1"&&valid(result.data))return result.data;}
  }catch(e){console.warn("Live gallery unavailable; using published data");}
  finally{clearTimeout(timeout);}
  const r=await fetch(import.meta.env.BASE_URL+"data/exhibitions.json",{cache:"no-cache"});
  if(!r.ok)throw Error("Gallery data unavailable");
  const {data}=await r.json();
  if(!valid(data))throw Error("Invalid gallery data");
  return data;
}
