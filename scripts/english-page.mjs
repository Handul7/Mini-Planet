// Makes the English pages, en/index.html and en/404.html, out of index.html and 404.html. Never edit
// those by hand: change the Korean page, add the English of a new text here, and run
//   node scripts/sync-site-metadata.mjs
import { localize } from '../src/lang.js';
import { WORDS } from '../src/lang-en.js';
import { emptyPage, fillPage } from './page-content.mjs';

// The dancing letters of the loading picture.
const letters = (text) => [...text].map((letter, n) => (letter === ' ' ? ' ' : `<i style="--n:${n}">${letter}</i>`)).join('');

// Sentences with markup inside, whole.
const PASSAGES = {
  [letters('행성을 펼치는 중')]: letters('Unfolding the planet'),
  '에이전트의 <b>상태와 작업</b>을 지켜보세요. 에이전트 카드는 현재 일, 집은 연결된 <b>결과 서비스</b>를 보여줍니다.':
    'See what the agents are <b>doing</b>. An agent’s card shows the work of the moment, and a house shows its <b>results and services</b>.',
  '<kbd>WASD / ↑↓←→</kbd> 이동<span class="sep">·</span><kbd>Space</kbd> 점프<span class="sep">·</span><kbd>F</kbd> 입장<span class="sep">·</span><kbd>E</kbd> 인사<span class="sep">·</span>드래그 시점<span class="sep">·</span><kbd>휠</kbd> 줌':
    '<kbd>WASD / ↑↓←→</kbd> walk<span class="sep">·</span><kbd>Space</kbd> jump<span class="sep">·</span><kbd>F</kbd> enter<span class="sep">·</span><kbd>E</kbd> greet<span class="sep">·</span>Drag to look<span class="sep">·</span><kbd>Wheel</kbd> zoom',
  '<a class="start-language" data-language href="en/" hreflang="en" lang="en">English</a>': '<a class="start-language" data-language href="../" hreflang="ko" lang="ko">한국어</a>',
  '<a class="language" data-language href="en/?visit=directory" hreflang="en" lang="en">English</a>': '<a class="language" data-language href="../?visit=directory" hreflang="ko" lang="ko">한국어</a>',
};
const LOST_PASSAGES = {
  '<a class="language" data-language href="en/" hreflang="en" lang="en">English</a>': '<a class="language" data-language href="./" hreflang="ko" lang="ko">한국어</a>',
  '<a href="./">': '<a href="en/">',
  '<a href="?visit=directory">': '<a href="en/?visit=directory">',
};
const PAGE = {
  '로딩 중': 'Loading',
  '조금 오래 걸리고 있어요.': 'This is taking a little long.',
  '서비스 목록 보기': 'See the list of services',
  // the directory
  '메인 메뉴': 'Main menu', '서비스': 'Services', '에이전트 관제': 'Agents',
  '손님으로 산책하기': 'Walk as a guest', '서비스 보기': 'See the services',
  '서비스로 연결되는 행성 지도': 'Map of the planet, with doors to the services',
  '북극성과 별들 아래 집과 바다가 펼쳐진 종이 행성': 'A paper planet, its houses and sea under the North Star',
  '행성 안내자': 'Guide to the planet',
  '서비스 안내소': 'Service directory',
  '만든 사람': 'Made by', '관리자 작업실': 'Owner’s workshop', '작업실 닫기': 'Close the workshop', '작업실': 'Workshop',
  '관리자 비밀번호': 'Owner’s password', '로그인': 'Sign in', '로그아웃': 'Sign out', '배치 편집': 'Edit the layout',
  '서비스 링크는 그대로 열 수 있어요. 3D 산책은 JavaScript가 필요해요.': 'The links to the services work as they are. The 3D walk needs JavaScript.',
  // the first screen and the traveller
  '시작 메뉴': 'Start menu',
  '어떤 모습으로 걸을까요?': 'Who will you walk as?',
  '이름': 'Name', '모습': 'Figure', '남자': 'Boy', '여자': 'Girl', '복장': 'Outfit', '현대': 'Modern', '판타지': 'Fantasy', '비행사': 'Pilot',
  '뒤돌기': 'Turn around', '뒤돌기 (캐릭터를 끌어도 돌아가요)': 'Turn around (or drag the traveller)',
  '옷 색': 'Colour', '산호색': 'Coral', '분홍색': 'Pink', '청록색': 'Teal', '푸른색': 'Blue', '보라색': 'Purple',
  '인사': 'Greeting', '안녕': 'Wave', '꾸벅': 'Bow', '폴짝': 'Hop', '빙글': 'Spin', '짝짝': 'Clap', '덩실': 'Dance',
  '그냥 시작해도 괜찮아요.': 'You can also just start.',
  '‘꾸미기’에서 바꿀 수 있고, 이 브라우저에만 저장돼요.': 'Change it any time under “Look”. It is kept in this browser only.',
  // on the planet
  '처음 화면으로': 'To the start', '서비스 목록 ↗': 'All services ↗',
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
  '에이전트 만나기': 'Meet an agent', '에이전트를 눌러 현재 상태를 확인하세요.': 'Click an agent to see what they are doing.',
  '서비스 문 열기': 'Open a service', '집을 누르거나 문 앞에서 F를 누르세요.': 'Click a house, or press F at its door.',
  '0 / 3 완료': '0 / 3 done',
  '외부 링크': 'External links',
  '탐험 동작': 'Actions', '가까운 집 입장': 'Enter a nearby house', '가까운 안전 지점으로 이동': 'Move to open ground nearby', '점프': 'Jump', '이동 조이스틱': 'Walking joystick',
  // the control room
  '에이전트 상태와 결과 새로고침': 'Refresh status and results', '상태 새로고침': 'Refresh',
  '에이전트와 집을 차례로 비춥니다': 'Visits each agent and house in turn', '자동 순회': 'Auto tour',
  '⌁ 팀 흐름': '⌁ Team flow', '◇ 최근 결과': '◇ Recent results', '새 결과 없음': 'Nothing new',
  '에이전트 운영 요약': 'Summary of the agents', '에이전트': 'Agents', '표시 중': 'shown', '명': 'agents', '건': 'waiting', '승인 대기': 'Approvals', '연결 상태': 'Connection', '확인하는 중': 'checking',
  '에이전트 카드 닫기': 'Close the agent’s card', '이야기 읽기': 'Read the story', '에이전트 실행 계약': 'How this agent works', '핵심 책임': 'Main duties',
  '성격과 말투': 'Character and manner', '말투': 'Manner', '가치': 'Values', '집': 'House', '에이전트 실행 정보': 'Runtime',
  '진행': 'done', '🏠 서비스 보기': '🏠 See the service',
  '팀 흐름 닫기': 'Close team flow', '함께 일하는 팀 · 읽기 전용': 'Working together · read only', '팀 흐름': 'Team flow', '정적 상태': 'Static status',
  '팀 요약': 'Team summary', '팀': 'Team', '연결': 'Connection', '0 / 6 확인': '0 / 6 checked',
  '일을 넘기는 순서': 'How work is handed on', '역할 계약': 'Roles', '진행 중인 작업': 'Work in progress', '0건': '0', '읽기 전용': 'Read only',
  '서비스 패널 닫기': 'Close the service panel', '집 공간 보기': 'What this house holds', '최근 결과': 'Recent results', '프로젝트': 'Project', '집별 프로젝트 선택': 'Choose a project by house',
  '이 집에서 갈 수 있는 서비스': 'Services through this house', '서비스 열기 ↗': 'Open the service ↗', 'GitHub · 소스 보기 ↗': 'GitHub · see the source ↗',
  '에이전트 집 보관함': 'Kept in this house', '작은 결과 공간': 'A little room for results',
  // 404.html
  '여기엔 행성이 없어요': 'There is no planet here',
  '주소가 바뀌었거나, 아직 접지 않은 페이지예요.': 'The address has changed, or this page was never folded.',
  '북극성을 따라가면 돌아갈 수 있어요.': 'Follow the North Star to find your way back.',
  '돌아가는 길': 'The way back', '행성으로 돌아가기': 'Back to the planet', '서비스 목록 보기': 'See the list of services',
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

/** The English twin of a finished Korean page; `content` is what readContent() in page-content.mjs gives. */
export function englishPage(html, content) {
  let editor = '', page = emptyPage(html, content)
    .replace(EDITOR, (part) => { editor = part.replace(/<!--[\s\S]*?-->\s*/g, ''); return '<!editor>'; }).replace(/<!--[\s\S]*?-->\n?/g, '');
  const wholePage = page.includes('id="villageLoading"');
  for (const [korean, words] of Object.entries(wholePage ? PASSAGES : LOST_PASSAGES)) {
    if (!page.includes(korean)) throw new Error(`${wholePage ? 'index' : '404'}.html no longer says “${korean}”`);
    page = page.split(korean).join(words);
  }
  page = page
    .replace(/<html lang="ko">/, '<html lang="en">')
    .replace('content="ko_KR"', 'content="en_US"')
    .replace(/((?:aria-label|title|alt|placeholder|content)=")([^"]*[가-힣][^"]*)"/g, (_, start, text) => `${start}${quoted(english(text))}"`)
    .replace(/(>)([^<>]*[가-힣][^<>]*)(?=<)/g, (_, start, text) => text.trim() === '한국어' ? start + text
      : start + text.replace(/\S[\s\S]*\S|\S/, (words) => quoted(english(words))));
  // The planet's page lives one folder down; 404.html is served at any depth and has a <base> instead.
  if (wholePage) page = page.replace(/((?:src|href)=")(?=(?:src|assets)\/|favicon\.ico)/g, '$1../');
  return fillPage(page.replace('<!editor>', () => editor), content, 'en');
}

export function englishManifest(manifest, site) {
  const { title, name, metaDescription } = localize(site, 'en');
  return { ...manifest, name: title, short_name: name, description: metaDescription, id: 'en/', start_url: './', scope: '../', lang: 'en',
    icons: manifest.icons.map((icon) => ({ ...icon, src: `../${icon.src}` })) };
}
