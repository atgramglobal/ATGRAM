CREATE TYPE public.app_role AS ENUM ('admin', 'moderator', 'user');
CREATE TABLE public.user_roles (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  role public.app_role NOT NULL,
  UNIQUE (user_id, role)
);
GRANT SELECT ON public.user_roles TO authenticated;
GRANT ALL ON public.user_roles TO service_role;
ALTER TABLE public.user_roles ENABLE ROW LEVEL SECURITY;
CREATE POLICY "roles own read" ON public.user_roles FOR SELECT TO authenticated USING (auth.uid() = user_id);

CREATE OR REPLACE FUNCTION public.has_role(_user_id uuid, _role public.app_role)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS (SELECT 1 FROM public.user_roles WHERE user_id = _user_id AND role = _role)
$$;
CREATE OR REPLACE FUNCTION public.is_staff(_user_id uuid)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS (SELECT 1 FROM public.user_roles WHERE user_id = _user_id AND role IN ('admin','moderator'))
$$;

-- First account ever created becomes admin (bootstrap)
CREATE OR REPLACE FUNCTION public.bootstrap_first_admin()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM public.user_roles WHERE role = 'admin') THEN
    INSERT INTO public.user_roles (user_id, role) VALUES (NEW.id, 'admin') ON CONFLICT DO NOTHING;
  END IF;
  RETURN NEW;
END $$;
CREATE TRIGGER profiles_bootstrap_admin AFTER INSERT ON public.profiles FOR EACH ROW EXECUTE FUNCTION public.bootstrap_first_admin();

