# 스틱파이터즈 사이트 업데이트: 새 게임 HTML(또는 game 폴더 소스)로 index.html 을 바꾸고 커밋 + GitHub에 올리기
# 사용법:
#   .\update.ps1 "C:\Users\hamur\Downloads\스틱파이터즈.html"   (Claude가 준 완성 HTML 을 그대로 올리기)
#   .\update.ps1                                                  (game 폴더 소스로 새로 만들어 올리기 · Node.js 필요)
#   .\update.ps1 파일 -NoPush                                     (커밋만 하고 올리지 않기)
param(
  [Parameter(Position = 0)][string]$Source,
  [switch]$NoPush
)
$ErrorActionPreference = 'Continue'
try { [Console]::OutputEncoding = [Text.Encoding]::UTF8 } catch {}
$root = $PSScriptRoot
Set-Location -LiteralPath $root
$SITE = 'https://hamure.github.io/stickfighters/'

function Stop-Update($msg) {
  Write-Host ''
  Write-Host "실패: $msg" -ForegroundColor Red
  exit 1
}
if (-not (Get-Command git -ErrorAction SilentlyContinue)) { Stop-Update 'git 프로그램이 설치돼 있지 않아요.' }

$dirty = git status --porcelain -- index.html
if ($dirty) { Stop-Update "index.html 에 커밋하지 않은 변경이 있어요. 먼저 커밋하거나 되돌려 주세요." }

if ($Source) {
  # 1-가. 완성된 HTML 을 그대로 index.html 로
  if (-not (Test-Path -LiteralPath $Source -PathType Leaf)) { Stop-Update "파일을 찾을 수 없어요: $Source" }
  $Source = (Resolve-Path -LiteralPath $Source).Path
  $name = Split-Path -Leaf $Source
  $head = Get-Content -LiteralPath $Source -TotalCount 40 -Encoding UTF8 | Out-String
  if ($head -notmatch 'html') { Stop-Update "HTML 파일이 아닌 것 같아요: $name" }
  Copy-Item -LiteralPath $Source -Destination (Join-Path $root 'index.html') -Force
  Write-Host "새 게임 파일: $name" -ForegroundColor Cyan
} else {
  # 1-나. game 폴더 소스로 새로 만들기
  if (-not (Get-Command node -ErrorAction SilentlyContinue)) { Stop-Update 'Node.js 가 없어요. 완성된 HTML 파일을 업데이트.bat 위로 끌어다 놓는 방법을 써 주세요.' }
  Push-Location (Join-Path $root 'game')
  if (-not (Test-Path 'node_modules')) { Write-Host '처음 한 번 준비하는 중 (npm ci)...'; npm ci --no-audit --no-fund; if ($LASTEXITCODE -ne 0) { Pop-Location; Stop-Update 'npm ci 에 실패했어요.' } }
  Write-Host '게임 만드는 중 (node build.mjs)...'
  node build.mjs
  if ($LASTEXITCODE -ne 0) { Pop-Location; Stop-Update '게임을 만들지 못했어요. 위 메시지를 Claude에게 보여 주세요.' }
  Pop-Location
  Copy-Item -LiteralPath (Join-Path $root 'game\dist\스틱파이터즈.html') -Destination (Join-Path $root 'index.html') -Force
  $name = 'game 폴더 소스'
}

git add -- index.html game
git diff --cached --quiet
if ($LASTEXITCODE -eq 0) { Write-Host ''; Write-Host '지금 올라가 있는 버전과 내용이 같아요. 바꿀 게 없어요.' -ForegroundColor Yellow; exit 0 }
$msgFile = Join-Path $env:TEMP 'stickfighters_commit_msg.txt'
[IO.File]::WriteAllText($msgFile, "게임 업데이트: $name 반영", (New-Object Text.UTF8Encoding $false))
git commit -q -F $msgFile
Remove-Item -LiteralPath $msgFile -ErrorAction SilentlyContinue
if ($LASTEXITCODE -ne 0) { Stop-Update '커밋하지 못했어요.' }
Write-Host "커밋: $(git log --oneline -1)" -ForegroundColor Green

if ($NoPush) { Write-Host ''; Write-Host '커밋만 했어요. 올리려면: git push' -ForegroundColor Yellow; exit 0 }
Write-Host 'GitHub에 올리는 중...'
git push -q
if ($LASTEXITCODE -ne 0) { Stop-Update '올리기(push)에 실패했어요. 인터넷 연결과 GitHub 로그인을 확인한 뒤 git push 를 실행해 주세요. (커밋은 되어 있어요)' }
Write-Host ''
Write-Host "완료! 1~2분 뒤 $SITE 에 반영돼요." -ForegroundColor Green
Write-Host '친구가 예전 화면이면 새로고침(F5) 하라고 알려 주세요. (호스트와 손님의 버전이 같아야 연결돼요)'
