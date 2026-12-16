-- Tighten the public API and storage defaults after the feature migrations.
-- The app uses authenticated sessions; public share previews use a narrow RPC.
REVOKE ALL ON ALL TABLES IN SCHEMA public FROM anon;
REVOKE ALL ON ALL SEQUENCES IN SCHEMA public FROM anon;
ALTER DEFAULT PRIVILEGES IN SCHEMA public REVOKE ALL ON TABLES FROM anon;
ALTER DEFAULT PRIVILEGES IN SCHEMA public REVOKE EXECUTE ON FUNCTIONS FROM PUBLIC;

-- Remove default PUBLIC/anon function execution. Re-grant only intended app RPCs
-- and RLS helper functions below. Trigger-only functions remain non-callable.
REVOKE ALL ON ALL FUNCTIONS IN SCHEMA public FROM PUBLIC, anon, authenticated;

GRANT EXECUTE ON FUNCTION public.accept_follow_request(uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.admin_stats() TO authenticated;
GRANT EXECUTE ON FUNCTION public.can_moderate_community(uuid, uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.can_request_community(uuid, text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.can_view_posts_of(uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.can_view_story_sticker(uuid, uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.get_post_view_counts(uuid[]) TO authenticated;
GRANT EXECUTE ON FUNCTION public.has_role(uuid, public.app_role) TO authenticated;
GRANT EXECUTE ON FUNCTION public.is_blocked_between(uuid, uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.is_channel_follower(uuid, uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.is_channel_owner(uuid, uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.is_community_member(uuid, uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.is_community_owner(uuid, uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.is_community_participant(uuid, uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.is_community_public(uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.is_group_admin(uuid, uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.is_group_member(uuid, uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.is_public_channel(uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.is_staff(uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.is_suspended(uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.is_user_online(uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.notification_activity() TO authenticated;
GRANT EXECUTE ON FUNCTION public.public_share_lookup(uuid) TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.record_post_view(uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.reserve_alt_text_request() TO authenticated;
GRANT EXECUTE ON FUNCTION public.touch_activity() TO authenticated;
GRANT EXECUTE ON FUNCTION public.purge_expired_comments() TO service_role;
GRANT EXECUTE ON FUNCTION public.purge_expired_direct_messages() TO service_role;
GRANT EXECUTE ON FUNCTION public.process_due_scheduled_messages() TO service_role;

-- View-count RPCs must not disclose activity on posts the caller cannot view.
CREATE OR REPLACE FUNCTION public.get_post_view_counts(p_post_ids uuid[])
RETURNS TABLE(post_id uuid, view_count bigint)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $function$
  SELECT p.id, count(pv.id)::bigint
  FROM public.posts p
  LEFT JOIN public.post_views pv ON pv.post_id = p.id
  WHERE p.id = ANY(coalesce(p_post_ids, '{}'::uuid[]))
    AND public.can_view_posts_of(p.user_id)
  GROUP BY p.id;
$function$;

CREATE OR REPLACE FUNCTION public.record_post_view(p_post_id uuid)
RETURNS bigint
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $function$
DECLARE
  v_viewer uuid := auth.uid();
  v_owner uuid;
  v_count bigint;
BEGIN
  IF v_viewer IS NULL THEN
    RAISE EXCEPTION 'Authentication required';
  END IF;

  SELECT user_id INTO v_owner FROM public.posts WHERE id = p_post_id;
  IF v_owner IS NULL THEN
    RAISE EXCEPTION 'Post not found';
  END IF;
  IF NOT public.can_view_posts_of(v_owner) THEN
    RAISE EXCEPTION 'Post is not available';
  END IF;

  IF v_owner <> v_viewer THEN
    INSERT INTO public.post_views(post_id, viewer_id)
    VALUES (p_post_id, v_viewer)
    ON CONFLICT (post_id, viewer_id) DO NOTHING;
  END IF;

  SELECT count(*) INTO v_count FROM public.post_views WHERE post_id = p_post_id;
  RETURN v_count;
END;
$function$;

-- The presenter bucket is private. Remove the older broad public-read policy
-- and legacy staff policies superseded by the narrower published/staff rules.
UPDATE storage.buckets
SET public = false,
    file_size_limit = 104857600,
    allowed_mime_types = ARRAY['video/mp4']::text[]
WHERE id = 'atfun-news-videos';

DROP POLICY IF EXISTS "Public can view ATFUN news presenter videos" ON storage.objects;
DROP POLICY IF EXISTS "Staff can upload ATFUN news presenter videos" ON storage.objects;
DROP POLICY IF EXISTS "Staff can update ATFUN news presenter videos" ON storage.objects;
DROP POLICY IF EXISTS "Staff can delete ATFUN news presenter videos" ON storage.objects;

NOTIFY pgrst, 'reload schema';
