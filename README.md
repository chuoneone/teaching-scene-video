<h1 align="center">教學動畫影片 Skill · teaching-scene-video</h1>

<p align="center">
  <b>老師跟 AI agent 說想做什麼，先回答幾個問題，就能得到一支有旁白、字幕和原創配樂的 SVG 動畫影片。</b><br>
  成語故事、社會技巧（社會性故事）、課前引起動機動畫都能做。<br>
  畫風與手法參考《<a href="https://github.com/erwin50331/svg-scene-atlas">SVG 動畫圖鑑</a>》：扁平插畫、剪紙層疊、墨水畫、水彩、皮影戲……
</p>

<p align="center">
  <img src="docs/preview.gif" alt="守株待兔：兔子衝出草叢撞上樹樁的片段" width="49%">
  <img src="docs/preview-social.gif" alt="社會技巧：上課想說話先舉手，老師點名的片段" width="49%">
</p>

<p align="center">
  範例：<a href="examples/shou-zhu-dai-tu/preview-540p.mp4">▶ 成語｜守株待兔（74 秒）</a> ·
  <a href="examples/raise-hand/preview-540p.mp4">▶ 社會技巧｜上課想說話，先舉手（61 秒）</a>
</p>

---

## 🚀 安裝（把下面這段貼給你的 agent）

在 Claude Code、Codex 或其他支援 skill 的 AI agent 裡貼上：

```
請幫我安裝這個 skill：https://github.com/chuoneone/teaching-scene-video
照 repo 裡的 INSTALL.md 做。
```

agent 會把它下載到 skills 資料夾、安裝套件、檢查環境（ffmpeg、edge-tts、Chrome），缺什麼會先問過你再裝。詳細步驟見 [INSTALL.md](INSTALL.md)。

## 🎬 可以做什麼

| 類型 | 跟 agent 這樣說 | 影片結構 |
|---|---|---|
| **成語／寓言／典故** | 「幫我做一支揠苗助長的成語動畫」 | 片頭毛筆字 → 典故故事 → 卷軸「意思」→ 生活例句 → 片尾提醒 |
| **社會技巧（社會性故事）** | 「做一個社會技巧動畫：排隊時不插隊，給特教班」 | 情境 → 我的感受 → 別人的觀點 → 步驟卡「我可以這樣做」→ 做到了 → 想一想 |
| **課前動畫（引起動機）** | 「做自然三下『植物的身體』的課前動畫，45 秒」 | 開場提問 → 生活情境 → 懸念 → 今天要學 → 問題卡＋討論計時 |
| 其他 | 課文情境、節慶由來、安全教育、生活常規…… | 從最接近的類型改 |

## 🙋 生成前一定會先問你

agent **不會一收到題目就開始做**，會先經過三道確認：

| 關卡 | agent 會問你 |
|---|---|
| ① 訪談 | 影片類型、給誰看（國小／國中／特教）、片長、畫風（附預覽）、男聲或女聲與語速，再加上各類型的細節：<br>・成語：要不要「意思」卷軸、生活例句、片尾提醒、近義反義？故事照原典還是溫和版？<br>・社會技巧：目標行為、在哪裡發生、學生卡在哪裡、步驟、要不要放別人的觀點？<br>・課前動畫：科目與單元、要引出什麼問題、要不要揭曉答案、留幾秒討論？ |
| ② 腳本與分鏡 | 每一格的旁白全文、畫面內容和秒數，你說可以才開始畫 |
| ③ 試聽 | 先給你聽一句旁白，聲音和語速可以才正式錄影 |

最後你會拿到：

- `<名稱>.mp4`：1920×1080、30 fps，字幕已經在畫面上，音量調到上傳 YouTube 的標準（−14 LUFS）
- `<名稱>.srt`：YouTube 字幕檔
- `<名稱>.html`：可以直接用瀏覽器打開、有播放鍵的動畫原始檔
- `out/sheet.jpg`：每一段的截圖總覽

## ✨ 影片長什麼樣

<p align="center"><img src="docs/sheet-social.jpg" alt="社會技巧範例每一段的截圖總覽" width="100%"></p>

- **兩種內建主題**：扁平插畫（現代生活、社會技巧、課前動畫）與剪紙古風（成語、典故），開工前會問你要哪一種
- **畫面**：分層的遠近視差、白天到黑夜的時段變化、高潮時的暗角聚光、水墨暈開轉場；走路的腳步由距離算出來，不會滑步
- **角色**：古代與現代服裝、多種髮型，表情有開心、驚訝、擔心、生氣、平靜，適合教情緒辨識
- **卡片**：片頭大字、卷軸、步驟卡（講到哪一步就亮哪一步）、問題卡（可留討論計時）
- **聲音**：台灣口音旁白（edge-tts），程式即時合成的原創配樂，強拍都落在和弦音上，旁白出現時自動變小聲
- **查證**：成語先查出處與教育部《成語典》；社會技巧用正向語言、不用真實學生姓名；課前動畫的知識以課本為準
- **21 種畫風**：見 [references/styles.md](references/styles.md)

## 🛠 需要的環境

| 項目 | 說明 |
|---|---|
| AI agent | Claude Code（建議）、Codex，或其他能讀 SKILL.md、能執行指令的 agent |
| Node.js 18+ | 錄影工具 |
| ffmpeg | 編碼與混音 |
| edge-tts | 旁白（Python 套件，產生時要連網） |
| Chrome 或 Edge | 逐格截圖 |

錄影時間約是片長的 4 倍（1 分鐘的片約 4～5 分鐘）。只在 Windows 實測過；Mac／Linux 應該可以用，但中文字型可能不同，請先看截圖。

## 📁 結構

```
SKILL.md                    agent 讀的主說明：三種類型、三道確認關卡、不能妥協的規則
INSTALL.md                  給 agent 的安裝步驟
references/
  interview.md              開工前要問的問題（先問類型，再問各類型細節）
  story-and-shots.md        三種類型的結構、卡片、旁白寫法、分鏡、構圖、動作物理
  engine.md                 動畫骨架的 API（分鏡、角色表情、道具、卡片、時段、轉場）
  styles.md                 21 種畫風的畫法
  fact-check.md             查證：成語典故、社會技巧寫法、課程內容
  sound.md                  配樂和聲與音效規則
  checklist.md              交件前驗收清單
templates/scene-skeleton.html   可以直接打開的動畫骨架
tools/make_video.mjs        旁白 → 時間軸 → 截圖審查 → 錄影 → 混音 → SRT
tools/doctor.mjs            環境檢查
examples/shou-zhu-dai-tu/   範例：成語「守株待兔」
examples/raise-hand/        範例：社會技巧「上課想說話，先舉手」
```

## 📜 授權與致謝

- 本 repo 採 [MIT](LICENSE) 授權。用它做出來的影片屬於你自己。
- 畫風寫法、構圖、動作物理、配樂和聲規則改寫自 erwin50331 的《[SVG 動畫圖鑑](https://github.com/erwin50331/svg-scene-atlas)》裡的 `svg-scene-maker` skill（MIT），詳見 [NOTICE.md](NOTICE.md)。沒有複製圖鑑的任何場景插畫。
- 社會技巧的寫法參考 Carol Gray 社會性故事的一般原則；影片是教學輔助，請依學生需求由老師調整。
- 旁白使用 Microsoft Edge 的線上語音服務（edge-tts）；若要商用，請自行確認服務條款。
- 成語釋義請以教育部《成語典》為準。
