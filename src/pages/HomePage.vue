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
              {{ heroExhibition?.title || "현재 전시 제목" }}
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
        </div>
      </div>
    </section>
  </section>
</template>

<script setup>
import { ref, computed, onMounted, onBeforeUnmount } from "vue";
import { formatDuration } from "@/lib/timeCountdown";

const heroExhibition = ref(null);
const nowMs = ref(Date.now());
let tick = null;

onMounted(async () => {
  tick = setInterval(() => {
    nowMs.value = Date.now();
  }, 1000);
  try {
    const response = await fetch(import.meta.env.BASE_URL + "data/home.json");
    if (!response.ok) throw new Error("Home data request failed");
    heroExhibition.value = await response.json();
  } catch (error) {
    console.error("Home exhibition data:", error);
  }
});

onBeforeUnmount(() => {
  if (tick) clearInterval(tick);
  tick = null;
});

const heroPeriod = computed(() => {
  const ex = heroExhibition.value;
  if (!ex) return "";
  return [ex.startDate, ex.endDate].map((date) => date.replaceAll("-", ".")).join(" – ");
});

const currentTimer = computed(() => {
  const ex = heroExhibition.value;
  const inactive = { active: false, label: "", text: "" };
  if (!ex) return inactive;
  const start = Date.parse(ex.startDate + "T00:00:00+09:00");
  const end = Date.parse(ex.endDate + "T23:59:59.999+09:00");
  if (!Number.isFinite(start) || !Number.isFinite(end)) return inactive;
  const upcoming = nowMs.value < start;
  const remaining = (upcoming ? start : end) - nowMs.value;
  if (remaining <= 0) return inactive;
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

</style>
