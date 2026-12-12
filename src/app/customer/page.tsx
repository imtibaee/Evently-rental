import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { DashboardShell } from "@/components/DashboardShell";

export default async function CustomerPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  if (user.role !== "CUSTOMER") redirect(user.role === "ADMIN" ? "/admin" : "/provider");
  return <DashboardShell role="CUSTOMER"/>;
}
