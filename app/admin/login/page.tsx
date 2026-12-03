import { redirect } from "next/navigation";
import { getAdminSession, isAdminConfigured } from "@/lib/admin-auth";
import { AdminLoginForm } from "@/components/admin/AdminLoginForm";

export const dynamic = "force-dynamic";

export default async function AdminLoginPage() {
  const session = await getAdminSession();
  if (session) {
    redirect("/admin");
  }

  const showDevHint =
    !isAdminConfigured() && process.env.NODE_ENV !== "production";

  return <AdminLoginForm showDevHint={showDevHint} />;
}
