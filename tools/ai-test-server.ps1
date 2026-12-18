# 제주신록 AI 테스트 서버 (내 컴퓨터 전용, 127.0.0.1에서만 열림)
#
#  휴대폰 화면(앱)                 이 서버                          AI 역할 하위 에이전트
#  ─────────────                 ─────────                        ──────────────────
#  POST /api/ai  ──요청 JSON──►  inbox\<번호>.json 으로 저장  ──►  읽고 답을 씀
#                                (system 글자는 빼고 저장:            (prompts/system-prompt.md를
#                                 에이전트가 처음에 직접 읽음)          처음에 지시로 읽어 둠)
#  ◄──{ output: 답 JSON }──────  outbox\<번호>.json 이 생기면 돌려줌 ◄── outbox에 답 저장
#
#  가입 · 로그인 · 내 기록 (5차): /api/auth/* · /api/me · /api/state · /api/records
#    가입자와 기록은 <Root>\server-data\ 의 JSON 파일에 둡니다 (.gitignore로 GitHub에 안 올림).
#    비밀번호는 PBKDF2-SHA256(10만 번, 사람마다 다른 소금값)으로 해시해서 저장하고 원문은 두지 않습니다.
#    로그인 표는 HttpOnly 쿠키라 화면 코드가 읽을 수 없고, 기록은 그 쿠키의 주인 파일만 엽니다.
#    server-data 폴더는 주소로 열 수 없게 막아 둡니다.
#
#  그 밖의 주소는 저장소 폴더의 파일을 그대로 보여 줍니다 (앱 화면).
#  키 · 비밀값은 쓰지 않습니다. 다른 컴퓨터에서는 접속할 수 없습니다(Loopback).
#
# 실행: powershell -ExecutionPolicy Bypass -File tools\ai-test-server.ps1 -Root . -Queue <대기열 폴더>
param(
  [string]$Root = (Join-Path $PSScriptRoot '..'),
  [int]$Port = 8790,
  [string]$Queue = (Join-Path $env:TEMP 'sinrok-ai-test'),
  [int]$WaitSec = 150,
  [string]$Data = ''
)
$ErrorActionPreference = 'Stop'
$types = @{'.html'='text/html; charset=utf-8';'.js'='text/javascript; charset=utf-8';'.css'='text/css';'.md'='text/markdown; charset=utf-8';'.json'='application/json; charset=utf-8';'.webp'='image/webp';'.png'='image/png';'.jpg'='image/jpeg';'.svg'='image/svg+xml';'.webmanifest'='application/manifest+json'}
$rootFull = (Resolve-Path $Root).Path
foreach ($d in 'inbox','work','outbox','done') { New-Item -ItemType Directory -Force (Join-Path $Queue $d) | Out-Null }
$utf8 = New-Object Text.UTF8Encoding($false)

function Send-Resp($client, [int]$code, [string]$status, [string]$type, [byte[]]$body, [string]$extra = '') {
  try {
    $s = $client.GetStream()
    $hd = "HTTP/1.1 $code $status`r`nContent-Type: $type`r`nContent-Length: $($body.Length)`r`nCache-Control: no-store`r`n$extra" + "Connection: close`r`n`r`n"
    $hb = [Text.Encoding]::ASCII.GetBytes($hd); $s.Write($hb, 0, $hb.Length); $s.Write($body, 0, $body.Length); $s.Flush()
  } catch {} finally { $client.Close() }
}

function Read-Req($client) {
  $s = $client.GetStream(); $s.ReadTimeout = 3000
  $buf = New-Object IO.MemoryStream; $one = New-Object byte[] 1; $last4 = 0
  while ($true) {                                   # 머리글: 빈 줄(\r\n\r\n)까지 한 바이트씩
    if ($s.Read($one, 0, 1) -le 0) { break }
    $buf.WriteByte($one[0]); $last4 = (($last4 -shl 8) -bor $one[0]) -band 0xFFFFFFFF
    if ($last4 -eq 0x0D0A0D0A) { break }
  }
  $head = [Text.Encoding]::ASCII.GetString($buf.ToArray())
  $len = 0; if ($head -match '(?im)^Content-Length:\s*(\d+)') { $len = [int]$matches[1] }
  $body = New-Object byte[] $len; $got = 0
  while ($got -lt $len) { $n = $s.Read($body, $got, $len - $got); if ($n -le 0) { break }; $got += $n }
  $m = [regex]::Match($head, '^(\w+)\s+(\S+)')
  $sid = ''; if ($head -match '(?im)^Cookie:.*\bsinrok_sid=([0-9a-f]{64})') { $sid = $matches[1] }
  return @{ method = $m.Groups[1].Value; path = $m.Groups[2].Value.Split('?')[0]; body = $utf8.GetString($body, 0, $got); sid = $sid; len = $len }
}

