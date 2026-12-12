import { unavailableService, db, published, random } from "@/lib/store";

export async function POST(req: Request) {
  const origin = req.headers.get("origin");
  if (
    !origin ||
    new URL(origin).host !== req.headers.get("host") ||
    Number(req.headers.get("content-length")) > 20000
  )
    return new Response(null, { status: 403 });
  const unavailable = unavailableService();
  if (unavailable) return unavailable;
  const data = await req.formData();
  const type = data.get("source");
  if (
    !["Appointment", "Admission", "Callback", "Contact"].includes(
      String(type),
    ) ||
    !data.get("name") ||
    !/^\+?[0-9 ()-]{7,20}$/.test(
      String(data.get("phone") || data.get("mobile")),
    )
  )
    return new Response(null, { status: 400 });
  const id = "FH-" + random().slice(0, 12).toUpperCase();
  const detail = [
    id + " · " + type,
    ...Array.from(data)
      .filter(
        ([k, v]) =>
          !["source", "consent"].includes(k) && typeof v === "string" && v,
      )
      .map(([k, v]) => k + ": " + v),
  ].join("\n");
  if (detail.length > 4000) return new Response(null, { status: 400 });
  const dept = (await published()).departments.find(
    (d) => d.id === data.get("department") || d.name === data.get("department"),
  );
  const { changes } = await db
    .prepare("INSERT INTO hms.records VALUES(?,?,?,?,?,?,?,?,?,NULL)")
    .run(
      id,
      "leads",
      "",
      dept?.id ?? "",
      "website",
      "",
      detail,
      "New",
      Date.now(),
    );
  if (changes !== 1) return new Response(null, { status: 503 });
  return Response.json({ id });
}
