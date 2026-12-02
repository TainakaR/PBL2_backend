// src/services/grammarService.ts
import { pool } from "../db";
import { openai } from "../openaiClient";
import { zodResponseFormat } from "openai/helpers/zod";
import {
  ExtractedGrammarsSchema,
  type GrammarItem,
} from "../schemas/saveSchema";
import { COUNT_GRAMMAR_SYSTEM_PROMPT } from "../prompts/countGrammarPrompt";

async function countGrammar(sentence: string): Promise<GrammarItem[]> {
  const response = await openai.chat.completions.parse({
    model: "gpt-5.4-mini",
    temperature: 0,
    messages: [
      {
        role: "system",
        content: COUNT_GRAMMAR_SYSTEM_PROMPT,
      },
      { role: "user", content: sentence },
    ],
    response_format: zodResponseFormat(
      ExtractedGrammarsSchema,
      "extracted_grammars"
    ),
  });

  const parsed = response.choices[0].message.parsed;
  return parsed?.items ?? [];
}

async function upsertGrammar(
  studentId: number,
  item: GrammarItem,
  spokenDate: string
) {
  // 発話日から月初の形式 (YYYY-MM-01) を生成
  const yearMonth = spokenDate.substring(0, 7) + "-01";

  // トランザクション用のクライアントを取得
  const client = await pool.connect();

  try {
    await client.query("BEGIN");

    // 1. grammars マスターテーブルから対象文法のIDを取得する
    // ※ item.grammar_name は grammars.code と一致する前提
    const grammarRes = await client.query(
      `SELECT id FROM grammars WHERE code = $1`,
      [item.grammar_name]
    );

    if (grammarRes.rows.length === 0) {
      throw new Error(
        `マスターデータに存在しない文法コードです: ${item.grammar_name}`
      );
    }

    const grammarId = grammarRes.rows[0].id;

    // 2. student_grammars (通算の記録) への upsert
    await client.query(
      `INSERT INTO student_grammars (student_id, grammar_id, total_count, first_used_at, last_used_at)
       VALUES ($1, $2, $3, $4, $4)
       ON CONFLICT (student_id, grammar_id)
       DO UPDATE SET
         total_count = student_grammars.total_count + EXCLUDED.total_count,
         last_used_at = EXCLUDED.last_used_at`,
      [studentId, grammarId, item.count, spokenDate]
    );

    // 3. monthly_grammars (月別の記録) への upsert
    await client.query(
      `INSERT INTO monthly_grammars (student_id, grammar_id, year_month, total_count)
       VALUES ($1, $2, $3, $4)
       ON CONFLICT (student_id, year_month, grammar_id)
       DO UPDATE SET
         total_count = monthly_grammars.total_count + EXCLUDED.total_count`,
      [studentId, grammarId, yearMonth, item.count]
    );

    await client.query("COMMIT");
  } catch (error) {
    await client.query("ROLLBACK");
    console.error("Error in upsertGrammar:", error);
    throw error;
  } finally {
    client.release();
  }
}

// save.ts から呼び出すメイン関数
export async function processAndSaveGrammars(
  studentId: number,
  sentence: string,
  spokenDate: string
): Promise<void> {
  const grammars = await countGrammar(sentence);

  for (const item of grammars) {
    await upsertGrammar(studentId, item, spokenDate);
  }
}