<template>
<section class="online"><header><h2>영선 추천 기획전</h2></header><p v-if="error">추천 작품을 불러오지 못했습니다.</p>
<div class="shows"><article v-for="e in shows" :key="e.id"><small>{{e.period}}</small><h3>{{e.title}}</h3><div class="stage"><Transition name="slide"><figure v-if="e.works.length" :key="current(e).id"><img v-if="current(e).image" :src="current(e).image" :alt="current(e).title"/><figcaption>{{current(e).title}}<small>{{current(e).artist}}</small></figcaption></figure></Transition></div></article></div>
</section>
</template>
<script setup>
import {ref,onMounted,onBeforeUnmount} from 'vue';
import {loadOnlineExhibitions} from '@/lib/onlineExhibitions';
const shows=ref([]),error=ref(false),offset=ref(Math.floor(Date.now()/10000));let timer;
function syncRotation(){clearTimeout(timer);const now=Date.now();offset.value=Math.floor(now/10000);timer=setTimeout(syncRotation,10000-now%10000)}
function current(e){return e.works[offset.value%e.works.length]}
onMounted(async()=>{syncRotation();document.addEventListener('visibilitychange',syncRotation);window.addEventListener('pageshow',syncRotation);try{shows.value=await loadOnlineExhibitions()}catch{error.value=true}});
onBeforeUnmount(()=>{clearTimeout(timer);document.removeEventListener('visibilitychange',syncRotation);window.removeEventListener('pageshow',syncRotation)});
</script>
<style scoped>
.online{margin:48px 0;border-top:1px solid #d9d7d0;padding-top:28px}.online h2{font-size:28px;font-weight:500;margin:8px 0 24px}.shows{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:32px}.online article{min-width:0}.online small{color:#686b65;font-size:12px}.online h3{font-size:21px;font-weight:500;margin:8px 0 16px}.stage{position:relative;overflow:hidden;height:330px}.stage figure{position:absolute;inset:0;margin:0;display:flex;flex-direction:column;align-items:center;gap:10px}.stage img{display:block;width:100%;height:270px;object-fit:contain}.stage figcaption{text-align:center;font-size:14px;max-width:100%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.stage figcaption small{display:block;margin-top:4px}.slide-enter-active,.slide-leave-active{transition:transform .9s cubic-bezier(.45,0,.25,1),opacity .9s ease}.slide-enter-from{transform:translateX(100%);opacity:0}.slide-leave-to{transform:translateX(-100%);opacity:0}@media(max-width:640px){.shows{grid-template-columns:minmax(0,1fr);gap:28px}.stage{height:300px}.stage img{height:240px}.online h3{font-size:16px}.stage figcaption{font-size:12px}}@media(prefers-reduced-motion:reduce){.slide-enter-active,.slide-leave-active{transition:opacity .15s}.slide-enter-from,.slide-leave-to{transform:none}}
</style>