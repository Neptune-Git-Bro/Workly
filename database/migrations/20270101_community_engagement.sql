CREATE TABLE IF NOT EXISTS public.career_post_likes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  post_id uuid NOT NULL REFERENCES public.career_posts(id) ON DELETE CASCADE,
  user_id uuid NOT NULL REFERENCES neon_auth."user"(id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT career_post_likes_post_user_unique UNIQUE (post_id, user_id)
);
CREATE INDEX IF NOT EXISTS career_post_likes_post_idx ON public.career_post_likes(post_id, created_at DESC);
CREATE INDEX IF NOT EXISTS career_post_likes_user_idx ON public.career_post_likes(user_id, created_at DESC);
CREATE TABLE IF NOT EXISTS public.career_post_comments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  post_id uuid NOT NULL REFERENCES public.career_posts(id) ON DELETE CASCADE,
  user_id uuid NOT NULL REFERENCES neon_auth."user"(id) ON DELETE CASCADE,
  content text NOT NULL CHECK (char_length(trim(content)) BETWEEN 1 AND 1000),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS career_post_comments_post_idx ON public.career_post_comments(post_id, created_at ASC);
CREATE INDEX IF NOT EXISTS career_post_comments_user_idx ON public.career_post_comments(user_id, created_at DESC);