# ── 가입 · 로그인 · 내 기록 ─────────────────────────────────────────────
if (-not $Data) { $Data = Join-Path $rootFull 'server-data' }
New-Item -ItemType Directory -Force (Join-Path $Data 'records') | Out-Null
Add-Type -AssemblyName System.Web.Extensions
$JS = New-Object Web.Script.Serialization.JavaScriptSerializer; $JS.MaxJsonLength = 8MB
$RNG = New-Object Security.Cryptography.RNGCryptoServiceProvider
$UsersF = Join-Path $Data 'users.json'; $SessF = Join-Path $Data 'sessions.json'
$fails = @{}                                        # 로그인 실패 횟수 (메모리에만): 5번 틀리면 1분 잠금
$KINDS = @('seal', 'quest', 'talk')

function Hex([byte[]]$b) { ([BitConverter]::ToString($b) -replace '-', '').ToLower() }
function RandHex([int]$n) { $b = New-Object byte[] $n; $RNG.GetBytes($b); Hex $b }
function Pw-Hash([string]$pw, [string]$saltHex) {
  $salt = New-Object byte[] ($saltHex.Length / 2)
  for ($i = 0; $i -lt $salt.Length; $i++) { $salt[$i] = [Convert]::ToByte($saltHex.Substring($i * 2, 2), 16) }
  $k = New-Object Security.Cryptography.Rfc2898DeriveBytes($pw, $salt, 100000, [Security.Cryptography.HashAlgorithmName]::SHA256)
  Hex $k.GetBytes(32)
}
function Same([string]$a, [string]$b) {             # 걸리는 시간으로 답이 새지 않게 끝까지 비교
  if ($a.Length -ne $b.Length) { return $false }; $d = 0
  for ($i = 0; $i -lt $a.Length; $i++) { $d = $d -bor ([int]$a[$i] -bxor [int]$b[$i]) }; $d -eq 0
}
function J-Read([string]$f) { if (Test-Path $f) { try { return $JS.DeserializeObject([IO.File]::ReadAllText($f, $utf8)) } catch {} }; $null }
function J-Write([string]$f, $o) { $t = "$f.tmp"; [IO.File]::WriteAllText($t, $JS.Serialize($o), $utf8); Move-Item -Force $t $f }
function Now { (Get-Date).ToString('yyyy-MM-ddTHH:mm:ss') }
function Users { $u = J-Read $UsersF; if (-not $u) { $u = @{ users = @() } }; $u }
function Sessions {
  $s = J-Read $SessF; if (-not $s) { $s = @{} }; $now = Now; $out = @{}
  foreach ($k in @($s.Keys)) { if ($s[$k].expiresAt -gt $now) { $out[$k] = $s[$k] } }   # 지난 표는 버림
  $out
}
function RecF([string]$uid) { Join-Path $Data "records\$uid.json" }
function Rec-Load([string]$uid) {
  $r = J-Read (RecF $uid); if (-not $r) { $r = @{ state = $null; records = @() } }
  $r.records = [Collections.ArrayList]@($r.records); $r
}
function Who($q) {
  if (-not $q.sid) { return $null }
  $s = (Sessions)[$q.sid]; if (-not $s) { return $null }
  foreach ($u in (Users).users) { if ($u.id -eq $s.userId) { return $u } }; $null
}
$ST = @{200 = 'OK'; 400 = 'Bad Request'; 401 = 'Unauthorized'; 404 = 'Not Found'; 405 = 'Method Not Allowed'; 409 = 'Conflict'; 413 = 'Payload Too Large'; 429 = 'Too Many Requests'; 500 = 'Server Error' }
function J-Out($c, [int]$code, $obj, [string]$extra = '') { Send-Resp $c $code $ST[$code] 'application/json; charset=utf-8' $utf8.GetBytes($JS.Serialize($obj)) $extra }
function Cookie([string]$tok, [int]$age) { "Set-Cookie: sinrok_sid=$tok; Path=/; HttpOnly; SameSite=Strict; Max-Age=$age`r`n" }
function New-Session($c, $u) {
  $tok = RandHex 32; $s = Sessions
  $s[$tok] = @{ userId = $u.id; expiresAt = (Get-Date).AddDays(7).ToString('yyyy-MM-ddTHH:mm:ss') }
  J-Write $SessF $s
  J-Out $c 200 @{ ok = $true; loginId = $u.loginId } (Cookie $tok 604800)
}
function Body($q) { if (-not $q.body) { return @{} }; try { $b = $JS.DeserializeObject($q.body) } catch { return $null }; if ($b -is [Collections.IDictionary]) { $b } else { $null } }

