import { createRouter, createWebHistory, type RouteRecordRaw } from "vue-router";
import Dashboard from "./views/Dashboard.vue";
import ResourceList from "./views/ResourceList.vue";
import ResourceDetail from "./views/ResourceDetail.vue";
import Webhooks from "./views/Webhooks.vue";

const routes: RouteRecordRaw[] = [
  { path: "/", name: "dashboard", component: Dashboard },
  { path: "/webhooks", name: "webhooks", component: Webhooks },
  {
    path: "/resources/:type",
    name: "resource-list",
    component: ResourceList,
    props: true,
  },
  {
    path: "/resources/:type/:id",
    name: "resource-detail",
    component: ResourceDetail,
    props: true,
  },
];

export const router = createRouter({
  history: createWebHistory(),
  routes,
});
