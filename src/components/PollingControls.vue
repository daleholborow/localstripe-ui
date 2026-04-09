<script setup lang="ts">
const props = defineProps<{
  paused: boolean;
  lastTick: Date | null;
}>();

const emit = defineEmits<{ (e: "toggle"): void; (e: "refresh"): void }>();

function formatTime(d: Date | null): string {
  if (!d) return "never";
  return d.toLocaleTimeString();
}
</script>

<template>
  <div class="flex items-center gap-2 text-xs text-slate-500">
    <span
      class="inline-block w-2 h-2 rounded-full"
      :class="props.paused ? 'bg-slate-300' : 'bg-emerald-500 animate-pulse'"
      :title="props.paused ? 'Paused' : 'Live'"
    ></span>
    <span>
      {{ props.paused ? "paused" : "live" }} · last
      {{ formatTime(props.lastTick) }}
    </span>
    <button
      type="button"
      class="px-2 py-1 rounded border border-slate-200 hover:bg-slate-100"
      @click="emit('toggle')"
    >
      {{ props.paused ? "Resume" : "Pause" }}
    </button>
    <button
      type="button"
      class="px-2 py-1 rounded border border-slate-200 hover:bg-slate-100"
      @click="emit('refresh')"
    >
      Refresh
    </button>
  </div>
</template>