function Handle-Api($c, $q) {
  $p = $q.path; $m = $q.method
  if ($q.len -gt 200KB) { J-Out $c 413 @{ error = '보낸 내용이 너무 커요' }; return }
  $b = Body $q; if ($null -eq $b) { J-Out $c 400 @{ error = '형식이 맞지 않아요' }; return }

  if ($p -eq '/api/auth/signup' -and $m -eq 'POST') {
    $id = [string]$b.loginId; $pw = [string]$b.password
    if ($id -cnotmatch '^[a-z0-9]{4,20}$') { J-Out $c 400 @{ error = '아이디는 영문 소문자와 숫자 4~20자로 적어 주세요' }; return }
    if ($pw.Length -lt 8 -or $pw.Length -gt 64) { J-Out $c 400 @{ error = '비밀번호는 8~64자로 적어 주세요' }; return }
    $all = Users
    foreach ($u in $all.users) { if ($u.loginId -eq $id) { J-Out $c 409 @{ error = '이미 있는 아이디예요' }; return } }
    $salt = RandHex 16
    $u = @{ id = 'u_' + (RandHex 8); loginId = $id; pwHash = (Pw-Hash $pw $salt); pwSalt = $salt; createdAt = (Now) }
    $all.users = @($all.users) + $u; J-Write $UsersF $all
    J-Write (RecF $u.id) @{ state = $null; records = @() }
    Write-Output "$(Get-Date -Format HH:mm:ss) 가입 $id"
    New-Session $c $u; return
  }
  if ($p -eq '/api/auth/login' -and $m -eq 'POST') {
    $id = [string]$b.loginId; $pw = [string]$b.password; $f = $fails[$id]
    if ($f -and $f.until -gt (Get-Date)) { J-Out $c 429 @{ error = '5번 틀려서 1분 동안 잠겼어요. 잠시 뒤에 다시 해 주세요' }; return }
    $hit = $null; foreach ($u in (Users).users) { if ($u.loginId -eq $id) { $hit = $u } }
    $ok = $false
    if ($hit) { $ok = Same (Pw-Hash $pw $hit.pwSalt) $hit.pwHash } else { $null = Pw-Hash $pw (RandHex 16) }   # 없는 아이디도 같은 시간
    if (-not $ok) {
      if (-not $f) { $f = @{ n = 0; until = [datetime]::MinValue } }
      $f.n++; if ($f.n -ge 5) { $f.until = (Get-Date).AddMinutes(1); $f.n = 0 }; $fails[$id] = $f
      J-Out $c 401 @{ error = '아이디나 비밀번호가 맞지 않아요' }; return
    }
    $fails.Remove($id); Write-Output "$(Get-Date -Format HH:mm:ss) 로그인 $id"
    New-Session $c $hit; return
  }
  if ($p -eq '/api/auth/logout' -and $m -eq 'POST') {
    if ($q.sid) { $s = Sessions; $s.Remove($q.sid); J-Write $SessF $s }
    J-Out $c 200 @{ ok = $true } (Cookie '' 0); return
  }

  $u = Who $q
  if ($p -eq '/api/me') { if ($u) { J-Out $c 200 @{ loginId = $u.loginId } } else { J-Out $c 200 @{ loginId = $null } }; return }   # 로그인 전에도 200 (브라우저 콘솔에 빨간 줄이 안 생기게)
  if (-not $u) { J-Out $c 401 @{ error = '로그인이 필요해요' }; return }

  $r = Rec-Load $u.id; $f = RecF $u.id
  if ($p -eq '/api/state') {
    if ($m -eq 'GET') { J-Out $c 200 @{ state = $r.state }; return }
    if ($m -eq 'PUT') {
      if (-not ($b.state -is [Collections.IDictionary])) { J-Out $c 400 @{ error = '진행 상태가 비어 있어요' }; return }
      $r.state = $b.state; $r.state['updatedAt'] = (Now); J-Write $f $r; J-Out $c 200 @{ ok = $true }; return
    }
  }
  if ($p -eq '/api/records') {
    if ($m -eq 'GET') {                              # 목록: 새것부터, 자세한 내용은 빼고
      $list = @($r.records | Sort-Object { $_.at } -Descending | ForEach-Object { @{ rid = $_.rid; kind = $_.kind; title = $_.title; at = $_.at } })
      J-Out $c 200 @{ records = $list }; return
    }
    if ($m -eq 'POST') {
      $k = [string]$b.kind; $t = [string]$b.title; $d = $b.detail
      if ($KINDS -notcontains $k -or -not $t -or $t.Length -gt 60) { J-Out $c 400 @{ error = '기록 종류나 제목이 맞지 않아요' }; return }
      if ($null -ne $d -and -not ($d -is [Collections.IDictionary])) { J-Out $c 400 @{ error = '자세한 내용 형식이 맞지 않아요' }; return }
      if ($JS.Serialize($d).Length -gt 4096) { J-Out $c 413 @{ error = '자세한 내용이 너무 길어요' }; return }
      $rec = @{ rid = 'r_' + (RandHex 6); kind = $k; title = $t; at = (Now); detail = $d }
      [void]$r.records.Add($rec); while ($r.records.Count -gt 500) { $r.records.RemoveAt(0) }
      J-Write $f $r; J-Out $c 200 @{ ok = $true; rid = $rec.rid }; return
    }
    if ($m -eq 'DELETE') {                           # 전체 지우기: 기록과 진행 상태 모두
      J-Write $f @{ state = $null; records = @() }; J-Out $c 200 @{ ok = $true }; return
    }
  }
  if ($p -match '^/api/records/(r_[0-9a-f]{12})$') {
    $rid = $matches[1]; $hit = $null; foreach ($x in $r.records) { if ($x.rid -eq $rid) { $hit = $x } }
    if (-not $hit) { J-Out $c 404 @{ error = '그 기록이 없어요' }; return }
    if ($m -eq 'GET') { J-Out $c 200 @{ record = $hit }; return }
    if ($m -eq 'DELETE') { $r.records.Remove($hit); J-Write $f $r; J-Out $c 200 @{ ok = $true }; return }
  }
  J-Out $c 404 @{ error = '없는 주소예요' }
}

