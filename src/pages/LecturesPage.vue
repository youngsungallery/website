<template>
<section class="lectures"><header><p class="eyebrow">SPECIAL LECTURE ARCHIVE</p><h1>특강</h1></header>
<p v-if="loading">특강 자료를 불러오는 중입니다.</p><p v-else-if="error">{{error}} <button @click="load">다시 불러오기</button></p><p v-else-if="!groups.length">등록된 특강이 없습니다.</p>
<nav v-if="groups.length"><button v-for="y in ['전체',...groups.map(g=>g.year)]" :key="y" :class="{active:year===y}" @click="year=y">{{y}}</button></nav>
<section v-for="g in visible" :key="g.year"><h2>{{g.year}}</h2><article v-for="l in g.rows" :key="l.id"><time>{{format(l.dateTime)}}</time><div><h3>{{l.title}}</h3><p>{{l.instructor}}</p></div></article></section></section>
</template>
<script setup>
import {ref,computed,onMounted} from "vue";
import {loadGallery} from "@/lib/publicGallery";
const rows=ref([]),loading=ref(true),error=ref(""),year=ref("전체");
const yf=new Intl.DateTimeFormat("en",{timeZone:"Asia/Seoul",year:"numeric"});
const df=new Intl.DateTimeFormat("ko-KR",{timeZone:"Asia/Seoul",dateStyle:"medium",timeStyle:"short"});
function format(v){return df.format(new Date(v))}
const groups=computed(()=>{const m=new Map();for(const l of rows.value){const d=new Date(l.dateTime);if(!l.dateTime||!Number.isFinite(d.getTime()))continue;const y=yf.format(d);if(!m.has(y))m.set(y,[]);m.get(y).push(l)}return [...m].map(([year,rows])=>({year,rows}))});
const visible=computed(()=>year.value==="전체"?groups.value:groups.value.filter(g=>g.year===year.value));
async function load(){loading.value=true;error.value="";try{const data=await loadGallery();rows.value=data.lectures.filter(l=>!l.deleted).sort((a,b)=>new Date(b.dateTime)-new Date(a.dateTime))}catch(e){error.value="특강 자료를 불러오지 못했습니다."}finally{loading.value=false}}
onMounted(load);
</script>
<style scoped>
.lectures{display:flex;flex-direction:column;gap:38px;color:#252525}.eyebrow{font-size:11px;letter-spacing:.2em;color:#777}h1{font-size:clamp(32px,5vw,48px);font-weight:500;margin:8px 0}nav{display:flex;flex-wrap:wrap;gap:8px;border-bottom:1px solid #dedbd4;padding-bottom:18px}nav button{background:none;border:1px solid transparent;padding:7px 13px;color:#666;cursor:pointer}nav button.active{border-color:#263b32;color:#263b32}h2{font-size:28px;font-weight:400;border-bottom:1px solid #dedbd4;padding-bottom:12px;margin:0}article{display:grid;grid-template-columns:220px 1fr;gap:24px;padding:20px 0;border-bottom:1px solid #e5e2dc}time,p{font-size:13px;color:#666}h3{font-size:17px;font-weight:500;margin:0 0 8px}article p{margin:0}@media(max-width:640px){article{grid-template-columns:1fr;gap:8px}.lectures{gap:26px}}
</style>