// src/server.ts
import express, { Request, Response, NextFunction } from "express";
import cors from "cors";
import dotenv from "dotenv";
import saveRouter from "./routes/save";
import missionRouter from "./routes/mission"

dotenv.config();

const app = express();
app.use(cors());
app.use(express.json());

// ------------------------------------------------------
// ヘルスチェック用（サーバーが起動しているか確認するだけ）
// ------------------------------------------------------
app.get("/", (_req: Request, res: Response) => {
  res.json({ status: "ok", message: "サーバーは正常に起動しています" });
});

// ------------------------------------------------------
// 発話を受け取り、解析・保存して結果を返すエンドポイント
// 実体は routes/save.ts 側で定義している
// ------------------------------------------------------
app.use("/save", saveRouter);
app.use("/mission", missionRouter)

// ------------------------------------------------------
// 想定外のエラーをまとめて処理するミドルウェア
// ------------------------------------------------------
app.use((err: unknown, _req: Request, res: Response, _next: NextFunction) => {
  console.error("予期しないエラー:", err);
  res.status(500).json({
    status: "error",
    message: "サーバー内部でエラーが発生しました",
  });
});

const PORT = process.env.PORT ?? 3000;
app.listen(PORT, () => {
  console.log(`サーバーが起動しました: http://localhost:${PORT}`);
});