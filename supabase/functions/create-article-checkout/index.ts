import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": Deno.env.get("APP_ORIGIN") ?? "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  if (req.method !== "POST")
    return new Response("Method not allowed", { status: 405, headers: corsHeaders });
  const url = Deno.env.get("SUPABASE_URL")!;
  const anon = Deno.env.get("SUPABASE_ANON_KEY")!;
  const service = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
  const secret = Deno.env.get("FLW_SECRET_KEY");
  const appUrl = Deno.env.get("APP_URL");
  if (!secret || !appUrl)
    return Response.json(
      { error: "Flutterwave is not configured." },
      { status: 503, headers: corsHeaders },
    );
  const auth = req.headers.get("Authorization");
  if (!auth)
    return Response.json({ error: "Sign in required." }, { status: 401, headers: corsHeaders });
  const userClient = createClient(url, anon, { global: { headers: { Authorization: auth } } });
  const {
    data: { user },
  } = await userClient.auth.getUser();
  if (!user)
    return Response.json({ error: "Invalid session." }, { status: 401, headers: corsHeaders });
  try {
    const { articleId } = await req.json();
    if (typeof articleId !== "string")
      return Response.json({ error: "Invalid article." }, { status: 400, headers: corsHeaders });
    const admin = createClient(url, service);
    const { data: article, error } = await admin
      .from("articles")
      .select("id,user_id,title,price_amount,price_currency")
      .eq("id", articleId)
      .single();
    if (error || !article)
      return Response.json({ error: "Article not found." }, { status: 404, headers: corsHeaders });
    if (article.user_id === user.id)
      return Response.json(
        { error: "You cannot buy your own article." },
        { status: 400, headers: corsHeaders },
      );
    if (!article.price_amount || !article.price_currency)
      return Response.json(
        { error: "This article is free." },
        { status: 400, headers: corsHeaders },
      );
    const { data: prior } = await admin
      .from("article_purchases")
      .select("id,status")
      .eq("article_id", articleId)
      .eq("buyer_id", user.id)
      .eq("status", "paid")
      .maybeSingle();
    if (prior)
      return Response.json(
        { error: "You already purchased this article." },
        { status: 409, headers: corsHeaders },
      );
    if (!user.email)
      return Response.json(
        { error: "An email address is required for checkout." },
        { status: 400, headers: corsHeaders },
      );
    const txRef = "ATFUN-ARTICLE-" + crypto.randomUUID();
    const { data: purchase, error: insertError } = await admin
      .from("article_purchases")
      .insert({
        article_id: article.id,
        buyer_id: user.id,
        creator_id: article.user_id,
        tx_ref: txRef,
        base_amount: article.price_amount,
        base_currency: article.price_currency,
        charged_amount: article.price_amount,
        charged_currency: article.price_currency,
        fx_rate: 1,
      })
      .select("id")
      .single();
    if (insertError || !purchase) throw new Error("Could not create purchase record.");
    const checkoutResponse = await fetch("https://api.flutterwave.com/v3/payments", {
      method: "POST",
      headers: { Authorization: "Bearer " + secret, "Content-Type": "application/json" },
      body: JSON.stringify({
        tx_ref: txRef,
        amount: Number(article.price_amount),
        currency: article.price_currency,
        redirect_url: appUrl.replace(/\/$/, "") + "/article-payment-result",
        customer: { email: user.email },
        customizations: { title: "ATFUN Article Purchase", description: article.title },
        meta: { purchase_id: purchase.id, article_id: article.id },
      }),
    });
    const result = await checkoutResponse.json();
    if (!checkoutResponse.ok || result.status !== "success" || !result.data?.link) {
      await admin.from("article_purchases").update({ status: "failed" }).eq("id", purchase.id);
      throw new Error("Flutterwave could not create checkout.");
    }
    await admin
      .from("article_purchases")
      .update({ checkout_url: result.data.link })
      .eq("id", purchase.id);
    return Response.json({ checkoutUrl: result.data.link }, { headers: corsHeaders });
  } catch (e) {
    return Response.json(
      { error: e instanceof Error ? e.message : "Checkout failed." },
      { status: 400, headers: corsHeaders },
    );
  }
});
