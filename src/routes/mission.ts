// src/routes/mission.ts
import { Router, Request, Response, NextFunction } from "express";
import { findOrCreateStudent } from "../services/studentService";
import {
  MissionInputSchema,
  type MissionInput,
} from "../schemas/missionSchema";
import { createWordMission } from "../services/wordMissionService";
import { selectGrammar } from "../services/grammarMissionService";
import { selectPhrase } from "../services/phraseMissionService";

const router = Router();

// ------------------------------------------------------
// ミッションを作成するメイン処理
// ------------------------------------------------------
async function missionCreate(input: MissionInput) {
  const studentId = await findOrCreateStudent(
    input.classroomName,
    input.studentName
  );

  const [wordMission, grammarMission, speakingMission] = await Promise.all([
    createWordMission(studentId, input.agendaSentence),
    selectGrammar(studentId),
    selectPhrase(studentId),
  ]);

  return {
  missions: {
      ...wordMission,
      ...grammarMission,
      ...speakingMission,
    },
  };
}

// ------------------------------------------------------
// ルート定義
// ------------------------------------------------------
router.post("/", async (req: Request, res: Response, next: NextFunction) => {
  try {
    const parseResult = MissionInputSchema.safeParse(req.body);

    if (!parseResult.success) {
      return res.status(400).json({
        status: "error",
        message: "リクエストの形式が正しくありません",
        details: parseResult.error.issues,
      });
    }

    const result = await missionCreate(parseResult.data);

    res.status(200).json({
      status: "ok",
      items: result,
    });
  } catch (err) {
    next(err);
  }
});

export default router;