$l = New-Object Net.Sockets.TcpListener([Net.IPAddress]::Loopback, $Port)
$l.Start()
Write-Output "ready http://127.0.0.1:$Port/  (queue: $Queue)"
$pending = New-Object Collections.ArrayList
$seq = 0

while ($true) {
  # 1) 새 연결 받기
  while ($l.Pending()) {
    $c = $l.AcceptTcpClient()
    try { $q = Read-Req $c } catch { $c.Close(); continue }
    if ($q.path -eq '/api/ai' -and $q.method -eq 'POST') {
      $seq++; $id = (Get-Date -Format 'HHmmss') + '-' + $seq
      # 시스템 프롬프트 글자는 매번 같아서 빼고 저장 (에이전트는 처음에 파일로 읽어 둠)
      $json = [regex]::Replace($q.body, '"system"\s*:\s*"(?:[^"\\]|\\.)*"', '"system":"(prompts/system-prompt.md 그대로 · 처음에 읽은 지시)"')
      $feat = ([regex]::Match($json, '"feature"\s*:\s*"(\w+)"')).Groups[1].Value
      [IO.File]::WriteAllText((Join-Path $Queue "inbox\$id.json"), $json, $utf8)
      [void]$pending.Add(@{ id = $id; c = $c; t = Get-Date })
      Write-Output "$(Get-Date -Format HH:mm:ss) 요청 $id ($feat) → 에이전트에게 넘김"
    } elseif ($q.path -eq '/api/ai/health') {
      $alive = Test-Path (Join-Path $Queue 'agent.alive')
      Send-Resp $c 200 'OK' 'application/json; charset=utf-8' $utf8.GetBytes("{`"server`":true,`"agent`":$($alive.ToString().ToLower()),`"waiting`":$($pending.Count)}")
    } elseif ($q.path.StartsWith('/api/')) {
      try { Handle-Api $c $q } catch { Write-Output "$(Get-Date -Format HH:mm:ss) API 오류: $($_.Exception.Message)"; J-Out $c 500 @{ error = '서버에서 문제가 생겼어요' } }
    } else {
      $p = [Uri]::UnescapeDataString($q.path.TrimStart('/'))
      if ($p -eq '' -or $p.EndsWith('/')) { $p = $p + 'index.html' }
      $f = Join-Path $rootFull $p
      $dataFull = [IO.Path]::GetFullPath($Data).TrimEnd('\') + '\'
      if ([IO.Path]::GetFullPath($f).StartsWith($dataFull, [StringComparison]::OrdinalIgnoreCase) -or $p -match '(^|[\\/])\.') {
        Send-Resp $c 404 'Not Found' 'text/plain' $utf8.GetBytes('not found')   # 가입자 · 기록 파일, 숨김 파일은 주소로 못 엶
      } elseif ((Test-Path $f -PathType Leaf) -and ((Resolve-Path $f).Path.StartsWith($rootFull))) {
        $t = $types[[IO.Path]::GetExtension($f).ToLower()]; if (-not $t) { $t = 'application/octet-stream' }
        Send-Resp $c 200 'OK' $t ([IO.File]::ReadAllBytes($f))
      } else { Send-Resp $c 404 'Not Found' 'text/plain' $utf8.GetBytes('not found') }
    }
  }
  # 2) 답이 생긴 요청 돌려주기 · 너무 오래 걸린 요청은 504 (앱은 고정 문구로 대신함)
  foreach ($w in @($pending)) {
    $out = Join-Path $Queue "outbox\$($w.id).json"
    $sec = [int]((Get-Date) - $w.t).TotalSeconds
    if (Test-Path $out) {
      $ans = [IO.File]::ReadAllText($out, $utf8).Trim([char]0xFEFF, ' ', "`r", "`n", "`t")
      Send-Resp $w.c 200 'OK' 'application/json; charset=utf-8' $utf8.GetBytes('{"output":' + $ans + '}')
      Move-Item -Force $out (Join-Path $Queue "done\$($w.id).answer.json")
      foreach ($d in 'work','inbox') { $f = Join-Path $Queue "$d\$($w.id).json"; if (Test-Path $f) { Move-Item -Force $f (Join-Path $Queue "done\$($w.id).request.json") } }
      $pending.Remove($w)
      Write-Output "$(Get-Date -Format HH:mm:ss) 답 $($w.id) 돌려줌 (${sec}초)"
    } elseif ($sec -gt $WaitSec -or -not $w.c.Connected) {
      Send-Resp $w.c 504 'Gateway Timeout' 'application/json' $utf8.GetBytes('{"error":"timeout"}')
      foreach ($d in 'work','inbox') { $f = Join-Path $Queue "$d\$($w.id).json"; if (Test-Path $f) { Move-Item -Force $f (Join-Path $Queue "done\$($w.id).expired.json") } }
      $pending.Remove($w)
      Write-Output "$(Get-Date -Format HH:mm:ss) 시간 초과 $($w.id) (${sec}초) → 앱은 고정 문구"
    }
  }
  Start-Sleep -Milliseconds 80
}
