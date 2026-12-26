import { mobile } from "./requests";

export const emergencyService = "emergency-general-medicine-rmo";
export const emergencyDummy = {
  name: "Demo Emergency", age: "30", phone: "9000000000", problem: "TEST ONLY - DO NOT CALL",
};
export const emergencyStatuses = [
  "new",
  "acknowledged",
  "contact_attempted",
  "contacted",
  "awaiting_arrival",
  "arrived",
  "resolved",
  "cancelled",
] as const;
export type EmergencyStatus = (typeof emergencyStatuses)[number];
export const uuidPattern = /^[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}$/i;
export function emergencyFields(body: Record<string, unknown>) {
  const value = (key: string) => (typeof body[key] === "string" ? body[key].trim() : "");
  const n = value("name").replace(/\s+/g, " ");
  const age = value("age");
  const m = mobile(value("phone"));
  const d = value("problem").replace(/\r\n?/g, "\n");
  const invalid =
    n.length > 100 || !/^\p{L}[\p{L}\p{M} .’'-]*$/u.test(n)
      ? "name"
      : !/^\d{1,3}$/.test(age) || Number(age) > 120
        ? "age"
        : !m
          ? "phone"
          : !d || d.length > 1000 || d.includes("\0")
            ? "problem"
            : "";
  return { invalid, data: { n, a: Number(age), m, d } };
}
