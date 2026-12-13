-- Allow each authenticated user to update only their own uploaded article metadata.
DROP POLICY IF EXISTS "Users can update their own articles" ON public.articles;
CREATE POLICY "Users can update their own articles"
  ON public.articles FOR UPDATE TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);
