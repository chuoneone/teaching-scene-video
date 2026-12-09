# 骨架引擎 API（templates/scene-skeleton.html）

骨架分三塊要改：**① 色票**（`:root`）、**② 腳本**（`#script-data`）、**③ 分鏡**（`SHOT_DEFS`）。其他（時間軸、卡片、字幕、轉場、配樂、錄影介面）都不用動。

## 時間怎麼算

- 每句旁白的長度：有 `voice/S{格}_L{句}.wav` 就用真實長度，沒有就用「字數 ÷ 4.2」估算。
- 一格的長度 ＝ `lead`（句前留白）＋ 各句長度 ＋ 句間 0.32 秒 ＋ `tail`（句後留白），至少 `min` 秒。
  - 預設：片頭 lead .9／tail 1.6／min 4.5；故事 .5／.8；卷軸 1.4／1.6／min 5；片尾 1.0／2.6／min 5。
  - 需要讓畫面多演一下（例如時間流逝、動物跑過），就在腳本那一格加 `"tail": 2.5` 或 `"lead": 1.5`。
- 轉場：`fade` 0.9 秒、`ink`（水墨暈開）1.3 秒、`cut` 0 秒，跨在兩格交界的前後各一半。
- 全片開頭 0.6 秒從黑淡入、結尾 0.9 秒淡出。

## 分鏡定義

```js
const SHOT_DEFS = {
  s2: {
    drift: 30,                               // 視差漂移量（px），整格從左漂到右；0＝不動
    cine: .8,                                // 表演氛圍 0～1；也可以寫成 (lt, ctx) => 數值
    cam: [[960, 540, 1], [1100, 600, 1.05]], // 鏡頭 [中心x, 中心y, 縮放] 起→終；也可以寫成 (lt, ctx) => [x, y, z]
    tod: (lt, ctx) => 0,                     // 時段：0 白天、1 黃昏、2 夜晚（可以是小數，會內插）
    build(g, ctx) { ... },                   // 只畫一次
    render(lt, ctx) { ... },                 // 每一格畫面呼叫，lt＝這一格開始後的秒數
    sfx: ctx => [[ctx.line(0).s + 1.2, 'thud', 1]],   // [這一格的秒數, 音效名稱, 音量倍率]
  },
};
```

- key 要跟腳本 `shots[].id` 一樣。片頭、卷軸、步驟、問題、片尾卡由引擎畫（欄位見 `story-and-shots.md` 的「卡片型別」），`SHOT_DEFS` 裡只要補 `sfx`、`cine`，也可以再加 `build`／`render` 疊東西上去。
- `render(lt)` 收到的 lt 可能是負的或超過 `dur`（轉場重疊的那一小段），動畫函式要能接受，用 `seg()` 夾住就好。

### `ctx` 有什麼

| 名稱 | 用途 |
|---|---|
| `ctx.layer(depth)` | 建一個有視差的圖層並回傳 `<g>`。遠景 .1～.2、中景 .4～.6、地面與人物 1、前景框景 1.4～1.8 |
| `ctx.lightLayer(depth)` | 畫在「夜色罩」之上的圖層：夜裡的燈籠、窗光、月光、星星放這裡才不會被罩暗 |
| `ctx.line(i)` | 第 i 句旁白在這一格的 `{s, e}`（秒）。**動作要對在句子上** |
| `ctx.dur` | 這一格的長度 |
| `ctx.rand()` | 固定種子的亂數（0～1），只在 `build` 裡用來擺東西 |
| `ctx.shot` | 時間軸資料（`start`、`lines`…） |

`build` 裡可以把物件存在 `ctx` 上（例如 `ctx.hero = makePerson(...)`），`render` 再拿來用。

## 工具函式

- `el(tag, attrs, parent)`：建 SVG 元素。
- `seg(t, a, b)`：t 在 a→b 之間的進度（0～1，夾住）。動畫幾乎都用它：`E.out(seg(lt, 2, 2.6))`。
- `E.inOut / out / in / sine / back / lin`：緩動。進場用 `out`、移動用 `inOut` 或 `sine`、彈出用 `back`。
- `lerp(a, b, k)`、`clamp(v, a, b)`、`f1(v)`（取一位小數，寫進屬性前用）。
- `rng(seed)`：固定種子亂數。
- `wrapCJK(text, n)`：中文換行；`richText(textEl, '一般【強調】')`：強調字用強調色。

## 道具 `P`（剪紙層疊風）

| 函式 | 說明 |
|---|---|
| `P.hills(g, {y, amp, n, seed, fill, filter})` | 一整片起伏山丘紙板 |
| `P.cloud(g, x, y, s)` | 雲 |
| `P.sun(g, x, y, r)`、`P.moon(...)`、`P.stars(g, n, seed, yMax)` | 天體（星星放 `ctx.lightLayer`，夜裡才亮） |
| `P.tufts(g, x0, x1, y, {h, seed, fill})` | 一排草叢（前景框景常用） |
| `P.tree(g, x, y, s, {leaf, leafDk})` | 闊葉樹 |
| `P.house(g, x, y, s)` | 古代夯土小屋 |
| `P.classroom(g, {floorY})` | 現代教室整面背景（牆、窗、黑板、時鐘、地板），回傳 `{hourH, minH}` 可轉動時鐘指針 |
| `P.desk(g, x, y, w, h)` | 書桌（x 是左緣、y 是地板、h 是桌面高度） |
| `P.chair(g, x, y, h)` | 凳子（x 是中心） |

