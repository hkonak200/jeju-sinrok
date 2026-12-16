/**
 * 제주신록 제주 여행자 설문 – 가상 응답 테스트 스크립트
 *
 * 원본 설문 폼은 건드리지 않습니다.
 * 1) 원본 폼의 사본을 "[테스트·가상응답]" 이름으로 내 드라이브에 만들고
 * 2) 그 사본에만 서로 다른 여행자 100명의 가상 응답을 제출합니다.
 * 가상 응답은 응답 시트·요약 차트·분석 흐름을 미리 시험하는 용도이며,
 * 기획서나 발표의 설문 결과로 쓰지 않습니다.
 *
 * 실행: 함수 runTestSubmissions 를 선택하고 [실행]
 */

const SOURCE_FORM_ID = '1wr6ypNOSnAbYO-SRJcW8naOVaWg1hr0GzCME9AYP2mE';
const COPY_TITLE = '[테스트·가상응답] 제주신록 제주 여행자 설문';
const RESPONSE_COUNT = 100;

function runTestSubmissions() {
  // 이미 만든 사본이 있으면 다시 쓰고, 없으면 새로 만든다
  const found = DriveApp.getFilesByName(COPY_TITLE);
  const copyFile = found.hasNext() ? found.next()
                                   : DriveApp.getFileById(SOURCE_FORM_ID).makeCopy(COPY_TITLE);
  const form = FormApp.openById(copyFile.getId());
  form.setTitle(COPY_TITLE);
  const note = '※ 테스트용 사본입니다. 이 폼의 응답은 스크립트로 만든 가상 응답 ' +
    RESPONSE_COUNT + '건이며 실제 설문 결과가 아닙니다.';
  if (form.getDescription().indexOf(note) !== 0) {
    form.setDescription(note + '\n\n' + form.getDescription());
  }
  // 사본은 게시되지 않은 상태로 만들어지므로 잠시 응답을 받게 한다
  if (typeof form.setPublished === 'function' && !form.isPublished()) form.setPublished(true);
  form.setAcceptingResponses(true);
  if (form.getResponses().length > 0) {
    throw new Error('사본에 이미 응답 ' + form.getResponses().length + '건이 있어 중단합니다.');
  }

  const items = {};
  form.getItems().forEach(function (it) {
    const m = it.getTitle().match(/^Q(\d+)\./);
    if (m) items[Number(m[1])] = it;
  });

  const tally = { '가족': 0, '친구·연인': 0, '혼자': 0 };
  for (let i = 0; i < RESPONSE_COUNT; i++) {
    const p = makePersona(i);
    tally[p.group]++;
    const answers = answerSheet(p);
    const res = form.createResponse();
    Object.keys(answers).forEach(function (q) {
      const item = items[q];
      const val = answers[q];
      if (!item || val === null || val === undefined || val === '' ||
          (Array.isArray(val) && val.length === 0)) return;
      res.withItemResponse(toItemResponse(item, val));
    });
    res.submit();
    Utilities.sleep(150);
  }
  // 다 넣었으면 바깥에서 응답이 들어오지 않게 다시 닫는다
  form.setAcceptingResponses(false);
  Logger.log('사본 편집 주소: ' + form.getEditUrl());
  Logger.log('제출 ' + RESPONSE_COUNT + '건: ' + JSON.stringify(tally));
}

function toItemResponse(item, val) {
  switch (item.getType()) {
    case FormApp.ItemType.MULTIPLE_CHOICE:
      return item.asMultipleChoiceItem().createResponse(val);
    case FormApp.ItemType.CHECKBOX:
      return item.asCheckboxItem().createResponse(val);
    case FormApp.ItemType.LIST:
      return item.asListItem().createResponse(val);
    case FormApp.ItemType.PARAGRAPH_TEXT:
      return item.asParagraphTextItem().createResponse(val);
    case FormApp.ItemType.TEXT:
      return item.asTextItem().createResponse(val);
    default:
      throw new Error('지원하지 않는 문항 유형: ' + item.getTitle());
  }
}

/* ---------- 여행자 만들기 ---------- */

