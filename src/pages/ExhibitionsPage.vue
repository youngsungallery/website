<template>
  <section class="exhibitions">
    <header class="page-head"><p class="eyebrow">EXHIBITION ARCHIVE</p><h1>전시</h1></header>
    <p v-if="loading" role="status">전시 자료를 불러오는 중입니다.</p>
    <p v-else-if="error" role="alert">{{error}} <button @click="load">다시 불러오기</button></p>
    <p v-else-if="!groups.length">등록된 전시가 없습니다.</p>
    <nav v-if="groups.length" class="years" aria-label="전시 연도"><button v-for="y in ['전체',...groups.map(g=>g.title)]" :key="y" :class="{active:year===y}" :aria-pressed="year===y" @click="year=y">{{y}}</button></nav>
    <section v-for="group in visibleGroups" :key="group.title" class="section">
      <h2 class="section-title">{{group.title}} <small>{{group.rows.length}} exhibitions</small></h2>
      <div class="grid">
        <button v-for="ex in group.rows" :key="ex.id" class="poster-card" @click="open(ex)">
          <div class="poster-frame"><img v-if="ex.imageUrl" :src="ex.imageUrl" :alt="ex.title" loading="lazy" decoding="async"/><span v-else>포스터 없음</span></div>
          <strong>{{ex.title}}</strong><span class="period">{{period(ex)}}</span>
        </button>
      </div>
    </section>
    <dialog ref="detail" @click.self="detail.close()" @close="selected=null">
      <div v-if="selected" class="detail">
        <button class="close" @click="detail.close()" aria-label="닫기">×</button>
        <img v-if="selected.imageUrl" class="detail-poster" :src="selected.imageUrl" :alt="selected.title"/>
        <div><p class="eyebrow">EXHIBITION</p><h2>{{selected.title}}</h2><p>{{selected.artistName}}</p><p class="period">{{period(selected)}}</p>
          <section v-if="related(selected).length" class="lectures"><h3>연계 특강</h3><article v-for="lec in related(selected)" :key="lec.id"><img v-if="lec.imageUrl" :src="lec.imageUrl" :alt="lec.title" loading="lazy"/><div><strong>{{lec.title}}</strong><p>{{lec.instructor}}</p><p>{{lectureDate(lec.dateTime)}}</p></div></article></section>
        </div>
      </div>
    </dialog>
  </section>
</template>
<script setup>
import {ref,computed,onMounted,nextTick} from "vue";
import {loadGallery} from "@/lib/publicGallery";
const exhibitions=ref([]),lectures=ref([]),error=ref(""),loading=ref(true),year=ref("전체"),selected=ref(null),detail=ref(null);
const formatter=new Intl.DateTimeFormat("sv-SE",{timeZone:"Asia/Seoul",year:"numeric",month:"2-digit",day:"2-digit"});
const lectureFormatter=new Intl.DateTimeFormat("ko-KR",{timeZone:"Asia/Seoul",dateStyle:"medium",timeStyle:"short"});
function day(value){if(!value)return "";const d=new Date(value);return Number.isFinite(d.getTime())?formatter.format(d):""}
function lectureDate(value){const d=new Date(value);return Number.isFinite(d.getTime())?lectureFormatter.format(d):""}
function period(ex){return day(ex.startDate).replaceAll("-",".")+" – "+(day(ex.endDate).replaceAll("-",".")||"상설")}
function related(ex){const s=day(ex.startDate),e=day(ex.endDate);return lectures.value.filter(l=>{const d=day(l.dateTime);return d&&s&&s<=d&&(!e||d<=e)})}
const groups=computed(()=>{const years=new Map();for(const e of [...exhibitions.value].sort((a,b)=>day(b.startDate).localeCompare(day(a.startDate)))){const y=day(e.startDate).slice(0,4);if(!y)continue;if(!years.has(y))years.set(y,[]);years.get(y).push(e)}return [...years].map(([title,rows])=>({title,rows}))});
const visibleGroups=computed(()=>year.value==="전체"?groups.value:groups.value.filter(g=>g.title===year.value));
async function open(ex){selected.value=ex;await nextTick();detail.value?.showModal()}
async function load(){loading.value=true;error.value="";try{const data=await loadGallery();exhibitions.value=data.exhibitions.filter(x=>!x.deleted);lectures.value=data.lectures.filter(x=>!x.deleted).sort((a,b)=>String(a.dateTime).localeCompare(String(b.dateTime)));if(year.value!=="전체"&&!groups.value.some(g=>g.title===year.value))year.value="전체"}catch(e){error.value="전시 자료를 불러오지 못했습니다."}finally{loading.value=false}}
onMounted(load);
</script>
<style scoped>
.exhibitions{display:flex;flex-direction:column;gap:38px;color:#252525}.page-head h1{font-size:clamp(32px,5vw,48px);font-weight:500;margin:8px 0}.eyebrow{font-size:11px;letter-spacing:.2em;color:#777}.years{display:flex;gap:8px;flex-wrap:wrap;border-bottom:1px solid #dedbd4;padding-bottom:18px}.years button{background:transparent;border:1px solid transparent;padding:7px 13px;color:#666;cursor:pointer}.years button.active{border-color:#263b32;color:#263b32}.section-title{font-size:28px;font-weight:400;border-bottom:1px solid #dedbd4;padding-bottom:12px;margin:0 0 24px}.section-title small{font-size:11px;color:#777;margin-left:10px}.grid{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:36px 24px}.poster-card{display:flex;flex-direction:column;gap:7px;min-width:0;text-align:left;background:none;border:0;padding:0;color:inherit;cursor:pointer}.poster-frame{width:100%;aspect-ratio:3/4;display:flex;align-items:center;justify-content:center;background:#eeece7;overflow:hidden}.poster-frame img{width:100%;height:100%;object-fit:contain;transition:transform .2s}.poster-card:hover img{transform:scale(1.025)}.poster-card strong{font-size:15px;font-weight:500;line-height:1.5}.period{font-size:12px;color:#777}.poster-frame span{font-size:12px;color:#777}dialog{border:0;background:#faf9f6;color:#252525;padding:28px;width:min(850px,90vw);max-height:85vh;overflow:auto}dialog::backdrop{background:#0008}.detail{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:28px;position:relative}.detail-poster{width:100%;height:auto;align-self:start}.close{position:absolute;right:0;top:0;border:0;background:none;font-size:26px;cursor:pointer}.detail h2{padding-right:24px;font-weight:500}.lectures{margin-top:24px;border-top:1px solid #ddd}.lectures article{display:flex;gap:12px;margin:16px 0;font-size:13px}.lectures img{width:75px;height:auto;object-fit:contain;align-self:start}.lectures p{margin:5px 0;color:#666}@media(max-width:850px){.grid{grid-template-columns:repeat(3,minmax(0,1fr))}}@media(max-width:560px){.grid{grid-template-columns:repeat(2,minmax(0,1fr));gap:24px 14px}.detail{grid-template-columns:1fr}.exhibitions{gap:26px}dialog{padding:18px}}
</style>
