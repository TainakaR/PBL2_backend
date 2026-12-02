// src/routes/save.ts
import { Router, Request, Response, NextFunction } from "express";
import { findOrCreateStudent } from "../services/studentService";
import {
  SaveInputSchema,
  type SaveInput,
} from "../schemas/saveSchema";
import { processAndSaveWords } from "../services/wordService";
import { processAndSaveGrammars } from "../services/grammarService";
import { checkMissions } from "../services/achievementService";
import { saveMetrics } from "../services/metricService";

const router = Router();

// ------------------------------------------------------
// 単語と文法を解析して保存するメイン処理
// ------------------------------------------------------
async function processUtterance(input: SaveInput) {
  const studentId = await findOrCreateStudent(
    input.classroomName,
    input.studentName
  );

  const [, , missions] = await Promise.all([
    processAndSaveWords(studentId, input.englishSentence, input.spokenDate),
    processAndSaveGrammars(studentId, input.englishSentence, input.spokenDate),
    checkMissions({
      englishSentence: input.englishSentence,
      wordMission1: input.wordMission1,
      wordMission2: input.wordMission2,
      idiomMission: input.idiomMission,
      phraseMission: input.phraseMission,
      grammarMission: input.grammarMission,
      speakingMission: input.speakingMission,
    }),
    saveMetrics(studentId, input.metric1, input.metric2),
  ]);
  
  return { missions };
}

// ------------------------------------------------------
// ルート定義（マウント先は server.ts 側で "/save" を指定するため、ここは "/" でよい）
// ------------------------------------------------------
router.post("/", async (req: Request, res: Response, next: NextFunction) => {
  try {
    const parseResult = SaveInputSchema.safeParse(req.body);

    if (!parseResult.success) {
      return res.status(400).json({
        status: "error",
        message: "リクエストの形式が正しくありません",
        details: parseResult.error.issues,
      });
    }

    const result = await processUtterance(parseResult.data);

    res.status(200).json({
      status: "ok",
      items: result,
    });
  } catch (err) {
    next(err);
  }
});

export default router;