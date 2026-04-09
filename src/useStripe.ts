import { ref } from "vue";

const API_KEY = "sk_test_12345";
const BASE = "/stripe/v1";

interface StripeListResponse<T = Record<string, unknown>> {
  object: "list";
  data: T[];
  has_more: boolean;
  url: string;
}

async function stripeRequest<T = Record<string, unknown>>(
  path: string,
  options: RequestInit = {}
): Promise<T> {
  const res = await fetch(`${BASE}${path}`, {
    ...options,
    headers: {
      Authorization: `Bearer ${API_KEY}`,
      ...options.headers,
    },
  });

  if (!res.ok) {
    const body = await res.json().catch(() => ({}));
    throw new Error(
      body?.error?.message ?? `Stripe API error: ${res.status} ${res.statusText}`
    );
  }

  return res.json();
}

/**
 * List resources with optional query parameters.
 */
export function useStripeList<T = Record<string, unknown>>(
  endpoint: string,
  params?: Record<string, string>
) {
  const data = ref<T[]>([]);
  const loading = ref(false);
  const error = ref<string | null>(null);
  const hasMore = ref(false);

  async function fetch_(extraParams?: Record<string, string>) {
    loading.value = true;
    error.value = null;
    try {
      const qs = new URLSearchParams({ ...params, ...extraParams });
      const qsStr = qs.toString();
      const result = await stripeRequest<StripeListResponse<T>>(
        `/${endpoint}${qsStr ? `?${qsStr}` : ""}`
      );
      data.value = result.data as any;
      hasMore.value = result.has_more;
    } catch (e: any) {
      error.value = e.message;
    } finally {
      loading.value = false;
    }
  }

  return { data, loading, error, hasMore, fetch: fetch_ };
}

/**
 * Retrieve a single resource by ID.
 */
export function useStripeGet<T = Record<string, unknown>>(
  endpoint: string,
  id: string
) {
  const data = ref<T | null>(null);
  const loading = ref(false);
  const error = ref<string | null>(null);

  async function fetch_() {
    loading.value = true;
    error.value = null;
    try {
      data.value = (await stripeRequest<T>(`/${endpoint}/${id}`)) as any;
    } catch (e: any) {
      error.value = e.message;
    } finally {
      loading.value = false;
    }
  }

  return { data, loading, error, fetch: fetch_ };
}

/**
 * Delete a single resource by ID.
 */
export async function stripeDelete(
  endpoint: string,
  id: string
): Promise<void> {
  await stripeRequest(`/${endpoint}/${id}`, { method: "DELETE" });
}

/**
 * Flush all localstripe data.
 */
export async function stripeFlushAll(): Promise<void> {
  await fetch("/stripe/_config/data", {
    method: "DELETE",
    headers: { Authorization: `Bearer ${API_KEY}` },
  });
}

// ---------------------------------------------------------------------------
// Webhooks
// ---------------------------------------------------------------------------
//
// localstripe exposes a non-Stripe `/_config/webhooks/{id}` endpoint to
// register URLs that should receive event POSTs. The shape (as of upstream
// localstripe) is:
//
//   PUT  /_config/webhooks/{id}    body: { url, secret, events? }
//   GET  /_config/webhooks         -> { id: { url, secret, events }, ... }
//   DELETE /_config/webhooks/{id}
//
// The GET endpoint is not always present in older builds — we tolerate a
// 404 by returning an empty registry and falling back to whatever the user
// has registered through the UI in the current session.

export interface WebhookConfig {
  id: string;
  url: string;
  secret: string;
  events?: string[];
}

const WEBHOOK_BASE = "/stripe/_config/webhooks";

async function webhookRequest(
  path: string,
  options: RequestInit = {}
): Promise<Response> {
  return fetch(`${WEBHOOK_BASE}${path}`, {
    ...options,
    headers: {
      Authorization: `Bearer ${API_KEY}`,
      "Content-Type": "application/json",
      ...options.headers,
    },
  });
}

export async function listWebhooks(): Promise<WebhookConfig[]> {
  const res = await webhookRequest("");
  if (res.status === 404) return [];
  if (!res.ok) {
    throw new Error(`Failed to list webhooks: ${res.status} ${res.statusText}`);
  }
  const body = await res.json().catch(() => ({}));
  // localstripe returns an object keyed by id; normalise to array.
  if (body && typeof body === "object" && !Array.isArray(body)) {
    return Object.entries(body).map(([id, value]: [string, any]) => ({
      id,
      url: value?.url ?? "",
      secret: value?.secret ?? "",
      events: value?.events,
    }));
  }
  return [];
}

export async function registerWebhook(
  config: WebhookConfig
): Promise<void> {
  const { id, ...body } = config;
  if (!id) throw new Error("Webhook id is required");
  const res = await webhookRequest(`/${encodeURIComponent(id)}`, {
    method: "PUT",
    body: JSON.stringify(body),
  });
  if (!res.ok) {
    const text = await res.text().catch(() => "");
    throw new Error(
      `Failed to register webhook (${res.status}): ${text || res.statusText}`
    );
  }
}

export async function deleteWebhook(id: string): Promise<void> {
  const res = await webhookRequest(`/${encodeURIComponent(id)}`, {
    method: "DELETE",
  });
  if (!res.ok && res.status !== 404) {
    throw new Error(
      `Failed to delete webhook (${res.status}): ${res.statusText}`
    );
  }
}

/**
 * Lightweight count helper for the dashboard. Uses limit=1 so we don't
 * pull more data than necessary, and surfaces a "not supported" sentinel
 * when localstripe returns 404 for an endpoint we asked about.
 */
export async function stripeCount(
  endpoint: string
): Promise<number | "unsupported"> {
  try {
    const res = await fetch(`${BASE}/${endpoint}?limit=1`, {
      headers: { Authorization: `Bearer ${API_KEY}` },
    });
    if (res.status === 404) return "unsupported";
    if (!res.ok) throw new Error(`${res.status}`);
    const body = (await res.json()) as StripeListResponse;
    // localstripe doesn't return a `total_count` for most endpoints, so
    // we re-fetch without limit to get an accurate count. This is fine for
    // a dev tool with small datasets.
    if (body.has_more) {
      const all = await fetch(`${BASE}/${endpoint}`, {
        headers: { Authorization: `Bearer ${API_KEY}` },
      });
      if (!all.ok) return body.data.length;
      const allBody = (await all.json()) as StripeListResponse;
      return allBody.data.length;
    }
    return body.data.length;
  } catch {
    return "unsupported";
  }
}
