<h1 align="center">成語動畫影片 Skill · idiom-scene-video</h1>

<p align="center">
  <b>跟 AI agent 說一個成語，先回答幾個問題，就得到一支有旁白、字幕、原創配樂的 SVG 動畫影片。</b><br>
  剪紙層疊、墨水畫、浮世繪、水彩、皮影戲……畫風與手法參考《<a href="https://github.com/erwin50331/svg-scene-atlas">SVG 動畫圖鑑</a>》。
</p>

<p align="center">
  <img src="docs/preview.gif" alt="守株待兔：兔子衝出草叢撞上樹樁的片段" width="100%">
</p>

<p align="center">
  範例：<a href="examples/shou-zhu-dai-tu/preview-540p.mp4">▶ 守株待兔（74 秒，540p 預覽）</a>
</p>

---

## 🚀 安裝（把下面這段貼給你的 agent）

在 Claude Code、Codex 或其他支援 skill 的 AI agent 裡貼上：

```
請幫我安裝這個 skill：https://github.com/chuoneone/idiom-scene-video
照 repo 裡的 INSTALL.md 做。
```

agent 會把它下載到 skills 資料夾、安裝套件、檢查環境（ffmpeg、edge-tts、Chrome），缺什麼會先問你再裝。詳細步驟見 [INSTALL.md](INSTALL.md)。

## 🎬 使用

安裝好之後（Claude Code 要開新對話），直接說：

```
幫我做一支「揠苗助長」的成語動畫
```

agent **不會馬上開始做**，會先經過三道確認：

| 關卡 | agent 會問你 |
|---|---|
| ① 訪談 | 給誰看（國小／國中／特教）？片長？畫風（推薦 2～3 種）？男聲或女聲、語速？要不要「意思」卷軸、生活例句、片尾提醒？故事要照原典還是溫和版？創意視角？ |
| ② 腳本與分鏡 | 每一格的旁白全文、畫面內容、秒數，附出處原文與典故查證表，你說可以才開始畫 |
| ③ 試聽 | 先給你聽一句旁白，聲音與語速可以才正式錄影 |

最後你會拿到：

- `<成語>.mp4`：1920×1080、30 fps，字幕已經在畫面上，音量調到上傳 YouTube 的標準（−14 LUFS）
- `<成語>.srt`：YouTube 字幕檔
- `<成語>.html`：可以直接用瀏覽器打開、有播放鍵的動畫原始檔
- `SOURCE.md`：出處原文、白話翻譯、典故元素查證表
- `out/sheet.jpg`：每一段的截圖總覽

## ✨ 影片長什麼樣

<p align="center"><img src="docs/sheet.jpg" alt="守株待兔每一段的截圖總覽" width="100%"></p>

**片頭**（毛筆字逐字寫出＋注音＋紅印章）→ **典故故事**（起承轉合 3～6 段）→ **卷軸「意思」** → **生活例句** → **片尾提醒**

- **畫面**：分層的遠近視差、白天到黑夜的時段變化、高潮時的暗角聚光、水墨暈開轉場；走路的腳步由距離算出來，不會滑步
- **聲音**：台灣口音旁白（edge-tts），程式即時合成的原創五聲音階配樂，強拍都落在和弦音上，旁白出現時自動讓位
- **查證**：動手前先查出處原文與教育部《成語典》，朝代、衣著、器物都要有依據
- **21 種畫風**：見 [references/styles.md](references/styles.md)

## 🛠 需要的環境

| 項目 | 說明 |
|---|---|
| AI agent | Claude Code（建議）、Codex，或其他能讀 SKILL.md、能執行指令的 agent |
| Node.js 18+ | 錄影工具 |
| ffmpeg | 編碼與混音 |
| edge-tts | 旁白（Python 套件，產生時要連網） |
| Chrome 或 Edge | 逐格截圖 |

錄影時間約是片長的 4 倍（74 秒的片約 5 分鐘）。只在 Windows 實測過；Mac／Linux 應該可以用，但中文字型可能不同，請先看截圖。

## 📁 結構

```
SKILL.md                    agent 讀的主說明：流程、三道確認關卡、不能妥協的規則
INSTALL.md                  給 agent 的安裝步驟
references/
  interview.md              開工前要問的問題與預設值
  engine.md                 動畫骨架的 API（分鏡、角色、道具、時段、轉場）
  story-and-shots.md        影片結構、旁白寫法、分鏡、構圖、動作物理
  styles.md                 21 種畫風的畫法
  fact-check.md             典故查證
  sound.md                  配樂和聲與音效規則
  checklist.md              交件前驗收清單
templates/idiom-skeleton.html   可以直接打開的動畫骨架
tools/make_video.mjs        旁白 → 時間軸 → 截圖審查 → 錄影 → 混音 → SRT
tools/doctor.mjs            環境檢查
examples/shou-zhu-dai-tu/   範例：守株待兔
```

## 📜 授權與致謝

- 本 repo 採 [MIT](LICENSE) 授權。用它做出來的影片屬於你自己。
- 畫風寫法、構圖、動作物理、配樂和聲規則改寫自 erwin50331 的《[SVG 動畫圖鑑](https://github.com/erwin50331/svg-scene-atlas)》裡的 `svg-scene-maker` skill（MIT），詳見 [NOTICE.md](NOTICE.md)。沒有複製圖鑑的任何場景插畫。
- 旁白使用 Microsoft Edge 的線上語音服務（edge-tts）；若要商用，請自行確認服務條款。
- 成語釋義請以教育部《成語典》為準。
