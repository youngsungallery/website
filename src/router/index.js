// FILE: src/router/index.js
import { createRouter, createWebHistory } from "vue-router";
import { getAdminSession, logoutAdmin } from "@/lib/googleAuth";
import HomePage from "@/pages/HomePage.vue";

export function isDesktopAdminDevice() {
  const ua = navigator.userAgent || "";
  if (navigator.userAgentData?.mobile || /Android|iPhone|iPad|iPod|Mobile|Tablet|Windows Phone|Silk|Kindle/i.test(ua)) return false;
  if (/Macintosh|MacIntel/i.test(ua + " " + navigator.platform) && navigator.maxTouchPoints > 1) return false;
  return /Windows NT|Macintosh|Linux|CrOS/i.test(ua);
}

const isGithubHost = window.location.hostname === "youngsungallery.github.io";
const routes = [
  { path: "/", component: HomePage },
  { path: "/exhibitions", component: () => import("@/pages/ExhibitionsPage.vue") },
  { path: "/works", component: () => import("@/pages/CollectionPage.vue") },
  { path: "/lectures", component: () => import("@/pages/LecturesPage.vue") },
  { path: "/admin/login", component: () => import("@/pages/admin/AdminLoginPage.vue") },
  { path: "/admin", component: () => import("@/pages/AdminPage.vue"), meta: { requiresAdmin: true } },
  { path: "/admin/exhibitions", redirect: { path: "/admin", query: { section: "exhibitions" } } },
  { path: "/admin/lectures", redirect: { path: "/admin", query: { section: "lectures" } } },
  { path: "/admin/works", redirect: { path: "/admin", query: { section: "works" } } },
  { path: "/admin/inquiries", redirect: "/admin" },
];

if (!isGithubHost) {
  routes.push({
    path: "/website/:rest(.*)*",
    redirect: (to) => ({ path: "/" + (Array.isArray(to.params.rest) ? to.params.rest.join("/") : to.params.rest || ""), query: to.query, hash: to.hash }),
  });
}

const router = createRouter({
  history: createWebHistory(isGithubHost ? "/website/" : import.meta.env.BASE_URL),
  routes,
});

router.beforeEach(async (to) => {
  if (/^\/admin(?:\/|$)/i.test(to.path) && !isDesktopAdminDevice()) return "/";
  if (!to.meta.requiresAdmin && to.path !== "/admin/login") return true;
  const session = await getAdminSession();
  if (to.path === "/admin/login") return session ? "/admin" : true;
  if (!session) return { path: "/admin/login", query: { redirect: to.fullPath } };
  return true;
});

let expiryTimer;
router.afterEach(async (to, _from, failure) => {
  if (failure) return;
  clearTimeout(expiryTimer);
  if (!to.meta.requiresAdmin) return;
  const session = await getAdminSession();
  if (router.currentRoute.value.fullPath !== to.fullPath) return;
  const expire = () => {
    logoutAdmin();
    if (router.currentRoute.value.meta.requiresAdmin) router.replace("/admin/login");
  };
  if (!session) expire();
  else expiryTimer = setTimeout(expire, Math.max(0, session.expiresAt - Date.now()));
});

export default router;
