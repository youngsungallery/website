<template>
<section class="collection">
<header><h1>작품</h1><p>COLLECTION ARCHIVE</p></header>
<div class="filters">
<input v-model="query" placeholder="작품명 또는 작가명 검색" aria-label="작품 검색"/>
<select v-model="artist" aria-label="작가"><option value="">전체 작가</option><option v-for="v in artists" :key="v">{{v}}</option></select>
<select v-model="medium" aria-label="기법"><option value="">전체 기법</option><option v-for="v in mediums" :key="v">{{v}}</option></select>
<select v-model="year" aria-label="제작년도"><option value="">전체 제작년도</option><option v-for="v in years" :key="v">{{v}}</option></select>
<select v-model="sort" aria-label="정렬"><option value="new">최신 등록순</option><option value="artist">작가명순</option><option value="year">제작년도순</option></select>
</div>
<p v-if="loading" role="status">작품을 불러오는 중…</p>
<p v-else-if="error" role="alert">{{error}} <button @click="load">다시 시도</button></p>
<template v-else>
<p class="count">전체 {{works.length}}점 · 검색 결과 {{filtered.length}}점</p>
<div class="works"><button v-for="w in visible" :key="w.id" class="work" @click="selected=w"><div class="image"><img :src="w.imageUrl" :alt="w.title" loading="lazy" decoding="async"/></div><strong>{{w.title}}</strong><span>{{w.artist}}</span><small>{{[w.medium,w.size,w.sizeExtra,w.year].filter(Boolean).join(' · ')}}</small></button></div>
<p v-if="!filtered.length">검색 결과가 없습니다.</p>
<nav v-if="pages>1" class="pagination" aria-label="페이지"><button :disabled="page===1" @click="page--">이전</button><span>{{page}} / {{pages}}</span><button :disabled="page===pages" @click="page++">다음</button></nav>
</template>
<Teleport to="body"><div v-if="selected" class="overlay" @click.self="selected=null" @keydown.esc="selected=null"><section class="detail" role="dialog" aria-modal="true" aria-label="작품 상세"><button class="close" @click="selected=null" autofocus>닫기</button><img :src="selected.imageUrl" :alt="selected.title"/><h2>{{selected.title}}</h2><p>{{selected.artist}}</p><p>{{[selected.medium,selected.size,selected.sizeExtra,selected.year].filter(Boolean).join(' · ')}}</p></section></div></Teleport>
</section>
</template>
<script setup>
import {ref,computed,watch,onMounted,onUnmounted} from 'vue';
const works=ref([]),query=ref(''),artist=ref(''),medium=ref(''),year=ref(''),sort=ref('new'),page=ref(1),selected=ref(null),loading=ref(true),error=ref('');
const options=k=>computed(()=>[...new Set(works.value.map(w=>String(w[k]??'').trim()).filter(Boolean))].sort((a,b)=>a.localeCompare(b,'ko',{numeric:true})));
const artists=options('artist'),mediums=options('medium'),years=options('year');
const filtered=computed(()=>works.value.filter(w=>[w.title,w.artist].some(v=>String(v??'').toLowerCase().includes(query.value.trim().toLowerCase()))&&(!artist.value||String(w.artist??'').trim()===artist.value)&&(!medium.value||String(w.medium??'').trim()===medium.value)&&(!year.value||String(w.year??'').trim()===year.value)).sort((a,b)=>sort.value==='artist'?String(a.artist??'').localeCompare(String(b.artist??''),'ko'):sort.value==='year'?String(b.year??'').localeCompare(String(a.year??''),'ko',{numeric:true}):Number(b.id.slice(2))-Number(a.id.slice(2))));
const pages=computed(()=>Math.max(1,Math.ceil(filtered.value.length/30))),visible=computed(()=>filtered.value.slice((page.value-1)*30,page.value*30));
watch([query,artist,medium,year,sort],()=>page.value=1);
async function load(){loading.value=true;error.value='';try{const r=await fetch('https://youngsungallery-api.evepoi.workers.dev/api/public/works',{cache:'no-store',credentials:'omit'});if(!r.ok)throw Error();const d=await r.json();if(!Array.isArray(d.works))throw Error();works.value=d.works;page.value=1;}catch{error.value='작품 자료를 불러오지 못했습니다.'}finally{loading.value=false}}
function escape(e){if(e.key==='Escape')selected.value=null}
onMounted(()=>{load();window.addEventListener('keydown',escape)});onUnmounted(()=>window.removeEventListener('keydown',escape));
</script>
<style scoped>
.collection h1{font-size:36px;font-weight:500;margin:0}.collection header p{font-size:11px;letter-spacing:.18em;color:#777;margin:8px 0 30px}.filters{display:flex;gap:8px;flex-wrap:wrap}.filters input,.filters select{min-width:0;border:1px solid #d8d8d0;background:transparent;padding:10px;font:inherit;color:inherit;border-radius:0}.filters input{flex:1 1 240px}.count{font-size:12px;color:#777;margin:24px 0}.works{display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:28px 20px}.work{border:0;background:none;text-align:left;padding:0;cursor:pointer;color:inherit;min-width:0;display:flex;flex-direction:column;gap:5px;font:inherit}.image{width:100%;aspect-ratio:1;background:#f0efeb;display:grid;place-items:center;margin-bottom:6px}.image img{width:100%;height:100%;object-fit:contain}.work strong{font-size:14px;font-weight:500}.work span,.work small{font-size:12px;color:#666;overflow-wrap:anywhere}.pagination{display:flex;justify-content:center;align-items:center;gap:20px;margin-top:40px}.pagination button,.close{background:transparent;border:1px solid #ccc;padding:8px 14px;cursor:pointer}.overlay{position:fixed;inset:0;z-index:100;background:#0009;display:grid;place-items:center;padding:20px}.detail{background:#faf9f6;padding:20px;max-width:850px;width:100%;max-height:90vh;overflow:auto;box-sizing:border-box}.detail img{display:block;width:100%;height: min(60vh,600px);object-fit:contain}.detail h2{font-weight:500}.close{display:block;margin:0 0 12px auto}@media(max-width:900px){.works{grid-template-columns:repeat(3,minmax(0,1fr))}}@media(max-width:560px){.works{grid-template-columns:repeat(2,minmax(0,1fr));gap:20px 12px}.filters select{flex:1 1 40%}.collection h1{font-size:28px}}
</style>