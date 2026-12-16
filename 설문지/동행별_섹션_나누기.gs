/**
 * 제주신록 제주 여행자 설문 – 동행별 섹션 나누기
 *
 * Q2(동행) 답에 따라 해당하는 동행의 문항만 보이게 폼을 섹션으로 나눕니다.
 *   섹션 1 공통 Q1~Q21
 *     └ Q2 답: 가족 → 섹션 2 / 친구·연인 → 섹션 3 / 혼자 → 섹션 4 / 그 밖의 동행 → 섹션 5
 *   섹션 2 가족 Q22~Q23 → 섹션 5
 *   섹션 3 친구·연인 Q24 → 섹션 5
 *   섹션 4 혼자 Q25~Q26 → 섹션 5
 *   섹션 5 마무리 Q27 → 제출
 *
 * 문항 제목 앞의 '(…분만)' 안내는 섹션 제목이 대신하므로 지웁니다.
 * Q2의 '기타' 직접 입력은 이동할 섹션을 정할 수 없어서 '그 밖의 동행(부모님·단체 등)' 선택지로 바꿉니다.
 *
 * 실행: 먼저 splitByCompanion_testCopy 로 테스트 사본에 적용해 확인한 뒤,
 *       splitByCompanion_original 로 원본에 적용합니다.
 */

const ORIGINAL_FORM_ID = '1wr6ypNOSnAbYO-SRJcW8naOVaWg1hr0GzCME9AYP2mE';
const TEST_COPY_FORM_ID = '1gxo-US3drKtvoxdU86OO3_tC9Jz6f1nsBt3Zm3LJRPg';

function splitByCompanion_testCopy() { splitByCompanion(TEST_COPY_FORM_ID); }
function splitByCompanion_original() { splitByCompanion(ORIGINAL_FORM_ID); }

function splitByCompanion(formId) {
  const form = FormApp.openById(formId);
  // 이 스크립트가 넣다 만 섹션 구분은 지우고 다시 시작
  const ours = ['마무리', '혼자 여행하는 분께', '친구·연인과 여행하는 분께', '아이와 함께 여행하는 분께'];
  form.getItems(FormApp.ItemType.PAGE_BREAK).forEach(function (pb) {
    if (ours.indexOf(pb.getTitle()) >= 0) form.deleteItem(pb);
  });
  if (form.getItems(FormApp.ItemType.PAGE_BREAK).length > 0) {
    throw new Error('이미 섹션이 나뉘어 있어 중단합니다: ' + form.getTitle());
  }

  const byQ = {};
  form.getItems().forEach(function (it) {
    const m = it.getTitle().match(/^Q(\d+)\./);
    if (m) byQ[Number(m[1])] = it;
  });
  [2, 22, 24, 25, 27].forEach(function (n) {
    if (!byQ[n]) throw new Error('Q' + n + ' 문항을 찾지 못했습니다.');
  });

  // 1) '(…분만)' 안내 지우기
  [22, 23, 24, 25, 26].forEach(function (n) {
    if (!byQ[n]) return;
    byQ[n].setTitle(byQ[n].getTitle().replace(/\((아이와 함께|친구·연인과|혼자) 여행하는 분만\)\s*/, ''));
  });

  // 2) 섹션 나누기: 뒤에서부터 끼워 넣어야 앞쪽 위치가 밀리지 않는다
  const pbEnd = addBreakBefore(form, byQ[27], '마무리', '마지막 문항입니다. 자유롭게 적어 주세요.');
  const pbSolo = addBreakBefore(form, byQ[25], '혼자 여행하는 분께', '함께 걷는 수호 길벗과 이동 방법에 대해 여쭤요.');
  const pbPair = addBreakBefore(form, byQ[24], '친구·연인과 여행하는 분께', '함께 쓸 때 끌리는 기능을 여쭤요.');
  const pbFam = addBreakBefore(form, byQ[22], '아이와 함께 여행하는 분께', '아이와 함께 쓸 때 필요한 안전 장치와 아이의 반응을 여쭤요.');

  // 3) 섹션이 끝나면 어디로 갈지 (page break의 goTo = 그 앞 섹션이 끝난 뒤 갈 곳)
  pbPair.setGoToPage(pbEnd);   // 가족 섹션 → 마무리
  pbSolo.setGoToPage(pbEnd);   // 친구·연인 섹션 → 마무리
  //  혼자 섹션은 바로 다음이 마무리라 설정하지 않음

  // 4) Q2 답에 따라 섹션 이동
  const q2 = byQ[2].asMultipleChoiceItem();
  const dest = {
    '초등학생 이하 자녀와 함께하는 가족': pbFam,
    '친구·연인': pbPair,
    '혼자': pbSolo,
  };
  const choices = q2.getChoices().map(function (c) {
    const page = dest[c.getValue()];
    if (!page) throw new Error('Q2 선택지를 알 수 없습니다: ' + c.getValue());
    return q2.createChoice(c.getValue(), page);
  });
  choices.push(q2.createChoice('그 밖의 동행(부모님·단체 등)', pbEnd));
  q2.showOtherOption(false);
  q2.setChoices(choices);

  // 5) 설명문의 안내 문장 바꾸기
  form.setDescription(form.getDescription().replace(
    " 뒤쪽의 '(~인 분만)' 문항은 해당하는 분만 답해 주세요.",
    ' 동행에 따라 일부 문항은 해당하는 분께만 나옵니다.'));

  Logger.log(form.getTitle() + ': 섹션 ' + (form.getItems(FormApp.ItemType.PAGE_BREAK).length + 1) + '개로 나눔');
  Logger.log('편집 주소: ' + form.getEditUrl());
}

function addBreakBefore(form, item, title, help) {
  const pb = form.addPageBreakItem().setTitle(title).setHelpText(help);
  form.moveItem(pb.getIndex(), item.getIndex());
  return pb;
}
