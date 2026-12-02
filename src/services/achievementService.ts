// src/services/missionService.ts
import { openai } from "../openaiClient";
import { zodResponseFormat } from "openai/helpers/zod";
import {
  AchievementResultSchema,
  type AchievementCheckInput,
  type AchievementResult,
} from "../schemas/saveSchema";
import { CHECK_MISSION_SYSTEM_PROMPT } from "../prompts/checkMissionPrompt";

const MISSION_KEYS = [
  "wordMission1",
  "wordMission2",
  "idiomMission",
  "phraseMission",
  "grammarMission",
  "speakingMission",
] as const;

// 全ミッション 0 の結果
function emptyResult(): AchievementResult {
  return {
    wordMission1: 0,
    wordMission2: 0,
    idiomMission: 0,
    phraseMission: 0,
    grammarMission: 0,
    speakingMission: 0,
  };
}

async function askMissionCheck(input: AchievementCheckInput): Promise<AchievementResult> {
  const response = await openai.chat.completions.parse({
    model: "gpt-5.4-mini",
    temperature: 0,
    messages: [
      { role: "system", content: CHECK_MISSION_SYSTEM_PROMPT },
      { role: "user", content: JSON.stringify(input) },
    ],
    response_format: zodResponseFormat(AchievementResultSchema, "mission_result"),
  });

  const parsed = response.choices[0].message.parsed;
  if (!parsed) {
    throw new Error("ミッション判定結果のパースに失敗しました");
  }
  return parsed;
}

// save.ts から呼び出すメイン関数（DBには触れない）
export async function checkMissions(
  input: AchievementCheckInput
): Promise<AchievementResult> {
  // 空のミッションは AI に聞かず 0 で確定
  const hasAnyMission = MISSION_KEYS.some((k) => input[k].trim() !== "");
  if (!hasAnyMission) {
    return emptyResult();
  }

  const result = await askMissionCheck(input);

  // 念のため、空ミッションは AI の返答に関わらず 0 に強制
  for (const key of MISSION_KEYS) {
    if (input[key].trim() === "") {
      result[key] = 0;
    }
  }

  return result;
}