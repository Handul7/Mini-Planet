// Where the visitor is: the planet has their weather, their hour and their season.
//
// The site's own server says which city a visit comes from (functions/api/place.js).
// Until it answers, or where there is no such server, the browser's time zone
// tells the nearest city we know. Nothing is asked of the visitor.

import { LANG } from './lang.js?v=164';

const named = (korean, english) => LANG === 'en' ? english : korean;
export const SEOUL = Object.freeze({ name: named('서울', 'Seoul'), lat: 37.6, lon: 127, timeZone: 'Asia/Seoul' });

const KOREA = '서울 Seoul,부산 Busan,인천 Incheon,대구 Daegu,대전 Daejeon,광주 Gwangju,울산 Ulsan,세종 Sejong,수원 Suwon,성남 Seongnam,고양 Goyang,용인 Yongin,부천 Bucheon,안산 Ansan,안양 Anyang,남양주 Namyangju,화성 Hwaseong,평택 Pyeongtaek,의정부 Uijeongbu,시흥 Siheung,파주 Paju,김포 Gimpo,광명 Gwangmyeong,하남 Hanam,군포 Gunpo,이천 Icheon,오산 Osan,구리 Guri,양주 Yangju,안성 Anseong,포천 Pocheon,의왕 Uiwang,여주 Yeoju,과천 Gwacheon,춘천 Chuncheon,원주 Wonju,강릉 Gangneung,속초 Sokcho,청주 Cheongju,충주 Chungju,천안 Cheonan,아산 Asan,서산 Seosan,전주 Jeonju,군산 Gunsan,익산 Iksan,목포 Mokpo,여수 Yeosu,순천 Suncheon,포항 Pohang,경주 Gyeongju,구미 Gumi,안동 Andong,창원 Changwon,진주 Jinju,김해 Gimhae,양산 Yangsan,거제 Geoje,통영 Tongyeong,제주 Jeju,서귀포 Seogwipo';
// Cities elsewhere, with where they are for a visit that is known by its time zone alone.
const WORLD = [
  ['서울', 'Seoul', 37.6, 127, 'Asia/Seoul'], ['도쿄', 'Tokyo', 35.7, 139.7, 'Asia/Tokyo'], ['베이징', 'Beijing', 39.9, 116.4],
  ['상하이', 'Shanghai', 31.2, 121.5, 'Asia/Shanghai'], ['홍콩', 'Hong Kong', 22.3, 114.2, 'Asia/Hong_Kong'], ['타이베이', 'Taipei', 25, 121.6, 'Asia/Taipei'],
  ['싱가포르', 'Singapore', 1.3, 103.8, 'Asia/Singapore'], ['방콕', 'Bangkok', 13.8, 100.5, 'Asia/Bangkok'], ['호찌민', 'Ho Chi Minh City', 10.8, 106.7, 'Asia/Ho_Chi_Minh', 'Asia/Saigon'],
  ['하노이', 'Hanoi', 21, 105.8], ['마닐라', 'Manila', 14.6, 121, 'Asia/Manila'], ['자카르타', 'Jakarta', -6.2, 106.8, 'Asia/Jakarta'],
  ['쿠알라룸푸르', 'Kuala Lumpur', 3.1, 101.7, 'Asia/Kuala_Lumpur'], ['델리', 'Delhi', 28.6, 77.2, 'Asia/Kolkata', 'Asia/Calcutta'], ['뭄바이', 'Mumbai', 19.1, 72.9],
  ['두바이', 'Dubai', 25.2, 55.3, 'Asia/Dubai'], ['이스탄불', 'Istanbul', 41, 29, 'Europe/Istanbul'], ['모스크바', 'Moscow', 55.8, 37.6, 'Europe/Moscow'],
  ['런던', 'London', 51.5, -0.1, 'Europe/London'], ['더블린', 'Dublin', 53.3, -6.3, 'Europe/Dublin'], ['파리', 'Paris', 48.9, 2.4, 'Europe/Paris'], ['베를린', 'Berlin', 52.5, 13.4, 'Europe/Berlin'],
  ['프랑크푸르트', 'Frankfurt am Main', 50.1, 8.7], ['뮌헨', 'Munich', 48.1, 11.6], ['암스테르담', 'Amsterdam', 52.4, 4.9, 'Europe/Amsterdam'], ['브뤼셀', 'Brussels', 50.9, 4.4, 'Europe/Brussels'],
  ['마드리드', 'Madrid', 40.4, -3.7, 'Europe/Madrid'], ['바르셀로나', 'Barcelona', 41.4, 2.2], ['리스본', 'Lisbon', 38.7, -9.1, 'Europe/Lisbon'], ['로마', 'Rome', 41.9, 12.5, 'Europe/Rome'],
  ['빈', 'Vienna', 48.2, 16.4, 'Europe/Vienna'], ['취리히', 'Zurich', 47.4, 8.5, 'Europe/Zurich'], ['프라하', 'Prague', 50.1, 14.4, 'Europe/Prague'], ['바르샤바', 'Warsaw', 52.2, 21, 'Europe/Warsaw'],
  ['코펜하겐', 'Copenhagen', 55.7, 12.6, 'Europe/Copenhagen'], ['스톡홀름', 'Stockholm', 59.3, 18.1, 'Europe/Stockholm'], ['오슬로', 'Oslo', 59.9, 10.8, 'Europe/Oslo'], ['헬싱키', 'Helsinki', 60.2, 24.9, 'Europe/Helsinki'],
  ['뉴욕', 'New York', 40.7, -74, 'America/New_York'], ['보스턴', 'Boston', 42.4, -71.1], ['워싱턴', 'Washington', 38.9, -77], ['애틀랜타', 'Atlanta', 33.7, -84.4], ['시카고', 'Chicago', 41.9, -87.6, 'America/Chicago'],
  ['덴버', 'Denver', 39.7, -105, 'America/Denver'], ['로스앤젤레스', 'Los Angeles', 34.1, -118.2, 'America/Los_Angeles'], ['샌프란시스코', 'San Francisco', 37.8, -122.4], ['시애틀', 'Seattle', 47.6, -122.3],
  ['호놀룰루', 'Honolulu', 21.3, -157.9, 'Pacific/Honolulu'], ['토론토', 'Toronto', 43.7, -79.4, 'America/Toronto'], ['밴쿠버', 'Vancouver', 49.3, -123.1, 'America/Vancouver'],
  ['멕시코시티', 'Mexico City', 19.4, -99.1, 'America/Mexico_City'], ['상파울루', 'São Paulo', -23.6, -46.6, 'America/Sao_Paulo'], ['부에노스아이레스', 'Buenos Aires', -34.6, -58.4, 'America/Argentina/Buenos_Aires', 'America/Buenos_Aires'],
  ['시드니', 'Sydney', -33.9, 151.2, 'Australia/Sydney'], ['멜버른', 'Melbourne', -37.8, 145, 'Australia/Melbourne'], ['오클랜드', 'Auckland', -36.8, 174.8, 'Pacific/Auckland'],
  ['오사카', 'Osaka', 34.7, 135.5], ['교토', 'Kyoto', 35, 135.8], ['후쿠오카', 'Fukuoka', 33.6, 130.4], ['삿포로', 'Sapporo', 43.1, 141.4], ['나고야', 'Nagoya', 35.2, 136.9], ['요코하마', 'Yokohama', 35.4, 139.6],
  ['카이로', 'Cairo', 30, 31.2, 'Africa/Cairo'], ['요하네스버그', 'Johannesburg', -26.2, 28, 'Africa/Johannesburg'],
];
const plain = (name) => name.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/-(si|gun|gu)$/, '').trim();
const KNOWN = new Map([...KOREA.split(',').map((pair) => pair.split(' ')).map(([korean, english]) => [`KR ${plain(english)}`, named(korean, english)]),
  ...WORLD.map(([korean, english]) => [plain(english), named(korean, english)])]);

