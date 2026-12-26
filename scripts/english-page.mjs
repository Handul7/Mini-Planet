// Makes en/index.html, the English page, out of index.html. Never edit that file by hand: change
// index.html, add the English of a new text here or in src/lang-en.js, and run
//   node scripts/sync-site-metadata.mjs
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { WORDS } from '../src/lang-en.js';

// Sentences with markup inside, whole.
const PASSAGES = {
  '에이전트의 <b>상태와 작업</b>을 지켜보세요. 에이전트 카드는 현재 일, 집은 연결된 <b>결과 서비스</b>를 보여줍니다.':
    'See what the agents are <b>doing</b>. An agent’s card shows the work of the moment, and a house shows its <b>results and services</b>.',
  '<kbd>WASD / ↑↓←→</kbd> 이동<span class="sep">·</span><kbd>Space</kbd> 점프<span class="sep">·</span><kbd>F</kbd> 입장<span class="sep">·</span><kbd>E</kbd> 인사<span class="sep">·</span>드래그 시점<span class="sep">·</span><kbd>휠</kbd> 줌':
    '<kbd>WASD / ↑↓←→</kbd> walk<span class="sep">·</span><kbd>Space</kbd> jump<span class="sep">·</span><kbd>F</kbd> enter<span class="sep">·</span><kbd>E</kbd> greet<span class="sep">·</span>Drag to look<span class="sep">·</span><kbd>Wheel</kbd> zoom',
  '<strong>에이전트 관제실</strong>': '<strong>Agent control room</strong>',
  '<a class="start-language" href="en/" hreflang="en" lang="en">English</a>': '<a class="start-language" href="../" hreflang="ko" lang="ko">한국어</a>',
  '<a class="language" href="en/?visit=directory" hreflang="en" lang="en">English</a>': '<a class="language" href="../?visit=directory" hreflang="ko" lang="ko">한국어</a>',
};
const PAGE = {
  'Handul Mini Planet — 여섯 AI 에이전트가 사는 3D 종이 행성': 'Handul Mini Planet — a 3D paper planet where six AI agents live',
  'Handul Mini Planet | 한들의 미니플랜츠': 'Handul Mini Planet | Handul’s paper planet',
  '한들의 종이 행성': 'Handul’s paper planet',
  '로딩': 'Loading',
  '조금 오래 걸리고 있어요.': 'This is taking a little long.',
  '서비스 목록 보기': 'See the list of services',
  // the directory
  '메인 메뉴': 'Main menu', '서비스': 'Services', '에이전트 관제': 'Agents',
  '로디가 반기는 작은 종이 행성이에요.': 'A little paper planet, where Rodi says hello.',
  '북극성을 따라 걷고, 한들이 만든 서비스를 만나보세요.': 'Follow the North Star, and meet the services Handul has made.',
  '손님으로 산책하기': 'Walk as a guest', '서비스 보기': 'See the services',
  '서비스로 연결되는 행성 지도': 'Map of the planet, with doors to the services',
  '북극성과 별들 아래 집과 바다가 펼쳐진 한들의 미니 행성': 'Handul’s mini planet, its houses and sea under the North Star',
  '행성 안내자': 'Guide to the planet',
  '서비스 안내소': 'Service directory',
  '행성에 사는 여섯 에이전트의 작업과 결과': 'What the six agents of the planet do and make',
  '관리자 작업실': 'Owner’s workshop', '작업실 닫기': 'Close the workshop', '한들의 작업실': 'Handul’s workshop',
  '관리자 비밀번호': 'Owner’s password', '로그인': 'Sign in', '로그아웃': 'Sign out', '배치 편집': 'Edit the layout',
  '서비스 링크는 그대로 열 수 있어요. 3D 산책은 JavaScript가 필요해요.': 'The links to the services work as they are. The 3D walk needs JavaScript.',
  // the first screen and the traveller
  '시작 메뉴': 'Start menu',
  '행성 산책하기': 'Walk the planet', '북극성을 따라 장미까지 걸어요': 'Follow the North Star to the rose',
  '서비스 둘러보기': 'See the services', '한들이 만든 서비스를 바로 열어요': 'Open what Handul has made',
  '여섯 공명자 만나기': 'Meet the six Resonators', '에이전트의 일과 결과 샘플을 살펴봐요': 'See samples of the agents’ work',
  '어떤 모습으로 걸을까요?': 'Who will you walk as?',
  '이름': 'Name', '모습': 'Figure', '남자': 'Boy', '여자': 'Girl', '복장': 'Outfit', '현대': 'Modern', '판타지': 'Fantasy', '비행사': 'Pilot',
  '뒤돌기': 'Turn around', '뒤돌기 (캐릭터를 끌어도 돌아가요)': 'Turn around (or drag the traveller)',
  '옷 색': 'Colour', '산호색': 'Coral', '분홍색': 'Pink', '청록색': 'Teal', '푸른색': 'Blue', '보라색': 'Purple',
  '인사': 'Greeting', '손 흔들기': 'Wave', '꾸벅': 'Bow', '폴짝': 'Hop', '빙글': 'Spin',
  '그냥 시작해도 괜찮아요.': 'You can also just start.',
  '‘꾸미기’에서 바꿀 수 있고, 이 브라우저에만 저장돼요.': 'Change it any time under “Look”. It is kept in this browser only.',
  // on the planet
  '미니플랜츠 홈으로': 'To the start of Mini Planet', '서비스 목록 ↗': 'All services ↗',
  '행성을 돌려 보고, 집을 누르거나 걸어서 놀러 가세요.': 'Turn the planet, click a house, or walk over for a visit.',
  '화면 모드': 'View', '관제': 'Agents', '탐험': 'Explore', '편집': 'Edit',
  '계절과 날씨': 'Season and weather', '계절과 날씨 닫기': 'Close season and weather', '계절': 'Season', '날씨': 'Weather',
  '실제 날씨': 'Real weather', '접속 지역의 계절': 'Season where you are',
  '북쪽 장미와 등대 방향 나침반': 'Compass to the rose in the north and the lighthouse', '장미: 북극의 장미 · 등대: 남쪽 바다의 등대': 'Rose: at the north pole · Lighthouse: in the southern sea',
  '행성 게시판 열기': 'Open the planet board',
  '방문자 메뉴': 'Visitor menu', '방문 안내 열기': 'Open the visitor guide', '방문 안내 닫기': 'Close the visitor guide', '방문 안내': 'Visitor guide', '안내': 'Guide',
  '캐릭터 꾸미기 열기': 'Change your look', '캐릭터 꾸미기': 'Change your look', '꾸미기': 'Look',
  '행성 편집 모드 열기': 'Open the editor', '행성 편집': 'Edit the planet',
  '작은 행성 둘러보기': 'Around a little planet',
  '행성을 산책하기': 'Walk the planet', '탐험 모드에서 행성을 둘러보세요.': 'Look around in Explore.',
  '공명자 만나기': 'Meet a Resonator', '에이전트를 눌러 현재 상태를 확인하세요.': 'Click an agent to see what they are doing.',
  '서비스 문 열기': 'Open a service', '집을 누르거나 문 앞에서 F를 누르세요.': 'Click a house, or press F at its door.',
  '0 / 3 완료': '0 / 3 done',
  '정적 데모 · 맥 미니 미연결 · 상태와 결과는 공개용 샘플입니다.': 'Demo · Not connected to the Mac mini · what you see here are public samples.',
  '외부 링크': 'External links', '홈페이지 ↗': 'Home page ↗',
  '탐험 동작': 'Actions', '가까운 집 입장': 'Enter a nearby house', '가까운 안전 지점으로 이동': 'Move to open ground nearby', '점프': 'Jump', '이동 조이스틱': 'Walking joystick',
  // the control room
  '✦ 별의 공명자들': '✦ Star Resonators',
  '에이전트 상태와 결과 새로고침': 'Refresh status and results', '상태 새로고침': 'Refresh',
  '에이전트와 집을 차례로 비춥니다': 'Visits each agent and house in turn', '자동 순회': 'Auto tour',
  '⌁ 팀 흐름': '⌁ Team flow', '◇ 최근 결과': '◇ Recent results', '새 결과 없음': 'Nothing new',
  '에이전트 운영 요약': 'Summary of the agents', '에이전트': 'Agents', '표시 중': 'shown', '명': 'agents', '건': 'waiting', '승인 대기': 'Approvals', '연결 상태': 'Connection', '확인하는 중': 'checking',
  '에이전트 카드 닫기': 'Close the agent’s card', '이야기 읽기': 'Read the story', '에이전트 실행 계약': 'How this agent works', '핵심 책임': 'Main duties',
  '성격과 말투': 'Character and manner', '말투': 'Manner', '가치': 'Values', '집': 'House', '에이전트 실행 정보': 'Runtime',
  '진행': 'done', '🏠 서비스 보기': '🏠 See the service',
  '팀 흐름 닫기': 'Close team flow', '로디의 팀 · 읽기 전용': 'Rodi’s team · read only', '팀 흐름': 'Team flow', '정적 상태': 'Static status',
  '팀 요약': 'Team summary', '팀': 'Team', '연결': 'Connection', '0 / 6 확인': '0 / 6 checked',
  '일을 넘기는 순서': 'How work is handed on', '역할 계약': 'Roles', '진행 중인 작업': 'Work in progress', '0건': '0', '읽기 전용': 'Read only',
  '서비스 패널 닫기': 'Close the service panel', '집 공간 보기': 'What this house holds', '최근 결과': 'Recent results', '프로젝트': 'Project', '집별 프로젝트 선택': 'Choose a project by house',
  '이 집에서 갈 수 있는 서비스': 'Services through this house', '서비스 열기 ↗': 'Open the service ↗', 'GitHub · 소스 보기 ↗': 'GitHub · see the source ↗',
  '에이전트 집 보관함': 'Kept in this house', '작은 결과 공간': 'A little room for results',
};
const KOREAN = /[가-힣]/;
// The layout tools are the owner's, and their JavaScript is Korean: they stay as they are.
const EDITOR = /<!-- ===== Edit mode UI[\s\S]*?(?=<!-- ===== Agent dashboard)/;

