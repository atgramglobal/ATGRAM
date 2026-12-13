import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

Deno.serve(async (req) => {
  if (req.method !== "POST") return new Response("Method not allowed", { status: 405 });
  const hash = Deno.env.get("FLW_SECRET_HASH");
  if (!hash || req.headers.get("verif-hash") !== hash)
    return new Response("Unauthorized", { status: 401 });
  const url = Deno.env.get("SUPABASE_URL")!;
  const service = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
  const secret = Deno.env.get("FLW_SECRET_KEY")!;
  try {
    const payload = await req.json();
    const id = payload?.data?.id;
    if (!id) return new Response("Missing transaction id", { status: 400 });
    const verifiedResponse = await fetch(
      "https://api.flutterwave.com/v3/transactions/" + encodeURIComponent(String(id)) + "/verify",
      { headers: { Authorization: "Bearer " + secret } },
    );
    if (!verifiedResponse.ok) return new Response("Verification failed", { status: 502 });
    const verified = await verifiedResponse.json();
    const tx = verified?.data;
    if (!tx?.tx_ref) return new Response("Invalid verification response", { status: 400 });
    const admin = createClient(url, service);
    const { data: purchase, error } = await admin
      .from("article_purchases")
      .select("id,status,base_amount,base_currency")
      .eq("tx_ref", tx.tx_ref)
      .single();
    if (error || !purchase) return new Response("Purchase not found", { status: 404 });
    if (purchase.status === "paid") return new Response("OK", { status: 200 });
    const valid =
      tx.status === "successful" &&
      String(tx.currency) === purchase.base_currency &&
      Number(tx.amount) >= Number(purchase.base_amount);
    if (!valid) {
      await admin
        .from("article_purchases")
        .update({ status: "failed", provider_transaction_id: String(id) })
        .eq("id", purchase.id);
      return new Response("Payment mismatch", { status: 400 });
    }
    const amount = Number(purchase.base_amount);
    const fee = Math.round(amount * 20) / 100;
    const creator = Math.round((amount - fee) * 100) / 100;
    const { error: saveError } = await admin
      .from("article_purchases")
      .update({
        status: "paid",
        provider_transaction_id: String(id),
        platform_fee: fee,
        creator_amount: creator,
        paid_at: new Date().toISOString(),
      })
      .eq("id", purchase.id);
    if (saveError) return new Response("Could not record payment", { status: 500 });
    return new Response("OK", { status: 200 });
  } catch {
    return new Response("Webhook processing failed", { status: 500 });
  }
});
