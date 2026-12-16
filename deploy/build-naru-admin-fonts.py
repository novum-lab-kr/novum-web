# 나루 어드민 글꼴(naru-admin-src/src/fonts/*.woff2)을 만든다(2026-12-16, 나루 디자인 시스템 입히기).
#   python3 -m pip install fonttools brotli
#   python3 deploy/build-naru-admin-fonts.py <naru-app assets/fonts 폴더>
# 원본은 나루 앱 저장소 assets/fonts(앱이 쓰는 글꼴 — Pretendard · Noto Serif KR, 둘 다 SIL OFL 1.1).
# 원본 그대로는 Pretendard 한 굵기 1.5MB · Noto Serif KR 14MB 라 웹에 그대로 싣지 않는다.
# 어드민은 행사 이름 · 장소처럼 서버에서 오는 글을 그리므로 쓰는 글자를 미리 알 수 없다 — 그래서
# ASCII · 라틴 보충 · 한글 음절 전부 · 호환 자모 · 가나 · 자주 쓰는 문장 부호와 기호를 남긴다(한자는 뺀다 — 그 글자만 시스템 글꼴로 그려진다).
# 굵기는 화면이 쓰는 것만: Pretendard 400 · 600 · 700, Noto Serif KR 700(제목 · 행사 이름 — 앱 tokens/typography.ts 와 같다).
import shutil
import sys
from pathlib import Path
from fontTools import subset

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / 'naru-admin-src/src/fonts'
FONTS = {
    'Pretendard-Regular.otf': 'pretendard-400.woff2',
    'Pretendard-SemiBold.otf': 'pretendard-600.woff2',
    'Pretendard-Bold.otf': 'pretendard-700.woff2',
    'NotoSerifKR-Bold.ttf': 'noto-serif-kr-700.woff2',
}
LICENSES = ['OFL-Pretendard.txt', 'OFL-NotoSerifKR.txt']

RANGES = [
    (0x20, 0x7E),      # ASCII
    (0xA0, 0xFF),      # 라틴 보충(· é 등)
    (0x2000, 0x206F),  # 일반 문장 부호(— ‘’ “” … ‧)
    (0x2190, 0x21FF),  # 화살표
    (0x2460, 0x24FF),  # 동그라미 숫자
    (0x25A0, 0x25FF),  # 도형(▲ ▼ ●)
    (0x2600, 0x27BF),  # 기호(⚠ ✕ ✓)
    (0x3000, 0x303F),  # 한중일 문장 부호(「」 〜)
    (0x3041, 0x30FF),  # 히라가나 · 가타카나(일본어 소개 글)
    (0x3130, 0x318F),  # 한글 호환 자모
    (0xAC00, 0xD7A3),  # 한글 음절 전부
    (0xFF01, 0xFF5E),  # 전각 기호 · 영숫자
]
unicodes = [code for start, end in RANGES for code in range(start, end + 1)]

source = Path(sys.argv[1])
OUT.mkdir(parents=True, exist_ok=True)
for name, out_name in FONTS.items():
    options = subset.Options()
    options.flavor = 'woff2'
    options.layout_features = ['*']
    options.name_IDs = ['*']  # 저작권과 OFL 안내(이름 표)를 그대로 둔다
    options.notdef_outline = True
    font = subset.load_font(str(source / name), options)
    subsetter = subset.Subsetter(options)
    subsetter.populate(unicodes=unicodes)
    subsetter.subset(font)
    subset.save_font(font, str(OUT / out_name), options)
    print(f'{out_name}: {(OUT / out_name).stat().st_size // 1024}KB')
for name in LICENSES:
    shutil.copyfile(source / name, OUT / name)
