<script setup lang="ts">
import { computed, watch } from "vue";
import { useStripeList, stripeDelete } from "../useStripe";
import { resources } from "../resources";
import { usePolling } from "../usePolling";
import PollingControls from "../components/PollingControls.vue";

const props = defineProps<{ type: string }>();

const config = computed(() => resources[props.type]);

const list = useStripeList<Record<string, unknown>>(
  config.value?.endpoint ?? ""
);

async function refresh() {
  if (!config.value) return;
  await list.fetch();
}

const { paused, lastTick, togglePaused, tick } = usePolling(refresh, {
  intervalMs: 3000,
});

// Re-fetch when navigating between resource types in the same component instance.
watch(
  () => props.type,
  () => {
    if (config.value) refresh();
  }
);

async function onDelete(id: string) {
  if (!config.value) return;
  if (!confirm(`Delete ${id}?`)) return;
  try {
    await stripeDelete(config.value.endpoint, id);
    await refresh();
  } catch (e: any) {
    alert(`Delete failed: ${e.message ?? e}`);
  }
}

function formatCell(row: Record<string, unknown>, key: string): string {
  const v = row[key];
  if (v == null) return "";
  if (key === "created" && typeof v === "number") {
    return new Date(v * 1000).toLocaleString();
  }
  if (typeof v === "object") return JSON.stringify(v);
  return String(v);
}
</script>

<template>
  <div class="p-6">
    <template v-if="!config">
      <div class="text-sm text-red-600">Unknown resource: {{ type }}</div>
    </template>

    <template v-else>
      <header class="flex items-center justify-between mb-4">
        <div>
          <h1 class="text-xl font-semibold text-slate-900 flex items-center gap-2">
            <span>{{ config.icon }}</span>
            {{ config.label }}
          </h1>
          <p class="text-sm text-slate-500">
            {{ list.data.value.length }} object{{
              list.data.value.length === 1 ? "" : "s"
            }}
          </p>
        </div>
        <PollingControls
          :paused="paused"
          :last-tick="lastTick"
          @toggle="togglePaused"
          @refresh="tick"
        />
      </header>

      <div
        v-if="list.error.value"
        class="mb-3 rounded border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700"
      >
        {{ list.error.value }}
      </div>

      <div class="rounded-lg border border-slate-200 bg-white overflow-hidden">
        <table class="w-full text-sm">
          <thead class="bg-slate-50 text-xs uppercase text-slate-500">
            <tr>
              <th
                v-for="col in config.listColumns"
                :key="col.key"
                class="text-left px-3 py-2 font-medium"
              >
                {{ col.label }}
              </th>
              <th class="text-right px-3 py-2 font-medium w-20">Actions</th>
            </tr>
          </thead>
          <tbody>
            <tr
              v-for="row in list.data.value"
              :key="String(row.id)"
              class="border-t border-slate-100 hover:bg-slate-50"
            >
              <td
                v-for="(col, i) in config.listColumns"
                :key="col.key"
                class="px-3 py-2 align-top"
                :class="{ 'font-mono text-xs': i === 0 }"
              >
                <router-link
                  v-if="i === 0"
                  :to="`/resources/${type}/${row.id}`"
                  class="text-blue-600 hover:underline"
                >
                  {{ formatCell(row, col.key) }}
                </router-link>
                <template v-else>{{ formatCell(row, col.key) }}</template>
              </td>
              <td class="px-3 py-2 text-right">
                <button
                  type="button"
                  class="text-xs text-red-600 hover:underline"
                  @click="onDelete(String(row.id))"
                >
                  Delete
                </button>
              </td>
            </tr>
            <tr v-if="!list.loading.value && list.data.value.length === 0">
              <td
                :colspan="config.listColumns.length + 1"
                class="px-3 py-6 text-center text-sm text-slate-400"
              >
                No {{ config.label.toLowerCase() }} yet.
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </template>
  </div>
</template>
