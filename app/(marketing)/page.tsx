import { getSessionUser } from "@/lib/auth";
import { HomeClient } from "@/components/marketing/HomeClient";

export const dynamic = "force-dynamic";

export default async function MarketingHomePage() {
  const user = await getSessionUser();
  return <HomeClient isLoggedIn={Boolean(user)} />;
}
