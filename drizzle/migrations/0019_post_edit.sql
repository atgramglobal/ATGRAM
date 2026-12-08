-- Allow authors to edit their own post caption and accessibility text.
CREATE POLICY "Authors edit their own posts"
  ON public.posts FOR UPDATE TO authenticated
  USING (user_id = auth.uid())
  WITH CHECK (user_id = auth.uid() AND NOT public.is_suspended(auth.uid()));
