// src/init-tables.ts
import { Pool } from "pg";
import dotenv from "dotenv";

dotenv.config();

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
});

async function main() {
  const client = await pool.connect();
  try {
    await client.query(`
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
    `);

    await client.query(`
      CREATE TABLE IF NOT EXISTS metrics (
        student_id INTEGER PRIMARY KEY REFERENCES students(id),
        metric1    DOUBLE PRECISION NOT NULL,
        metric2    DOUBLE PRECISION NOT NULL
      );

      CREATE TABLE IF NOT EXISTS phrases (
        id INTEGER PRIMARY KEY,
        category TEXT NOT NULL,
        pattern TEXT NOT NULL
      );

      TRUNCATE TABLE phrases;

      COPY phrases (id, category, pattern)
      FROM '/tmp/phrases_kari.csv'
      WITH (FORMAT csv, HEADER TRUE, NULL 'NULL', ENCODING 'UTF8');

    `);

    await client.query(`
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
    `);

    await client.query(`
      INSERT INTO grammars (code, name, category, pattern) VALUES
        -- 1. 時制・相
        ('present_perfect', '現在完了形', '時制・相', 'have + 過去分詞'),
        ('present_perfect_continuous', '現在完了進行形', '時制・相', 'have been + ~ing'),
        ('past_perfect', '過去完了形', '時制・相', 'had + 過去分詞'),
        ('future_continuous_perfect', '未来進行形・未来完了形', '時制・相', 'will be + ~ing / will have + 過去分詞'),
      
        -- 2. 助動詞
        ('modal_perfect', '助動詞の過去推量・後悔', '助動詞', 'must/should/could have + 過去分詞'),
        ('past_habit', '過去の習慣', '助動詞', 'used to do / would often do'),
        ('modal_obligation_advice', '忠告・義務の助動詞', '助動詞', 'had better / ought to / be supposed to'),
      
        -- 3. 仮定法
        ('subjunctive_past', '仮定法過去', '仮定法', 'If S + 過去形, S + would/could + do'),
        ('subjunctive_past_perfect', '仮定法過去完了', '仮定法', 'If S + had + 過去分詞, S + would/could have + 過去分詞'),
        ('subjunctive_wish_as_if', 'wish / as if の仮定法', '仮定法', 'I wish S + 過去形 / as if S + 過去形'),
        ('subjunctive_without_if', 'Ifを使わない仮定法', '仮定法', 'Without ~ / Otherwise'),
      
        -- 4. 受動態
        ('passive_voice', '受動態', '受動態', 'be + 過去分詞'),
        ('passive_continuous_perfect', '進行形・完了形の受動態', '受動態', 'be being + 過去分詞 / have been + 過去分詞'),
      
        -- 5. 不定詞・動名詞・分詞
        ('dummy_it', '形式主語・形式目的語', '不定詞・動名詞・分詞', 'It is + 形容詞 + to do / find it + 形容詞 + to do'),
        ('infinitive_constructions', '不定詞の重要構文', '不定詞・動名詞・分詞', 'too ~ to do / 形容詞 + enough to do / in order to do'),
        ('gerund', '動名詞', '不定詞・動名詞・分詞', '~ing (主語・目的語・前置詞の目的語)'),
        ('participial_modifier', '分詞による名詞修飾', '不定詞・動名詞・分詞', '名詞 + 現在分詞 / 過去分詞'),
        ('participial_construction', '分詞構文', '不定詞・動名詞・分詞', '現在分詞 / 過去分詞 ~, S + V'),
      
        -- 6. 関係詞
        ('relative_pronoun_restrictive', '関係代名詞（制限用法）', '関係詞', '名詞 + who/which/that/whose + V'),
        ('relative_pronoun_non_restrictive', '関係代名詞（非制限用法）', '関係詞', ', which / , who + V'),
        ('relative_adverb', '関係副詞', '関係詞', '名詞 + where/when/why/how + S + V'),
      
        -- 7. 比較
        ('comparative_superlative', '比較級・最上級', '比較', '-er/more ~ than / the -est/most ~'),
        ('as_as_comparison', '原級比較', '比較', 'as + 形容詞/副詞 + as ~'),
      
        -- 8. 接続詞・重要構文
        ('concessive_conjunction', '譲歩の接続詞', '接続詞・重要構文', 'although / even though / while + S + V'),
        ('causative_verb', '使役動詞', '接続詞・重要構文', 'make/let/have + sb + do'),
        ('perception_verb', '知覚動詞', '接続詞・重要構文', 'see/hear/feel + sb + do / ~ing'),
        ('indirect_question', '間接疑問文', '接続詞・重要構文', '疑問詞 + S + V'),
        ('cleft_and_inversion', '強調構文・倒置', '接続詞・重要構文', 'It is ~ that ... / 否定語 + 助動詞 + S + V')
      ON CONFLICT (code) DO NOTHING;
    `);

    console.log("テーブル作成（または確認）が完了しました。");
  } finally {
    client.release();
    await pool.end();
  }
}

main().catch((err) => {
  console.error("エラーが発生しました:", err);
  process.exit(1);
});