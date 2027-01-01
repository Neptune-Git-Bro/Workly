-- WORKLY in-app notifications for follows and community engagement.
CREATE TABLE IF NOT EXISTS public.notifications (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  recipient_user_id uuid NOT NULL REFERENCES neon_auth."user"(id) ON DELETE CASCADE,
  actor_user_id uuid REFERENCES neon_auth."user"(id) ON DELETE SET NULL,
  type varchar(32) NOT NULL CHECK (type IN ('follow', 'post_like', 'post_comment')),
  entity_id uuid,
  created_at timestamptz NOT NULL DEFAULT now(),
  read_at timestamptz,
  CONSTRAINT notifications_not_self CHECK (actor_user_id IS NULL OR actor_user_id <> recipient_user_id)
);
CREATE INDEX IF NOT EXISTS notifications_recipient_created_idx ON public.notifications (recipient_user_id, created_at DESC);
CREATE INDEX IF NOT EXISTS notifications_recipient_unread_idx ON public.notifications (recipient_user_id, created_at DESC) WHERE read_at IS NULL;
CREATE INDEX IF NOT EXISTS notifications_actor_idx ON public.notifications (actor_user_id, created_at DESC);
