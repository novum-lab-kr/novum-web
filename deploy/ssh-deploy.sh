#!/usr/bin/env bash
# Actions 러너에서 서버에 배포를 시킨다 — .github/workflows/deploy-attempt.yml 이 부른다.
# 받는 값(env): HOST · SSH_KEY · KNOWN_HOSTS(비밀값) · LAST_ATTEMPT(true 면 마지막 시도) · GITHUB_OUTPUT
#
# 서버에 접속조차 못 했으면(시간 초과 · 거부 등) unreachable=true 를 넘기고 0 으로 끝낸다 — 다음 job 이 새 러너에서 이어 시도한다.
#   같은 러너에서는 여러 번 해도 계속 실패하고 새 러너를 받으면 성공했다(2027-01-01 · 실행 53072951525). 마지막 시도면 실패로 끝낸다.
# 그 밖의 실패(인증 · 호스트 키 · 배포 스크립트 실패 · 도중 끊김)는 배포가 이미 돌았을 수 있어 다시 하지 않고 바로 실패한다.
set -euo pipefail

tries=2
wait_seconds="${RETRY_WAIT_SECONDS:-30}"

install -m 700 -d ~/.ssh
printf '%s\n' "$SSH_KEY" > ~/.ssh/deploy && chmod 600 ~/.ssh/deploy
printf '%s\n' "$KNOWN_HOSTS" > ~/.ssh/known_hosts

work="$(mktemp -d)"
trap 'rm -rf "$work"' EXIT

for try in $(seq "$tries"); do
  # ssh 자신의 진단은 -E 파일로 떼어 둔다 — 화면에 나오는 것은 모두 서버가 보낸 출력이다
  : > "$work/ssh.log"
  rc=0
  # 서버에서 이 키는 deploy/remote.sh(복사본) 하나만 돌게 묶여 있다 — 여기서 보내는 명령은 무시된다
  ssh -E "$work/ssh.log" -i ~/.ssh/deploy -o IdentitiesOnly=yes -o BatchMode=yes -o ConnectTimeout=20 "root@$HOST" deploy 2>&1 \
    | tee "$work/server.log" || rc=$?
  # 공개 로그라 주소는 가린다
  log="$(cat "$work/ssh.log")"
  [ -z "$HOST" ] || log="${log//"$HOST"/***}"
  [ -z "$log" ] || printf '%s\n' "$log" | sed -E 's/[0-9]+(\.[0-9]+){3}/***/g'

  [ "$rc" -ne 0 ] || exit 0
  if [ "$rc" -ne 255 ] || [ -s "$work/server.log" ] \
    || ! grep -qE '^(ssh: connect to host |Connection timed out during banner exchange)' "$work/ssh.log"; then
    echo "::error::배포 실패(종료 $rc) — 접속 실패가 아니라서 다시 시도하지 않는다"
    exit "$rc"
  fi
  echo "서버에 접속하지 못함($try/$tries)"
  [ "$try" -eq "$tries" ] || sleep "$wait_seconds"
done

if [ "$LAST_ATTEMPT" = true ]; then
  echo "::error::마지막 러너에서도 서버에 접속하지 못했다 — 배포되지 않음"
  exit 255
fi
echo "unreachable=true" >> "$GITHUB_OUTPUT"
echo "::warning::이 러너에서 서버에 접속하지 못했다 — 새 러너에서 다시 시도한다(이 러너의 Cloud · Region 은 이 job 로그의 Set up job)"
