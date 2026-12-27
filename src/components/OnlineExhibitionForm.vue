<template>
<section class="online-form">
<h2>온라인 전시</h2>
<p class="muted">특별기획전 추천 및 구성 초안</p>
<form @submit.prevent="preview=true">
<label>기존 전시 연계<select v-model="linked" @change="selectExhibition"><option value="">독립 기획전</option><option v-for="e in exhibitions" :key="e.id" :value="e.id">{{e.title}}</option></select></label><img v-if="poster" :src="poster" alt="연계 전시 포스터" style="max-height:180px;max-width:100%;object-fit:contain"/>
<div class="fields">
<label>전시명<input v-model.trim="title" required/></label>
<label>부제<input v-model.trim="subtitle"/></label>
<label>시작일<input type="date" v-model="start"/></label>
<label>종료일<input type="date" v-model="end" :min="start||undefined"/></label>
<label class="wide">기획 의도<textarea v-model="description" rows="4"/></label>
</div>
<h3>전시 작품 선택 · {{selected.length}}점</h3>
<input v-model="query" type="search" placeholder="작품명, 작가명, 코드 검색"/>
<div class="picker"><button type="button" v-for="w in filtered" :key="w.id" :class="{chosen:selected.includes(w.id)}" @click="toggle(w.id)"><img :src="w.image" alt="" loading="lazy"/><span>{{w.title}}<small>{{w.artist}} · {{w.id}}</small></span><span>{{selected.includes(w.id)?'선택됨':'선택'}}</span></button></div>
<h3>선택 작품 및 순서</h3>
<div v-for="(w,i) in chosen" :key="w.id" class="chosen-row"><img :src="w.image" alt=""/><span>{{i+1}}. {{w.title}} · {{w.artist}}</span><button type="button" :disabled="i===0" @click="move(i,-1)">↑</button><button type="button" :disabled="i===chosen.length-1" @click="move(i,1)">↓</button><button type="button" @click="toggle(w.id)">제외</button></div>
<label>대표 작품<select v-model="cover"><option value="">첫 번째 작품</option><option v-for="w in chosen" :key="w.id" :value="w.id">{{w.title}} · {{w.artist}}</option></select></label>
<button type="submit" :disabled="!selected.length">기획안 미리보기</button>
</form>
<section v-if="preview" class="preview"><h3>{{title}}</h3><p>{{subtitle}}</p><p>{{start}} ~ {{end}}</p><p>{{description}}</p><img v-if="representative" :src="representative.image" alt="대표 작품"/><p>선택 작품 {{chosen.length}}점</p></section>
<p class="muted">현재는 기획 폼 및 미리보기 단계입니다. 저장 및 홈페이지 공개는 아직 연결되지 않았습니다.</p>
</section>
</template>
<script setup>
import {ref,computed} from 'vue';
const props=defineProps({works:{type:Array,default:()=>[]},exhibitions:{type:Array,default:()=>[]}});
const title=ref(''),subtitle=ref(''),start=ref(''),end=ref(''),description=ref(''),query=ref(''),selected=ref([]),cover=ref(''),preview=ref(false);
const linked=ref("");const poster=computed(()=>props.exhibitions.find(e=>e.id===linked.value)?.image);function selectExhibition(){const e=props.exhibitions.find(e=>e.id===linked.value);if(e)title.value=e.title||""}
const filtered=computed(()=>props.works.filter(w=>[w.title,w.artist,w.id].some(v=>String(v??'').toLowerCase().includes(query.value.trim().toLowerCase()))));
const chosen=computed(()=>selected.value.map(id=>props.works.find(w=>w.id===id)).filter(Boolean));
const representative=computed(()=>chosen.value.find(w=>w.id===cover.value)||chosen.value[0]);
function toggle(id){if(selected.value.includes(id)){selected.value=selected.value.filter(v=>v!==id);if(cover.value===id)cover.value=''}else selected.value.push(id)}
function move(i,d){const j=i+d;if(j<0||j>=selected.value.length)return;const a=[...selected.value];[a[i],a[j]]=[a[j],a[i]];selected.value=a}
</script>
<style scoped>
.online-form{background:white;border:1px solid #ddd;padding:24px}.fields{display:grid;grid-template-columns:1fr 1fr;gap:12px}.wide{grid-column:1/-1}label{display:flex;flex-direction:column;gap:6px;margin-bottom:12px}input,textarea,select,button{font:inherit;padding:9px;border:1px solid #ccc;background:white;color:inherit;box-sizing:border-box}button{cursor:pointer}button:disabled{opacity:.4;cursor:default}.picker{max-height:360px;overflow:auto;display:grid;grid-template-columns:repeat(auto-fill,minmax(220px,1fr));gap:6px;margin:12px 0}.picker button,.chosen-row{display:flex;align-items:center;gap:8px;text-align:left}.picker img,.chosen-row img{width:48px;height:48px;object-fit:contain}.picker span:nth-child(2),.chosen-row span{flex:1}.picker small{display:block;color:#777}.chosen{background:#e8eee8;border-color:#263b32}.chosen-row{padding:6px;border-bottom:1px solid #eee}.preview{margin-top:20px;border-top:1px solid #ccc}.preview img{max-width:100%;max-height:350px;object-fit:contain}.muted{color:#777;font-size:13px}
</style>