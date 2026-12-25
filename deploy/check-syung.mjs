// syung/ 슝 소개 사이트 배포 전 검사(GitHub Actions · 손으로: node deploy/check-syung.mjs [--shots <폴더>])
// 1) 사이트 안 파일 참조 — 페이지의 href · src · srcset · poster · data-src, CSS url(), 글 속 https://syung.novum-lab.com/… 주소가 가리키는 파일이 있는지.
//    /brand/* · /privacy.html 은 슝 레포가 같은 주소에서 내는 파일이라 이 폴더에 없어도 된다(docs/knowledge/always.md)
// 2) 언어판 — 한국어(index.html) · 영어(en/index.html) · 일본어(ja/index.html)가 모두 있고, html lang · canonical · hreflang 이 맞고, 절(section id) · 지도 모드 · 그림 · 자주 묻는 질문 수가 같다(그 언어 화면으로 찍은 story-*-en-N · story-*-ja-N 은 같은 장면의 story-*-N 으로 친다)
// 3) 필수 구조 — viewport · title · description · h1 하나 · main, JSON-LD 가 읽히고 FAQPage 질문 · 답이 화면의 자주 묻는 질문과 같다,
//    맨 위 해시 넘기기 목록이 절 이름과 같다(빠지면 그 절 주소가 지도로 넘어간다), 페이지 안 스크립트 문법, sitemap.xml · robots.txt
// 4) 시험 — 사이트를 임시 폴더에 복사해 그림을 지우고 · 없는 링크를 넣고 · 절을 빼서 위 검사가 실패하는지 본다(실제 파일은 건드리지 않는다)
// 5) 화면 폭 — Chrome 이 있으면 한국어 · 영어 · 일본어를 휴대폰(390) · 컴퓨터(1280) 폭으로 열어 가로로 넘치는지 본다. --shots <폴더> 면 전체 화면을 캡처한다.
//    Chrome 이 없으면 건너뛰었다고 적는다(통과로 치지 않는다 — 끝 줄에 "화면 폭 건너뜀")
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import http from 'node:http';
import vm from 'node:vm';
import { spawn } from 'node:child_process';

