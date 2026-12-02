// src/services/wordMissionService.ts
import { pool } from "../db";
import { openai } from "../openaiClient";
import { zodResponseFormat } from "openai/helpers/zod";
import {
  WordMissionResultSchema,
  type WordMissionResult,
} from "../schemas/missionSchema";
import { SUGGEST_WORDS_SYSTEM_PROMPT } from "../prompts/suggestWordsPrompt";

// ---- 調整用の定数(仮の値です)----
const CANDIDATE_LIMIT = 20;   // AI に渡す単語の上限
const W_COUNT = 0.03;         // 使用回数ペナルティの重み(ln(1+回数) にかかる)
const W_RECENT = 0.05;        // 最近使ったことのペナルティの重み
const RECENT_TAU_DAYS = 14;   // 「最近」の目安。この日数で約37%、3倍の日数で約5%まで減る

interface Candidate {
  word: string;
  wordType: string;
  partOfSpeech: string;
  timesUsed: number;
  daysSinceLastUsed: number | null; // null = 未使用
}

// 議題をエンベディング(words と同じモデル・次元)
async function embedText(text: string): Promise<number[]> {
  const response = await openai.embeddings.create({
    model: "text-embedding-3-large",
    input: text,
    dimensions: 1536,
  });
  return response.data[0].embedding;
}

// ① JOIN で生徒用の単語テーブルを作る
// ② 全行を「議題との距離 + 使用状況のペナルティ」のスコア順に並べる
// ③ 上から CANDIDATE_LIMIT 件取り出す
async function findCandidates(
  studentId: number,
  agendaEmbedding: number[]
): Promise<Candidate[]> {
  const vector = `[${agendaEmbedding.join(",")}]`;

  const { rows } = await pool.query(
    `WITH student_word_table AS (
       SELECT w.word,
              w.word_type,
              w.part_of_speech,
              w.embedding <=> $1::vector     AS distance,
              COALESCE(sw.total_count, 0)    AS total_count,
              CURRENT_DATE - sw.last_used_at AS days_since_last_used
         FROM words w
         LEFT JOIN student_words sw
                ON sw.word_id = w.id AND sw.student_id = $2
     )
     SELECT word,
            word_type,
            part_of_speech,
            total_count,
            days_since_last_used,
            distance
       FROM student_word_table
      ORDER BY distance
               + $3::float8 * LN(1 + total_count)
               + $4::float8 * COALESCE(
                   EXP(-days_since_last_used::float8 / $5::float8), 0)
      LIMIT $6`,
    [vector, studentId, W_COUNT, W_RECENT, RECENT_TAU_DAYS, CANDIDATE_LIMIT]
  );

  return rows.map((r) => ({
    word: r.word,
    wordType: r.word_type,
    partOfSpeech: r.part_of_speech,
    timesUsed: Number(r.total_count),
    daysSinceLastUsed:
      r.days_since_last_used === null ? null : Number(r.days_since_last_used),
  }));
}

// ④ 議題と候補をAIに送り、ミッションを決めさせる
async function generateMissions(
  agenda: string,
  words: Candidate[]
): Promise<WordMissionResult> {
  const response = await openai.chat.completions.parse({
    model: "gpt-5.4-mini",
    messages: [
      { role: "system", content: SUGGEST_WORDS_SYSTEM_PROMPT },
      { role: "user", content: JSON.stringify({ agenda, words }) },
    ],
    response_format: zodResponseFormat(WordMissionResultSchema, "missions"),
  });

  const parsed = response.choices[0].message.parsed;
  if (!parsed) throw new Error("AI response could not be parsed");
  return parsed;
}

// メイン処理(routes/mission.ts から呼び出す)
export async function createWordMission(
  studentId: number,
  agendaSentence: string
): Promise<WordMissionResult> {
  const agendaEmbedding = await embedText(agendaSentence);
  const words = await findCandidates(studentId, agendaEmbedding);
  return generateMissions(agendaSentence, words);
}