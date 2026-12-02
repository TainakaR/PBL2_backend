import { pool } from "../db";

export async function findOrCreateStudent(
  classroomName: string,
  studentName: string
): Promise<number> {
  const existing = await pool.query(
    `SELECT id FROM students WHERE classroom_name = $1 AND student_name = $2`,
    [classroomName, studentName]
  );
  if (existing.rows.length > 0) return existing.rows[0].id;

  const inserted = await pool.query(
    `INSERT INTO students (classroom_name, student_name) VALUES ($1, $2) RETURNING id`,
    [classroomName, studentName]
  );
  return inserted.rows[0].id;
}