function knownZone(timeZone) {
  try { return typeof timeZone === 'string' && !!new Intl.DateTimeFormat('en', { timeZone }); } catch { return false; }
}
/** The best guess without asking anyone. */
export function guessPlace(timeZone = Intl.DateTimeFormat().resolvedOptions().timeZone) {
  const row = WORLD.find((city) => city.indexOf(timeZone) > 3);
  if (row) return { name: named(row[0], row[1]), lat: row[2], lon: row[3], timeZone };
  if (!knownZone(timeZone) || !/^(?!Etc)[A-Z]\w+\/\w/.test(timeZone)) return SEOUL;
  // The hour is known, and the city by its name in the time zone, but not where to ask for the weather.
  return { name: timeZone.split('/').pop().replace(/_/g, ' '), lat: null, lon: null, timeZone };
}
/** A city of the list by its English name, to look at the planet from elsewhere during development. */
export function placeNamed(name) {
  const row = WORLD.find(([, english]) => plain(english) === plain(name));
  return row && { name: named(row[0], row[1]), lat: row[2], lon: row[3], timeZone: row[4] ?? guessPlace().timeZone };
}
/** The server's answer as a place, or null when it does not say enough. */
export function readPlace(answer) {
  const { city, country, lat, lon, timeZone } = answer ?? {};
  if (!Number.isFinite(lat) || Math.abs(lat) > 90 || !Number.isFinite(lon) || Math.abs(lon) > 180 || !knownZone(timeZone)) return null;
  const given = typeof city === 'string' && city.length <= 40 && /^[\p{L}\p{M}' .-]+$/u.test(city) ? city.replace(/-(si|gun|gu)$/, '') : '';
  return { name: KNOWN.get(`${country} ${plain(given)}`) ?? KNOWN.get(plain(given)) ?? (given || guessPlace(timeZone).name), lat, lon, timeZone };
}
/** Ask the site's own server, but never wait long. Resolves to null when it cannot tell. */
export async function askPlace({ fetchImpl = globalThis.fetch, url = new URL('../api/place', import.meta.url), timeoutMs = 2500 } = {}) {
  const controller = new AbortController(), timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const response = await fetchImpl(url.href, { signal: controller.signal, cache: 'no-store' });
    return response?.ok ? readPlace(await response.json()) : null;
  } catch { return null; } finally { clearTimeout(timer); }
}