-- Restrictions / suspensions
CREATE TABLE public.account_restrictions (
  user_id uuid PRIMARY KEY REFERENCES public.profiles(id) ON DELETE CASCADE,
  reason text NOT NULL,
  until timestamptz,
  created_by uuid NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.account_restrictions TO authenticated;
GRANT ALL ON public.account_restrictions TO service_role;
ALTER TABLE public.account_restrictions ENABLE ROW LEVEL SECURITY;
CREATE POLICY "restrictions own or staff read" ON public.account_restrictions FOR SELECT TO authenticated USING (auth.uid() = user_id OR public.is_staff(auth.uid()));
CREATE POLICY "restrictions staff insert" ON public.account_restrictions FOR INSERT TO authenticated WITH CHECK (public.is_staff(auth.uid()) AND created_by = auth.uid());
CREATE POLICY "restrictions staff update" ON public.account_restrictions FOR UPDATE TO authenticated USING (public.is_staff(auth.uid())) WITH CHECK (public.is_staff(auth.uid()));
CREATE POLICY "restrictions staff delete" ON public.account_restrictions FOR DELETE TO authenticated USING (public.is_staff(auth.uid()));

CREATE OR REPLACE FUNCTION public.is_suspended(_user_id uuid)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS (SELECT 1 FROM public.account_restrictions WHERE user_id = _user_id AND (until IS NULL OR until > now()))
$$;

-- Mutes
CREATE TABLE public.mutes (
  muter_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  muted_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (muter_id, muted_id),
  CHECK (muter_id <> muted_id)
);
GRANT SELECT, INSERT, DELETE ON public.mutes TO authenticated;
GRANT ALL ON public.mutes TO service_role;
ALTER TABLE public.mutes ENABLE ROW LEVEL SECURITY;
CREATE POLICY "mutes own read" ON public.mutes FOR SELECT TO authenticated USING (auth.uid() = muter_id);
CREATE POLICY "mutes own insert" ON public.mutes FOR INSERT TO authenticated WITH CHECK (auth.uid() = muter_id);
CREATE POLICY "mutes own delete" ON public.mutes FOR DELETE TO authenticated USING (auth.uid() = muter_id);

-- Post reports: category + status, staff access
ALTER TABLE public.reports ADD COLUMN category text NOT NULL DEFAULT 'other';
ALTER TABLE public.reports ADD COLUMN status text NOT NULL DEFAULT 'open' CHECK (status IN ('open','dismissed','actioned'));
ALTER TABLE public.reports ADD COLUMN resolved_by uuid;
ALTER TABLE public.reports ADD COLUMN resolved_at timestamptz;
GRANT UPDATE ON public.reports TO authenticated;
CREATE POLICY "reports staff read" ON public.reports FOR SELECT TO authenticated USING (public.is_staff(auth.uid()));
CREATE POLICY "reports staff update" ON public.reports FOR UPDATE TO authenticated USING (public.is_staff(auth.uid())) WITH CHECK (public.is_staff(auth.uid()));

-- Account reports
CREATE TABLE public.account_reports (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  reporter_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  reported_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  category text NOT NULL DEFAULT 'other',
  reason text NOT NULL CHECK (char_length(reason) BETWEEN 1 AND 500),
  status text NOT NULL DEFAULT 'open' CHECK (status IN ('open','dismissed','actioned')),
  resolved_by uuid,
  resolved_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  CHECK (reporter_id <> reported_id)
);
GRANT SELECT, INSERT, UPDATE ON public.account_reports TO authenticated;
GRANT ALL ON public.account_reports TO service_role;
ALTER TABLE public.account_reports ENABLE ROW LEVEL SECURITY;
CREATE POLICY "acct reports own insert" ON public.account_reports FOR INSERT TO authenticated WITH CHECK (auth.uid() = reporter_id);
CREATE POLICY "acct reports own or staff read" ON public.account_reports FOR SELECT TO authenticated USING (auth.uid() = reporter_id OR public.is_staff(auth.uid()));
CREATE POLICY "acct reports staff update" ON public.account_reports FOR UPDATE TO authenticated USING (public.is_staff(auth.uid())) WITH CHECK (public.is_staff(auth.uid()));

-- Audit log
CREATE TABLE public.admin_audit_log (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  actor_id uuid NOT NULL,
  action text NOT NULL,
  target text,
  details text,
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT ON public.admin_audit_log TO authenticated;
GRANT ALL ON public.admin_audit_log TO service_role;
ALTER TABLE public.admin_audit_log ENABLE ROW LEVEL SECURITY;
CREATE POLICY "audit staff read" ON public.admin_audit_log FOR SELECT TO authenticated USING (public.is_staff(auth.uid()));
CREATE POLICY "audit staff insert" ON public.admin_audit_log FOR INSERT TO authenticated WITH CHECK (public.is_staff(auth.uid()) AND actor_id = auth.uid());

-- Staff may remove posts and comments
CREATE POLICY "posts staff delete" ON public.posts FOR DELETE TO authenticated USING (public.is_staff(auth.uid()));
CREATE POLICY "comments staff delete" ON public.comments FOR DELETE TO authenticated USING (public.is_staff(auth.uid()));

-- Suspended accounts cannot post, comment, message or follow
DROP POLICY "posts own insert" ON public.posts;
CREATE POLICY "posts own insert" ON public.posts FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id AND NOT public.is_suspended(auth.uid()));
DROP POLICY "comments own insert" ON public.comments;
CREATE POLICY "comments own insert" ON public.comments FOR INSERT TO authenticated
  WITH CHECK (auth.uid() = user_id AND NOT public.is_suspended(auth.uid()) AND NOT public.is_blocked_between(user_id, (SELECT p.user_id FROM public.posts p WHERE p.id = post_id)));
DROP POLICY "messages send own" ON public.messages;
CREATE POLICY "messages send own" ON public.messages FOR INSERT TO authenticated
  WITH CHECK (auth.uid() = sender_id AND NOT public.is_suspended(auth.uid()) AND NOT public.is_blocked_between(sender_id, recipient_id));
DROP POLICY "follows own insert" ON public.follows;
CREATE POLICY "follows own insert" ON public.follows FOR INSERT TO authenticated
  WITH CHECK (auth.uid() = follower_id AND NOT public.is_suspended(auth.uid()) AND NOT public.is_blocked_between(follower_id, following_id));

-- Platform stats for staff only
CREATE OR REPLACE FUNCTION public.admin_stats()
RETURNS json LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF NOT public.is_staff(auth.uid()) THEN RAISE EXCEPTION 'forbidden'; END IF;
  RETURN json_build_object(
    'accounts', (SELECT count(*) FROM profiles),
    'new_accounts_7d', (SELECT count(*) FROM profiles WHERE created_at > now() - interval '7 days'),
    'posts', (SELECT count(*) FROM posts),
    'posts_7d', (SELECT count(*) FROM posts WHERE created_at > now() - interval '7 days'),
    'open_post_reports', (SELECT count(*) FROM reports WHERE status = 'open'),
    'open_account_reports', (SELECT count(*) FROM account_reports WHERE status = 'open'),
    'suspended', (SELECT count(*) FROM account_restrictions WHERE until IS NULL OR until > now())
  );
END $$;