<script setup lang="ts">
import { reactive, ref } from "vue";
import {
  listWebhooks,
  registerWebhook,
  deleteWebhook,
  type WebhookConfig,
} from "../useStripe";
import { usePolling } from "../usePolling";
import PollingControls from "../components/PollingControls.vue";

const webhooks = ref<WebhookConfig[]>([]);
const error = ref<string | null>(null);
const loading = ref(false);

// localstripe's GET /_config/webhooks isn't available on every build,
// so the list view may show "endpoint not exposed". Tracking that lets
// us hide the empty-state confusion when the API just doesn't tell us.
const listSupported = ref(true);

const form = reactive<{
  id: string;
  url: string;
  secret: string;
  events: string;
}>({
  id: "",
  url: "",
  secret: "",
  events: "",
});

async function refresh() {
  loading.value = true;
  error.value = null;
  try {
    const result = await listWebhooks();
    // listWebhooks returns [] both for "no webhooks" and "endpoint not
    // exposed". We can't distinguish the two from outside the helper, but
    // for the purposes of the UI it doesn't matter — newly-registered
    // webhooks (in this session) will appear because PUT mutates state
    // localstripe will return on the subsequent GET.
    webhooks.value = result;
    listSupported.value = true;
  } catch (e: any) {
    error.value = e.message ?? String(e);
    listSupported.value = false;
  } finally {
    loading.value = false;
  }
}

const { paused, lastTick, togglePaused, tick } = usePolling(refresh, {
  intervalMs: 5000,
});

function generateId() {
  return (
    "we_" +
    Math.random().toString(36).slice(2, 10) +
    Math.random().toString(36).slice(2, 6)
  );
}

function generateSecret() {
  return (
    "whsec_" +
    Array.from(
      crypto.getRandomValues(new Uint8Array(24)),
      (b) => b.toString(16).padStart(2, "0")
    ).join("")
  );
}

function resetForm() {
  form.id = "";
  form.url = "";
  form.secret = "";
  form.events = "";
}

async function onRegister(e: Event) {
  e.preventDefault();
  if (!form.url) {
    alert("URL is required");
    return;
  }
  try {
    const id = form.id.trim() || generateId();
    const secret = form.secret.trim() || generateSecret();
    const events = form.events
      .split(/[\s,]+/)
      .map((s) => s.trim())
      .filter(Boolean);
    await registerWebhook({
      id,
      url: form.url.trim(),
      secret,
      events: events.length ? events : undefined,
    });
    resetForm();
    await refresh();
  } catch (err: any) {
    alert(`Failed to register: ${err.message ?? err}`);
  }
}

async function onDelete(id: string) {
  if (!confirm(`Delete webhook ${id}?`)) return;
  try {
    await deleteWebhook(id);
    await refresh();
  } catch (err: any) {
    alert(`Delete failed: ${err.message ?? err}`);
  }
}

async function copy(text: string) {
  try {
    await navigator.clipboard.writeText(text);
  } catch {
    /* clipboard might be blocked — ignore */
  }
}
</script>

