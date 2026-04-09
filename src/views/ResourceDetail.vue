<script setup lang="ts">
import { computed, watch } from "vue";
import { useRouter } from "vue-router";
import { useStripeGet, stripeDelete } from "../useStripe";
import { resources } from "../resources";
import JsonTree from "../components/JsonTree.vue";

const props = defineProps<{ type: string; id: string }>();
const router = useRouter();

const config = computed(() => resources[props.type]);
const get = useStripeGet(config.value?.endpoint ?? "", props.id);

function load() {
  if (config.value) get.fetch();
}
load();

watch(() => [props.type, props.id], load);

async function onDelete() {
  if (!config.value) return;
  if (!confirm(`Delete ${props.id}?`)) return;
  try {
    await stripeDelete(config.value.endpoint, props.id);
    router.push(`/resources/${props.type}`);
  } catch (e: any) {
    alert(`Delete failed: ${e.message ?? e}`);
  }
}
</script>

<template>
  <div class="p-6 max-w-4xl">
    <template v-if="!config">
      <div class="text-sm text-red-600">Unknown resource: {{ type }}</div>
    </template>

    <template v-else>
      <header class="flex items-center justify-between mb-4">
        <div>
          <router-link
            :to="`/resources/${type}`"
            class="text-xs text-slate-500 hover:underline"
            >&larr; back to {{ config.label }}</router-link
          >
          <h1 class="text-xl font-semibold text-slate-900 font-mono">
            {{ id }}
          </h1>
        </div>
        <button
          type="button"
          class="text-xs px-3 py-1.5 rounded border border-red-200 bg-red-50 text-red-700 hover:bg-red-100"
          @click="onDelete"
        >
          Delete
        </button>
      </header>

      <div
        v-if="get.error.value"
        class="mb-3 rounded border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700"
      >
        {{ get.error.value }}
      </div>

      <div
        v-if="get.data.value"
        class="rounded-lg border border-slate-200 bg-white p-4"
      >
        <JsonTree :value="get.data.value" />
      </div>
      <div v-else-if="get.loading.value" class="text-sm text-slate-400">
        Loading…
      </div>
    </template>
  </div>
</template>
