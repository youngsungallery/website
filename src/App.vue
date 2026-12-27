<template>
  <div v-if="isAdmin" class="admin-layout">
    <header class="admin-header">
      <RouterLink to="/admin" class="admin-brand">YOUNGSUN GALLERY <small>ADMINISTRATION</small></RouterLink>
      <nav aria-label="관리자 상단 메뉴">
        <RouterLink to="/">홈페이지</RouterLink>
        <button v-if="route.meta.requiresAdmin" @click="signOut">로그아웃</button>
      </nav>
    </header>
    <main class="admin-main"><RouterView /></main>
  </div>
  <MainLayout v-else><RouterView /></MainLayout>
</template>
<script setup>
import { computed } from "vue";
import { useRoute, useRouter } from "vue-router";
import MainLayout from "@/components/layout/MainLayout.vue";
import { logoutAdmin } from "@/lib/googleAuth";
const route=useRoute(),router=useRouter();
const isAdmin=computed(()=>/^\/admin(?:\/|$)/i.test(route.path));
function signOut(){logoutAdmin();router.replace("/admin/login")}
</script>
<style scoped>
.admin-layout{min-height:100vh;background:#f7f7f2;color:#263b32}
.admin-header{position:sticky;top:0;z-index:30;display:flex;align-items:center;justify-content:space-between;gap:20px;padding:16px 28px;background:#263b32;color:white}
.admin-brand{color:white;text-decoration:none;font-size:17px;letter-spacing:1px;font-weight:600}
.admin-brand small{display:block;font-size:10px;letter-spacing:2px;color:#b6c8bc;margin-top:4px}
.admin-header nav{display:flex;align-items:center;gap:18px}
.admin-header nav a,.admin-header button{color:white;font:inherit;font-size:13px;text-decoration:none;background:transparent;border:0;cursor:pointer;padding:8px}
.admin-main{width:100%;box-sizing:border-box;padding:12px 24px 32px}
.admin-main :deep(.manager>.top .brand),.admin-main :deep(.manager>.top .actions button:last-child){display:none}
.admin-main :deep(.manager>.top){justify-content:flex-end;padding:0 0 12px}
.admin-main :deep(.sidebar){top:86px}
.admin-main :deep(.admin-login){margin:80px auto;padding:30px;background:white;border:1px solid #e4e6df;border-radius:14px}
</style>

<style>
/* Keep scrolling available while hiding native scrollbar tracks. */
html, body, * { scrollbar-width: none; -ms-overflow-style: none; }
html::-webkit-scrollbar, body::-webkit-scrollbar, *::-webkit-scrollbar { display: none; width: 0; height: 0; }
</style>
