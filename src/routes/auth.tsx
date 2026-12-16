import { createFileRoute, useNavigate } from "@tanstack/react-router";
import logo from "@/assets/atfun-logo.svg";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import "@lovable.dev/cloud-auth-js/styles.css";
import { supabase } from "@/integrations/supabase/client";
import { lovable } from "@/integrations/lovable/index";
import { Button } from "@/components/ui/button";

export const Route = createFileRoute("/auth")({
  head: () => ({
    meta: [
      { title: "Log in or sign up — ATFUN" },
      { name: "description", content: "Create your ATFUN account or log in." },
      { property: "og:title", content: "Log in or sign up — ATFUN" },
      { property: "og:description", content: "Create your ATFUN account or log in." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: AuthPage,
});

const inputCls =
  "w-full rounded-xl border-2 border-ink bg-card px-4 py-3 outline-none focus:border-primary";

function AuthPage() {
  const navigate = useNavigate();
  const [mode, setMode] = useState<"login" | "signup" | "forgot">("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [username, setUsername] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    const { data } = supabase.auth.onAuthStateChange((_e, session) => {
      if (session) queueMicrotask(() => navigate({ to: "/feed", replace: true }));
    });
    return () => data.subscription.unsubscribe();
  }, [navigate]);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    try {
      if (mode === "signup") {
        const clean = username.trim().toLowerCase();
        if (!/^[a-z0-9_]{3,20}$/.test(clean))
          throw new Error("Username: 3–20 letters, numbers or _");
        const { error } = await supabase.auth.signUp({
          email,
          password,
          options: {
            emailRedirectTo: window.location.origin + "/feed",
            data: { username: clean },
          },
        });
        if (error) throw error;
        toast.success("Check your email to confirm your account!");
      } else if (mode === "login") {
        const { error } = await supabase.auth.signInWithPassword({ email, password });
        if (error) throw error;
      } else {
        const { error } = await supabase.auth.resetPasswordForEmail(email, {
          redirectTo: `${window.location.origin}/reset-password`,
        });
        if (error) throw error;
        toast.success("Password reset link sent.");
      }
    } catch (err) {
      toast.error((err as Error).message);
    } finally {
      setBusy(false);
    }
  }

  async function sendEmailSignInLink() {
    if (!email.trim()) {
      toast.error("Enter the email address you used to create your ATFUN account.");
      return;
    }
    setBusy(true);
    try {
      const { error } = await supabase.auth.signInWithOtp({
        email: email.trim(),
        options: {
          shouldCreateUser: false,
          emailRedirectTo: window.location.origin + "/feed",
        },
      });
      if (error) throw error;
      toast.success(
        "If an account exists for that email, a secure sign-in link has been sent. Check your inbox.",
      );
    } catch (err) {
      toast.error((err as Error).message);
    } finally {
      setBusy(false);
    }
  }

  async function oauth(provider: "google" | "lovable") {
    const result = await lovable.auth.signInWithOAuth(provider, {
      redirect_uri: window.location.origin + "/auth",
    });
    if (result.error) toast.error(result.error.message ?? "Sign-in failed");
  }

  return (
    <div className="flex min-h-screen items-center justify-center px-4 py-10">
      <div className="w-full max-w-sm rounded-3xl border-2 border-ink bg-card p-7 shadow-pop-lg">
        <img
          src={logo}
          alt="ATFUN logo"
          width={220}
          height={123}
          className="atfun-logo-badge mx-auto h-[220px] w-[220px] max-w-full rounded-full object-contain"
        />
        <h1 className="text-center font-display text-4xl font-extrabold text-brand">ATFUN</h1>
        <p className="mt-2 text-center text-sm text-muted-foreground">
          {mode === "signup"
            ? "Sign up to share your moments."
            : mode === "login"
              ? "Welcome back!"
              : "Reset your password"}
        </p>
        <form onSubmit={submit} className="mt-6 space-y-3">
          {mode === "signup" && (
            <input
              className={inputCls}
              placeholder="Username"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              required
            />
          )}
          <input
            className={inputCls}
            type="email"
            placeholder="Email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
          />
          {mode !== "forgot" && (
            <input
              className={inputCls}
              type="password"
              placeholder="Password"
              minLength={6}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
            />
          )}
          <Button type="submit" variant="pop" className="h-12 w-full text-base" disabled={busy}>
            {mode === "signup" ? "Sign up" : mode === "login" ? "Log in" : "Send reset link"}
          </Button>
        </form>
        {mode === "login" && (
          <Button
            type="button"
            variant="popOutline"
            className="mt-3 h-11 w-full"
            onClick={sendEmailSignInLink}
            disabled={busy}
          >
            Email me a sign-in link
          </Button>
        )}
        {mode !== "forgot" && (
          <>
            <div className="my-5 flex items-center gap-3 text-xs text-muted-foreground">
              <div className="h-px flex-1 bg-border" /> OR <div className="h-px flex-1 bg-border" />
            </div>
            <div className="space-y-2">
              <Button variant="popOutline" className="h-11 w-full" onClick={() => oauth("google")}>
                Continue with Google
              </Button>
              <button
                type="button"
                className="lovable-auth-button w-full"
                onClick={() => oauth("lovable")}
              >
                Continue with Lovable
              </button>
            </div>
          </>
        )}
        <div className="mt-6 space-y-1 text-center text-sm">
          {mode === "login" && (
            <button
              className="text-muted-foreground hover:text-foreground"
              onClick={() => setMode("forgot")}
            >
              Forgot password?
            </button>
          )}
          <p>
            {mode === "signup" ? "Have an account? " : "New here? "}
            <button
              className="font-bold text-primary"
              onClick={() => setMode(mode === "signup" ? "login" : "signup")}
            >
              {mode === "signup" ? "Log in" : "Sign up"}
            </button>
          </p>
        </div>
      </div>
    </div>
  );
}
