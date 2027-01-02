// 바꾸는 요청(추가 · 지우기 · 비밀번호)을 보내는 칸이 같이 쓰는 것: 보내는 동안 잠금 · 결과 글
import { useState } from 'preact/hooks';
import { errorText } from './api.mts';
import { useShell } from './frame.tsx';

interface Message { text:string; good:boolean }
export const Say = ({ message }:{ message:Message | null }) => <p class={message?.good ? 'note good' : 'note bad'} role="status">{message?.text ?? ''}</p>;

// 보내는 동안 단추를 잠그고, 오류는 그 칸 아래에 서버 글 그대로 보인다
export function useSend() {
  const shell = useShell();
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<Message | null>(null);
  async function send(problem:string, job:() => Promise<string>) {
    if (busy) return;
    if (problem) { setMessage({ text: problem, good: false }); return }
    setBusy(true);
    setMessage(null);
    try { setMessage({ text: await job(), good: true }) } catch (error) { if (!shell.failed(error)) setMessage({ text: errorText(error), good: false }) } finally { setBusy(false) }
  }
  return { busy, message, send };
}
