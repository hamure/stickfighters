// 스틱파이터즈 빌드 스크립트
//  node build.mjs  →  dist/ 폴더(여러 파일 버전) + dist/스틱파이터즈.html, dist/배경편집기.html, dist/캐릭터편집기.html (한 파일 오프라인 버전)
import * as esbuild from 'esbuild';
import fs from 'fs';
import path from 'path';

import { fileURLToPath } from 'node:url';
import '../tools/parts.cjs';
const root = path.dirname(fileURLToPath(import.meta.url));
const dist = path.join(root, 'dist');
fs.mkdirSync(path.join(dist, 'assets'), { recursive: true });

// 1) 음성 클립을 base64 모듈로 생성
const voDir = path.join(root, 'assets', 'vo');
const voices = {};
for (const f of fs.readdirSync(voDir).filter((n) => n.endsWith('.mp3')).sort()) {
  voices[f.replace(/\.mp3$/, '')] = fs.readFileSync(path.join(voDir, f)).toString('base64');
}
fs.mkdirSync(path.join(root, 'src', 'generated'), { recursive: true });
fs.writeFileSync(path.join(root, 'src', 'generated', 'voices.js'), '// 자동 생성 파일 (build.mjs) — 직접 고치지 마세요\nexport default ' + JSON.stringify(voices) + ';\n');

// 2) 번들
const common = { bundle: true, format: 'iife', target: 'es2019', minify: process.argv.includes('--dev') ? false : true, legalComments: 'none', logLevel: 'warning' };
await esbuild.build({ ...common, entryPoints: [path.join(root, 'src', 'main.js')], outfile: path.join(dist, 'assets', 'game.js') });
await esbuild.build({ ...common, entryPoints: [path.join(root, 'src', 'editor', 'standalone.js')], outfile: path.join(dist, 'assets', 'editor.js') });
await esbuild.build({ ...common, entryPoints: [path.join(root, 'src', 'editor', 'charStandalone.js')], outfile: path.join(dist, 'assets', 'chareditor.js') });

// 3) HTML (여러 파일 버전 + 한 파일 버전)
function page(tpl, scriptFile, inline) {
  const html = fs.readFileSync(path.join(root, 'public', tpl), 'utf8');
  if (!inline) return html.replace('<!--SCRIPT-->', `<script src="assets/${scriptFile}"></script>`);
  const js = fs.readFileSync(path.join(dist, 'assets', scriptFile), 'utf8').replace(/<\/script/gi, '<\\/script');
  return html.replace('<!--SCRIPT-->', () => '<script>' + js + '</script>');
}
fs.writeFileSync(path.join(dist, 'index.html'), page('index.html', 'game.js', false));
fs.writeFileSync(path.join(dist, 'editor.html'), page('editor.html', 'editor.js', false));
fs.writeFileSync(path.join(dist, '스틱파이터즈.html'), page('index.html', 'game.js', true));
fs.writeFileSync(path.join(dist, '배경편집기.html'), page('editor.html', 'editor.js', true));
fs.writeFileSync(path.join(dist, 'chareditor.html'), page('chareditor.html', 'chareditor.js', false));
fs.writeFileSync(path.join(dist, '캐릭터편집기.html'), page('chareditor.html', 'chareditor.js', true));
const kb = (f) => Math.round(fs.statSync(path.join(dist, f)).size / 1024) + 'KB';
console.log('built:', '스틱파이터즈.html', kb('스틱파이터즈.html'), '· 배경편집기.html', kb('배경편집기.html'), '· 캐릭터편집기.html', kb('캐릭터편집기.html'));
