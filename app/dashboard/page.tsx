import { redirect } from "next/navigation";

export default async function DashboardRedirectPage({
  searchParams,
}: {
  searchParams: Promise<{ tab?: string }>;
}) {
  const params = await searchParams;
  const dest = params.tab
    ? `/account?tab=${encodeURIComponent(params.tab)}`
    : "/account";
  redirect(dest);
}
