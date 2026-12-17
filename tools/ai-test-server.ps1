# 제주신록 AI 테스트 서버 (내 컴퓨터 전용, 127.0.0.1에서만 열림)
#
#  휴대폰 화면(앱)                 이 서버                          AI 역할 하위 에이전트
#  ─────────────                 ─────────                        ──────────────────
#  POST /api/ai  ──요청 JSON──►  inbox\<번호>.json 으로 저장  ──►  읽고 답을 씀
#                                (system 글자는 빼고 저장:            (prompts/system-prompt.md를
#                                 에이전트가 처음에 직접 읽음)          처음에 지시로 읽어 둠)
#  ◄──{ output: 답 JSON }──────  outbox\<번호>.json 이 생기면 돌려줌 ◄── outbox에 답 저장
#
#  그 밖의 주소는 저장소 폴더의 파일을 그대로 보여 줍니다 (앱 화면).
#  키 · 비밀값은 쓰지 않습니다. 다른 컴퓨터에서는 접속할 수 없습니다(Loopback).
#
# 실행: powershell -ExecutionPolicy Bypass -File tools\ai-test-server.ps1 -Root . -Queue <대기열 폴더>
param(
  [string]$Root = (Join-Path $PSScriptRoot '..'),
  [int]$Port = 8790,
  [string]$Queue = (Join-Path $env:TEMP 'sinrok-ai-test'),
  [int]$WaitSec = 150
)
$ErrorActionPreference = 'Stop'
$types = @{'.html'='text/html; charset=utf-8';'.js'='text/javascript; charset=utf-8';'.css'='text/css';'.md'='text/markdown; charset=utf-8';'.json'='application/json; charset=utf-8';'.webp'='image/webp';'.png'='image/png';'.jpg'='image/jpeg';'.svg'='image/svg+xml';'.webmanifest'='application/manifest+json'}
$rootFull = (Resolve-Path $Root).Path
foreach ($d in 'inbox','work','outbox','done') { New-Item -ItemType Directory -Force (Join-Path $Queue $d) | Out-Null }
$utf8 = New-Object Text.UTF8Encoding($false)

function Send-Resp($client, [int]$code, [string]$status, [string]$type, [byte[]]$body) {
  try {
    $s = $client.GetStream()
    $hd = "HTTP/1.1 $code $status`r`nContent-Type: $type`r`nContent-Length: $($body.Length)`r`nCache-Control: no-store`r`nConnection: close`r`n`r`n"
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
  return @{ method = $m.Groups[1].Value; path = $m.Groups[2].Value.Split('?')[0]; body = $utf8.GetString($body, 0, $got) }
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
    } else {
      $p = [Uri]::UnescapeDataString($q.path.TrimStart('/'))
      if ($p -eq '' -or $p.EndsWith('/')) { $p = $p + 'index.html' }
      $f = Join-Path $rootFull $p
      if ((Test-Path $f -PathType Leaf) -and ((Resolve-Path $f).Path.StartsWith($rootFull))) {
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
