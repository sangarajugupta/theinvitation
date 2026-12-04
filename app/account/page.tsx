import { redirect } from "next/navigation";
import { getSessionUser } from "@/lib/auth";
import { getUserAccountDashboard } from "@/lib/dashboard-service";
import { PurchasedDashboardClient } from "@/components/dashboard/PurchasedDashboardClient";
import type { AccountTab } from "@/store/slices/accountSlice";

export const dynamic = "force-dynamic";

const VALID_TABS = new Set<AccountTab>([
  "dashboard",
  "invites",
  "orders",
  "account",
]);

export default async function AccountPage({
  searchParams,
}: {
  searchParams: Promise<{ tab?: string }>;
}) {
  const [user, params] = await Promise.all([getSessionUser(), searchParams]);
  if (!user) {
    redirect("/login");
  }

  const initialTab: AccountTab =
    params.tab && VALID_TABS.has(params.tab as AccountTab)
      ? (params.tab as AccountTab)
      : "dashboard";

  const dashboard = await getUserAccountDashboard(user.id);
  return (
    <PurchasedDashboardClient
      initialData={dashboard}
      user={user}
      initialTab={initialTab}
    />
  );
}
