/* 제주신록 v2 캐릭터 모션 — ES 모듈 껍데기.
   본체는 sinrok-motion.js 하나이고, 이 파일은 그걸 그대로 다시 내보냅니다.
   사용: import SinrokMotion from './sinrok-motion.mjs';
        SinrokMotion.setBasePath('./frames/');   // 모듈에서는 기본 경로가 페이지 기준 'frames/' 입니다
*/
import './sinrok-motion.js';
const SinrokMotion = globalThis.SinrokMotion;
export default SinrokMotion;
export const { mount, autoMount, get, html, setBasePath, GODS, PARTICLES } = SinrokMotion;
