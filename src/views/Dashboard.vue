<script setup lang="ts">
import { ref } from "vue";
import { resources, resourceKeys } from "../resources";
import { stripeCount } from "../useStripe";
import { usePolling } from "../usePolling";
import PollingControls from "../components/PollingControls.vue";

type CountState = number | "unsupported" | "loading";
const counts = ref<Record<string, CountState>>(
  Object.fromEntries(resourceKeys.map((k) => [k, "loading"]))
);

async function refreshCounts() {
  await Promise.all(
    resourceKeys.map(async (key) => {
      const result = await stripeCount(resources[key].endpoint);
      counts.value[key] = result;
    })
  );
}

const { paused, lastTick, togglePaused, tick } = usePolling(refreshCounts, {
  intervalMs: 5000,
});
</script>

<template>
  <div class="p-6 max-w-6xl">
    <header class="flex items-center justify-between mb-6">
      <div>
        <h1 class="text-xl font-semibold text-slate-900">Dashboard</h1>
        <p class="text-sm text-slate-500">
          Live counts of every resource type localstripe knows about.
        </p>
      </div>
      <PollingControls
        :paused="paused"
        :last-tick="lastTick"
        @toggle="togglePaused"
        @refresh="tick"
      />
    </header>

    <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
      <router-link
        v-for="key in resourceKeys"
        :key="key"
        :to="`/resources/${key}`"
        class="block rounded-lg border border-slate-200 bg-white p-4 hover:border-slate-300 hover:shadow-sm transition"
      >
        <div class="flex items-center gap-2">
          <span class="text-xl">{{ resources[key].icon }}</span>
          <span class="text-sm font-medium text-slate-900">{{
            resources[key].label
          }}</span>
        </div>
        <div class="mt-2">
          <template v-if="counts[key] === 'loading'">
            <span class="text-xs text-slate-400">…</span>
          </template>
          <template v-else-if="counts[key] === 'unsupported'">
            <span class="text-xs text-slate-400">not supported</span>
          </template>
          <template v-else>
            <span class="text-2xl font-semibold text-slate-900">{{
              counts[key]
            }}</span>
            <span class="ml-1 text-xs text-slate-500">objects</span>
          </template>
        </div>
      </router-link>
    </div>
  </div>
</template>