坐著的人與桌椅高度：`s` 倍的人坐下時，臀部約在地板上方 `32·s`，肩膀約 `88·s`；凳子高約 `35·s`、桌面高約 `57·s`。範例 `examples/raise-hand/` 用 `s=2.3`、凳子 80、桌子 132。

換畫風時改 `P` 與 `makePerson`，所有分鏡會一起換。新的道具也加進 `P`，不要散在各格裡。

## 畫風主題 `theme`

腳本最上層 `"theme": "flat"` 會切換成扁平插畫（詳見 `styles.md`）。程式裡可以用 `FLAT`（true／false）判斷，例如扁平風不畫紙質毛邊：`filter: FLAT ? null : 'url(#inkEdge)'`。投影濾鏡 `sh`／`shFar`／`shNear`／`shA` 在扁平風會自動變成硬邊淡投影，分鏡照用即可。卡片背景用 `cardBg(g, seed)`。

## 人物 `makePerson(parent, {cloth, outfit, hair, scarf, filter})`

- 原點在兩腳中間的地面，`s=1` 身高約 165 px。故事主角建議 `s` 1.5～2.4。
- `cloth`：`cloth1`～`cloth4`（色票裡要有 `--clothN` 與 `--clothN-dk`）。
- `outfit`：預設古代及膝短衣；`'modern'` 現代 T 恤＋長褲（褲子色 `--pants`）。
- `hair`：預設髮髻；`'short'` 短髮、`'ponytail'` 馬尾、`'long'` 長髮、`'scarf'` 頭巾（`scarf` 指定顏色）。
- 拿東西：把道具畫進 `P.hand`（手掌位置的 `<g>`），會跟著前手臂轉。
- 姿勢 `P.pose({...})`：

| 參數 | 意思 |
|---|---|
| `x, y` | 腳底位置 |
| `s` | 縮放 |
| `dir` | 1 朝右、−1 朝左 |
| `legF, legB` | 前後腳角度（度，正＝往前踢） |
| `armF, armB` | 前後手角度（0＝下垂，90＝往前平舉，160＝舉高） |
| `lean` | 身體前傾角度 |
| `head` | 頭的傾斜 |
| `sit` | 0～1 坐下（腳往前收、身體降低） |
| `bob` | 身體上下（呼吸、走路起伏） |
| `blink` | 閉眼 |
| `mouth` | `'o'` 驚訝／說話、`'sad'` 難過、`'grin'` 開心大笑、`'flat'` 平靜，預設微笑 |
| `brow` | `'up'` 驚訝、`'angry'` 生氣、`'worried'` 擔心，預設自然 |

- 走路：`const w = walkTo(lt, x0, x1, t0, t1, s); hero.pose({x: w.x, y, dir: w.dir, s, ...w.g})`。有加減速，腳步由距離算出來不會滑。`t1 - t0` 要讓速度落在每秒約 125·s px（0.75 個身高），太快就把時間拉長。
- 站著：`...idle(lt, seed)` 給呼吸與眨眼，不要踏步。
- 舉手：`armF` 約 145～150 度。170 度以上手會躲到頭後面看不到。
- 說話：`mouth` 在 `'o'` 與預設之間切換（例如 `Math.sin(lt * 7) > .2 ? 'o' : null`），不要太快。
- 動作（揮鋤頭、撿東西）：自己用 `seg()` 組，例如 `armF: 40 + 100 * Math.abs(Math.sin(lt * 2.4))`；週期約 1～1.5 秒，不要太快。

## 動物與其他角色

照 `makePerson` 的做法自己寫：一個函式建好各部件（身體、頭、腳分開的 `<g>`），回傳 `pose()`。規則：

- 關節處分層，轉動中心放在關節上。
- 移動要有步態：四足動物步頻跟速度連動（相位＝距離 ÷ 步長 × π），跳躍是拋物線（`y = 4h·k(1−k)`），落地有一點壓扁。
- 朝向跟行進方向一致，用 `scale(dir, 1)` 翻面。

## 時段

`tod(lt)` 回傳 0～2。引擎會內插色票 `--sky1, --sky2, --far, --mid, --near, --ground, --veil`，並用 `#veil` 把整個畫面罩暗。分鏡裡要跟時段變的顏色就用 `var(--sky1)` 這幾個；不變的用固定色。太陽、月亮、星星的位置與透明度自己在 `render` 裡依 `tod` 調。時間流逝的蒙太奇可以讓 `tod` 在 0→2→0 之間循環。

## 錄影介面（工具用，不用改）

`window.__ready`、`__renderAt(t)`、`__computeTiming(durs)`、`__setTiming(timing)`、`__renderAudio(sr)`、`__script`、`__timing()`。網址加 `?render=1` 會隱藏播放列、畫面填滿視窗。
