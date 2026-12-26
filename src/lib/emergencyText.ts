export const defaultEmergencyText = `🚨 *FATMA HOSPITAL*

🔴 *NEW EMERGENCY BOOKING*

Booking ID: {booking_reference}
Date: {date}
Time: {time}
Status: {status}

Please check the emergency dashboard immediately.`;

export const placeholders = [
  "booking_reference",
  "date",
  "time",
  "status",
] as const;
export const windowHelp =
  "The 24-hour window is closed. Send a WhatsApp message from the verified recipient to the Meta sender, then retry in Emergency Bookings.";

export function wordingError(value: string) {
  if (!value.trim()) return "Enter notification wording.";
  if (value.length > 2000) return "Keep the wording within 2,000 characters.";
  const remainder = value.replace(
    /\{(booking_reference|date|time|status)\}/g,
    "",
  );
  if (/[{}]/.test(remainder))
    return "Use only the four supported placeholders.";
  if (
    Array.from(value).some((c) => c.charCodeAt(0) < 32 && !"\t\r\n".includes(c))
  )
    return "Remove unsupported control characters.";
  if (
    renderEmergencyText(value, "EMG-" + "A".repeat(32), "2026-12-26T12:00:00Z")
      .length > 4096
  )
    return "The expanded message exceeds 4,096 characters.";
  return "";
}

export function renderEmergencyText(
  wording: string,
  reference: string,
  created: string,
) {
  const date = new Date(created);
  const timeZone = "Asia/Kolkata";
  const fields = {
    booking_reference: reference,
    date: date.toLocaleDateString("en-GB", {
      timeZone,
      day: "2-digit",
      month: "short",
      year: "numeric",
    }),
    time:
      date.toLocaleTimeString("en-US", {
        timeZone,
        hour: "2-digit",
        minute: "2-digit",
        hour12: true,
      }) + " IST",
    status: "Awaiting acknowledgement",
  };
  return wording.replace(
    /\{(booking_reference|date|time|status)\}/g,
    (_, key: keyof typeof fields) => fields[key],
  );
}
