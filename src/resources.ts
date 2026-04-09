export interface ResourceConfig {
  /** Display name */
  label: string;
  /** Stripe API path segment, e.g. "customers" → /v1/customers */
  endpoint: string;
  /** Which fields to show in the list table */
  listColumns: { key: string; label: string }[];
  /** Icon (emoji for now, swap for Lucide/Heroicons later) */
  icon: string;
}

/**
 * Registry of Stripe resources supported by localstripe.
 * Add new entries here as localstripe adds endpoints — this is
 * the single place that drives the sidebar, list views, and detail views.
 */
export const resources: Record<string, ResourceConfig> = {
  customers: {
    label: "Customers",
    endpoint: "customers",
    icon: "👤",
    listColumns: [
      { key: "id", label: "ID" },
      { key: "email", label: "Email" },
      { key: "description", label: "Description" },
      { key: "created", label: "Created" },
    ],
  },
  products: {
    label: "Products",
    endpoint: "products",
    icon: "📦",
    listColumns: [
      { key: "id", label: "ID" },
      { key: "name", label: "Name" },
      { key: "active", label: "Active" },
      { key: "created", label: "Created" },
    ],
  },
  plans: {
    label: "Plans",
    endpoint: "plans",
    icon: "📋",
    listColumns: [
      { key: "id", label: "ID" },
      { key: "name", label: "Name" },
      { key: "amount", label: "Amount" },
      { key: "interval", label: "Interval" },
    ],
  },
  subscriptions: {
    label: "Subscriptions",
    endpoint: "subscriptions",
    icon: "🔄",
    listColumns: [
      { key: "id", label: "ID" },
      { key: "customer", label: "Customer" },
      { key: "status", label: "Status" },
      { key: "current_period_end", label: "Period End" },
    ],
  },
  invoices: {
    label: "Invoices",
    endpoint: "invoices",
    icon: "🧾",
    listColumns: [
      { key: "id", label: "ID" },
      { key: "customer", label: "Customer" },
      { key: "amount_due", label: "Amount Due" },
      { key: "status", label: "Status" },
    ],
  },
  payment_intents: {
    label: "Payment Intents",
    endpoint: "payment_intents",
    icon: "💳",
    listColumns: [
      { key: "id", label: "ID" },
      { key: "amount", label: "Amount" },
      { key: "currency", label: "Currency" },
      { key: "status", label: "Status" },
    ],
  },
  charges: {
    label: "Charges",
    endpoint: "charges",
    icon: "⚡",
    listColumns: [
      { key: "id", label: "ID" },
      { key: "amount", label: "Amount" },
      { key: "currency", label: "Currency" },
      { key: "status", label: "Status" },
    ],
  },
  coupons: {
    label: "Coupons",
    endpoint: "coupons",
    icon: "🏷️",
    listColumns: [
      { key: "id", label: "ID" },
      { key: "percent_off", label: "% Off" },
      { key: "amount_off", label: "Amount Off" },
      { key: "duration", label: "Duration" },
    ],
  },
  refunds: {
    label: "Refunds",
    endpoint: "refunds",
    icon: "↩️",
    listColumns: [
      { key: "id", label: "ID" },
      { key: "amount", label: "Amount" },
      { key: "status", label: "Status" },
      { key: "charge", label: "Charge" },
    ],
  },
};

export const resourceKeys = Object.keys(resources);