function makePersona(i) {
  const group = weighted([['가족', 45], ['친구·연인', 30], ['혼자', 25]]);
  let age;
  if (group === '가족') age = weighted([['30대', 50], ['40대', 42], ['20대', 4], ['50대 이상', 4]]);
  else if (group === '친구·연인') age = weighted([['20대', 55], ['30대', 30], ['10대', 8], ['40대', 7]]);
  else age = weighted([['20대', 40], ['30대', 35], ['40대', 15], ['50대 이상', 6], ['10대', 4]]);

  let move;
  if (group === '가족') move = weighted([['렌터카', 88], ['택시·투어 상품', 8], ['버스 등 대중교통', 4]]);
  else if (group === '친구·연인') move = weighted([['렌터카', 60], ['버스 등 대중교통', 25], ['택시·투어 상품', 10], ['걷기·자전거 위주', 5]]);
  else move = weighted([['버스 등 대중교통', 50], ['렌터카', 25], ['걷기·자전거 위주', 15], ['택시·투어 상품', 10]]);

  // 관심도 1(낮음)~5(높음): 집단마다 조금 다르게, 사람마다 흩어지게
  const base = group === '가족' ? 3.7 : group === '친구·연인' ? 3.3 : 3.1;
  const interest = clamp(Math.round(base + gauss() * 1.0), 1, 5);
  const walker = move === '걷기·자전거 위주' || move === '버스 등 대중교통' || Math.random() < 0.3;
  const mythFan = Math.random() < 0.25;
  return { id: i + 1, group: group, age: age, move: move, interest: interest, walker: walker, mythFan: mythFan };
}