const SITE_ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..', 'syung');
const ORIGIN = 'https://syung.novum-lab.com';
const PAGES = [
  { lang: 'ko', file: 'index.html', url: '/' },
  { lang: 'en', file: 'en/index.html', url: '/en/' },
  { lang: 'ja', file: 'ja/index.html', url: '/ja/' },
];
// 슝 레포가 같은 주소에서 내는 것(이 폴더 밖)
const OUTSIDE_PATHS = [/^\/brand\//, /^\/privacy\.html$/];
const WIDTHS = [
  { name: 'phone', width: 390, height: 844, mobile: true },
  { name: 'desktop', width: 1280, height: 800, mobile: false },
];

const stripComments = (html) => html.replace(/<!--[\s\S]*?-->/g, '');
const textOf = (html) => html.replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim();
const sameList = (left, right) => left.length === right.length && left.every((item, index) => item === right[index]);

// 페이지 주소 기준으로 참조를 풀어 사이트 안 경로(/shots/a.webp)로 — 바깥 주소 · data: · 같은 쪽 안 이동 · 스크립트 조각이면 null
function sitePath(pageUrl, ref) {
  if (!ref || ref.startsWith('#') || /^(data|mailto|tel|javascript):/i.test(ref) || /['{\s]/.test(ref)) return null;
  const resolved = new URL(ref, ORIGIN + pageUrl);
  return resolved.origin === ORIGIN ? decodeURIComponent(resolved.pathname) : null;
}

function checkPath(root, where, ref, sitePathValue, errors, used) {
  if (sitePathValue === null || OUTSIDE_PATHS.some((pattern) => pattern.test(sitePathValue))) return;
  const target = path.join(root, sitePathValue.endsWith('/') ? sitePathValue + 'index.html' : sitePathValue);
  if (!target.startsWith(root + path.sep)) errors.push(`${where}: 사이트 밖을 가리킴 ${ref}`);
  else if (!fs.existsSync(target)) errors.push(`${where}: 없는 파일 ${ref}`);
  else used?.add(sitePathValue);
}

function readPage(root, page, errors) {
  const file = path.join(root, page.file);
  if (!fs.existsSync(file)) {
    errors.push(`${page.file}: 언어판(${page.lang}) 페이지 없음`);
    return null;
  }
  const raw = fs.readFileSync(file, 'utf8');
  const html = stripComments(raw);
  const shots = new Set();
  const where = page.file;

  // 1) 참조
  for (const match of html.matchAll(/\s(?:href|src|poster|data-src)="([^"]*)"/g)) checkPath(root, where, match[1], sitePath(page.url, match[1]), errors, shots);
  for (const match of html.matchAll(/\ssrcset="([^"]+)"/g)) {
    for (const part of match[1].split(',')) {
      const ref = part.trim().split(/\s+/)[0];
      checkPath(root, where, ref, sitePath(page.url, ref), errors, shots);
    }
  }
  for (const match of html.matchAll(/https:\/\/syung\.novum-lab\.com(\/[^"'\s<>)]*)?/g)) checkPath(root, where, match[0], decodeURIComponent((match[1] ?? '/').split(/[?#]/)[0]), errors, null);

  // 2) 언어 · 주소
  if (!new RegExp(`<html lang="${page.lang}"`).test(html)) errors.push(`${where}: <html lang="${page.lang}"> 아님`);
  if (!html.includes(`<link rel="canonical" href="${ORIGIN}${page.url}">`)) errors.push(`${where}: canonical 이 ${ORIGIN}${page.url} 아님`);
  for (const other of PAGES) {
    if (!html.includes(`<link rel="alternate" hreflang="${other.lang}" href="${ORIGIN}${other.url}">`)) errors.push(`${where}: hreflang ${other.lang} 링크 없음`);
  }
  if (!html.includes(`<link rel="alternate" hreflang="x-default" href="${ORIGIN}/">`)) errors.push(`${where}: hreflang x-default 링크 없음`);

  // 3) 필수 구조
  if (!/<meta name="viewport" content="width=device-width,initial-scale=1">/.test(html)) errors.push(`${where}: viewport meta 없음`);
  if (!/<title>[^<]+<\/title>/.test(html)) errors.push(`${where}: title 없음`);
  if (!/<meta name="description" content="[^"]+">/.test(html)) errors.push(`${where}: description 없음`);
  const headingCount = (html.match(/<h1[\s>]/g) ?? []).length;
  if (headingCount !== 1) errors.push(`${where}: h1 이 ${headingCount}개(1개여야 한다)`);
  if (!/<main[\s>]/.test(html)) errors.push(`${where}: <main> 없음`);

  const sections = [...html.matchAll(/<section id="([^"]+)"/g)].map((match) => match[1]);
  const hashList = /if\(h&&!\/\^\(([^)]*)\)\$\/\.test\(h\)\)/.exec(html)?.[1].split('|') ?? null;
  if (!hashList) errors.push(`${where}: 맨 위 해시 넘기기 목록을 못 찾음`);
  else if (!sameList([...hashList].sort(), [...sections].sort())) errors.push(`${where}: 해시 넘기기 목록(${hashList.join(' · ')})이 절 이름(${sections.join(' · ')})과 다르다 — 빠진 절 주소는 지도로 넘어간다`);

  const faqHtml = /<div class="faq">([\s\S]*?)<\/div>/.exec(html)?.[1] ?? '';
  const faq = [...faqHtml.matchAll(/<details><summary>([\s\S]*?)<\/summary>([\s\S]*?)<\/details>/g)].map((match) => ({ question: textOf(match[1]), answer: textOf(match[2]) }));
  if (faq.length === 0) errors.push(`${where}: 자주 묻는 질문이 없다`);

  const scripts = [...html.matchAll(/<script(\s[^>]*)?>([\s\S]*?)<\/script>/g)];
  let faqLd = null;
  for (const [, attrs = '', body] of scripts) {
    if (/type="application\/ld\+json"/.test(attrs)) {
      try {
        const data = JSON.parse(body);
        faqLd = (data['@graph'] ?? [data]).find((item) => item['@type'] === 'FAQPage') ?? faqLd;
      } catch (error) {
        errors.push(`${where}: JSON-LD 를 읽지 못함 — ${error.message}`);
      }
    } else if (!/\ssrc=/.test(attrs)) {
      try {
        new vm.Script(body, { filename: where });
      } catch (error) {
        errors.push(`${where}: 페이지 안 스크립트 문법 오류 — ${error.message}`);
      }
    }
  }
  if (!faqLd) errors.push(`${where}: JSON-LD FAQPage 없음`);
  else {
    const ldFaq = (faqLd.mainEntity ?? []).map((item) => ({ question: textOf(item.name ?? ''), answer: textOf(item.acceptedAnswer?.text ?? '') }));
    if (!sameList(ldFaq.map((item) => item.question), faq.map((item) => item.question))) errors.push(`${where}: JSON-LD FAQPage 질문이 화면의 자주 묻는 질문과 다르다`);
    else ldFaq.forEach((item, index) => {
      if (item.answer !== faq[index].answer) errors.push(`${where}: JSON-LD FAQPage 답 ${index + 1}번이 화면과 다르다`);
    });
  }

  // 출근 · 쉬는 날 이야기 그림은 그 페이지의 언어로 찍은 것이어야 한다
  const mark = page.lang === 'ko' ? '' : `${page.lang}-`;
  for (const [name, kind, lang = ''] of html.matchAll(/story-(work|rest)-((?:en|ja)-)?\d+\.webp/g)) {
    if (lang !== mark) errors.push(`${where}: 다른 언어 화면 ${name}(story-${kind}-${mark}N 이어야 한다)`);
  }

  const modes = [...html.matchAll(/<button type="button" aria-pressed="(?:true|false)" data-key="([^"]+)"/g)].map((match) => match[1]);
  return { page, sections, modes, faqCount: faq.length, shots: [...shots].filter((item) => item.startsWith('/shots/')).map((item) => item.replace(/^(\/shots\/story-\w+)-(?:en|ja)-/, '$1-')).sort() };
}

export function checkSite(root) {
  const errors = [];
  const pages = PAGES.map((page) => readPage(root, page, errors)).filter(Boolean);

  // 언어판끼리 같은 모양
  const [base, ...others] = pages;
  for (const other of base ? others : []) {
    const pair = `${base.page.file} ↔ ${other.page.file}`;
    if (!sameList(base.sections, other.sections)) errors.push(`${pair}: 절이 다르다(${base.sections.join(' · ')} / ${other.sections.join(' · ')})`);
    if (!sameList(base.modes, other.modes)) errors.push(`${pair}: 지도 모드 버튼이 다르다`);
    if (base.faqCount !== other.faqCount) errors.push(`${pair}: 자주 묻는 질문 수가 다르다(${base.faqCount} / ${other.faqCount})`);
    const onlyBase = base.shots.filter((item) => !other.shots.includes(item));
    const onlyOther = other.shots.filter((item) => !base.shots.includes(item));
    if (onlyBase.length || onlyOther.length) errors.push(`${pair}: 그림이 다르다(한쪽에만: ${[...onlyBase, ...onlyOther].join(' · ')})`);
  }

  // CSS
  for (const file of fs.readdirSync(root).filter((name) => name.endsWith('.css'))) {
    const css = fs.readFileSync(path.join(root, file), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
    for (const match of css.matchAll(/url\(\s*(['"]?)([^'")]+)\1\s*\)/g)) checkPath(root, file, match[2], sitePath(`/${file}`, match[2]), errors, null);
  }

  // sitemap · robots
  const sitemapFile = path.join(root, 'sitemap.xml');
  if (!fs.existsSync(sitemapFile)) errors.push('sitemap.xml 없음');
  else {
    const sitemap = fs.readFileSync(sitemapFile, 'utf8');
    for (const page of PAGES) if (!sitemap.includes(`<loc>${ORIGIN}${page.url}</loc>`)) errors.push(`sitemap.xml: ${ORIGIN}${page.url} 없음`);
  }
  const robotsFile = path.join(root, 'robots.txt');
  if (!fs.existsSync(robotsFile) || !fs.readFileSync(robotsFile, 'utf8').includes(`Sitemap: ${ORIGIN}/sitemap.xml`)) errors.push('robots.txt: Sitemap 줄 없음');

  return { errors, pages };
}

// 4) 시험 — 고장 낸 사본에서 검사가 실패해야 한다
function selfTest(source) {
  const failures = [];
  const cases = [
    { name: '그림 파일 없음', expect: /없는 파일 \.\/shots\/story-work-1\.webp/, broke: (root) => fs.rmSync(path.join(root, 'shots/story-work-1.webp')) },
    { name: '깨진 링크', expect: /en\/index\.html: 없는 파일 \.\/nope\//, broke: (root) => edit(root, 'en/index.html', '<main>', '<main><a href="./nope/">x</a>') },
    { name: 'CSS 그림 없음', expect: /intro\.css: 없는 파일 \.\/shots\/gone\.webp/, broke: (root) => fs.appendFileSync(path.join(root, 'intro.css'), '\n.x{background:url(./shots/gone.webp)}\n') },
    { name: '다른 언어 화면', expect: /en\/index\.html: 다른 언어 화면 story-work-1\.webp/, broke: (root) => edit(root, 'en/index.html', 'story-work-en-1.webp', 'story-work-1.webp') },
    { name: '언어판 절 빠짐', expect: /절이 다르다/, broke: (root) => edit(root, 'en/index.html', '<section id="faq">', '<section>') },
    { name: '영어판 없음', expect: /언어판\(en\) 페이지 없음/, broke: (root) => fs.rmSync(path.join(root, 'en/index.html')) },
    { name: '질문 JSON-LD 어긋남', expect: /FAQPage 질문이 화면/, broke: (root) => edit(root, 'index.html', '<details><summary>', '<details><summary>바뀐 질문 ') },
  ];
  const edit = (root, file, from, to) => {
    const full = path.join(root, file);
    const text = fs.readFileSync(full, 'utf8');
    if (!text.includes(from)) throw new Error(`${file} 에 ${from} 이 없어 시험을 만들 수 없다`);
    fs.writeFileSync(full, text.replace(from, to));
  };
  const temp = fs.mkdtempSync(path.join(os.tmpdir(), 'syung-check-'));
  try {
    for (const testCase of cases) {
      const root = path.join(temp, testCase.name.replace(/\s/g, '-'));
      fs.cpSync(source, root, { recursive: true });
      testCase.broke(root);
      const { errors } = checkSite(root);
      if (!errors.some((message) => testCase.expect.test(message))) failures.push(`시험 「${testCase.name}」: 검사가 잡지 못함(나온 것: ${errors.join(' / ') || '없음'})`);
    }
  } finally {
    fs.rmSync(temp, { recursive: true, force: true });
  }
  return { failures, count: cases.length };
}

// 5) 화면 폭 — Chrome DevTools Protocol(Node 내장 WebSocket)
function findChrome() {
  if (process.env.CHROME) return process.env.CHROME;
  const candidates = [
    '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
    ...['google-chrome', 'google-chrome-stable', 'chromium', 'chromium-browser'].flatMap((name) => (process.env.PATH ?? '').split(path.delimiter).map((dir) => path.join(dir, name))),
  ];
  return candidates.find((file) => fs.existsSync(file)) ?? null;
}

function serve(root) {
  const types = { '.html': 'text/html; charset=utf-8', '.css': 'text/css', '.js': 'text/javascript', '.webp': 'image/webp', '.jpg': 'image/jpeg', '.gif': 'image/gif', '.svg': 'image/svg+xml', '.xml': 'application/xml', '.txt': 'text/plain' };
  const server = http.createServer((request, response) => {
    const pathname = decodeURIComponent(new URL(request.url, 'http://local').pathname);
    const file = path.join(root, pathname.endsWith('/') ? pathname + 'index.html' : pathname);
    if (!file.startsWith(root + path.sep) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) {
      response.writeHead(404).end();
      return;
    }
    response.writeHead(200, { 'content-type': types[path.extname(file)] ?? 'application/octet-stream' });
    fs.createReadStream(file).pipe(response);
  });
  return new Promise((resolve) => server.listen(0, '127.0.0.1', () => resolve(server)));
}

function startChrome(chrome, profile, timeoutMs) {
  const args = ['--headless=new', '--remote-debugging-port=0', `--user-data-dir=${profile}`, '--no-first-run', '--no-default-browser-check', '--hide-scrollbars', '--mute-audio', 'about:blank'];
  // GitHub Actions 의 ubuntu 는 Chrome 샌드박스를 못 쓰고 /dev/shm 이 작다
  if (process.platform === 'linux') args.unshift('--no-sandbox', '--disable-dev-shm-usage', '--disable-gpu');
  const child = spawn(chrome, args, { stdio: ['ignore', 'ignore', 'pipe'] });
  return new Promise((resolve, reject) => {
    let log = '';
    const fail = (message) => {
      clearTimeout(timer);
      // 못 뜬 Chrome 은 끝까지 끈 뒤에 알린다 — 다시 띄우거나 프로필을 지울 수 있게
      if (child.exitCode === null) {
        child.once('exit', () => reject(new Error(`${message} ${log.slice(-300)}`)));
        child.kill('SIGKILL');
      } else reject(new Error(`${message} ${log.slice(-300)}`));
    };
    const timer = setTimeout(() => fail(`Chrome 이 ${timeoutMs / 1000}초 안에 뜨지 않음`), timeoutMs);
    child.stderr.on('data', (chunk) => {
      log += chunk;
      const found = /DevTools listening on (ws:\/\/\S+)/.exec(log);
      if (found) {
        clearTimeout(timer);
        resolve({ child, port: new URL(found[1]).port });
      }
    });
    child.on('exit', (code) => fail(`Chrome 이 끝남(${code})`));
  });
}

// 처음 뜰 때 느린 러너가 있어 한 번 더 띄워 본다
async function launchChrome(chrome, profile) {
  try {
    return await startChrome(chrome, profile, 60000);
  } catch (error) {
    console.warn(`Chrome 다시 띄움 — ${error.message}`);
    return startChrome(chrome, profile, 60000);
  }
}

async function openPage(port) {
  const target = await (await fetch(`http://127.0.0.1:${port}/json/new?about:blank`, { method: 'PUT' })).json();
  const socket = new WebSocket(target.webSocketDebuggerUrl);
  await new Promise((resolve, reject) => { socket.onopen = resolve; socket.onerror = () => reject(new Error('DevTools 연결 실패')); });
  let nextId = 0;
  const waiting = new Map();
  const listeners = new Map();
  socket.onmessage = (event) => {
    const message = JSON.parse(event.data);
    if (message.id && waiting.has(message.id)) {
      const { resolve, reject } = waiting.get(message.id);
      waiting.delete(message.id);
      if (message.error) reject(new Error(message.error.message));
      else resolve(message.result);
    } else if (message.method) listeners.get(message.method)?.forEach((listener) => listener(message.params));
  };
  const send = (method, params = {}) => new Promise((resolve, reject) => {
    nextId += 1;
    waiting.set(nextId, { resolve, reject });
    socket.send(JSON.stringify({ id: nextId, method, params }));
  });
  const once = (method, timeoutMs) => new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error(`${method} 를 ${timeoutMs / 1000}초 동안 못 받음`)), timeoutMs);
    listeners.set(method, [...(listeners.get(method) ?? []), (params) => { clearTimeout(timer); resolve(params); }]);
  });
  return { send, once, close: () => socket.close() };
}

// 가로 넘침: 문서 폭이 화면 폭보다 크면 실패 — 화면 밖으로 나간 요소를 몇 개 알려 준다
const OVERFLOW_PROBE = `(() => {
  const width = document.documentElement.clientWidth;
  const scroll = document.documentElement.scrollWidth;
  const over = (element) => element.getBoundingClientRect().right > width + 1;
  // 잘라 보이는 상자(overflow 가 visible 아님) 안쪽은 넘쳐도 화면을 밀지 않는다 — 넘친 것 가운데 가장 바깥 요소만
  const clipped = (element) => {
    for (let parent = element.parentElement; parent && parent !== document.body; parent = parent.parentElement) {
      if (getComputedStyle(parent).overflowX !== 'visible') return true;
    }
    return false;
  };
  const wide = [...document.querySelectorAll('body *')].filter((element) => over(element) && !over(element.parentElement) && !clipped(element))
    .slice(0, 3).map((element) => element.tagName.toLowerCase() + (element.className && typeof element.className === 'string' ? '.' + element.className.trim().split(/\\s+/).join('.') : ''));
  return JSON.stringify({ width, scroll, wide });
})()`;

export async function checkScreens(root, shotsDir) {
  const chrome = findChrome();
  if (!chrome) return { skipped: 'Chrome 없음(CHROME=<경로> 로 지정 가능)', errors: [], shots: [] };
  const errors = [];
  const shots = [];
  const server = await serve(root);
  const profile = fs.mkdtempSync(path.join(os.tmpdir(), 'syung-chrome-'));
  let browser = null;
  try {
    browser = await launchChrome(chrome, profile);
    const base = `http://127.0.0.1:${server.address().port}`;
    for (const page of PAGES) {
      for (const size of WIDTHS) {
        const tab = await openPage(browser.port);
        try {
          await tab.send('Page.enable');
          await tab.send('Emulation.setDeviceMetricsOverride', { width: size.width, height: size.height, deviceScaleFactor: 1, mobile: size.mobile });
          const loaded = tab.once('Page.loadEventFired', 30000);
          await tab.send('Page.navigate', { url: base + page.url });
          await loaded;
          const { result } = await tab.send('Runtime.evaluate', { expression: OVERFLOW_PROBE, returnByValue: true });
          const probe = JSON.parse(result.value);
          if (probe.scroll > probe.width) errors.push(`${page.file} ${size.name}(${size.width}): 가로로 ${probe.scroll - probe.width}px 넘침 — ${probe.wide.join(' · ')}`);
          if (shotsDir) {
            // 캡처는 화면 밖 그림(loading=lazy)까지 받아 둔 뒤에 — 최대 10초
            await tab.send('Runtime.evaluate', { awaitPromise: true, expression: `Promise.race([Promise.all([...document.images].map((image) => { image.loading = 'eager'; return image.decode().catch(() => {}); })), new Promise((done) => setTimeout(done, 10000))])` });
            const { data } = await tab.send('Page.captureScreenshot', { format: 'png', captureBeyondViewport: true });
            const file = path.join(shotsDir, `syung-${page.lang}-${size.name}.png`);
            fs.writeFileSync(file, Buffer.from(data, 'base64'));
            shots.push(file);
          }
        } finally {
          tab.close();
        }
      }
    }
  } catch (error) {
    errors.push(`화면 폭 검사를 끝내지 못함 — ${error.message}`);
  } finally {
    // Chrome 이 프로필 폴더를 다 놓은 뒤에 지운다
    if (browser) await new Promise((resolve) => { browser.child.once('exit', resolve); browser.child.kill(); });
    server.close();
    // Linux 에서는 본 프로세스가 끝난 뒤에도 보조 프로세스가 폴더에 쓸 수 있다 — 임시 폴더라 못 지워도 검사는 실패로 치지 않는다
    try {
      fs.rmSync(profile, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 });
    } catch (error) {
      console.warn(`임시 Chrome 프로필을 지우지 못함(검사 결과와 무관) — ${profile}: ${error.code ?? error.message}`);
    }
  }
  return { skipped: null, errors, shots };
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const shotsIndex = process.argv.indexOf('--shots');
  const shotsDir = shotsIndex > 0 ? path.resolve(process.argv[shotsIndex + 1] ?? '.') : null;
  if (shotsDir) fs.mkdirSync(shotsDir, { recursive: true });

  const { errors, pages } = checkSite(SITE_ROOT);
  const test = selfTest(SITE_ROOT);
  const screens = await checkScreens(SITE_ROOT, shotsDir);
  const all = [...errors, ...test.failures, ...screens.errors];
  if (all.length) {
    console.error(all.join('\n'));
    console.error(`\n검사 실패 ${all.length}건`);
    process.exit(1);
  }
  const screenLine = screens.skipped ? `화면 폭 건너뜀(${screens.skipped})` : `화면 폭 ${PAGES.length * WIDTHS.length}개(${WIDTHS.map((size) => size.width).join(' · ')}) 넘침 없음`;
  console.log(`검사 통과: 페이지 ${pages.length}장(${pages.map((item) => item.page.lang).join(' · ')}), 시험 ${test.count}개, ${screenLine}`);
  for (const file of screens.shots) console.log(`캡처: ${file}`);
}
