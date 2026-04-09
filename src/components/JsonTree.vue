<script setup lang="ts">
import { computed } from "vue";

const props = defineProps<{ value: unknown; depth?: number }>();
const depth = computed(() => props.depth ?? 0);

function typeOf(v: unknown): string {
  if (v === null) return "null";
  if (Array.isArray(v)) return "array";
  return typeof v;
}
</script>

<template>
  <template v-if="typeOf(value) === 'object'">
    <div :style="{ marginLeft: depth === 0 ? '0' : '1rem' }">
      <div
        v-for="(v, k) in value as Record<string, unknown>"
        :key="k as string"
        class="font-mono text-xs leading-6"
      >
        <span class="text-slate-500">{{ k }}:</span>
        <template v-if="typeOf(v) === 'object' || typeOf(v) === 'array'">
          <JsonTree :value="v" :depth="depth + 1" />
        </template>
        <template v-else>
          <span class="ml-1 text-slate-800">{{ JSON.stringify(v) }}</span>
        </template>
      </div>
    </div>
  </template>
  <template v-else-if="typeOf(value) === 'array'">
    <div :style="{ marginLeft: depth === 0 ? '0' : '1rem' }">
      <div
        v-for="(item, i) in value as unknown[]"
        :key="i"
        class="font-mono text-xs leading-6"
      >
        <span class="text-slate-500">[{{ i }}]:</span>
        <template
          v-if="typeOf(item) === 'object' || typeOf(item) === 'array'"
        >
          <JsonTree :value="item" :depth="depth + 1" />
        </template>
        <template v-else>
          <span class="ml-1 text-slate-800">{{ JSON.stringify(item) }}</span>
        </template>
      </div>
    </div>
  </template>
  <template v-else>
    <span class="ml-1 text-slate-800 font-mono text-xs">{{
      JSON.stringify(value)
    }}</span>
  </template>
</template>
