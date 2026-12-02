// src/services/phraseMissionService.ts
import { pool } from "../db";

type PhraseCategory = "A" | "B" | "C" | "D";

const THRESHOLD = 100; // metric1 / metric2 の境界値(100以上を「高い」とする)

export interface PhraseMission {
  speakingMission: string; // phrases.pattern
}

export class MetricsNotFoundError extends Error {
  constructor(studentId: number) {
    super(`Metrics not found for student: ${studentId}`);
    this.name = "MetricsNotFoundError";
  }
}

export class PhraseNotFoundError extends Error {
  constructor(category: string) {
    super(`No phrase found for category: ${category}`);
    this.name = "PhraseNotFoundError";
  }
}

// ① metrics テーブルから metric1 / metric2 を取得する
async function getMetrics(
  studentId: number
): Promise<{ metric1: number; metric2: number }> {
  const { rows } = await pool.query(
    `SELECT metric1, metric2
       FROM metrics
      WHERE student_id = $1`,
    [studentId]
  );

  if (
    rows.length === 0 ||
    rows[0].metric1 === null ||
    rows[0].metric2 === null
  ) {
    throw new MetricsNotFoundError(studentId);
  }

  return {
    metric1: Number(rows[0].metric1),
    metric2: Number(rows[0].metric2),
  };
}

// ② metric1 / metric2 からカテゴリーを決める
//   metric1 >= 100 かつ metric2 >= 100 → A
//   metric1 >= 100 かつ metric2 <  100 → B
//   metric1 <  100 かつ metric2 >= 100 → C
//   metric1 <  100 かつ metric2 <  100 → D
function decideCategory(metric1: number, metric2: number): PhraseCategory {
  if (metric1 >= THRESHOLD) {
    return metric2 >= THRESHOLD ? "A" : "B";
  }
  return metric2 >= THRESHOLD ? "C" : "D";
}

// ③ phrases テーブルから、そのカテゴリーの定型表現をランダムに1つ選ぶ
async function pickRandomPhrase(category: PhraseCategory): Promise<string> {
  const { rows } = await pool.query(
    `SELECT pattern
       FROM phrases
      WHERE category = $1
      ORDER BY RANDOM()
      LIMIT 1`,
    [category]
  );

  if (rows.length === 0) throw new PhraseNotFoundError(category);

  return rows[0].pattern;
}

// メイン処理(routes から呼び出す)
export async function selectPhrase(studentId: number): Promise<PhraseMission> {
  const { metric1, metric2 } = await getMetrics(studentId);
  const category = decideCategory(metric1, metric2);
  const phrase = await pickRandomPhrase(category);
  return { speakingMission: phrase };
}
