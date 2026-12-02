import { z } from "zod";

// ------------------------------------------------------
// 単語のOpenAIの出力（単語抽出結果）のスキーマ
// ------------------------------------------------------
export const WordItemSchema = z.object({
  word: z.string(),
  word_type: z.enum(["word", "idiom", "expression"]),
  part_of_speech: z.enum([
    "noun",
    "verb",
    "adjective",
    "adverb",
    "preposition",
    "conjunction",
  ]),
});

export const ExtractedWordsSchema = z.object({
  items: z.array(WordItemSchema),
});

export type WordItem = z.infer<typeof WordItemSchema>;

// ------------------------------------------------------
// 文法のOpenAIの出力（文法集計結果）のスキーマ
// ------------------------------------------------------

export const GrammarCodeEnum = z.enum([
  "present_perfect",
  "present_perfect_continuous",
  "past_perfect",
  "future_continuous_perfect",
  "modal_perfect",
  "past_habit",
  "modal_obligation_advice",
  "subjunctive_past",
  "subjunctive_past_perfect",
  "subjunctive_wish_as_if",
  "subjunctive_without_if",
  "passive_voice",
  "passive_continuous_perfect",
  "dummy_it",
  "infinitive_constructions",
  "gerund",
  "participial_modifier",
  "participial_construction",
  "relative_pronoun_restrictive",
  "relative_pronoun_non_restrictive",
  "relative_adverb",
  "comparative_superlative",
  "as_as_comparison",
  "concessive_conjunction",
  "causative_verb",
  "perception_verb",
  "indirect_question",
  "cleft_and_inversion",
]);

export const GrammarItemSchema = z.object({
  grammar_name: GrammarCodeEnum,
  count: z.number().int().positive(), 
});

export const ExtractedGrammarsSchema = z.object({
  items: z.array(GrammarItemSchema),
});

export type GrammarCode = z.infer<typeof GrammarCodeEnum>;
export type GrammarItem = z.infer<typeof GrammarItemSchema>;

// ------------------------------------------------------
// APIのリクエストボディのスキーマ
// ------------------------------------------------------
export const SaveInputSchema = z.object({
  classroomName: z.string().min(1),
  studentName: z.string().min(1),
  spokenDate: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, "YYYY-MM-DD形式で指定してください"),
  englishSentence: z.string().min(1),
  wordMission1: z.string(),       
  wordMission2: z.string(),    
  idiomMission: z.string(),       
  phraseMission: z.string(),    
  grammarMission: z.string(),     
  speakingMission: z.string(),
  metric1: z.number(),
  metric2: z.number(),
});

export type SaveInput = z.infer<typeof SaveInputSchema>;

// ===== ミッション判定 =====

// 1: 含まれている / 0: 含まれていない
export const AchievementFlagSchema = z.union([z.literal(0), z.literal(1)]);

// missionService への入力（ProcessUtteranceInputSchema の一部）
export const AchievementCheckInputSchema = SaveInputSchema.pick({
  englishSentence: true,
  wordMission1: true,
  wordMission2: true,
  idiomMission: true,
  phraseMission: true,
  grammarMission: true,
  speakingMission: true,
});

// GPT からの出力（キー名は入力のミッション名と同じ）
export const AchievementResultSchema = z.object({
  wordMission1: AchievementFlagSchema,
  wordMission2: AchievementFlagSchema,
  idiomMission: AchievementFlagSchema,
  phraseMission: AchievementFlagSchema,
  grammarMission: AchievementFlagSchema,
  speakingMission: AchievementFlagSchema,
});

export type AchievementCheckInput = z.infer<typeof AchievementCheckInputSchema>;
export type AchievementResult = z.infer<typeof AchievementResultSchema>;