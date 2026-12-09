import { useState } from "react";
import { toast } from "sonner";
import { Link } from "@tanstack/react-router";
import { supabase } from "@/integrations/supabase/client";
import { REPORT_CATEGORIES } from "@/lib/atfun";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

type Target = { kind: "post"; postId: string } | { kind: "account"; userId: string };

export function ReportDialog({
  open,
  onOpenChange,
  meId,
  target,
}: {
  open: boolean;
  onOpenChange: (o: boolean) => void;
  meId: string;
  target: Target;
}) {
  const [category, setCategory] = useState<string>("spam");
  const [details, setDetails] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit() {
    setBusy(true);
    const reason = details.trim() || REPORT_CATEGORIES.find((c) => c[0] === category)![1];
    const { error } =
      target.kind === "post"
        ? await supabase
            .from("reports")
            .insert({
              post_id: target.postId,
              reporter_id: meId,
              category,
              reason: reason.slice(0, 500),
            })
        : await supabase
            .from("account_reports")
            .insert({
              reported_id: target.userId,
              reporter_id: meId,
              category,
              reason: reason.slice(0, 500),
            });
    setBusy(false);
    if (error && error.code !== "23505") {
      toast.error(error.message);
      return;
    }
    toast.success("Thanks — our moderators will review your report.");
    setDetails("");
    onOpenChange(false);
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="rounded-3xl">
        <DialogHeader>
          <DialogTitle>Report {target.kind === "post" ? "post" : "account"}</DialogTitle>
          <DialogDescription>
            Reports are private. See our{" "}
            <Link to="/guidelines" className="font-semibold text-primary">
              community guidelines
            </Link>
            .
          </DialogDescription>
        </DialogHeader>
        <div className="flex flex-wrap gap-2">
          {REPORT_CATEGORIES.map(([v, label]) => (
            <button
              key={v}
              onClick={() => setCategory(v)}
              className={cn(
                "rounded-full border-2 px-3 py-1 text-sm",
                category === v
                  ? "border-primary bg-accent font-semibold text-accent-foreground"
                  : "border-ink",
              )}
            >
              {label}
            </button>
          ))}
        </div>
        <textarea
          value={details}
          onChange={(e) => setDetails(e.target.value)}
          maxLength={500}
          rows={3}
          placeholder="Add details (optional)"
          className="w-full rounded-xl border-2 border-ink bg-background px-3 py-2 text-sm outline-none focus:border-primary"
        />
        <Button variant="pop" disabled={busy} onClick={submit}>
          Submit report
        </Button>
      </DialogContent>
    </Dialog>
  );
}
