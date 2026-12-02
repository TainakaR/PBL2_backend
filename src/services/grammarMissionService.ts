// src/services/grammarMissionService.ts
import { pool } from "../db";

export interface GrammarMission {
  grammarMission: string;  // grammars.name
  grammarPattern: string;  // grammars.pattern
}

export class GrammarNotFoundError extends Error {
  constructor() {
    super("No grammar found");
    this.name = "GrammarNotFoundError";
  }
}

// メイン処理(routes から呼び出す)
// 並び順:
//   第1: 未使用(使用回数0 または記録なし)を先に
//   第2: 使用回数の少ない順
//   第3: 最終使用日の古い順(未使用は NULL なので最優先)
//   同順位は RANDOM() で偏りを防ぐ
export async function selectGrammar(studentId: number): Promise<GrammarMission> {
  const { rows } = await pool.query(
    `SELECT g.name,
            g.pattern
       FROM grammars g
       LEFT JOIN student_grammars sg
              ON sg.grammar_id = g.id AND sg.student_id = $1
      ORDER BY (COALESCE(sg.total_count, 0) > 0) ASC,
               COALESCE(sg.total_count, 0) ASC,
               sg.last_used_at ASC NULLS FIRST,
               RANDOM()
      LIMIT 1`,
    [studentId]
  );

  if (rows.length === 0) throw new GrammarNotFoundError();

  return {
    grammarMission: rows[0].name,
    grammarPattern: rows[0].pattern,
  };
}