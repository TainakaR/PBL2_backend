// src/services/wordService.ts
import { pool } from "../db";
import { openai } from "../openaiClient";
import { zodResponseFormat } from "openai/helpers/zod";
import { ExtractedWordsSchema, type WordItem } from "../schemas/saveSchema";
import { EXTRACT_WORDS_SYSTEM_PROMPT } from "../prompts/extractWordsPrompt";

async function extractWords(sentence: string): Promise<WordItem[]> {
  const response = await openai.chat.completions.parse({
    model: "gpt-5.4-mini",
    temperature: 0,
    messages: [
      {
        role: "system",
        content: EXTRACT_WORDS_SYSTEM_PROMPT,
      },
      { role: "user", content: sentence },
    ],
    response_format: zodResponseFormat(ExtractedWordsSchema, "extracted_words"),
  });

  const parsed = response.choices[0].message.parsed;
  return parsed?.items ?? [];
}

async function embedWord(word: string): Promise<number[]> {
  const response = await openai.embeddings.create({
    model: "text-embedding-3-large",
    input: word,
    dimensions: 1536,
  });
  return response.data[0].embedding;
}

async function upsertWord(
  studentId: number,
  item: WordItem,
  embedding: number[],
  spokenDate: string
) {
  const yearMonth = spokenDate.substring(0, 7) + "-01";

  // トランザクションを開始します
  const client = await pool.connect();

  try {
    await client.query("BEGIN");

    const wordRes = await client.query(
      `INSERT INTO words (word, word_type, part_of_speech, embedding)
       VALUES ($1, $2, $3, $4::vector)
       ON CONFLICT (word, part_of_speech) DO UPDATE SET word = EXCLUDED.word
       RETURNING id`,
      [
        item.word,
        item.word_type,
        item.part_of_speech,
        JSON.stringify(embedding),
      ]
    );
    const wordId = wordRes.rows[0].id;

    await client.query(
      `INSERT INTO student_words (student_id, word_id, total_count, first_used_at, last_used_at)
       VALUES ($1, $2, 1, $3, $3)
       ON CONFLICT (student_id, word_id) 
       DO UPDATE SET 
         total_count = student_words.total_count + 1,
         last_used_at = EXCLUDED.last_used_at`,
      [studentId, wordId, spokenDate]
    );

    await client.query(
      `INSERT INTO monthly_words (student_id, word_id, year_month, total_count)
       VALUES ($1, $2, $3, 1)
       ON CONFLICT (student_id, year_month, word_id)
       DO UPDATE SET 
         total_count = monthly_words.total_count + 1`,
      [studentId, wordId, yearMonth]
    );

    await client.query("COMMIT");
    return { status: "success", wordId };
  } catch (error) {
    await client.query("ROLLBACK");
    console.error("Error in upsertWord:", error);
    throw error;
  } finally {
    client.release();
  }
}

// save.ts から呼び出すメイン関数
export async function processAndSaveWords(
  studentId: number,
  sentence: string,
  spokenDate: string
): Promise<void> {
  const words = await extractWords(sentence);

  for (const item of words) {
    const embedding = await embedWord(item.word);
    await upsertWord(studentId, item, embedding, spokenDate);
  }
}