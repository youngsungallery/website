<!-- FILE: src/pages/HomePage.vue -->
<template>
  <section class="home">
    <section class="hero">
      <div class="hero-inner">
        <!-- 전시 메인 포스터 (현 전시만) -->
        <div class="hero-poster">
          <img
            v-if="heroExhibition?.imageUrl"
            class="poster-img"
            :src="heroExhibition.imageUrl"
            :alt="heroExhibition.title || 'Exhibition poster'"
            loading="eager"
            decoding="async"
            referrerpolicy="no-referrer"
          />
          <div v-else class="poster-placeholder">MAIN EXHIBITION POSTER</div>
        </div>

        <!-- 메타 카드 -->
        <div class="hero-meta">
          <div class="meta-card">
            <h2 class="ex-title">
              {{ heroExhibition?.title || (loadError?"전시 정보를 불러오지 못했습니다.":"등록된 진행·예정 전시가 없습니다.") }}
            </h2>

            <!-- 전시는 날짜만 -->
            <p class="ex-period">
              {{ heroPeriod || "—" }}
            </p>

            <!-- ✅ hero 전시 타이머: 진행중이면 마감, 시작 전이면 시작 -->
            <div v-if="currentTimer.active" class="timer-pill">
              <span class="timer-label">{{ currentTimer.label }}</span>
              <span class="timer-time">{{ currentTimer.text }}</span>
            </div>

          </div>
          <section v-if="heroLectures.length" class="hero-lectures"><h3>연계 특강</h3><article v-for="lec in heroLectures" :key="lec.id" class="lecture-card"><img v-if="lec.imageUrl" :src="lec.imageUrl" :alt="lec.title" loading="lazy"/><div><strong>{{lec.title}}</strong><p>{{lec.instructor}}</p><p>{{lectureDate(lec.dateTime)}}</p></div></article></section>
        </div>
      </div>
    </section>
    <OnlineRecommendations/>
  </section>
</template>

<script setup>
import { ref, computed, onMounted, onBeforeUnmount } from "vue";
import OnlineRecommendations from "@/components/OnlineRecommendations.vue";
import { loadGallery } from "@/lib/publicGallery";
import { formatDuration } from "@/lib/timeCountdown";

const exhibitions=ref([]),lectures=ref([]),loadError=ref(false);
const nowMs = ref(Date.now());
let tick = null;
const dateFormat=new Intl.DateTimeFormat("sv-SE",{timeZone:"Asia/Seoul",year:"numeric",month:"2-digit",day:"2-digit"});
function day(v){if(!v)return "";const d=new Date(v);return Number.isFinite(d.getTime())?dateFormat.format(d):""}
const heroExhibition=computed(()=>{
  const today=day(nowMs.value), rows=exhibitions.value.filter(e=>day(e.startDate));
  return rows.filter(e=>day(e.startDate)<=today&&(!day(e.endDate)||day(e.endDate)>=today)).sort((a,b)=>day(b.startDate).localeCompare(day(a.startDate)))[0]||rows.filter(e=>day(e.startDate)>today).sort((a,b)=>day(a.startDate).localeCompare(day(b.startDate)))[0]||null;
});
const heroLectures=computed(()=>{const e=heroExhibition.value;if(!e)return [];return lectures.value.filter(l=>{const d=day(l.dateTime);return d&&d>=day(e.startDate)&&(!day(e.endDate)||d<=day(e.endDate))}).sort((a,b)=>String(a.dateTime).localeCompare(String(b.dateTime)))});
const lectureTime=new Intl.DateTimeFormat("ko-KR",{timeZone:"Asia/Seoul",dateStyle:"medium",timeStyle:"short"});
function lectureDate(v){const d=new Date(v);return Number.isFinite(d.getTime())?lectureTime.format(d):""}


onMounted(async () => {
  tick = setInterval(() => {
    nowMs.value = Date.now();
  }, 1000);
  try {
    const data=await loadGallery();
    exhibitions.value=data.exhibitions.filter(e=>!e.deleted);
    lectures.value=data.lectures.filter(l=>!l.deleted);
  } catch (error) {
    loadError.value=true;console.error("Home exhibition data:", error);
  }
});

onBeforeUnmount(() => {
  if (tick) clearInterval(tick);
  tick = null;
});

const heroPeriod = computed(() => {
  const ex = heroExhibition.value;
  if (!ex) return "";
  return [day(ex.startDate).replaceAll("-", "."),day(ex.endDate).replaceAll("-", ".")||"상설"].join(" – ");
});

const currentTimer = computed(() => {
  const ex = heroExhibition.value;
  const inactive = { active: false, label: "", text: "" };
  if (!ex) return inactive;
  const start = Date.parse(day(ex.startDate) + "T00:00:00+09:00");
  const end = ex.endDate?Date.parse(day(ex.endDate) + "T23:59:59.999+09:00"):Infinity;
  if (!Number.isFinite(start) || Number.isNaN(end)) return inactive;
  const upcoming = nowMs.value < start;
  const remaining = (upcoming ? start : end) - nowMs.value;
  if (!Number.isFinite(remaining)||remaining <= 0) return inactive;
  return {
    active: true,
    label: upcoming ? "전시 시작까지" : "전시 마감까지",
    text: formatDuration(remaining),
  };
});
</script>

<style scoped>
.hero-inner {
  display: grid;
  grid-template-columns: 200px 1fr;
  gap: 28px;
}

/* ✅ 모바일에서 세로로 (포스터 -> 문구) */
@media (max-width: 640px) {
  .hero-inner {
    grid-template-columns: 1fr;
    gap: 16px;
  }

  .hero-poster {
    width: 100%;
  }
}

.hero-poster {
  width: 200px;
  border-radius: 16px;
  overflow: hidden;
}

.poster-img {
  width: 100%;
  height: auto;
  display: block;
  object-fit: contain;
}

.meta-card {
  padding: 18px;
  border-radius: 18px;
  border: 1px solid rgba(0, 0, 0, 0.06);
  background: #fff;
}

.ex-title {
  font-size: 22px;
  font-weight: 800;
}

.ex-period {
  font-size: 13px;
  color: #555;
}

/* 타이머 */
.timer-pill {
  margin-top: 10px;
  display: inline-flex;
  align-items: center;
  gap: 8px;
  padding: 8px 10px;
  border-radius: 999px;
  border: 1px solid rgba(0, 0, 0, 0.10);
  background: rgba(0, 0, 0, 0.03);
  font-size: 12px;
  line-height: 1;
  white-space: nowrap;
}
.timer-label {
  font-weight: 800;
  color: #111;
}
.timer-time {
  font-weight: 800;
  color: #111;
  font-variant-numeric: tabular-nums;
}

.hero-lectures{margin-top:18px}.lecture-card{display:flex;gap:14px;padding:12px 0;border-bottom:1px solid #eee}.lecture-card img{width:85px;object-fit:contain;align-self:flex-start}.lecture-card p{font-size:13px;color:#555;margin:5px 0}
.hero-inner{grid-template-columns:minmax(220px,38%) 1fr;gap:clamp(24px,6vw,84px);align-items:start}.hero-poster{width:100%;border-radius:0}.meta-card{background:transparent;border:0;border-radius:0;padding:24px 0}.ex-title{font-size:clamp(26px,4vw,48px);font-weight:500;line-height:1.25}.ex-period{font-size:15px}.timer-pill{border:0;background:transparent;padding:12px 0;border-radius:0}.hero-lectures{border-top:1px solid #d9d7d0;padding-top:20px}@media(max-width:640px){.hero-inner{grid-template-columns:1fr}.meta-card{padding:0}}
</style>
