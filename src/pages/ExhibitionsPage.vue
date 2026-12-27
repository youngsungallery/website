<template>
  <section class="exhibitions">
    <header class="page-head"><h2 class="page-title">전시</h2><p class="archive-label">EXHIBITION ARCHIVE</p></header>
    <p v-if="error">{{error}}</p>
    <section v-for="group in groups" :key="group.title" class="section">
      <h3 class="section-title">{{group.title}}</h3>
      <div class="grid" :class="{archive:group.title==='종료'}">
        <article v-for="ex in group.rows" :key="ex.id" class="poster-card">
          <img v-if="ex.imageUrl" :src="ex.imageUrl" :alt="ex.title" class="poster-image" loading="lazy"/>
          <div v-else class="poster-placeholder">POSTER</div>
          <p class="poster-title">{{ex.title}}</p>
          <p class="poster-period">{{day(ex.startDate)}} – {{day(ex.endDate)||'상설'}}</p>
          <div v-for="lec in related(ex)" :key="lec.id" class="lecture"><strong>{{lec.title}}</strong><p>{{day(lec.dateTime)}} · {{lec.instructor}}</p><img v-if="lec.imageUrl" :src="lec.imageUrl" :alt="lec.title" loading="lazy"/></div>
        </article>
      </div>
    </section>
    <section v-if="independent.length" class="section"><h3 class="section-title">독립 특강</h3><div class="grid"><article v-for="lec in independent" :key="lec.id" class="lecture"><img v-if="lec.imageUrl" :src="lec.imageUrl" :alt="lec.title" loading="lazy"/><strong>{{lec.title}}</strong><p>{{day(lec.dateTime)}} · {{lec.instructor}}</p></article></div></section>
  </section>
</template>
<script setup>
import {ref,computed,onMounted} from "vue";
import {loadGallery} from "@/lib/publicGallery";
const exhibitions=ref([]),lectures=ref([]),error=ref("");
const formatter=new Intl.DateTimeFormat("sv-SE",{timeZone:"Asia/Seoul",year:"numeric",month:"2-digit",day:"2-digit"});
function day(value){if(!value)return "";const d=new Date(value);return Number.isFinite(d.getTime())?formatter.format(d):""}
function matches(ex,lec){const d=day(lec.dateTime),s=day(ex.startDate),e=day(ex.endDate);return !!d&&!!s&&s<=d&&(!e||d<=e)}
function related(ex){return lectures.value.filter(l=>matches(ex,l))}
const independent=computed(()=>lectures.value.filter(l=>!exhibitions.value.some(ex=>matches(ex,l))));
const groups=computed(()=>{const years=new Map();for(const e of [...exhibitions.value].sort((a,b)=>day(b.startDate).localeCompare(day(a.startDate)))){const y=day(e.startDate).slice(0,4);if(!y)continue;if(!years.has(y))years.set(y,[]);years.get(y).push(e)}return [...years].map(([title,rows])=>({title,rows}))});
onMounted(async()=>{try{const data=await loadGallery();exhibitions.value=data.exhibitions.filter(x=>!x.deleted);lectures.value=data.lectures.filter(x=>!x.deleted).sort((a,b)=>String(a.dateTime).localeCompare(String(b.dateTime)));}catch(e){error.value="전시 자료를 불러오지 못했습니다."}});
</script>
<style scoped>
.exhibitions {
  display: flex;
  flex-direction: column;
  gap: 64px;
}

.page-title {
  font-size: 22px;
  font-weight: 600;
}

.section {
  display: flex;
  flex-direction: column;
  gap: 20px;
}

.section-title {
  font-size: 16px;
  font-weight: 600;
}

.grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(200px, 1fr));
  gap: 24px;
}

.poster-placeholder {
  width: 100%;
  aspect-ratio: 3 / 4;
  background: #f2f2f2;
  margin-bottom: 10px;
}

.poster-title {
  font-size: 14px;
  margin-bottom: 4px;
}

.poster-period {
  font-size: 12px;
  color: #777;
}

.archive {
  opacity: 0.75;
}
.poster-image,.lecture img{width:100%;height:auto;display:block;object-fit:contain}.lecture{margin-top:12px;padding:10px;border:1px solid #e5e5e5;border-radius:6px;font-size:13px}.lecture p{font-size:12px;color:#777}
.page-title{font-size:36px;font-weight:500}.archive-label{font-size:12px;letter-spacing:.2em;color:#666}.section-title{font-size:25px;font-weight:400;border-bottom:1px solid #ddd;padding-bottom:12px}.grid{grid-template-columns:repeat(auto-fill,minmax(180px,1fr));gap:32px}.poster-title{margin-top:12px}.lecture{border:0;border-top:1px solid #ddd;padding:10px 0;border-radius:0}@media(max-width:640px){.grid{grid-template-columns:repeat(2,minmax(0,1fr));gap:18px}}
</style>
