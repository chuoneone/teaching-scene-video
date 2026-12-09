#!/usr/bin/env node
/* =========================================================
   make_video.mjs｜把成語動畫 HTML 錄成 MP4（旁白＋字幕＋配樂）
   用法：
     node make_video.mjs <專案資料夾> [--step all|tts|timing|stills|video] [--draft] [--fps 30]
                         [--html idiom.html] [--voice zh-TW-HsiaoChenNeural] [--rate -5%] [--at 3.2,10] [--music-gain 1.8]
   步驟：
     tts     每句旁白用 edge-tts 產生 voice/S{格}_L{句}.mp3，去頭尾靜音成 .wav（文字沒改就沿用）
     timing  用真實旁白長度算時間軸，寫回 HTML 的 #timing-data 與 timing.json
     stills  每格截 3 張拼成 out/sheet.jpg（審查用，很快）；--at 可指定秒數
     mix     只重新混音（改 --music-gain 或重錄旁白後用；旁白長度變了要重跑 timing＋video）
     video   逐格截圖 → H.264；頁面裡用 OfflineAudioContext 算配樂；混旁白；響度 −14 LUFS；輸出 SRT
   需要：Node 18+、ffmpeg/ffprobe、edge-tts（pip install edge-tts）、puppeteer-core、Chrome 或 Edge
   ========================================================= */
import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import { spawn, spawnSync, execSync } from 'child_process';
import { createRequire } from 'module';
import { pathToFileURL } from 'url';

const require = createRequire(import.meta.url);
const argv = process.argv.slice(2);
const opt = (k, d) => { const i = argv.indexOf('--' + k); return i >= 0 ? (argv[i + 1] && !argv[i + 1].startsWith('--') ? argv[i + 1] : true) : d; };
const PROJ = path.resolve(argv.find(a => !a.startsWith('--') && !argv[argv.indexOf(a) - 1]?.startsWith('--')) || '.');
const STEP = opt('step', 'all');
const DRAFT = !!opt('draft', false);
const FPS = Number(opt('fps', DRAFT ? 15 : 30));
const [W, H] = DRAFT ? [960, 540] : [1920, 1080];
const OUT = path.join(PROJ, 'out');
fs.mkdirSync(OUT, { recursive: true });

const htmlName = opt('html', null) || fs.readdirSync(PROJ).find(f => f.endsWith('.html'));
if (!htmlName) die('專案資料夾裡找不到 .html');
const HTML = path.join(PROJ, htmlName);
const BASE = path.basename(htmlName, '.html');

function die(m) { console.error('✖ ' + m); process.exit(1); }
function log(m) { console.log('• ' + m); }
function run(cmd, args, o = {}) { const r = spawnSync(cmd, args, { encoding: 'utf8', maxBuffer: 1 << 26, ...o }); if (r.status !== 0) die(`${cmd} 失敗：\n${(r.stderr || '').slice(-1500)}`); return r.stdout; }
const has = c => spawnSync(c, ['--version'], { encoding: 'utf8', shell: process.platform === 'win32' }).status === 0 || spawnSync(c, ['-version'], { encoding: 'utf8' }).status === 0;

/* ---------- 讀腳本（HTML 裡的 #script-data 是唯一來源）---------- */
function readScript() {
  const s = fs.readFileSync(HTML, 'utf8');
  const m = s.match(/<script id="script-data" type="application\/json">([\s\S]*?)<\/script>/);
  if (!m) die('HTML 裡沒有 <script id="script-data">');
  return JSON.parse(m[1]);
}
function writeTimingIntoHtml(timing) {
  let s = fs.readFileSync(HTML, 'utf8');
  s = s.replace(/(<script id="timing-data" type="application\/json">)[\s\S]*?(<\/script>)/, (_, a, b) => a + JSON.stringify(timing) + b);
  fs.writeFileSync(HTML, s);
}

