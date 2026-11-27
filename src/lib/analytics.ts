import { AnalyticsEventName } from "@/types/quest";

export function trackClientEvent(
  name: AnalyticsEventName,
  props: Record<string, unknown> = {}
) {
  if (typeof window === "undefined") return;
  const userId = window.localStorage.getItem("kq_demo_user") || undefined;
  fetch("/api/events", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      ...(userId ? { "x-demo-user-id": userId } : {}),
    },
    body: JSON.stringify({ name, props }),
    keepalive: true,
  }).catch(() => {});
}
