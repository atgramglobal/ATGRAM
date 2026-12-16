-- Persist ATFUN Marketplace listings, seller profiles, saved products and orders.
CREATE TABLE public.marketplace_sellers (
  user_id uuid PRIMARY KEY REFERENCES public.profiles(id) ON DELETE CASCADE,
  shop_name text NOT NULL CHECK (char_length(btrim(shop_name)) BETWEEN 1 AND 70),
  contact text NOT NULL CHECK (char_length(btrim(contact)) BETWEEN 1 AND 100),
  country text NOT NULL CHECK (char_length(btrim(country)) BETWEEN 1 AND 60),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE public.marketplace_products (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  seller_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  seller_name text NOT NULL CHECK (char_length(btrim(seller_name)) BETWEEN 1 AND 70),
  name text NOT NULL CHECK (char_length(btrim(name)) BETWEEN 1 AND 90),
  category text NOT NULL CHECK (char_length(btrim(category)) BETWEEN 1 AND 60),
  description text NOT NULL DEFAULT '' CHECK (char_length(description) <= 1200),
  price_value numeric(14,2) NOT NULL CHECK (price_value > 0),
  currency text NOT NULL CHECK (currency ~ '^[A-Z]{3}$'),
  image_url text CHECK (image_url IS NULL OR image_url ~ '^https://'),
  status text NOT NULL DEFAULT 'active' CHECK (status IN ('active','deleted')),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX marketplace_products_browse_idx
  ON public.marketplace_products(status, category, created_at DESC);
CREATE INDEX marketplace_products_seller_idx
  ON public.marketplace_products(seller_id, created_at DESC);

CREATE TABLE public.marketplace_saved_products (
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  product_id uuid NOT NULL REFERENCES public.marketplace_products(id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, product_id)
);

CREATE TABLE public.marketplace_orders (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  buyer_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  seller_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE RESTRICT,
  currency text NOT NULL CHECK (currency ~ '^[A-Z]{3}$'),
  subtotal numeric(14,2) NOT NULL CHECK (subtotal > 0),
  delivery_address text NOT NULL CHECK (char_length(btrim(delivery_address)) BETWEEN 5 AND 500),
  delivery_phone text NOT NULL CHECK (char_length(btrim(delivery_phone)) BETWEEN 7 AND 40),
  status text NOT NULL DEFAULT 'placed' CHECK (status IN ('placed','accepted','fulfilled','cancelled')),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CHECK (buyer_id <> seller_id)
);
CREATE INDEX marketplace_orders_buyer_idx ON public.marketplace_orders(buyer_id, created_at DESC);
CREATE INDEX marketplace_orders_seller_idx ON public.marketplace_orders(seller_id, created_at DESC);

CREATE TABLE public.marketplace_order_items (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id uuid NOT NULL REFERENCES public.marketplace_orders(id) ON DELETE CASCADE,
  product_id uuid REFERENCES public.marketplace_products(id) ON DELETE SET NULL,
  product_name text NOT NULL CHECK (char_length(product_name) BETWEEN 1 AND 90),
  quantity integer NOT NULL CHECK (quantity BETWEEN 1 AND 99),
  unit_price numeric(14,2) NOT NULL CHECK (unit_price > 0),
  currency text NOT NULL CHECK (currency ~ '^[A-Z]{3}$'),
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX marketplace_order_items_order_idx ON public.marketplace_order_items(order_id);

ALTER TABLE public.marketplace_sellers ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.marketplace_products ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.marketplace_saved_products ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.marketplace_orders ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.marketplace_order_items ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON public.marketplace_sellers, public.marketplace_products,
  public.marketplace_saved_products, public.marketplace_orders,
  public.marketplace_order_items FROM anon, authenticated;
GRANT ALL ON public.marketplace_sellers, public.marketplace_products,
  public.marketplace_saved_products, public.marketplace_orders,
  public.marketplace_order_items TO service_role;

GRANT SELECT, INSERT, UPDATE, DELETE ON public.marketplace_sellers TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.marketplace_products TO authenticated;
GRANT SELECT, INSERT, DELETE ON public.marketplace_saved_products TO authenticated;
GRANT SELECT ON public.marketplace_orders, public.marketplace_order_items TO authenticated;
GRANT UPDATE (status) ON public.marketplace_orders TO authenticated;

CREATE POLICY "Sellers manage their private shop profile"
ON public.marketplace_sellers FOR ALL TO authenticated
USING (user_id = auth.uid())
WITH CHECK (user_id = auth.uid() AND NOT public.is_suspended(auth.uid()));

CREATE POLICY "Marketplace products are visible to signed-in users"
ON public.marketplace_products FOR SELECT TO authenticated
USING (
  (status = 'active' AND NOT public.is_suspended(seller_id)
    AND NOT public.is_blocked_between(auth.uid(), seller_id))
  OR seller_id = auth.uid()
);
CREATE POLICY "Sellers create their own products"
ON public.marketplace_products FOR INSERT TO authenticated
WITH CHECK (seller_id = auth.uid() AND NOT public.is_suspended(auth.uid()));
CREATE POLICY "Sellers update their own products"
ON public.marketplace_products FOR UPDATE TO authenticated
USING (seller_id = auth.uid())
WITH CHECK (seller_id = auth.uid() AND NOT public.is_suspended(auth.uid()));
CREATE POLICY "Sellers delete their own products"
ON public.marketplace_products FOR DELETE TO authenticated
USING (seller_id = auth.uid());

CREATE POLICY "Users view their saved products"
ON public.marketplace_saved_products FOR SELECT TO authenticated
USING (user_id = auth.uid());
CREATE POLICY "Users save active products"
ON public.marketplace_saved_products FOR INSERT TO authenticated
WITH CHECK (
  user_id = auth.uid()
  AND EXISTS (SELECT 1 FROM public.marketplace_products p WHERE p.id = product_id AND p.status = 'active')
);
CREATE POLICY "Users remove saved products"
ON public.marketplace_saved_products FOR DELETE TO authenticated
USING (user_id = auth.uid());

CREATE POLICY "Buyers and sellers view marketplace orders"
ON public.marketplace_orders FOR SELECT TO authenticated
USING (buyer_id = auth.uid() OR seller_id = auth.uid());
CREATE POLICY "Sellers update order status"
ON public.marketplace_orders FOR UPDATE TO authenticated
USING (seller_id = auth.uid())
WITH CHECK (seller_id = auth.uid() AND status IN ('accepted','fulfilled','cancelled'));

CREATE POLICY "Order participants view order items"
ON public.marketplace_order_items FOR SELECT TO authenticated
USING (
  EXISTS (
    SELECT 1 FROM public.marketplace_orders o
    WHERE o.id = order_id AND auth.uid() IN (o.buyer_id, o.seller_id)
  )
);

CREATE OR REPLACE FUNCTION public.place_marketplace_order(
  p_seller_id uuid,
  p_currency text,
  p_delivery_address text,
  p_delivery_phone text,
  p_items jsonb
)
RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $function$
DECLARE
  v_buyer uuid := auth.uid();
  v_item jsonb;
  v_product public.marketplace_products%ROWTYPE;
  v_quantity integer;
  v_subtotal numeric(14,2) := 0;
  v_order_id uuid;
  v_count integer := 0;
BEGIN
  IF v_buyer IS NULL THEN RAISE EXCEPTION 'Sign in required'; END IF;
  IF p_seller_id = v_buyer THEN RAISE EXCEPTION 'You cannot order from your own shop'; END IF;
  IF public.is_suspended(v_buyer) OR public.is_suspended(p_seller_id) THEN
    RAISE EXCEPTION 'This account cannot place or receive orders';
  END IF;
  IF public.is_blocked_between(v_buyer, p_seller_id) THEN
    RAISE EXCEPTION 'This seller is unavailable';
  END IF;
  IF p_currency !~ '^[A-Z]{3}$'
    OR char_length(btrim(p_delivery_address)) NOT BETWEEN 5 AND 500
    OR char_length(btrim(p_delivery_phone)) NOT BETWEEN 7 AND 40
    OR jsonb_typeof(p_items) <> 'array'
    OR jsonb_array_length(p_items) NOT BETWEEN 1 AND 50 THEN
    RAISE EXCEPTION 'Check your delivery details and basket';
  END IF;

  FOR v_item IN SELECT value FROM jsonb_array_elements(p_items)
  LOOP
    v_quantity := (v_item->>'quantity')::integer;
    IF v_quantity NOT BETWEEN 1 AND 99 THEN RAISE EXCEPTION 'Invalid item quantity'; END IF;
    SELECT * INTO v_product
    FROM public.marketplace_products
    WHERE id = (v_item->>'product_id')::uuid
      AND seller_id = p_seller_id
      AND status = 'active'
    FOR SHARE;
    IF NOT FOUND THEN RAISE EXCEPTION 'A product is no longer available'; END IF;
    IF v_product.currency <> p_currency THEN RAISE EXCEPTION 'Use one currency per order'; END IF;
    v_subtotal := v_subtotal + (v_product.price_value * v_quantity);
    v_count := v_count + 1;
  END LOOP;

  INSERT INTO public.marketplace_orders(
    buyer_id, seller_id, currency, subtotal, delivery_address, delivery_phone
  ) VALUES (
    v_buyer, p_seller_id, p_currency, v_subtotal,
    btrim(p_delivery_address), btrim(p_delivery_phone)
  ) RETURNING id INTO v_order_id;

  FOR v_item IN SELECT value FROM jsonb_array_elements(p_items)
  LOOP
    v_quantity := (v_item->>'quantity')::integer;
    SELECT * INTO v_product
    FROM public.marketplace_products
    WHERE id = (v_item->>'product_id')::uuid
      AND seller_id = p_seller_id
      AND status = 'active';
    INSERT INTO public.marketplace_order_items(
      order_id, product_id, product_name, quantity, unit_price, currency
    ) VALUES (
      v_order_id, v_product.id, v_product.name, v_quantity,
      v_product.price_value, v_product.currency
    );
  END LOOP;
  RETURN v_order_id;
END;
$function$;

REVOKE ALL ON FUNCTION public.place_marketplace_order(uuid, text, text, text, jsonb)
  FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.place_marketplace_order(uuid, text, text, text, jsonb)
  TO authenticated;

NOTIFY pgrst, 'reload schema';
