// Shared server-side curation: weekly 10, rolling four weeks up to 40.
export async function loadOnlineExhibitions(){const r=await fetch("https://youngsungallery-api.evepoi.workers.dev/api/public/online-exhibitions",{cache:"no-store",credentials:"omit"});if(!r.ok)throw Error("전시 조회 실패");const d=await r.json();if(!Array.isArray(d.shows))throw Error("전시 자료 오류");return d.shows;}
