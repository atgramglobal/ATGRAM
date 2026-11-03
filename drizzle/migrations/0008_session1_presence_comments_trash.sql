-- Online presence: heartbeat timestamp + privacy toggle on profiles
ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS last_active_at timestamptz,
  ADD COLUMN IF NOT EXISTS show_activity_status boolean NOT NULL DEFAULT true;

-- Comment threading, pinning, soft-delete trash
ALTER TABLE public.comments
  ADD COLUMN IF NOT EXISTS parent_id uuid REFERENCES public.comments(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS deleted_at timestamptz;

ALTER TABLE public.posts
  ADD COLUMN IF NOT EXISTS pinned_comment_id uuid;

-- Comment likes
CREATE TABLE public.comment_likes (
  comment_id uuid NOT NULL REFERENCES public.comments(id) ON DELETE CASCADE,
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (comment_id, user_id)
);
GRANT SELECT, INSERT, DELETE ON public.comment_likes TO authenticated;
GRANT ALL ON public.comment_likes TO service_role;
ALTER TABLE public.comment_likes ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Comment likes visible to post viewers" ON public.comment_likes
  FOR SELECT TO authenticated
  USING (EXISTS (
    SELECT 1 FROM public.comments c
    WHERE c.id = comment_id AND public.can_view_posts_of((SELECT p.user_id FROM public.posts p WHERE p.id = c.post_id))
  ));
CREATE POLICY "Users like comments" ON public.comment_likes
  FOR INSERT TO authenticated
  WITH CHECK (user_id = auth.uid() AND NOT public.is_suspended(auth.uid()));
CREATE POLICY "Users unlike comments" ON public.comment_likes
  FOR DELETE TO authenticated
  USING (user_id = auth.uid());

-- Comment insert policy: allow replies (parent_id) but keep existing rules.
-- Existing insert policy remains; add parent validation via trigger instead of replacing policy.
CREATE OR REPLACE FUNCTION public.validate_comment_parent()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF NEW.parent_id IS NOT NULL THEN
    IF NOT EXISTS (SELECT 1 FROM public.comments p WHERE p.id = NEW.parent_id AND p.post_id = NEW.post_id AND p.deleted_at IS NULL) THEN
      RAISE EXCEPTION 'Invalid reply target';
    END IF;
  END IF;
  RETURN NEW;
END $$;
DROP TRIGGER IF EXISTS validate_comment_parent ON public.comments;
CREATE TRIGGER validate_comment_parent BEFORE INSERT ON public.comments
  FOR EACH ROW EXECUTE FUNCTION public.validate_comment_parent();

-- Soft-delete: only comment author or post owner can mark deleted; 30-day retention.
CREATE POLICY "Authors and post owners soft-delete comments" ON public.comments
  FOR UPDATE TO authenticated
  USING (user_id = auth.uid() OR EXISTS (SELECT 1 FROM public.posts p WHERE p.id = post_id AND p.user_id = auth.uid()))
  WITH CHECK (user_id = (SELECT c.user_id FROM public.comments c WHERE c.id = comments.id));

-- Pin: only post owner sets/clears pinned_comment_id, and it must belong to the post.
CREATE OR REPLACE FUNCTION public.validate_pinned_comment()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF NEW.pinned_comment_id IS NOT NULL THEN
    IF NEW.user_id <> auth.uid() THEN
      RAISE EXCEPTION 'Only the post owner can pin a comment';
    END IF;
    IF NOT EXISTS (SELECT 1 FROM public.comments c WHERE c.id = NEW.pinned_comment_id AND c.post_id = NEW.id AND c.deleted_at IS NULL) THEN
      RAISE EXCEPTION 'Pinned comment must belong to this post';
    END IF;
  END IF;
  RETURN NEW;
END $$;
DROP TRIGGER IF EXISTS validate_pinned_comment ON public.posts;
CREATE TRIGGER validate_pinned_comment BEFORE UPDATE OF pinned_comment_id ON public.posts
  FOR EACH ROW EXECUTE FUNCTION public.validate_pinned_comment();

-- Purge comments whose 30-day trash retention has expired (called by scheduled cleanup).
CREATE OR REPLACE FUNCTION public.purge_expired_comments()
RETURNS integer
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE n int;
BEGIN
  DELETE FROM public.comments WHERE deleted_at IS NOT NULL AND deleted_at < now() - interval '30 days';
  GET DIAGNOSTICS n = ROW_COUNT;
  RETURN n;
END $$;

-- Online presence: only mutual-visible users see activity; respects show_activity_status.
CREATE OR REPLACE FUNCTION public.is_user_online(_user uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY INVOKER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.profiles p
    WHERE p.id = _user
      AND p.show_activity_status
      AND p.last_active_at > now() - interval '5 minutes'
      AND auth.uid() IS NOT NULL
      AND NOT public.is_blocked_between(auth.uid(), _user)
  );
$$;

-- Heartbeat: users stamp their own activity.
CREATE OR REPLACE FUNCTION public.touch_activity()
RETURNS void
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path = public
AS $$
BEGIN
  UPDATE public.profiles SET last_active_at = now() WHERE id = auth.uid();
END $$;