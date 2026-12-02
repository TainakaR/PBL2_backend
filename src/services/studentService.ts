import { pool } from "../db";

export async function findOrCreateStudent(
  classroomName: string,
  studentName: string
): Promise<number> {
  // トランザクション用に専用のクライアントをプールから取得
  const client = await pool.connect();

  try {
    await client.query("BEGIN");

    // 1. 既存の生徒を検索
    const existing = await client.query(
      `SELECT id FROM students WHERE classroom_name = $1 AND student_name = $2`,
      [classroomName, studentName]
    );
    if (existing.rows.length > 0) {
      await client.query("COMMIT");
      return existing.rows[0].id;
    }

    // 2. いなければ新規作成して studentId を取得
    const inserted = await client.query(
      `INSERT INTO students (classroom_name, student_name) VALUES ($1, $2) RETURNING id`,
      [classroomName, studentName]
    );
    const studentId: number = inserted.rows[0].id;

    // 3. 取得した studentId を使って phrases テーブルに初期レコードを挿入
    await client.query(
      `INSERT INTO metrics (student_id, metric1, metric2) VALUES ($1, $2, $3) ON CONFLICT (student_id) DO NOTHING`,
      [studentId, 0, 0]
    );

    // すべて成功したら確定
    await client.query("COMMIT");
    return studentId;
  } catch (error) {
    // 途中で失敗したらすべての変更を取り消す
    await client.query("ROLLBACK");
    throw error;
  } finally {
    // 必ずクライアントをプールに返却する
    client.release();
  }
}