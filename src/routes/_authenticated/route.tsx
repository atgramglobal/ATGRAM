import { createFileRoute, Outlet, redirect } from "@tanstack/react-router";
import { authUserQuery } from "@/lib/auth-query";
import { AppShell } from "@/components/AppShell";
import { LoadingFeedback } from "@/components/LoadingFeedback";

export const Route = createFileRoute("/_authenticated")({
  ssr: false,
  pendingMs: 150,
  pendingMinMs: 0,
  pendingComponent: LoadingFeedback,
  beforeLoad: async ({ context }) => {
    const user = await context.queryClient.ensureQueryData(authUserQuery).catch(() => null);
    if (!user) throw redirect({ to: "/auth" });
    return { userId: user.id };
  },
  component: () => (
    <AppShell>
      <Outlet />
    </AppShell>
  ),
});
