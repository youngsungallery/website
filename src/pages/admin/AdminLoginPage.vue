<!-- FILE: src/pages/admin/AdminLoginPage.vue -->
<template>
  <section class="admin-login">
    <header class="page-head">
      <h2 class="page-title">관리자 로그인</h2>
      <p class="page-desc">Google 계정으로 로그인합니다.</p>
    </header>
    <div ref="buttonHost" class="google-signin" :aria-busy="loading"></div>
    <p v-if="loading" class="page-desc">로그인 확인 중…</p>
    <p v-if="error" class="error" role="alert">{{ error }}</p>
    <button v-if="loadFailed" class="google-btn" type="button" @click="setupButton">다시 시도</button>
  </section>
</template>

<script setup>
import { ref, onMounted, onBeforeUnmount } from "vue";
import { useRoute, useRouter } from "vue-router";
import { mountGoogleButton, acceptGoogleCredential, logoutAdmin } from "@/lib/googleAuth";

const router = useRouter();
const route = useRoute();
const buttonHost = ref(null);
const loading = ref(false);
const loadFailed = ref(false);
const error = ref("");
let dispose = null;
let alive = true;

async function handleCredential(token) {
  if (!alive || loading.value) return;
  loading.value = true;
  error.value = "";
  try {
    await acceptGoogleCredential(token);
    if (!alive) { logoutAdmin(); return; }
    const target = typeof route.query.redirect === "string" ? route.query.redirect : "/admin";
    const resolved = router.resolve(target);
    await router.replace(resolved.meta.requiresAdmin ? resolved.fullPath : "/admin");
  } catch (e) {
    logoutAdmin();
    if (alive) error.value = e?.message || "로그인에 실패했습니다.";
  } finally {
    if (alive) loading.value = false;
  }
}

async function setupButton() {
  if (!buttonHost.value) return;
  error.value = "";
  loadFailed.value = false;
  try {
    dispose?.();
    const cleanup = await mountGoogleButton(buttonHost.value, handleCredential);
    if (!alive) cleanup();
    else dispose = cleanup;
  } catch (e) {
    if (alive) {
      error.value = e?.message || "Google 로그인 버튼을 불러오지 못했습니다.";
      loadFailed.value = true;
    }
  }
}

onMounted(setupButton);
onBeforeUnmount(() => {
  alive = false;
  dispose?.();
});
</script>

<style scoped>
.admin-login {
  display: flex;
  flex-direction: column;
  gap: 18px;
  max-width: 420px;
  margin: 0 auto;
}

.page-title {
  font-size: 22px;
  font-weight: 600;
  margin-bottom: 8px;
}

.page-desc {
  font-size: 13px;
  color: #666;
  margin: 0;
}

.google-signin[aria-busy="true"] {
  pointer-events: none;
  opacity: 0.6;
}

.google-btn {
  padding: 12px 14px;
  border-radius: 10px;
  border: 1px solid rgba(0, 0, 0, 0.12);
  background: #111;
  color: #fff;
  cursor: pointer;
}

.google-btn:disabled {
  opacity: 0.6;
  cursor: not-allowed;
}

.error {
  font-size: 12px;
  color: #b00020;
  margin: 0;
}
</style>
