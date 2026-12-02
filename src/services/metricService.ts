// src/services/metricService.ts
import { pool } from "../db";

export async function saveMetrics(
  studentId: number,
  metric1: number,
  metric2: number
): Promise<void> {
  await pool.query(
    `INSERT INTO metrics (student_id, metric1, metric2)
     VALUES ($1, $2, $3)
     ON CONFLICT (student_id)
     DO UPDATE SET metric1 = EXCLUDED.metric1,
                   metric2 = EXCLUDED.metric2`,
    [studentId, metric1, metric2]
  );
}