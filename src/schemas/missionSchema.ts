import { z } from "zod";

// ------------------------------------------------------
// APIのリクエストボディのスキーマ
// ------------------------------------------------------
export const MissionInputSchema = z.object({
  classroomName: z.string().min(1),
  studentName: z.string().min(1),
  agendaSentence: z.string().min(1),
});

export type MissionInput = z.infer<typeof MissionInputSchema>;

// ------------------------------------------------------
// ミッションの出力スキーマ(AIの出力 = APIのレスポンス)
// ------------------------------------------------------
export const WordMissionResultSchema = z.object({
  wordMission1: z.string(),
  wordMission2: z.string(),
  idiomMission: z.string(),
  phraseMission: z.string(),
});

export type WordMissionResult = z.infer<typeof WordMissionResultSchema>;