import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { DashboardShell } from "@/components/DashboardShell";

export default async function ProviderPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  if (user.role !== "PROVIDER") redirect(user.role === "ADMIN" ? "/admin" : "/customer");
  return <DashboardShell role="PROVIDER"/>;
}