function answerSheet(p) {
  const a = {};
  a[1] = weighted([['최근 2년 안에 다녀왔다', 45], ['1년 안에 갈 계획이 있다', 20], ['둘 다 해당한다', 35]]);
  a[2] = { '가족': '초등학생 이하 자녀와 함께하는 가족', '친구·연인': '친구·연인', '혼자': '혼자' }[p.group];
  a[3] = p.age;
  a[4] = p.move;
  a[5] = p.walker ? weighted([['3~5km', 40], ['5km 이상', 30], ['1~3km', 25], ['잘 모르겠다', 5]])
                  : weighted([['1~3km', 45], ['1km 미만', 30], ['3~5km', 15], ['잘 모르겠다', 10]]);
  a[6] = p.group === '가족' ? weighted([['10~30분', 50], ['30분~1시간', 30], ['10분 미만', 15], ['1시간 이상', 5]])
                            : weighted([['10~30분', 40], ['30분~1시간', 30], ['1시간 이상', 15], ['10분 미만', 15]]);
  a[7] = weighted([['사진만 찍고 금방 떠났다', 38], ['그곳에 얽힌 이야기를 알 수 없었다', 27],
    ['금방 지루해졌다', p.group === '가족' ? 22 : 10], ['특별히 아쉬운 점이 없었다', 15],
    ['주차·화장실 같은 편의시설이 불편했다', 5]]);

  // Q8 아는 신
  const known = [];
  if (Math.random() < (p.mythFan ? 0.95 : 0.6)) known.push('설문대할망');
  if (Math.random() < (p.mythFan ? 0.7 : 0.18)) known.push('영등할망');
  if (Math.random() < (p.mythFan ? 0.75 : 0.22)) known.push('삼승할망');
  if (Math.random() < (p.mythFan ? 0.6 : 0.12)) known.push('자청비');
  if (Math.random() < (p.mythFan ? 0.4 : 0.05)) known.push('백주또');
  if (Math.random() < (p.mythFan ? 0.3 : 0.08)) known.push('요왕');
  if (Math.random() < (p.mythFan ? 0.2 : 0.02)) known.push('백조 십일도령');
  a[8] = known.length ? known : ['모두 모른다'];

  const likert5 = ['전혀 끌리지 않는다', '별로다', '보통이다', '좋다', '매우 좋다'];
  a[9] = likert5[clamp(p.interest - 1 + jitter(), 0, 4)];
  a[10] = Math.random() < 0.7 ? reason(p) : '';
  const use5 = ['전혀 쓰고 싶지 않다', '별로 쓰고 싶지 않다', '보통이다', '써 보고 싶다', '꼭 써 보고 싶다'];
  a[11] = use5[clamp(p.interest - 1 + jitter(), 0, 4)];

  const features = ['그 장소에 직접 가야 만나는 신', '신마다 다른 미니 게임', '신과 대화하며 친해지기',
    '신들의 가족관계도 채우기', '여러 곳에서 같은 신을 다시 만나 다른 이야기 모으기'];
  const fw = p.group === '가족' ? [15, 40, 25, 12, 8] : p.group === '친구·연인' ? [25, 25, 25, 10, 15] : [20, 10, 35, 15, 20];
  const liked = pickWeighted(features, fw, Math.random() < 0.65 ? 2 : 1);
  a[12] = liked;
  const rest = features.filter(function (f) { return liked.indexOf(f) < 0; });
  a[13] = rest[Math.floor(Math.random() * rest.length)];

  a[14] = p.group === '가족' ? weighted([['1분', 55], ['30초', 30], ['2~3분', 15]])
                             : weighted([['1분', 45], ['2~3분', 30], ['30초', 25]]);
  a[15] = likert5Go(p);
  a[16] = p.walker ? weighted([['1km 정도', 40], ['500m 정도', 30], ['2km 이상', 25], ['200m 정도', 5]])
                   : weighted([['500m 정도', 50], ['200m 정도', 30], ['1km 정도', 18], ['2km 이상', 2]]);
  a[17] = weighted([['2~3곳', 65], ['1곳', 20], ['4곳 이상', 15]]);
  a[18] = p.group === '가족'
    ? weighted([['신화 속 이야기', 40], ['캐릭터다운 반응과 말투', 30], ['날씨·길·안전 같은 여행 도움', 20], ['일상 안부와 수다', 10]])
    : weighted([['신화 속 이야기', 30], ['캐릭터다운 반응과 말투', 25], ['날씨·길·안전 같은 여행 도움', 25], ['일상 안부와 수다', 15], ['다음에 갈 곳 추천', 5]]);

  const worries = [];
  if (Math.random() < 0.45) worries.push('AI가 틀린 정보를 알려 줄까 봐');
  if (Math.random() < 0.3) worries.push('지금도 모시는 신앙을 가볍게 다룰까 봐');
  if (Math.random() < (p.group === '가족' ? 0.6 : 0.2)) worries.push('화면을 보는 시간이 늘어날까 봐');
  if (Math.random() < (p.group === '가족' ? 0.45 : 0.25)) worries.push('걸으면서 화면을 볼까 봐');
  if (Math.random() < 0.2) worries.push('개인 정보가 새어 나갈까 봐');
  if (Math.random() < 0.04) worries.push('배터리가 빨리 닳을까 봐');
  a[19] = worries.length ? worries : ['걱정되는 점 없음'];

  a[20] = weighted([['아쉽지만 괜찮다', 50], ['그때에 맞춰 가 보고 싶다', p.mythFan ? 45 : 25], ['서운하다', 20]]);
  a[21] = weighted([['의미 있는 경험이 될 것 같다', p.group === '가족' ? 65 : 50], ['상관없다', 35], ['번거로울 것 같다', 10]]);

  if (p.group === '가족') {
    a[22] = pickWeighted(['보호자 계정으로만 사용', '보호자가 대화 기록 보기', '하루 이용 시간 제한',
      '걷는 중에는 화면 잠금', "모르는 것은 '모른다'고 답하기"], [35, 30, 25, 40, 30], 1 + Math.floor(Math.random() * 3));
    a[23] = weighted([['해 보고 싶어 했다', 45], ['그냥 그랬다', 20], ['관심 없어 했다', 8], ['물어보지 못했다', 27]]);
  } else if (p.group === '친구·연인') {
    a[24] = pickWeighted(['모신 신과 함께 찍는 인증 사진', 'SNS에 올릴 수 있는 신 카드', '서로의 신록 비교하기',
      '둘이 함께 하는 미니 게임'], [35, 30, 15, 25], Math.random() < 0.6 ? 2 : 1);
  } else {
    a[25] = pickWeighted(['심심하지 않게 말동무', '길과 버스 안내', '날씨·안전 알림', '말없이 조용히 함께 걷기'],
      [25, 35, 25, 15], Math.random() < 0.6 ? 2 : 1);
    a[26] = p.move === '렌터카'
      ? weighted([['렌터카를 빌리는 날에 간다', 60], ['가까운 다른 신을 찾는다', 30], ['택시를 타고라도 간다', 10]])
      : weighted([['가까운 다른 신을 찾는다', 45], ['택시를 타고라도 간다', 20], ['그 장소는 가지 않는다', 20], ['렌터카를 빌리는 날에 간다', 15]]);
  }
  a[27] = Math.random() < 0.4 ? freeComment(p) : '';
  return a;
}

