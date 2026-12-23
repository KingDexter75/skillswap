CREATE TABLE IF NOT EXISTS files (
  id text PRIMARY KEY,
  owner_id text NOT NULL,
  name text NOT NULL,
  mime text NOT NULL,
  size bigint NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS users (
  id text PRIMARY KEY,
  email text NOT NULL UNIQUE,
  password_hash text NOT NULL,
  role text NOT NULL DEFAULT 'student' CHECK (role IN ('student', 'admin')),
  status text NOT NULL DEFAULT 'Actif' CHECK (status IN ('Actif', 'Suspendu')),
  full_name text NOT NULL,
  short_name text NOT NULL,
  initials text NOT NULL,
  university text NOT NULL,
  faculty text NOT NULL,
  field text NOT NULL,
  level text NOT NULL,
  city text NOT NULL,
  bio text NOT NULL DEFAULT '',
  photo_id text REFERENCES files (id),
  slots text[] NOT NULL DEFAULT '{Soir,Week-end}',
  learning_mode text NOT NULL DEFAULT 'Les deux',
  teach_goal int NOT NULL DEFAULT 2,
  learn_goal int NOT NULL DEFAULT 2,
  joined_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS auth_sessions (
  token_hash text PRIMARY KEY,
  user_id text NOT NULL REFERENCES users (id) ON DELETE CASCADE,
  expires_at timestamptz NOT NULL
);

CREATE TABLE IF NOT EXISTS activity_days (
  user_id text NOT NULL REFERENCES users (id) ON DELETE CASCADE,
  day date NOT NULL,
  PRIMARY KEY (user_id, day)
);

CREATE TABLE IF NOT EXISTS settings (key text PRIMARY KEY, value jsonb NOT NULL);
CREATE TABLE IF NOT EXISTS topics (id text PRIMARY KEY, label text NOT NULL, icon text NOT NULL, position serial);

CREATE TABLE IF NOT EXISTS institutions (
  id text PRIMARY KEY,
  name text NOT NULL,
  domain text NOT NULL,
  city text NOT NULL,
  status text NOT NULL DEFAULT 'En attente' CHECK (status IN ('Vérifié', 'En attente', 'Refusé'))
);

CREATE TABLE IF NOT EXISTS skills (
  id text PRIMARY KEY,
  user_id text NOT NULL REFERENCES users (id) ON DELETE CASCADE,
  list text NOT NULL CHECK (list IN ('offers', 'wants')),
  name text NOT NULL,
  topic text NOT NULL REFERENCES topics (id),
  level text NOT NULL,
  experience text NOT NULL,
  availability text NOT NULL,
  mode text NOT NULL,
  rate int NOT NULL CHECK (rate BETWEEN 1 AND 600),
  validation text NOT NULL DEFAULT 'declared' CHECK (validation IN ('declared', 'certified')),
  position serial
);

-- Les bonnes réponses ne quittent pas cette table. L'essai survit à la compétence pour que la limite par jour ne se contourne pas.
CREATE TABLE IF NOT EXISTS skill_tests (
  id serial PRIMARY KEY,
  skill_id text REFERENCES skills (id) ON DELETE SET NULL,
  user_id text NOT NULL REFERENCES users (id) ON DELETE CASCADE,
  name text NOT NULL,
  topic text NOT NULL,
  level text NOT NULL,
  questions jsonb,
  score int,
  started_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now()
);
-- Deux clics ne lancent pas deux générations.
CREATE UNIQUE INDEX IF NOT EXISTS skill_tests_pending ON skill_tests (skill_id) WHERE started_at IS NULL;
CREATE INDEX IF NOT EXISTS skill_tests_user ON skill_tests (user_id);

CREATE TABLE IF NOT EXISTS listings (
  id text PRIMARY KEY,
  user_id text NOT NULL REFERENCES users (id) ON DELETE CASCADE,
  kind text NOT NULL CHECK (kind IN ('offer', 'request')),
  subject text NOT NULL,
  level text NOT NULL,
  mode text NOT NULL,
  description text NOT NULL,
  hours real NOT NULL CHECK (hours > 0),
  skill_id text REFERENCES skills (id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS tutoring_sessions (
  id text PRIMARY KEY,
  tutor_id text NOT NULL REFERENCES users (id),
  learner_id text NOT NULL REFERENCES users (id),
  requested_by text NOT NULL REFERENCES users (id),
  subject text NOT NULL,
  topic text NOT NULL,
  icon text NOT NULL,
  date date NOT NULL,
  start_time text NOT NULL,
  end_time text NOT NULL,
  mode text NOT NULL,
  location text NOT NULL,
  hours real NOT NULL CHECK (hours > 0),
  status text NOT NULL DEFAULT 'pending',
  tutor_validated boolean NOT NULL DEFAULT false,
  learner_validated boolean NOT NULL DEFAULT false,
  notes text,
  updated_at timestamptz NOT NULL DEFAULT now(),
  CHECK (tutor_id <> learner_id)
);

CREATE TABLE IF NOT EXISTS reviews (
  id text PRIMARY KEY,
  session_id text REFERENCES tutoring_sessions (id),
  author_id text NOT NULL REFERENCES users (id),
  target_id text NOT NULL REFERENCES users (id),
  subject text NOT NULL,
  criteria jsonb NOT NULL,
  comment text NOT NULL DEFAULT '',
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (session_id, author_id)
);

-- Une opération ne peut toucher un compte qu'une fois : la clé primaire interdit le double paiement.
CREATE TABLE IF NOT EXISTS transactions (
  ref text NOT NULL,
  account text NOT NULL REFERENCES users (id),
  kind text NOT NULL,
  date date NOT NULL,
  label text NOT NULL,
  amount int NOT NULL CHECK (amount <> 0),
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (ref, account)
);

CREATE OR REPLACE FUNCTION refuse_ledger_change() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  RAISE EXCEPTION 'L''historique des SkillCoins ne peut pas être modifié.';
END $$;
CREATE OR REPLACE TRIGGER transactions_immutable BEFORE UPDATE OR DELETE OR TRUNCATE ON transactions
  FOR EACH STATEMENT EXECUTE FUNCTION refuse_ledger_change();

CREATE TABLE IF NOT EXISTS conversations (
  id text PRIMARY KEY,
  user_a text NOT NULL REFERENCES users (id),
  user_b text NOT NULL REFERENCES users (id),
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (user_a, user_b),
  CHECK (user_a < user_b)
);

CREATE TABLE IF NOT EXISTS messages (
  id text PRIMARY KEY,
  conversation_id text NOT NULL REFERENCES conversations (id),
  sender_id text NOT NULL REFERENCES users (id),
  body text NOT NULL,
  file_id text REFERENCES files (id),
  created_at timestamptz NOT NULL DEFAULT now(),
  read_at timestamptz
);
CREATE INDEX IF NOT EXISTS messages_conversation ON messages (conversation_id, created_at);
CREATE INDEX IF NOT EXISTS messages_file ON messages (file_id);

CREATE TABLE IF NOT EXISTS notifications (
  id text PRIMARY KEY,
  user_id text NOT NULL REFERENCES users (id) ON DELETE CASCADE,
  kind text NOT NULL,
  title text NOT NULL,
  body text NOT NULL,
  read boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS notifications_user ON notifications (user_id, created_at DESC);

CREATE TABLE IF NOT EXISTS resources (
  id text PRIMARY KEY,
  author_id text NOT NULL REFERENCES users (id),
  file_id text REFERENCES files (id),
  title text NOT NULL,
  subject text NOT NULL,
  description text NOT NULL,
  file_type text NOT NULL,
  pages int NOT NULL CHECK (pages >= 1),
  size_mb real NOT NULL,
  rating real NOT NULL DEFAULT 0,
  downloads int NOT NULL DEFAULT 0,
  status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'rejected')),
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS courses (
  id text PRIMARY KEY,
  author_id text NOT NULL REFERENCES users (id),
  title text NOT NULL,
  subtitle text NOT NULL,
  description text NOT NULL,
  objectives text[] NOT NULL,
  topic text NOT NULL REFERENCES topics (id),
  level text NOT NULL,
  cover_id text REFERENCES files (id),
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS lessons (
  id text PRIMARY KEY,
  course_id text NOT NULL REFERENCES courses (id) ON DELETE CASCADE,
  section text NOT NULL,
  section_position int NOT NULL,
  position int NOT NULL,
  title text NOT NULL,
  seconds int NOT NULL CHECK (seconds BETWEEN 1 AND 1800),
  src text NOT NULL,
  file_id text REFERENCES files (id),
  preview boolean NOT NULL DEFAULT false
);

CREATE TABLE IF NOT EXISTS lesson_progress (
  user_id text NOT NULL REFERENCES users (id) ON DELETE CASCADE,
  lesson_id text NOT NULL REFERENCES lessons (id) ON DELETE CASCADE,
  completed boolean NOT NULL DEFAULT false,
  seconds real NOT NULL DEFAULT 0,
  started_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, lesson_id)
);

CREATE TABLE IF NOT EXISTS lesson_files (
  lesson_id text NOT NULL REFERENCES lessons (id) ON DELETE CASCADE,
  file_id text NOT NULL REFERENCES files (id),
  position int NOT NULL,
  PRIMARY KEY (lesson_id, file_id)
);

CREATE TABLE IF NOT EXISTS lesson_votes (
  lesson_id text NOT NULL REFERENCES lessons (id) ON DELETE CASCADE,
  user_id text NOT NULL REFERENCES users (id) ON DELETE CASCADE,
  liked boolean NOT NULL,
  PRIMARY KEY (lesson_id, user_id)
);

CREATE TABLE IF NOT EXISTS lesson_comments (
  id text PRIMARY KEY,
  lesson_id text NOT NULL REFERENCES lessons (id) ON DELETE CASCADE,
  user_id text NOT NULL REFERENCES users (id) ON DELETE CASCADE,
  body text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS reports (
  id text PRIMARY KEY,
  reporter_id text NOT NULL REFERENCES users (id),
  reason text NOT NULL,
  target text NOT NULL,
  severity text NOT NULL,
  resolved boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now()
);

-- Réponse déjà donnée à une demande : si le site la renvoie après une coupure, rien n'est exécuté deux fois.
CREATE TABLE IF NOT EXISTS idempotency_keys (
  user_id text NOT NULL REFERENCES users (id) ON DELETE CASCADE,
  key text NOT NULL,
  response text,
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, key)
);

CREATE TABLE IF NOT EXISTS web_vitals (
  name text NOT NULL,
  value real NOT NULL,
  route text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

-- Une base créée quand la limite était de 10 min garde sinon l'ancienne règle.
ALTER TABLE listings ADD COLUMN IF NOT EXISTS skill_id text REFERENCES skills (id) ON DELETE CASCADE;
ALTER TABLE courses ADD COLUMN IF NOT EXISTS cover_id text REFERENCES files (id);
ALTER TABLE resources ADD COLUMN IF NOT EXISTS digest text, ADD COLUMN IF NOT EXISTS prints int[] NOT NULL DEFAULT '{}', ADD COLUMN IF NOT EXISTS note text NOT NULL DEFAULT '';
CREATE INDEX IF NOT EXISTS resources_digest ON resources (digest);
CREATE INDEX IF NOT EXISTS resources_prints ON resources USING gin (prints);
ALTER TABLE resources DROP CONSTRAINT IF EXISTS resources_pages_check, ADD CONSTRAINT resources_pages_check CHECK (pages >= 1);
ALTER TABLE lessons DROP CONSTRAINT IF EXISTS lessons_seconds_check, ADD CONSTRAINT lessons_seconds_check CHECK (seconds BETWEEN 1 AND 1800);

CREATE INDEX IF NOT EXISTS transactions_account ON transactions (account);
CREATE INDEX IF NOT EXISTS sessions_tutor ON tutoring_sessions (tutor_id);
CREATE INDEX IF NOT EXISTS sessions_learner ON tutoring_sessions (learner_id);
CREATE INDEX IF NOT EXISTS skills_user ON skills (user_id);
CREATE INDEX IF NOT EXISTS reviews_target ON reviews (target_id);
CREATE INDEX IF NOT EXISTS resources_author ON resources (author_id);
CREATE INDEX IF NOT EXISTS conversations_user_b ON conversations (user_b);
CREATE INDEX IF NOT EXISTS lessons_course ON lessons (course_id);
CREATE INDEX IF NOT EXISTS lessons_file ON lessons (file_id);
CREATE INDEX IF NOT EXISTS lesson_progress_lesson ON lesson_progress (lesson_id);
CREATE INDEX IF NOT EXISTS listings_skill ON listings (skill_id);
CREATE INDEX IF NOT EXISTS courses_cover ON courses (cover_id);
CREATE INDEX IF NOT EXISTS lesson_files_file ON lesson_files (file_id);
CREATE INDEX IF NOT EXISTS lesson_votes_user ON lesson_votes (user_id);
CREATE INDEX IF NOT EXISTS lesson_comments_lesson ON lesson_comments (lesson_id, created_at DESC);
CREATE INDEX IF NOT EXISTS lesson_comments_user ON lesson_comments (user_id);
CREATE INDEX IF NOT EXISTS resources_file ON resources (file_id);
CREATE INDEX IF NOT EXISTS users_photo ON users (photo_id);
