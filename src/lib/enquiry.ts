export async function enquire(source: string, data: FormData): Promise<string> {
  data.set("source", source);
  try {
    const res = await fetch("/api/enquiry", { method: "POST", body: data });
    if (res.ok) return (await res.json()).id;
  } catch {}
  return "";
}
