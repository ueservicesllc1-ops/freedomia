import { AppShell } from "@/components/layout/app-shell";
import { WorkspaceShell } from "@/components/layout/workspace-shell";
import { getSessionUser } from "@/lib/auth/session";
import { AuthProvider } from "@/store/auth-store";
import { redirect } from "next/navigation";

export default async function InternalLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const user = await getSessionUser();

  if (!user) {
    redirect("/login");
  }

  return (
    <AuthProvider user={user}>
      <WorkspaceShell>
        <AppShell>{children}</AppShell>
      </WorkspaceShell>
    </AuthProvider>
  );
}