function english(text) {
  const found = PAGE[text] ?? WORDS[text] ?? (text.endsWith(' 열기') && WORDS['{} 열기'].replace('{}', english(text.slice(0, -3))));
  if (found) return found;
  if (!KOREAN.test(text)) return text;
  throw new Error(`No English for “${text}”: add it to scripts/english-page.mjs`);
}
const quoted = (text) => text.replace(/&(?!\w+;|#)/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');

export function englishPage(html) {
  let editor = '';
  let page = html.replace(EDITOR, (part) => { editor = part.replace(/<!--[\s\S]*?-->\s*/g, ''); return '<!editor>'; }).replace(/<!--[\s\S]*?-->\n?/g, '');
  for (const [korean, words] of Object.entries(PASSAGES)) {
    if (!page.includes(korean)) throw new Error(`index.html no longer says “${korean}”`);
    page = page.split(korean).join(words);
  }
  page = page
    .replace(/<html lang="ko">/, '<html lang="en">')
    .replace('content="ko_KR"', 'content="en_US"')
    .replace(/(id="(?:canonicalUrl|ogUrl)"[^>]*(?:href|content)="[^"]*)"/g, '$1en/"')
    .replace(/((?:src|href)=")(?=(?:src|assets)\/|favicon\.ico)/g, '$1../')
    .replace(/(id="ownerEntrance" href=")(?=\?)/, '$1../')
    .replace(/((?:aria-label|title|alt|placeholder|content)=")([^"]*[가-힣][^"]*)"/g, (_, start, text) => `${start}${quoted(english(text))}"`)
    .replace(/(>)([^<>]*[가-힣][^<>]*)(?=<)/g, (_, start, text) => text.trim() === '한국어' ? start + text
      : start + text.replace(/\S[\s\S]*\S|\S/, (words) => quoted(english(words))));
  return page.replace('<!editor>', () => editor);
}

export function englishManifest(manifest) {
  return { ...manifest, description: english(manifest.description), id: 'en/', start_url: './', scope: '../', lang: 'en',
    icons: manifest.icons.map((icon) => ({ ...icon, src: `../${icon.src}` })) };
}

/** Writes the English page beside the Korean one in `root`, a file URL that ends in a slash. */
export function writeEnglishPage(root) {
  mkdirSync(new URL('en/', root), { recursive: true });
  writeFileSync(new URL('en/index.html', root), englishPage(readFileSync(new URL('index.html', root), 'utf8')));
  writeFileSync(new URL('en/manifest.json', root), JSON.stringify(englishManifest(JSON.parse(readFileSync(new URL('manifest.json', root), 'utf8'))), null, 2) + '\n');
}
