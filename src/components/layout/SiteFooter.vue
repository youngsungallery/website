<template>
<footer class="site-footer"><div class="footer-inner">
<div class="footer-info"><strong>영선갤러리</strong><p>경기 수원시 영통구 덕영대로 1471번길 59, 2층</p><p>031-203-1089</p></div>
<nav class="footer-actions" aria-label="갤러리 안내">
<a href="tel:0312031089"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true"><path d="M22 16.9v3a2 2 0 0 1-2.2 2A19.8 19.8 0 0 1 3.1 5.2 2 2 0 0 1 5.1 3h3a2 2 0 0 1 2 1.7l.5 3a2 2 0 0 1-.6 2.1L8.7 11a16 16 0 0 0 4.3 4.3l1.2-1.3a2 2 0 0 1 2.1-.6l3 .5a2 2 0 0 1 2.7 3z"/></svg><span>전화</span></a>
<a href="https://map.naver.com/v5/search/경기%20수원시%20영통구%20덕영대로%201471번길%2059" target="_blank" rel="noopener noreferrer"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true"><path d="M20 10c0 6-8 12-8 12S4 16 4 10a8 8 0 1 1 16 0Z"/><circle cx="12" cy="10" r="2.5"/></svg><span>지도</span></a>
<a href="https://open.kakao.com/o/gNPhwidf" target="_blank" rel="noopener noreferrer"><img src="/kakaotalk.png" alt=""/><span>카카오톡</span></a>
<a href="https://www.youtube.com/@영선갤러리" target="_blank" rel="noopener noreferrer"><img src="/youtube.png" alt=""/><span>유튜브</span></a>
</nav></div>
<div class="footer-bottom"><span>© Youngsun Gallery</span><span class="clock">{{kstDate}} {{kstClock}}</span><button v-if="desktopAdmin" type="button" class="admin-link" @click="handleAdminClick">{{adminLink.label}}</button></div>
</footer>
</template>
<script setup>
import { ref, computed, onMounted, onBeforeUnmount } from "vue";
import { useRoute, useRouter } from "vue-router";

import { isDesktopAdminDevice } from "@/router";

const desktopAdmin = isDesktopAdminDevice();
const route = useRoute();
const router = useRouter();

/* 관리자 페이지 여부 */
const isAdmin = computed(() => route.path.startsWith("/admin"));

/* 버튼 텍스트 */
const adminLink = computed(() => {
  return isAdmin.value
    ? { label: "사이트로 나가기", to: { path: "/" } }
    : { label: "관리자접속", to: { path: "/admin" } };
});

/* 사이트 이동은 관리자 로그인 상태를 유지한다. */
function handleAdminClick() {
  if (isAdmin.value) return router.replace(adminLink.value.to);
  return router.push(adminLink.value.to);
}

/* KST 시간 */
const kstDate = ref("");
const kstClock = ref("");

function updateKST() {
  const now = new Date();

  const dateFmt = new Intl.DateTimeFormat("ko-KR", {
    timeZone: "Asia/Seoul",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  });

  const timeFmt = new Intl.DateTimeFormat("ko-KR", {
    timeZone: "Asia/Seoul",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  });

  const d = dateFmt.formatToParts(now);
  const t = timeFmt.formatToParts(now);
  const get = (p, type) => p.find((x) => x.type === type)?.value;

  kstDate.value = `${get(d, "year")}.${get(d, "month")}.${get(d, "day")}`;
  kstClock.value = `${get(t, "hour")}:${get(t, "minute")}`;
}

let timer;
onMounted(() => {
  updateKST();
  timer = setInterval(updateKST, 30000);
});
onBeforeUnmount(() => clearInterval(timer));
</script>
<style scoped>
.site-footer{border-top:1px solid #dedcd5;background:#faf9f6;padding:30px 24px 18px;color:#263b32}.footer-inner,.footer-bottom{max-width:1320px;margin:auto;display:flex;align-items:center;justify-content:space-between;gap:24px}.footer-info strong{font-size:18px;font-weight:600}.footer-info p{font-size:13px;color:#62645e;margin:7px 0;line-height:1.5}.footer-actions{display:grid;grid-template-columns:repeat(4,minmax(58px,1fr));gap:12px}.footer-actions a{display:flex;flex-direction:column;align-items:center;justify-content:center;gap:7px;min-height:58px;padding:6px;color:inherit;text-decoration:none;font-size:12px;border-radius:6px}.footer-actions a:hover,.footer-actions a:focus-visible{background:#eeede7}.footer-actions svg,.footer-actions img{width:23px;height:23px;object-fit:contain}.footer-bottom{border-top:1px solid #dedcd5;margin-top:22px;padding-top:14px;font-size:11px;color:#777;gap:12px;flex-wrap:wrap}.clock{font-variant-numeric:tabular-nums}.admin-link{background:none;border:0;color:#777;font:inherit;cursor:pointer;padding:4px}@media(max-width:640px){.site-footer{padding:24px 16px 16px}.footer-inner{flex-direction:column;align-items:stretch;gap:12px}.footer-actions{gap:6px}.footer-bottom{margin-top:16px}}
</style>