CREATE EXTENSION IF NOT EXISTS vector;

CREATE TABLE IF NOT EXISTS students (
  id SERIAL PRIMARY KEY,
  classroom_name TEXT NOT NULL,
  student_name TEXT NOT NULL,
  UNIQUE (classroom_name, student_name)
);

CREATE TABLE IF NOT EXISTS words (
  id SERIAL PRIMARY KEY,
  word TEXT NOT NULL,
  word_type TEXT NOT NULL,
  part_of_speech TEXT NOT NULL,
  embedding vector(1536) NOT NULL,
  UNIQUE (word, part_of_speech)
);

CREATE TABLE IF NOT EXISTS student_words (
  student_id INTEGER NOT NULL REFERENCES students(id),
  word_id INTEGER NOT NULL REFERENCES words(id),
  total_count INTEGER NOT NULL DEFAULT 1,
  first_used_at DATE NOT NULL,
  last_used_at DATE NOT NULL,
  PRIMARY KEY (student_id, word_id)
);

CREATE TABLE IF NOT EXISTS monthly_words (
  student_id INTEGER NOT NULL REFERENCES students(id),
  word_id INTEGER NOT NULL REFERENCES words(id),
  year_month DATE NOT NULL,
  total_count INTEGER NOT NULL DEFAULT 1,
  PRIMARY KEY (student_id, year_month, word_id)
);

CREATE TABLE IF NOT EXISTS metrics (
  student_id INTEGER PRIMARY KEY REFERENCES students(id),
  metric1 DOUBLE PRECISION NOT NULL,
  metric2 DOUBLE PRECISION NOT NULL
);

CREATE TABLE IF NOT EXISTS phrases (
  id INTEGER PRIMARY KEY,
  category TEXT NOT NULL,
  pattern TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS grammars (
  id SERIAL PRIMARY KEY,
  code TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  category TEXT NOT NULL,
  pattern TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS student_grammars (
  student_id INTEGER NOT NULL REFERENCES students(id),
  grammar_id INTEGER NOT NULL REFERENCES grammars(id),
  total_count INTEGER NOT NULL DEFAULT 1,
  first_used_at DATE NOT NULL,
  last_used_at DATE NOT NULL,
  PRIMARY KEY (student_id, grammar_id)
);

CREATE TABLE IF NOT EXISTS monthly_grammars (
  student_id INTEGER NOT NULL REFERENCES students(id),
  grammar_id INTEGER NOT NULL REFERENCES grammars(id),
  year_month DATE NOT NULL,
  total_count INTEGER NOT NULL DEFAULT 1,
  PRIMARY KEY (student_id, year_month, grammar_id)
);