<script setup lang="ts">
import { resources, resourceKeys } from "../resources";
import { stripeFlushAll } from "../useStripe";

async function flush() {
  if (
    !confirm(
      "Wipe ALL data in localstripe? This calls DELETE /_config/data and cannot be undone."
    )
  )
    return;
  try {
    await stripeFlushAll();
    // Force a hard reload so every cached view picks up the empty state.
    window.location.reload();
  } catch (e: any) {
    alert(`Failed to flush: ${e.message ?? e}`);
  }
}
</script>

<template>
  <aside
    class="w-60 shrink-0 border-r border-slate-200 bg-white flex flex-col"
  >
    <div class="px-4 py-4 border-b border-slate-200">
      <div class="text-sm font-semibold text-slate-900">localstripe</div>
      <div class="text-xs text-slate-500">admin</div>
    </div>

    <nav class="flex-1 overflow-y-auto py-2 text-sm">
      <router-link
        to="/"
        class="flex items-center gap-2 px-4 py-2 hover:bg-slate-100"
        active-class="bg-slate-100 font-medium"
        exact-active-class="bg-slate-100 font-medium"
      >
        <span>🏠</span>
        <span>Dashboard</span>
      </router-link>

      <router-link
        to="/webhooks"
        class="flex items-center gap-2 px-4 py-2 hover:bg-slate-100"
        active-class="bg-slate-100 font-medium"
      >
        <span>🪝</span>
        <span>Webhooks</span>
      </router-link>

      <div class="px-4 pt-4 pb-1 text-[11px] uppercase tracking-wide text-slate-400">
        Resources
      </div>

      <router-link
        v-for="key in resourceKeys"
        :key="key"
        :to="`/resources/${key}`"
        class="flex items-center gap-2 px-4 py-2 hover:bg-slate-100"
        active-class="bg-slate-100 font-medium"
      >
        <span>{{ resources[key].icon }}</span>
        <span>{{ resources[key].label }}</span>
      </router-link>
    </nav>

    <div class="p-3 border-t border-slate-200">
      <button
        type="button"
        class="w-full text-xs px-3 py-2 rounded bg-red-50 text-red-700 hover:bg-red-100 border border-red-200"
        @click="flush"
      >
        Flush all data
      </button>
    </div>
  </aside>
</template>