function likert5Go(p) {
  const g = ['전혀 가고 싶지 않다', '별로 가고 싶지 않다', '보통이다', '가 보고 싶다', '꼭 가 보고 싶다'];
  let s = p.interest - 1 + jitter();
  if (p.group === '혼자' && p.move !== '렌터카') s -= 1;
  return g[clamp(s, 0, 4)];
}

function reason(p) {
  const pos = ['아이가 캐릭터 모으는 걸 좋아해서', '제주 신화를 몰랐는데 걸으면서 알게 될 것 같아서',
    '그냥 관광지보다 이야기가 있으니 기억에 남을 것 같다', '포켓몬 GO처럼 돌아다니는 재미가 있을 듯',
    '신과 대화하는 게 신선하다', '덜 알려진 마을에 가 볼 이유가 생긴다', '예절을 먼저 알려 주는 점이 좋다'];
  const mid = ['재미있어 보이지만 실제로 쓸지는 모르겠다', '아이 나이에 따라 다를 것 같다',
    '게임이 얼마나 재미있는지에 달렸다', '설명만으로는 감이 잘 안 온다', '배터리랑 데이터가 걱정된다'];
  const neg = ['여행 가서까지 휴대폰 보기 싫다', '신앙을 게임으로 만드는 게 조금 불편하다',
    '렌터카 없이 가기 어려운 곳이 많을 것 같다', '일정이 빠듯해서 따로 시간 내기 어렵다'];
  const pool = p.interest >= 4 ? pos : p.interest === 3 ? mid : neg;
  return pool[Math.floor(Math.random() * pool.length)];
}

function freeComment(p) {
  const common = ['신 캐릭터 그림이 예쁘면 좋겠어요', '오프라인에서도 쓸 수 있으면 좋겠습니다',
    '신화 출처를 같이 보여 주면 믿음이 갈 것 같아요', '주변 맛집이나 카페도 같이 알려 주면 좋겠어요',
    '비 오는 날 할 수 있는 실내 코스도 있으면 좋겠어요', '제주어 인사말을 배울 수 있으면 재미있을 듯'];
  const fam = ['아이가 혼자 쓰지 않게 보호자 확인이 꼭 필요해요', '유모차로 갈 수 있는 길인지 알려 주세요',
    '아이 눈높이 설명이 중요할 것 같아요', '여름방학에 맞춰 나오면 좋겠어요'];
  const pair = ['커플 인증샷 프레임 있으면 무조건 씁니다', '친구랑 경쟁하는 요소가 있으면 좋겠어요'];
  const solo = ['버스 시간표랑 연결되면 좋겠어요', '혼자 걸을 때 안전 알림이 있으면 안심될 것 같아요',
    '조용히 걷고 싶을 때 말 걸지 않는 모드가 있었으면'];
  const pool = common.concat(p.group === '가족' ? fam : p.group === '친구·연인' ? pair : solo);
  return pool[Math.floor(Math.random() * pool.length)];
}

/* ---------- 도우미 ---------- */

function weighted(pairs) {
  const total = pairs.reduce(function (s, x) { return s + x[1]; }, 0);
  let r = Math.random() * total;
  for (let i = 0; i < pairs.length; i++) { r -= pairs[i][1]; if (r < 0) return pairs[i][0]; }
  return pairs[pairs.length - 1][0];
}

function pickWeighted(options, weights, n) {
  const pool = options.map(function (o, i) { return [o, weights[i]]; });
  const out = [];
  while (out.length < n && pool.length) {
    const v = weighted(pool);
    out.push(v);
    pool.splice(pool.findIndex(function (x) { return x[0] === v; }), 1);
  }
  return out;
}

function gauss() {
  return Math.sqrt(-2 * Math.log(1 - Math.random())) * Math.cos(2 * Math.PI * Math.random());
}
function jitter() { return Math.random() < 0.7 ? 0 : (Math.random() < 0.5 ? -1 : 1); }
function clamp(v, lo, hi) { return Math.max(lo, Math.min(hi, v)); }
