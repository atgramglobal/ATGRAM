-- Grant founder command center access to the two explicitly designated founder accounts.
DO $$
DECLARE
  matched_count integer;
BEGIN
  SELECT count(DISTINCT p.id)
    INTO matched_count
  FROM public.profiles AS p
  WHERE lower(p.username) IN ('atfun', 'ezrashamwa');

  IF matched_count <> 2 THEN
    RAISE EXCEPTION
      'Expected exactly two founder profiles (@atfun and @ezrashamwa), found %; no roles were changed.',
      matched_count;
  END IF;
END
$$;

INSERT INTO public.user_roles (user_id, role)
SELECT p.id, 'admin'::public.app_role
FROM public.profiles AS p
WHERE lower(p.username) IN ('atfun', 'ezrashamwa')
ON CONFLICT (user_id, role) DO NOTHING;
