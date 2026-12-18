"""studiomid 사이트의 전시 자료(data/posts.json, img/)에서 작가 사이트용 data/rooms.json 과 사진을 만듦.
사진은 긴 변 1600px 이하 JPEG로 복사. 여러 번 실행해도 같은 결과."""
import json, os, re, shutil
from PIL import Image
SRC = '/home/claude/studiomid/site/'
OUT = os.path.dirname(os.path.dirname(os.path.abspath(__file__))) + '/'
posts = {p['id']: p for p in json.load(open(SRC + 'data/posts.json', encoding='utf-8')) if p.get('kind') == 'exhibition'}

def label(c):
    """'제목 · 재료 · 크기 · 연도' 캡션을 벽 캡션 칸으로 나눔"""
    parts = [x.strip() for x in c.split(' · ')]
    d = {'title': parts[0]}
    rest = parts[1:]
    if rest and re.fullmatch(r'\d{4}', rest[-1]): d['year'] = rest.pop()
    size = [x for x in rest if re.search(r'\d+(\.\d+)?×\d', x) or x.startswith('가변설치')]
    if size: d['size'] = ', '.join(size)
    other = [x for x in rest if x not in size]
    if other: d['material'] = ' · '.join(other)
    return d

def copy(path):
    dst = OUT + path
    if not os.path.exists(dst):
        im = Image.open(SRC + path).convert('RGB'); im.thumbnail((1600, 1600)); im.save(dst, quality=86)
    return path

ROOMS = [  # (번호, slug, post id, 영문 제목, 한글 제목, 대표 사진 순번)
    ('01', 'medical-sculpture', 3, 'Medical Sculpture', '메디컬 스컬프처', 1),
    ('02', 'no-brain-child', 2, 'No Brain Child', '무뇌아이', 2),
    ('03', 'medical-art', 1, 'Medical Art', '메디컬아트', 0),
    ('04', 'anatomy-drawing', 6, 'Anatomy Drawing', '해부학 드로잉', 1),
    ('05', 'commissions', 7, 'Commissions', '조형물', 1),
]
FIX = {'자아의 진실': {'year': '2007'}}  # 2026-12-18 작가 확인
rooms = []
for no, slug, pid, en, ko, cover in ROOMS:
    p = posts[pid]
    info = p['body'].replace(' · [전시명·장소]', '')
    works = [dict(img=copy(i), **label(c)) for i, c in zip(p['images'], p['captions'])]
    for w in works:  # 작가 확인으로 고친 값
        w.update(FIX.get(w['title'], {}))
    if slug == 'commissions':  # 조형물은 재료 대신 의뢰처
        for w in works:
            if 'material' in w: w['client'] = w.pop('material')
    rooms.append(dict(no=no, slug=slug, en=en, ko=ko, info=info, year=p['date'][:4] if pid != 7 else '', cover=works[cover]['img'], works=works))
shows = []  # 단체전·초대전 (작가 소개의 전시 이력에 사진과 함께)
for pid in (4, 5):
    p = posts[pid]
    shows.append(dict(title=p['title'], info=p['body'], year=p['date'][:4], photos=[dict(img=copy(i), cap=c) for i, c in zip(p['images'], p['captions'])]))
json.dump(dict(rooms=rooms, shows=shows), open(OUT + 'data/rooms.json', 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
print(len(rooms), 'rooms', sum(len(r['works']) for r in rooms), 'works', len(shows), 'shows')
