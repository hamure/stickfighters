# 새 원본 게임 HTML → 온라인 버전(index.html)으로 만들고 커밋 + GitHub에 올리기
# 사용법:
#   .\update.ps1 "C:\Users\hamur\Downloads\스틱파이터즈(ltj).html"
#   .\update.ps1                (파일 고르는 창이 떠요)
#   .\update.ps1 파일 -NoPush    (커밋만 하고 올리지 않기)
param(
  [Parameter(Position = 0)][string]$Source,
  [switch]$NoPush
)
$ErrorActionPreference = 'Continue'
try { [Console]::OutputEncoding = [Text.Encoding]::UTF8 } catch {}
$root = $PSScriptRoot
Set-Location -LiteralPath $root
$SITE = 'https://hamure.github.io/stickfighters/classic/'

function Stop-Update($msg) {
  Write-Host ''
  Write-Host "실패: $msg" -ForegroundColor Red
  exit 1
}

# 1. 원본 파일 정하기
if (-not $Source) {
  Add-Type -AssemblyName System.Windows.Forms
  $dlg = New-Object System.Windows.Forms.OpenFileDialog
  $dlg.Title = '온라인 버전으로 만들 원본 게임 HTML을 고르세요'
  $dlg.Filter = 'HTML 파일 (*.html;*.htm)|*.html;*.htm'
  $dlg.InitialDirectory = [Environment]::GetFolderPath('UserProfile') + '\Downloads'
  if ($dlg.ShowDialog() -ne [System.Windows.Forms.DialogResult]::OK) { Stop-Update '파일을 고르지 않았어요.' }
  $Source = $dlg.FileName
}
if (-not (Test-Path -LiteralPath $Source -PathType Leaf)) { Stop-Update "파일을 찾을 수 없어요: $Source" }
$Source = (Resolve-Path -LiteralPath $Source).Path
$name = Split-Path -Leaf $Source
Write-Host "원본: $name" -ForegroundColor Cyan

foreach ($tool in 'git', 'node') {
  if (-not (Get-Command $tool -ErrorAction SilentlyContinue)) { Stop-Update "$tool 프로그램이 설치돼 있지 않아요." }
}

# 2. 커밋 안 된 변경이 섞이지 않게 확인
$dirty = git status --porcelain -- index.html src
if ($dirty) { Stop-Update "index.html 또는 src 폴더에 커밋하지 않은 변경이 있어요. 먼저 커밋하거나 되돌려 주세요.`n$($dirty -join "`n")" }

# 3. 원본 교체 후 온라인 버전 만들기
$orig = Join-Path $root 'src\original.html'
Copy-Item -LiteralPath $Source -Destination $orig -Force
Write-Host '온라인 버전 만드는 중...'
node src/build.js
if ($LASTEXITCODE -ne 0) {
  git checkout -- src/original.html index.html 2>$null
  Stop-Update '온라인 버전을 만들지 못해서 원래대로 되돌렸어요. 위 메시지를 Claude에게 보여 주세요.'
}

# 4. 커밋
git add -- index.html src/original.html
git diff --cached --quiet
if ($LASTEXITCODE -eq 0) { Write-Host ''; Write-Host '지금 올라가 있는 버전과 내용이 같아요. 바꿀 게 없어요.' -ForegroundColor Yellow; exit 0 }
$msgFile = Join-Path $env:TEMP 'stickfighters_commit_msg.txt'
$msg = "게임 업데이트: $name 반영`n`n새 원본으로 src/original.html을 바꾸고 온라인 버전(index.html)을 다시 만듦"
[IO.File]::WriteAllText($msgFile, $msg, (New-Object Text.UTF8Encoding $false))
git commit -q -F $msgFile
Remove-Item -LiteralPath $msgFile -ErrorAction SilentlyContinue
if ($LASTEXITCODE -ne 0) { Stop-Update '커밋하지 못했어요.' }
Write-Host "커밋: $(git log --oneline -1)" -ForegroundColor Green

# 5. GitHub에 올리기
if ($NoPush) { Write-Host ''; Write-Host '커밋만 했어요. 올리려면: git push' -ForegroundColor Yellow; exit 0 }
Write-Host 'GitHub에 올리는 중...'
git push -q
if ($LASTEXITCODE -ne 0) { Stop-Update '올리기(push)에 실패했어요. 인터넷 연결과 GitHub 로그인을 확인한 뒤 git push 를 실행해 주세요. (커밋은 되어 있어요)' }
Write-Host ''
Write-Host "완료! 1~2분 뒤 $SITE 에 반영돼요." -ForegroundColor Green
Write-Host '친구가 예전 화면이면 새로고침(F5) 하라고 알려 주세요.'
