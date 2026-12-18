// 나루 어드민 운영자 로그인 — M-01 · 잠김 M-19 · 세션 끝남 M-20. POST /admin/auth/login {login, password}(계약 2절).
// 401 ADMIN_LOGIN_INVALID → 아이디 · 비밀번호 틀림 / 429 ADMIN_LOGIN_LOCKED → 남은 분(retryAfterSeconds 올림)
// / 429 ADMIN_LOGIN_BUSY → 잠시 뒤 다시. 성공하면 메인으로(쿠키는 서버가 심는다).
import { useState } from 'preact/hooks'
import { ErrorBar, go, mount, preview } from './parts.tsx'
import { ApiError, api, errorText } from './api.mts'
import { minutesLeft } from './data.mts'

function LoginPage() {
  const [login, setLogin] = useState('')
  const [password, setPassword] = useState('')
  const [show, setShow] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  // 미리보기 login.html?demo&state=locked 는 잠김(남은 9분) 화면을 바로 보인다
  const [locked, setLocked] = useState<number | null>(preview.demo && preview.state === 'locked' ? 540 : null)
  if (locked != null) return <div class="login-box">
    <h1><img class="logo" src="./naru-logo.png" alt="" width="40" height="40" />나루 어드민</h1>
    <p class="lock" role="alert">로그인을 잠시 막았어요 · {minutesLeft(locked)}분 뒤 다시 해 주세요</p>
    <button class="btn quiet wide" type="button" onClick={() => { setLocked(null); setError(null) }}>로그인 화면으로</button>
  </div>
  const submit = async (event: Event) => {
    event.preventDefault()
    if (!login.trim() || !password || busy) return
    setBusy(true)
    setError(null)
    try {
      await api.login(login.trim(), password)
      location.href = go('./index.html')
    } catch (failure) {
      if (failure instanceof ApiError && failure.code === 'ADMIN_LOGIN_LOCKED') setLocked(failure.retryAfterSeconds ?? 60)
      else setError(errorText(failure))
      setPassword('')
    } finally {
      setBusy(false)
    }
  }
  return <form class="login-box" onSubmit={submit}>
    <h1><img class="logo" src="./naru-logo.png" alt="" width="40" height="40" />나루 어드민</h1>
    {preview.state === 'ended' ? <p class="notice" role="status">로그인이 끝났어요 · 다시 로그인해 주세요</p> : null}
    {error ? <ErrorBar text={error} /> : null}
    <label class="field"><span>아이디</span><input name="login" autocomplete="username" value={login} onInput={event => setLogin(event.currentTarget.value)} required /></label>
    <label class="field"><span>비밀번호</span>
      <span class="pw">
        {/* type 을 바꿔 끼우면 preact 타입이 막아(password 갈래) 두 칸 중 하나를 그린다 */}
        {show ? <input name="password" type="text" autocomplete="current-password" value={password} onInput={event => setPassword(event.currentTarget.value)} required />
          : <input name="password" type="password" autocomplete="current-password" value={password} onInput={event => setPassword(event.currentTarget.value)} required />}
        <button class="icon-btn" type="button" aria-label={show ? '비밀번호 가리기' : '비밀번호 보이기'} aria-pressed={show} onClick={() => setShow(!show)}>{show ? '🙈' : '👁'}</button>
      </span>
    </label>
    <button class="btn primary wide" type="submit" disabled={!login.trim() || !password || busy}>{busy ? '확인 중…' : '로그인'}</button>
    <p class="muted small">운영자 계정만 들어올 수 있어요. 앱 회원 계정으로는 들어올 수 없어요.</p>
  </form>
}

mount(<LoginPage />)
