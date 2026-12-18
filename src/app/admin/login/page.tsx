import AdminLoginForm from "@/components/admin/AdminLoginForm";

export const metadata = {
  title: "Admin sign in | Fatma Hospital",
  robots: { index: false, follow: false },
};

export default async function AdminLoginPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  const { error } = await searchParams;
  return <AdminLoginForm initialError={error} />;
}
