// deploy/ssh-deploy.sh 를 가짜 ssh 로 돌려 본다 — 접속조차 못 했을 때만 다음 러너로 넘기는지. 실제 서버에는 접속하지 않는다.
// 사용: node deploy/check-ssh-deploy.mjs
import { spawnSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const script = join(dirname(fileURLToPath(import.meta.url)), 'ssh-deploy.sh');
const HOST = 'fake-host.invalid';
const TIMEOUT = `ssh: connect to host ${HOST} port 22: Connection timed out`;

// replies: 부를 때마다 차례로 쓰는 답(모자라면 마지막 것) — log 는 ssh 진단(-E 파일), out 은 서버 출력
const cases = [
  { name: '성공', replies: [{ rc: 0, out: 'deployed' }], code: 0, calls: 1 },
  { name: '접속 시간 초과 → 다음 러너', replies: [{ rc: 255, log: TIMEOUT }], code: 0, calls: 2, unreachable: true },
  { name: '접속 거부 → 다음 러너', replies: [{ rc: 255, log: `ssh: connect to host ${HOST} port 22: Connection refused` }], code: 0, calls: 2, unreachable: true },
  { name: '첫 응답 시간 초과 → 다음 러너', replies: [{ rc: 255, log: 'Connection timed out during banner exchange\nConnection to 192.0.2.7 port 22 timed out' }], code: 0, calls: 2, unreachable: true },
  { name: '마지막 러너도 시간 초과', replies: [{ rc: 255, log: TIMEOUT }], last: true, code: 255, calls: 2 },
  { name: '한 번 시간 초과 뒤 성공', replies: [{ rc: 255, log: TIMEOUT }, { rc: 0, out: 'deployed' }], code: 0, calls: 2 },
  { name: '인증 실패', replies: [{ rc: 255, log: `root@${HOST}: Permission denied (publickey).` }], code: 255, calls: 1 },
  { name: '호스트 키 불일치', replies: [{ rc: 255, log: 'Host key verification failed.' }], code: 255, calls: 1 },
  { name: '배포 도중 실패', replies: [{ rc: 1, out: 'site: failed' }], code: 1, calls: 1 },
  { name: '도중 끊김(출력 있음)', replies: [{ rc: 255, out: 'site: start', log: 'client_loop: send disconnect: Broken pipe' }], code: 255, calls: 1 },
  { name: '도중 끊김(출력 없음)', replies: [{ rc: 255, log: 'Connection to 192.0.2.7 closed by remote host.' }], code: 255, calls: 1 },
  { name: '서버 출력에 접속 실패 글이 있음', replies: [{ rc: 255, out: 'ssh: connect to host github.com port 22: Connection timed out' }], code: 255, calls: 1 },
];

const fakeSsh = `#!/usr/bin/env node
const fs = require('node:fs');
const replies = JSON.parse(process.env.FAKE_REPLIES);
const calls = fs.existsSync(process.env.FAKE_CALLS) ? fs.readFileSync(process.env.FAKE_CALLS, 'utf8').length : 0;
fs.appendFileSync(process.env.FAKE_CALLS, '.');
const reply = replies[Math.min(calls, replies.length - 1)];
if (reply.log) fs.appendFileSync(process.argv[process.argv.indexOf('-E') + 1], reply.log + '\\n');
if (reply.out) fs.writeSync(1, reply.out + '\\n');
process.exit(reply.rc);
`;

const read = (file) => {
  try {
    return readFileSync(file, 'utf8');
  } catch {
    return '';
  }
};

let failed = 0;
for (const { name, replies, last = false, code, calls, unreachable = false } of cases) {
  const dir = mkdtempSync(join(tmpdir(), 'ssh-deploy-'));
  try {
    const bin = join(dir, 'bin');
    mkdirSync(bin);
    writeFileSync(join(bin, 'ssh'), fakeSsh, { mode: 0o755 });
    const output = join(dir, 'output');
    const callFile = join(dir, 'calls');
    const run = spawnSync('bash', [script], {
      encoding: 'utf8',
      env: {
        PATH: `${bin}:${dirname(process.execPath)}:${process.env.PATH}`,
        HOME: dir,
        HOST,
        SSH_KEY: 'fake-key',
        KNOWN_HOSTS: 'fake-known-hosts',
        LAST_ATTEMPT: String(last),
        GITHUB_OUTPUT: output,
        RETRY_WAIT_SECONDS: '0',
        FAKE_REPLIES: JSON.stringify(replies),
        FAKE_CALLS: callFile,
      },
    });
    const shown = run.stdout + run.stderr;
    const actual = {
      code: run.status,
      calls: read(callFile).length,
      unreachable: read(output).includes('unreachable=true'),
      warning: shown.includes('::warning::'),
      error: shown.includes('::error::'),
      addressShown: shown.includes(HOST) || shown.includes('192.0.2.7'),
    };
    const expected = { code, calls, unreachable, warning: unreachable, error: code !== 0, addressShown: false };
    const ok = JSON.stringify(actual) === JSON.stringify(expected);
    console.log(`${ok ? '✓' : '✗'} ${name} — 종료 ${actual.code} · ssh ${actual.calls}번 · 다음 러너 ${actual.unreachable ? '예' : '아니오'}`);
    if (!ok) {
      failed += 1;
      console.log(`  기대 ${JSON.stringify(expected)}\n  실제 ${JSON.stringify(actual)}\n${shown}`);
    }
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}
if (failed) {
  console.error(`ssh-deploy 시험 실패 ${failed}개`);
  process.exit(1);
}
console.log(`ssh-deploy 시험 ${cases.length}개 통과`);
