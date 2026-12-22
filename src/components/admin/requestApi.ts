export async function requestApi<T>(
  queue: string,
  action: string,
  params: Record<string, unknown> = {},
): Promise<T> {
  const r = await fetch("/api/admin/requests", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ queue, action, ...params }),
  });
  if (!r.ok)
    throw Error(
      r.status === 409
        ? "Conflict. Refresh and check status, schedule and verification."
        : r.status === 400
          ? "Check the changes, doctor and future appointment time."
          : r.status === 403
            ? "Access denied."
            : "Could not complete the operation. Try again.",
    );
  return r.json();
}
