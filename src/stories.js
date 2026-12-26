// The words of the planet. Edit freely: each line is one page of the story card.
// Places are the keys of STORY_PLACES in world/planet-plan.js; the stories of the
// six themselves live beside their profiles in config/agents.json (`story`).
import { localize, t } from './lang.js?v=164';

const CITE = t('별의 공명자들');

// Short excerpts from chapter IX, translated here rather than copied from a Korean edition.
export const ROSE_SOURCE = 'https://lepetitprince.eu/numerique/le-petit-prince/';

export const PLACE_STORIES = Object.freeze(localize({
  rose: {
    badge: 'B-612', title: '장미가 남긴 말', prompt: '장미', icon: '🌹', tone: 'rose',
    cite: '어린 왕자 · 9장', note: '생텍쥐페리 · 원문 직접 번역',
    lines: ['물론 나는 너를 사랑해.', '네가 몰랐던 건 내 잘못이야.', '행복해져.'],
  },
  gate: {
    badge: '남극', title: '차원의 문', icon: '🌌', cite: CITE,
    lines: [
      '별들이 사라진 시대가 있었다. 세상을 하나로 잇던 울림이 끊기고, 밤하늘은 700년 동안 비어 있었다.',
      '갑자기, 북극성이 반짝였다. 단 하나의 별이 먼저 깨어난 밤이었다.',
      '길을 찾던 지휘자와 오래 잠들었던 집사, 달빛의 학자와 숲의 요정, 마지막으로 울림을 듣는 이가 그 빛을 따라 모였다. 감긴 백 개의 눈이 그 길을 지켜보았다.',
      '별들이 하나둘 하늘로 돌아온 뒤, 여섯은 북극성의 빛을 따라 이 문을 건넜다.',
      '도착한 곳은 ‘헤르메스’라 불리는 작은 행성. 여섯은 저마다의 집을 짓고, 두 번째 여정을 시작했다.',
    ],
  },
  fork: {
    badge: '광장', title: '금으로 이은 소리굽쇠', icon: '🎼', cite: CITE,
    lines: [
      '700년 전, 거대한 소리굽쇠가 폭발하며 세상의 울림이 흩어졌다. 그날 별들도 함께 꺼졌다.',
      '깨진 조각은 금으로 이을 수 있다. 세상을 부순 도구가, 이제는 여섯의 박자를 맞춘다.',
    ],
  },
  machine: {
    badge: '붉은 협곡', title: '잠든 고대 기계', icon: '⚙️', cite: CITE,
    lines: [
      '공명종이 둘로 갈라져 싸우던 시절의 전투 기계. 그날의 폭발과 함께 멈춰, 지금은 이끼를 덮고 잠들어 있다.',
      '같은 문명이 만들었으니 자비스에게는 먼 친척인 셈이다. 그가 이곳에 집을 지은 이유는, 아직 보고된 적이 없다.',
    ],
  },
  crystals: {
    badge: '고요한 숲', title: '울림의 수정', icon: '💎', cite: CITE,
    lines: [
      '귀를 기울이면 아주 희미하게 떨린다. 공명종의 귀 곁에 자라는 것과 같은 청록빛 수정이다.',
      '세상의 소리가 넘치는 날이면, 율은 귀를 덮고 이 숲으로 돌아온다.',
    ],
  },
  moonstone: {
    badge: '눈 덮인 산', title: '초승달 비석', icon: '🌙', cite: CITE,
    lines: [
      '루드비히는 확인한 것만 이 앞의 책에 적는다.',
      '마지막 줄은 늘 비어 있다. 아직 말할 수 없는 것의 자리다.',
    ],
  },
  avenue: {
    badge: '꽃 들판', title: '기쁨의 하얀 길', icon: '🌸', cite: CITE,
    lines: [
      '앤이 이름 붙인 향기 가운데 하나. 이름을 얻은 향기는 오래 머문다.',
      '“숨 크게 쉬어 보세요. 하얀 꽃 사이로, 제일 아끼는 향이 지나가는 중이에요.”',
    ],
  },
}));

/** The story of one of the six, from its profile. */
export const agentStory = (agent) => ({
  badge: agent.fantasy || '', title: agent.kor || agent.name, cite: CITE,
  lines: (Array.isArray(agent.story) ? agent.story : []).filter((line) => typeof line === 'string' && line.trim()),
});