/* ---------- 瀏覽器 ---------- */
function loadPuppeteer() {
  for (const n of ['puppeteer-core', 'puppeteer']) { try { return require(n); } catch { } }
  let groot = ''; try { groot = execSync('npm root -g', { encoding: 'utf8' }).trim(); } catch { }
  const here = path.dirname(new URL(import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1'));
  for (const p of [path.join(here, 'node_modules', 'puppeteer-core'), path.join(groot, 'puppeteer-core'), path.join(groot, 'puppeteer'), path.join(groot, 'hyperframes', 'node_modules', 'puppeteer-core')])
    if (fs.existsSync(p)) return require(p);
  die('找不到 puppeteer-core。請在 skill 的 tools 資料夾執行：npm install puppeteer-core');
}
function chromePath() {
  if (process.env.CHROME_PATH) return process.env.CHROME_PATH;
  const c = ['C:/Program Files/Google/Chrome/Application/chrome.exe', 'C:/Program Files (x86)/Google/Chrome/Application/chrome.exe',
    'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', 'C:/Program Files/Microsoft/Edge/Application/msedge.exe',
    '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', '/usr/bin/google-chrome', '/usr/bin/chromium', '/usr/bin/chromium-browser'];
  const p = c.find(f => fs.existsSync(f)); if (!p) die('找不到 Chrome／Edge，請設定環境變數 CHROME_PATH'); return p;
}
async function openPage(w = W, h = H) {
  const pp = loadPuppeteer(); const lib = pp.default || pp;
  const browser = await lib.launch({ executablePath: chromePath(), headless: true, args: ['--autoplay-policy=no-user-gesture-required', '--allow-file-access-from-files', '--disable-background-timer-throttling', '--hide-scrollbars'] });
  const page = await browser.newPage();
  const errs = [];
  page.on('pageerror', e => errs.push(String(e)));
  page.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
  await page.setViewport({ width: w, height: h, deviceScaleFactor: 1 });
  await page.goto(pathToFileURL(HTML).href + '?render=1', { waitUntil: 'load' });
  await page.evaluate(() => window.__ready);
  if (errs.length) { console.error(errs.join('\n')); await browser.close(); die('頁面有錯誤，先修好再錄'); }
  return { browser, page, errs };
}

/* ---------- ① 旁白 ---------- */
function stepTTS() {
  const sc = readScript();
  const voice = opt('voice', sc.voice || 'zh-TW-HsiaoChenNeural'), rate = opt('rate', sc.rate || '-5%');
  const vdir = path.join(PROJ, 'voice'); fs.mkdirSync(vdir, { recursive: true });
  const manPath = path.join(vdir, 'manifest.json');
  const man = fs.existsSync(manPath) ? JSON.parse(fs.readFileSync(manPath, 'utf8')) : {};
  const ttsCmd = has('edge-tts') ? ['edge-tts', []] : ['python', ['-m', 'edge_tts']];
  let made = 0;
  sc.shots.forEach((s, si) => (s.lines || []).forEach((ln, li) => {
    const text = typeof ln === 'string' ? ln : (ln.say || ln.text);
    const key = `S${si}_L${li}`, hash = crypto.createHash('md5').update(voice + rate + text).digest('hex');
    const mp3 = path.join(vdir, key + '.mp3'), wav = path.join(vdir, key + '.wav');
    if (man[key] === hash && fs.existsSync(wav)) return;
    run(ttsCmd[0], [...ttsCmd[1], '--voice', voice, `--rate=${rate}`, '--text', text, '--write-media', mp3], { shell: false });
    // 去頭尾靜音，統一 48 kHz 單聲道
    run('ffmpeg', ['-y', '-v', 'error', '-i', mp3, '-af', 'silenceremove=start_periods=1:start_threshold=-45dB,areverse,silenceremove=start_periods=1:start_threshold=-45dB,areverse,apad=pad_dur=0.05', '-ar', '48000', '-ac', '1', wav]);
    man[key] = hash; made++;
  }));
  // 刪掉腳本已經沒有的舊句子
  Object.keys(man).forEach(k => { const [, si, li] = k.match(/S(\d+)_L(\d+)/) || []; if (!sc.shots[si] || !(sc.shots[si].lines || [])[li]) delete man[k]; });
  fs.writeFileSync(manPath, JSON.stringify(man, null, 1));
  log(`旁白：新產生 ${made} 句（${voice}，語速 ${rate}）`);
}
function durOf(f) { return Number(run('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', f]).trim()); }

/* ---------- ② 時間軸 ---------- */
async function stepTiming() {
  const sc = readScript(), durs = {};
  sc.shots.forEach((s, si) => (s.lines || []).forEach((_, li) => {
    const f = path.join(PROJ, 'voice', `S${si}_L${li}.wav`); if (fs.existsSync(f)) durs[`S${si}_L${li}`] = durOf(f);
  }));
  const { browser, page } = await openPage(480, 270);
  const timing = await page.evaluate(d => window.__computeTiming(d), durs);
  await browser.close();
  fs.writeFileSync(path.join(PROJ, 'timing.json'), JSON.stringify(timing, null, 1));
  writeTimingIntoHtml(timing);
  log(`時間軸：全片 ${timing.total.toFixed(1)} 秒，${timing.shots.length} 格，${timing.subs.length} 段字幕` + (Object.keys(durs).length ? '' : '（沒有旁白檔，用字數估算）'));
  timing.shots.forEach(s => log(`  ${s.id.padEnd(10)} ${s.start.toFixed(1).padStart(6)}–${s.end.toFixed(1).padStart(6)}  ${s.type}`));
  return timing;
}
const readTiming = () => JSON.parse(fs.readFileSync(path.join(PROJ, 'timing.json'), 'utf8'));

/* ---------- ③ 審查截圖 ---------- */
async function stepStills() {
  const timing = fs.existsSync(path.join(PROJ, 'timing.json')) ? readTiming() : null;
  const { browser, page } = await openPage(960, 540);
  if (timing) await page.evaluate(t => window.__setTiming(t), timing);
  const tm = timing || await page.evaluate(() => window.__timing());
  const dir = path.join(OUT, 'stills'); fs.rmSync(dir, { recursive: true, force: true }); fs.mkdirSync(dir, { recursive: true });
  const at = opt('at', null);
  const times = at ? String(at).split(',').map(Number) : tm.shots.flatMap(s => [.3, .65, .97].map(k => +(s.start + s.dur * k).toFixed(2)));
  let i = 0;
  for (const t of times) { await page.evaluate(t => window.__renderAt(t), t); await page.screenshot({ path: path.join(dir, String(++i).padStart(3, '0') + '.png') }); }
  await browser.close();
  const cols = at ? Math.min(3, times.length) : 3, rows = Math.ceil(times.length / cols);
  run('ffmpeg', ['-y', '-v', 'error', '-framerate', '1', '-i', path.join(dir, '%03d.png'), '-vf', `scale=640:-1,tile=${cols}x${rows}:padding=8:margin=8:color=white`, '-frames:v', '1', path.join(OUT, 'sheet.jpg')]);
  log(`審查截圖：${times.length} 張 → out/sheet.jpg（順序：${at ? times.join(', ') + ' 秒' : '每格 30%／65%／97%'}）`);
  if (!at) tm.shots.forEach((s, k) => log(`  第 ${k + 1} 列＝${s.id}`));
}

/* ---------- ④ 影片 ---------- */
function wavFromB64(b64, sr, file) {
  const pcm = Buffer.from(b64, 'base64'), hd = Buffer.alloc(44);
  hd.write('RIFF', 0); hd.writeUInt32LE(36 + pcm.length, 4); hd.write('WAVE', 8); hd.write('fmt ', 12);
  hd.writeUInt32LE(16, 16); hd.writeUInt16LE(1, 20); hd.writeUInt16LE(2, 22); hd.writeUInt32LE(sr, 24); hd.writeUInt32LE(sr * 4, 28); hd.writeUInt16LE(4, 32); hd.writeUInt16LE(16, 34);
  hd.write('data', 36); hd.writeUInt32LE(pcm.length, 40); fs.writeFileSync(file, Buffer.concat([hd, pcm]));
}
const srtTime = t => { const ms = Math.round(t * 1000), h = Math.floor(ms / 3600000), m = Math.floor(ms / 60000) % 60, s = Math.floor(ms / 1000) % 60; return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')},${String(ms % 1000).padStart(3, '0')}`; };

async function stepVideo() {
  const timing = readTiming();
  const { browser, page } = await openPage();
  await page.evaluate(t => window.__setTiming(t), timing);
  const N = Math.ceil(timing.total * FPS), silent = path.join(OUT, 'video_silent.mp4');
  log(`錄影：${W}×${H}、${FPS} fps、${N} 格（約 ${timing.total.toFixed(1)} 秒）`);
  const ff = spawn('ffmpeg', ['-y', '-v', 'error', '-f', 'image2pipe', '-framerate', String(FPS), '-c:v', 'mjpeg', '-i', '-',
    '-c:v', 'libx264', '-preset', DRAFT ? 'veryfast' : 'medium', '-crf', DRAFT ? '26' : '17', '-pix_fmt', 'yuv420p', '-r', String(FPS), silent], { stdio: ['pipe', 'inherit', 'inherit'] });
  const done = new Promise((res, rej) => ff.on('close', c => c === 0 ? res() : rej(new Error('ffmpeg 編碼失敗'))));
  const t0 = Date.now(); let lastPct = -1;
  for (let f = 0; f < N; f++) {
    await page.evaluate(t => window.__renderAt(t), f / FPS);
    const buf = await page.screenshot({ type: 'jpeg', quality: DRAFT ? 80 : 94, optimizeForSpeed: true });
    if (!ff.stdin.write(buf)) await new Promise(r => ff.stdin.once('drain', r));
    const pct = Math.floor(f / N * 20); if (pct !== lastPct) { lastPct = pct; process.stdout.write(`\r  畫面 ${pct * 5}%（${((Date.now() - t0) / 1000).toFixed(0)} 秒）`); }
  }
  ff.stdin.end(); await done; process.stdout.write('\r  畫面 100%                \n');
  // 配樂＋音效：在頁面裡用 OfflineAudioContext 算
  const SR = 48000, music = path.join(OUT, 'music.wav');
  const b64 = await page.evaluate(sr => window.__renderAudio(sr), SR);
  await browser.close();
  wavFromB64(b64, SR, music);
  stepMix(timing);
}

/* ---------- ⑤ 混音（不重錄畫面：改旁白或配樂音量後可單獨跑）---------- */
function stepMix(timing) {
  timing = timing || readTiming();
  const silent = path.join(OUT, 'video_silent.mp4'), music = path.join(OUT, 'music.wav');
  if (!fs.existsSync(silent) || !fs.existsSync(music)) die('還沒錄過畫面，先跑 --step video');
  const MG = Number(opt('music-gain', 1.8));   // 配樂相對旁白的音量倍率（1.8 ≈ +5 dB）
  // 旁白：每句依時間軸放到對的位置
  const voice = path.join(OUT, 'voice.wav'), lines = timing.lines.filter(L => fs.existsSync(path.join(PROJ, 'voice', L.key + '.wav')));
  if (lines.length) {
    const ins = lines.flatMap(L => ['-i', path.join(PROJ, 'voice', L.key + '.wav')]);
    const fc = lines.map((L, i) => `[${i}]adelay=${Math.round(L.start * 1000)}:all=1[a${i}]`).join(';') + ';' + lines.map((_, i) => `[a${i}]`).join('') + `amix=inputs=${lines.length}:normalize=0,apad=whole_dur=${timing.total.toFixed(3)}[v]`;
    run('ffmpeg', ['-y', '-v', 'error', ...ins, '-filter_complex', fc, '-map', '[v]', '-ar', '48000', '-ac', '2', '-t', timing.total.toFixed(3), voice]);
  }
  // 混音＋響度（約 −14 LUFS、峰值 ≤ −1.5 dBTP）
  const final = path.join(OUT, `${BASE}${DRAFT ? '-draft' : ''}.mp4`);
  const aIn = lines.length ? ['-i', voice, '-i', music] : ['-i', music];
  const fc = lines.length ? `[2:a]volume=${MG}[m];[1:a][m]amix=inputs=2:normalize=0:duration=longest,loudnorm=I=-14:TP=-1.5:LRA=11[a]` : '[1:a]loudnorm=I=-14:TP=-1.5:LRA=11[a]';
  run('ffmpeg', ['-y', '-v', 'error', '-i', silent, ...aIn, '-filter_complex', fc, '-map', '0:v', '-map', '[a]', '-c:v', 'copy', '-c:a', 'aac', '-b:a', '192k', '-ar', '48000', '-shortest', final]);
  // 字幕檔（YouTube 用；畫面上已經有燒進去的字幕）
  fs.writeFileSync(path.join(OUT, `${BASE}.srt`), timing.subs.map((s, i) => `${i + 1}\n${srtTime(s.start)} --> ${srtTime(s.end)}\n${s.text}\n`).join('\n'));
  log(`完成：${path.relative(PROJ, final)}（${timing.total.toFixed(1)} 秒）＋ out/${BASE}.srt`);
}

/* ---------- 主程式 ---------- */
(async () => {
  if (!has('ffmpeg')) die('需要 ffmpeg');
  if (STEP === 'tts' || STEP === 'all') stepTTS();
  if (STEP === 'timing' || STEP === 'all') await stepTiming();
  if (STEP === 'stills') await stepStills();
  if (STEP === 'video' || STEP === 'all') await stepVideo();
  if (STEP === 'mix') stepMix();
  if (STEP === 'all') await stepStills();
})().catch(e => die(e.stack || String(e)));
