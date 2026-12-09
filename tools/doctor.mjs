#!/usr/bin/env node
/* doctor.mjs｜檢查 teaching-scene-video 需要的環境，缺什麼就印出安裝指令（不會自己安裝） */
import fs from 'fs';
import path from 'path';
import { spawnSync, execSync } from 'child_process';
import { createRequire } from 'module';
import { fileURLToPath } from 'url';

const here = path.dirname(fileURLToPath(import.meta.url));
const require = createRequire(import.meta.url);
const win = process.platform === 'win32', mac = process.platform === 'darwin';
const ok = (m) => console.log('  ✔ ' + m), bad = (m, fix) => { console.log('  ✖ ' + m + (fix ? `\n      → ${fix}` : '')); missing++; };
let missing = 0;
const ver = (cmd, args = ['--version']) => { const r = spawnSync(cmd, args, { encoding: 'utf8', shell: win }); return r.status === 0 ? (r.stdout || r.stderr).split('\n')[0].trim() : null; };

console.log('teaching-scene-video 環境檢查\n');
const nv = Number(process.versions.node.split('.')[0]);
nv >= 18 ? ok(`Node.js ${process.versions.node}`) : bad(`Node.js ${process.versions.node}（需要 18 以上）`, 'https://nodejs.org 下載 LTS 版');

const ff = ver('ffmpeg', ['-version']), fp = ver('ffprobe', ['-version']);
ff && fp ? ok('ffmpeg／ffprobe') : bad('找不到 ffmpeg／ffprobe', win ? 'winget install Gyan.FFmpeg' : mac ? 'brew install ffmpeg' : 'sudo apt install ffmpeg');

const et = ver('edge-tts', ['--help']) !== null || spawnSync(win ? 'python' : 'python3', ['-m', 'edge_tts', '--help'], { encoding: 'utf8' }).status === 0;
et ? ok('edge-tts（旁白，產生時需要連網）') : bad('找不到 edge-tts', `${win ? 'pip' : 'pip3'} install edge-tts`);

let pp = null;
for (const n of ['puppeteer-core', 'puppeteer']) { try { require.resolve(n); pp = n; break; } catch { } }
if (!pp) {
  let groot = ''; try { groot = execSync('npm root -g', { encoding: 'utf8' }).trim(); } catch { }
  for (const p of [path.join(here, 'node_modules', 'puppeteer-core'), path.join(groot, 'puppeteer-core'), path.join(groot, 'hyperframes', 'node_modules', 'puppeteer-core')]) if (fs.existsSync(p)) { pp = p; break; }
}
pp ? ok('puppeteer-core') : bad('找不到 puppeteer-core', `cd "${here}" && npm install`);

const browsers = process.env.CHROME_PATH ? [process.env.CHROME_PATH] : ['C:/Program Files/Google/Chrome/Application/chrome.exe', 'C:/Program Files (x86)/Google/Chrome/Application/chrome.exe',
  'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', 'C:/Program Files/Microsoft/Edge/Application/msedge.exe',
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', '/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge', '/usr/bin/google-chrome', '/usr/bin/chromium', '/usr/bin/chromium-browser'];
const br = browsers.find(f => fs.existsSync(f));
br ? ok('瀏覽器：' + br) : bad('找不到 Chrome 或 Edge', '安裝 Google Chrome，或設定環境變數 CHROME_PATH 指向瀏覽器執行檔');

// 中文字型（只提醒，不算錯誤）
const fonts = win ? ['C:/Windows/Fonts/msjhbd.ttc', 'C:/Windows/Fonts/kaiu.ttf'] : mac ? ['/System/Library/Fonts/PingFang.ttc'] : [];
if (fonts.length) fonts.every(f => fs.existsSync(f)) ? ok('中文字型（字幕：微軟正黑體／蘋方；片頭：標楷體／楷體）') : console.log('  ! 找不到部分中文字型，畫面可能改用其他字型，交件前請截圖確認');
else console.log('  ! Linux：請安裝 fonts-noto-cjk（sudo apt install fonts-noto-cjk），並確認片頭的楷體字型');

console.log(missing ? `\n還缺 ${missing} 項。請先徵得使用者同意，再照上面的指令安裝。` : '\n全部就緒，可以開始做成語動畫。');
process.exit(missing ? 1 : 0);
