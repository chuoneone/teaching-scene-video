# 安裝說明（給 AI agent 看的）

> 使用者把這個 repo 的網址貼給你，請你照下面步驟安裝。**每一步都先跟使用者說你要做什麼；要安裝系統軟體（ffmpeg、edge-tts、Chrome）時，先徵得同意。**

## 1. 下載到 skills 資料夾

依你自己的種類選一個位置，資料夾名稱一定要是 `teaching-scene-video`：

| Agent | 位置 |
|---|---|
| Claude Code（個人，所有專案都能用） | `~/.claude/skills/teaching-scene-video` |
| Claude Code（只給目前專案） | `<專案>/.claude/skills/teaching-scene-video` |
| OpenAI Codex CLI | `~/.codex/skills/teaching-scene-video` |
| 其他支援 SKILL.md 的 agent | 該 agent 的 skills 資料夾 |

```bash
git clone https://github.com/chuoneone/teaching-scene-video.git ~/.claude/skills/teaching-scene-video
```

Windows PowerShell：

```powershell
git clone https://github.com/chuoneone/teaching-scene-video.git "$env:USERPROFILE\.claude\skills\teaching-scene-video"
```

已經裝過要更新：在該資料夾執行 `git pull`。

## 2. 安裝錄影工具的套件

```bash
cd ~/.claude/skills/teaching-scene-video/tools
npm install
```

## 3. 檢查環境

```bash
node ~/.claude/skills/teaching-scene-video/tools/doctor.mjs
```

它會列出缺少的東西與安裝指令（不會自己安裝）。需要的有：

- Node.js 18 以上
- ffmpeg／ffprobe（Windows：`winget install Gyan.FFmpeg`；Mac：`brew install ffmpeg`）
- edge-tts（`pip install edge-tts`，產生旁白時要連網）
- Google Chrome 或 Microsoft Edge（或設定 `CHROME_PATH`）

把缺少的項目告訴使用者，**同意後**再安裝，裝完重跑一次 `doctor.mjs` 直到全部打勾。

## 4. 告訴使用者可以開始了

安裝完成後，跟使用者說：

> 安裝好了！現在可以直接跟我說想做什麼教學動畫，例如：
> - 「幫我做一支守株待兔的成語動畫」
> - 「做一個社會技巧動畫：排隊時不插隊」
> - 「做自然課『植物的身體』的課前動畫」
>
> 開始之前我會先問你幾個問題（類型、給誰看、多長、畫風、旁白聲音、內容細節），也會讓你確認腳本、試聽旁白，確認後才會生成影片。

- Claude Code 需要**重新開一個對話**（或重新啟動）才會載入新的 skill。
- 不支援自動載入 skill 的 agent：之後使用者要做教學動畫時，先讀 `SKILL.md` 再照著做。

## 5.（選用）試跑範例

```bash
node ~/.claude/skills/teaching-scene-video/tools/make_video.mjs ~/.claude/skills/teaching-scene-video/examples/shou-zhu-dai-tu --step stills
```

會在 `examples/shou-zhu-dai-tu/out/sheet.jpg` 產生截圖總覽，看得到就代表錄影工具正常。
