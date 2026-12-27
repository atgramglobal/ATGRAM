import { createFileRoute, Outlet, redirect } from "@tanstack/react-router";
import { authUserQuery } from "@/lib/auth-query";
import { AppShell } from "@/components/AppShell";
import { LoadingFeedback } from "@/components/LoadingFeedback";
import { usePresenceHeartbeat } from "@/lib/presence";

export const Route = createFileRoute("/_authenticated")({
  ssr: false,
  pendingMs: 150,
  pendingMinMs: 0,
  pendingComponent: LoadingFeedback,
  beforeLoad: async ({ context }) => {
    // Always re-read the current persisted session at the protected-route
    // boundary; a recently cached null user must not send a signed-in user
    // back to /auth after login.
    const user = await context.queryClient
      .fetchQuery({ ...authUserQuery, staleTime: 0 })
      .catch(() => null);
    if (!user) throw redirect({ to: "/auth" });
    return { userId: user.id };
  },
  component: AuthenticatedLayout,
});

function AuthenticatedLayout() {
  const { userId } = Route.useRouteContext();
  usePresenceHeartbeat(userId);
  return (
    <AppShell>
      <Outlet />
    </AppShell>
  );
}