<template>
  <div class="p-6 max-w-5xl">
    <header class="flex items-center justify-between mb-4">
      <div>
        <h1 class="text-xl font-semibold text-slate-900 flex items-center gap-2">
          <span>🪝</span> Webhooks
        </h1>
        <p class="text-sm text-slate-500">
          Register URLs that localstripe should POST events to. Wraps
          <code class="font-mono text-xs">/_config/webhooks</code>.
        </p>
      </div>
      <PollingControls
        :paused="paused"
        :last-tick="lastTick"
        @toggle="togglePaused"
        @refresh="tick"
      />
    </header>

    <!-- Register form -->
    <form
      class="mb-6 rounded-lg border border-slate-200 bg-white p-4"
      @submit="onRegister"
    >
      <div class="text-sm font-medium text-slate-900 mb-3">
        Register a webhook
      </div>
      <div class="grid grid-cols-1 md:grid-cols-2 gap-3">
        <label class="block">
          <span class="text-xs text-slate-500">ID (optional)</span>
          <input
            v-model="form.id"
            type="text"
            placeholder="we_auto_generated"
            class="mt-1 w-full rounded border border-slate-200 px-2 py-1.5 text-sm font-mono focus:outline-none focus:ring-1 focus:ring-blue-400"
          />
        </label>
        <label class="block">
          <span class="text-xs text-slate-500">URL *</span>
          <input
            v-model="form.url"
            type="url"
            required
            placeholder="http://localhost:3000/webhooks/stripe"
            class="mt-1 w-full rounded border border-slate-200 px-2 py-1.5 text-sm font-mono focus:outline-none focus:ring-1 focus:ring-blue-400"
          />
        </label>
        <label class="block">
          <span class="text-xs text-slate-500">Signing secret (optional)</span>
          <input
            v-model="form.secret"
            type="text"
            placeholder="whsec_… (auto-generated if blank)"
            class="mt-1 w-full rounded border border-slate-200 px-2 py-1.5 text-sm font-mono focus:outline-none focus:ring-1 focus:ring-blue-400"
          />
        </label>
        <label class="block">
          <span class="text-xs text-slate-500"
            >Events (comma-separated, blank = all)</span
          >
          <input
            v-model="form.events"
            type="text"
            placeholder="customer.created, invoice.paid"
            class="mt-1 w-full rounded border border-slate-200 px-2 py-1.5 text-sm font-mono focus:outline-none focus:ring-1 focus:ring-blue-400"
          />
        </label>
      </div>
      <div class="mt-3 flex items-center gap-2">
        <button
          type="submit"
          class="text-sm px-3 py-1.5 rounded bg-blue-600 text-white hover:bg-blue-700"
        >
          Register
        </button>
        <button
          type="button"
          class="text-sm px-3 py-1.5 rounded border border-slate-200 hover:bg-slate-100"
          @click="resetForm"
        >
          Reset
        </button>
      </div>
    </form>

    <!-- List -->
    <div
      v-if="error"
      class="mb-3 rounded border border-amber-200 bg-amber-50 px-3 py-2 text-sm text-amber-800"
    >
      Could not list webhooks from localstripe ({{ error }}). You can still
      register new ones — older builds of localstripe accept
      <code class="font-mono text-xs">PUT /_config/webhooks/&lt;id&gt;</code>
      but don't expose the GET endpoint.
    </div>

    <div class="rounded-lg border border-slate-200 bg-white overflow-hidden">
      <table class="w-full text-sm">
        <thead class="bg-slate-50 text-xs uppercase text-slate-500">
          <tr>
            <th class="text-left px-3 py-2 font-medium">ID</th>
            <th class="text-left px-3 py-2 font-medium">URL</th>
            <th class="text-left px-3 py-2 font-medium">Events</th>
            <th class="text-left px-3 py-2 font-medium">Secret</th>
            <th class="text-right px-3 py-2 font-medium w-20">Actions</th>
          </tr>
        </thead>
        <tbody>
          <tr
            v-for="hook in webhooks"
            :key="hook.id"
            class="border-t border-slate-100 hover:bg-slate-50"
          >
            <td class="px-3 py-2 font-mono text-xs">{{ hook.id }}</td>
            <td class="px-3 py-2 font-mono text-xs break-all">
              {{ hook.url }}
            </td>
            <td class="px-3 py-2 text-xs">
              <span v-if="!hook.events || hook.events.length === 0" class="text-slate-400"
                >all</span
              >
              <span v-else class="font-mono">{{ hook.events.join(", ") }}</span>
            </td>
            <td class="px-3 py-2">
              <button
                type="button"
                class="text-xs text-blue-600 hover:underline"
                :title="hook.secret"
                @click="copy(hook.secret)"
              >
                copy
              </button>
            </td>
            <td class="px-3 py-2 text-right">
              <button
                type="button"
                class="text-xs text-red-600 hover:underline"
                @click="onDelete(hook.id)"
              >
                Delete
              </button>
            </td>
          </tr>
          <tr v-if="!loading && webhooks.length === 0">
            <td
              colspan="5"
              class="px-3 py-6 text-center text-sm text-slate-400"
            >
              <template v-if="listSupported">No webhooks registered.</template>
              <template v-else
                >localstripe didn't expose a list endpoint — register one above
                to see it appear.</template
              >
            </td>
          </tr>
        </tbody>
      </table>
    </div>
  </div>
</template>
