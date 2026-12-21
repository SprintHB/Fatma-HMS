import { notFound } from "next/navigation";
import { headers } from "next/headers";
import Demo from "./Demo";
export const dynamic = "force-dynamic";
export default async function Page() {
  if (
    process.env.NODE_ENV !== "development" ||
    process.env.ENABLE_LOCAL_OTP_DEMO !== "true" ||
    !/^(localhost|127\.0\.0\.1)(:\d+)?$/.test((await headers()).get("host") || "")
  )
    notFound();
  return <Demo />;
}
