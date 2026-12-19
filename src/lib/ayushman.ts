export const fields = ["overview","treatments","eligibility","consultation","overviewHi","treatmentsHi","eligibilityHi","consultationHi"] as const;
export type CampaignCopy = Record<typeof fields[number], string>;
export function cleanCopy(input: Partial<CampaignCopy>): CampaignCopy {
  return Object.fromEntries(fields.map(key => [key, typeof input?.[key] === "string" ? input[key].trim() : ""])) as CampaignCopy;
}

const codes = {
  utm_source: ["google","facebook","instagram","whatsapp","print"],
  utm_medium: ["cpc","social","paid_social","qr","organic"],
  utm_campaign: ["ayushman","ayushman_bharat","pmjay"],
};
export function attribution(params: URLSearchParams | FormData) {
  const safe = new URLSearchParams();
  for (const [key, allowed] of Object.entries(codes)) {
    const value = params.get(key);
    if (typeof value === "string" && allowed.includes(value)) safe.set(key,value);
  }
  return safe;
}
