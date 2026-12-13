ALTER TABLE public.articles ADD COLUMN IF NOT EXISTS price_amount numeric(12,2), ADD COLUMN IF NOT EXISTS price_currency text;
ALTER TABLE public.articles ADD CONSTRAINT articles_price_positive_check CHECK (price_amount IS NULL OR price_amount > 0);
ALTER TABLE public.articles ADD CONSTRAINT articles_price_currency_check CHECK ((price_amount IS NULL AND price_currency IS NULL) OR (price_amount IS NOT NULL AND price_currency ~ '^[A-Z]{3}$'));
CREATE TABLE IF NOT EXISTS public.article_purchases (id uuid PRIMARY KEY DEFAULT gen_random_uuid(), article_id uuid NOT NULL REFERENCES public.articles(id) ON DELETE CASCADE, buyer_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE, creator_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE, tx_ref text NOT NULL UNIQUE, provider text NOT NULL DEFAULT 'flutterwave', status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','paid','failed','refunded')), base_amount numeric(12,2) NOT NULL CHECK (base_amount > 0), base_currency text NOT NULL CHECK (base_currency ~ '^[A-Z]{3}$'), charged_amount numeric(12,2), charged_currency text, fx_rate numeric(20,10), platform_fee numeric(12,2), creator_amount numeric(12,2), provider_transaction_id text, checkout_url text, created_at timestamptz NOT NULL DEFAULT now(), paid_at timestamptz);
CREATE INDEX IF NOT EXISTS article_purchases_buyer_idx ON public.article_purchases(buyer_id,created_at DESC);
CREATE INDEX IF NOT EXISTS article_purchases_creator_idx ON public.article_purchases(creator_id,created_at DESC);
ALTER TABLE public.article_purchases ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Buyers can view their article purchases" ON public.article_purchases FOR SELECT TO authenticated USING (auth.uid()=buyer_id);
CREATE POLICY "Creators can view their article sales" ON public.article_purchases FOR SELECT TO authenticated USING (auth.uid()=creator_id);

CREATE UNIQUE INDEX IF NOT EXISTS article_purchases_one_paid_idx ON public.article_purchases(article_id,buyer_id) WHERE status='paid';
