export const previews = {
  "Appointment booking":
    "Demo Patient, we received your appointment request for 10 AM.",
  "Appointment confirmation":
    "Demo Patient, your appointment is confirmed for 10 AM.",
  "Appointment rescheduling":
    "Demo Patient, your appointment has moved to 11 AM.",
  "Appointment cancellation":
    "Demo Patient, your 10 AM appointment was cancelled.",
  "Emergency booking alert":
    "Emergency desk, review synthetic request DEMO-01.",
  "Lab report notification":
    "Demo Patient, your test report is ready for collection.",
};
export function canTest(p: string[]) {
  return (
    p.includes("roles.manage") &&
    ["bookings", "labs"].some(
      (q) =>
        p.includes(q + ".update") &&
        (p.includes(q + ".view") || p.includes(q + ".assigned")),
    )
  );
}
export type Attempt = {
  time: string;
  event: string;
  status: string;
  id?: string;
  error?: string;
};
export type Snapshot = {
  webhook?: string;
  lastWebhook?: string | { received_at: string; kind: string } | null;
  delivery?: string;
  issue: string;
  token: string;
  connection: string;
  sender: string;
  phone: string;
  business: string;
  recipient: string;
  lastSuccess?: string;
  lastError?: string;
};
