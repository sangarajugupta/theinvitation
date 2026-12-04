import { getSessionUser } from "@/lib/auth";
import { LoginClient } from "@/components/auth/LoginClient";

export const dynamic = "force-dynamic";

export default async function LoginPage() {
  const user = await getSessionUser();
  return <LoginClient initialUser={user} />;
}
