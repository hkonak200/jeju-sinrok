/* 제주신록 AI 연결 설정 예시 — 이 파일을 복사해 config.js로 이름을 바꿔 쓰세요.
 * config.js는 .gitignore로 GitHub에 올라가지 않습니다. 이 예시 파일에는 실제 주소나 키를 적지 마세요.
 *
 *
 * mode
 *   'off'    연결 안 함 (지금). AI를 부르지 않고 앱에 정해 둔 고정 문구만 씁니다.
 *   'mock'   점검용. 인터넷 없이 가짜 답을 만들어 연결 흐름만 확인합니다.
 *   'server' 우리 중계 서버(endpoint)에 요청을 보내고 AI의 답을 받습니다.
 *
 * API 키는 여기에 넣지 않습니다. 이 파일은 누구나 볼 수 있는 휴대폰 화면 쪽 파일이라,
 * 키는 중계 서버에만 두고 앱은 endpoint 주소만 압니다.
 */
window.SINROK_AI = {
  mode: 'off',

  // 'server'일 때만 씁니다. 예: 'https://(우리 서버 주소)/api/sinrok-ai'
  endpoint: '',
  // 중계 서버가 고를 모델 이름 (서버가 정해도 됩니다)
  model: '',

  // 고정 지시(시스템 프롬프트) 파일. 매 요청에 그대로 함께 보냅니다.
  promptFile: 'prompts/system-prompt.md',

  // 기다리는 시간: 3초가 넘으면 "음…" 말풍선, 8초가 넘으면 고정 문구로 답합니다.
  slowMs: 3000,
  timeoutMs: 8000,

  // 한 번에 받을 대답 길이 (글자 수). 이보다 길면 버리고 고정 문구를 씁니다.
  maxReplyChars: 260,

  // 기능별 켜기 · 끄기 (mode가 'off'면 둘 다 꺼집니다)
  features: {
    talk: true, // ① 신과 대화 (지금 재료: 백주또)
    ask: true   // ② 수호신에게 물어보기 (지금 재료: 삼승할망)
  }
};

/* 내 컴퓨터 AI 테스트 (tools/ai-test-server.ps1, 8790번 포트)
 * 그 주소로 앱을 열었을 때만 테스트 서버에 요청합니다. 다른 곳(GitHub Pages 등)에서는 위 설정 그대로입니다.
 * 테스트 서버 뒤에서는 하위 에이전트가 AI 역할을 맡아 답을 쓰므로, 기다리는 시간을 넉넉히 둡니다. */
if (location.hostname === '127.0.0.1' && location.port === '8790') {
  Object.assign(window.SINROK_AI, { mode: 'server', endpoint: '/api/ai', model: 'test-agent', slowMs: 1500, timeoutMs: 150000 });
}
