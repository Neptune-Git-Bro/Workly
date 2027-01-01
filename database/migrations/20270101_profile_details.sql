-- WORKLY professional profile details
CREATE TABLE public.profile_skills (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES neon_auth."user"(id) ON DELETE CASCADE,
  name varchar(80) NOT NULL,
  sort_order integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE UNIQUE INDEX profile_skills_user_name_key ON public.profile_skills (user_id, lower(name));
CREATE INDEX profile_skills_user_sort_idx ON public.profile_skills (user_id, sort_order, created_at);
CREATE TABLE public.profile_experience (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES neon_auth."user"(id) ON DELETE CASCADE,
  job_title varchar(120) NOT NULL,
  company varchar(120) NOT NULL,
  location varchar(100),
  employment_type varchar(40),
  start_date date,
  end_date date,
  is_current boolean NOT NULL DEFAULT false,
  description varchar(1200),
  sort_order integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT profile_experience_dates_check CHECK (end_date IS NULL OR start_date IS NULL OR end_date >= start_date)
);
CREATE INDEX profile_experience_user_sort_idx ON public.profile_experience (user_id, sort_order, start_date DESC);
CREATE TABLE public.profile_education (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES neon_auth."user"(id) ON DELETE CASCADE,
  institution varchar(160) NOT NULL,
  qualification varchar(120),
  field_of_study varchar(120),
  start_year integer,
  end_year integer,
  description varchar(800),
  sort_order integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT profile_education_years_check CHECK (
    (start_year IS NULL OR start_year BETWEEN 1950 AND 2150) AND
    (end_year IS NULL OR end_year BETWEEN 1950 AND 2150) AND
    (end_year IS NULL OR start_year IS NULL OR end_year >= start_year)
  )
);
CREATE INDEX profile_education_user_sort_idx ON public.profile_education (user_id, sort_order, start_year DESC);
