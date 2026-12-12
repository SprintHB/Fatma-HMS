import Portal from "@/components/Portal";
export const metadata = { title: "Admin portal | Fatma Hospital", robots: {index:false,follow:false} };
export default async function Page({ searchParams }: { searchParams: Promise<Record<string,string>> }) {
  return <Portal area="admin" query={await searchParams} />;
}
