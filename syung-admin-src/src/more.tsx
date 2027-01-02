// 폰 아래 메뉴의 '더보기': 아래 메뉴에 없는 화면으로 가는 목록. 틀은 frame.tsx
import { mount, useShell } from './frame.tsx';

function MorePage() {
  const { problems } = useShell().counts;
  return <section class="paper">
    <h1>더보기</h1>
    <ul class="rows more">
      <li><a href="/admin/learning">학습</a></li>
      <li><a href="/admin/bus">버스</a></li>
      <li><a href="/admin/status">서버 상태 {problems ? <b class="bad">문제 {problems}건</b> : null}</a></li>
      <li><a href="/admin/debug">디버깅</a></li>
      <li><a href="/admin/admins">관리자 계정</a></li>
    </ul>
  </section>;
}

mount('more', <MorePage />);
