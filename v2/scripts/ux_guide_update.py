r"""UX 패턴 가이드 업데이트 HTML → v2 포털 반영 (가이드 문서 · 포털 구조 · 컴포넌트 사용 가이드 · 기준 버전).

Input : 업데이트 HTML 하나. 문서마다 <section id="page-<문서 id>">… <div class="uxg-prose"><h1>제목</h1>…</div></section>
        (v2.6 때 받은 "UX Pattern Guide v2.6 업데이트 전체 내용" 형식. 원본 가이드 페이지의 .uxg-prose를 그대로 담은 것)
        로그인이 필요한 원본은 맥의 로컬 Claude(Chrome 연결, v2/scripts/mac/local-claude.sh)가 만들어 _inbox에 둔다.
Output: guides/ux-pattern/<id>.md · index.json (있는 문서는 제목 · 본문 교체, 새 문서는 PLACE의 자리에 추가)
        → structure_ux_guide.py (포털 구조) → sync_component_policy.py (컴포넌트 사용 가이드) → catalog.json 기준 버전
Usage : python3 v2/scripts/ux_guide_update.py <업데이트.html> <릴리스 20261218> <가이드 버전 2.6>
새 문서가 PLACE에 없으면 멈춘다: 원본 가이드 메뉴를 보고 PLACE에 자리(경로 · 뒤에 둘 문서)를 적고 다시 돌린다.
변경 기록(catalog/updates.json)은 바뀐 컴포넌트를 보고 따로 적는다.
"""
import json
import re
import subprocess
import sys
from datetime import date
from html.parser import HTMLParser
from pathlib import Path

VOID = {"br", "img", "hr", "meta", "link", "input", "source", "wbr", "path"}


class Node:
    def __init__(self, tag, attrs, parent=None):
        self.tag, self.attrs, self.parent, self.kids = tag, dict(attrs), parent, []

    def cls(self):
        return self.attrs.get("class", "").split()

    def find_all(self, pred):
        for k in self.kids:
            if isinstance(k, Node):
                if pred(k):
                    yield k
                yield from k.find_all(pred)


class P(HTMLParser):
    def __init__(self):
        super().__init__(convert_charrefs=True)
        self.root = Node("root", {})
        self.cur = self.root

    def handle_starttag(self, tag, attrs):
        n = Node(tag, attrs, self.cur)
        self.cur.kids.append(n)
        if tag not in VOID:
            self.cur = n

    def handle_startendtag(self, tag, attrs):
        self.cur.kids.append(Node(tag, attrs, self.cur))

    def handle_endtag(self, tag):
        if tag in VOID:
            return
        n = self.cur
        while n is not self.root and n.tag != tag:
            n = n.parent
        if n is not self.root:
            self.cur = n.parent

    def handle_data(self, data):
        self.cur.kids.append(data)


DOC = re.compile(r"^https://mocks\.caumuse\.kr/release/\d+/pages/([a-z0-9-]+)\.html(#.*)?$")


def href_doc(h):
    m = DOC.match(h or "")
    if m:
        return m.group(1)
    m = re.match(r"^#page-([a-z0-9-]+)$", h or "")
    if m:
        return m.group(1)
    m = re.match(r"^([a-z0-9-]+)\.html(#.*)?$", h or "")
    return m.group(1) if m else None


def inline(n, br="\n"):
    """글 안: 굵게 · 코드 · 링크, br은 줄바꿈(br 인자)."""
    out = []
    for k in n.kids:
        if isinstance(k, str):
            out.append(re.sub(r"\s+", " ", k))
            continue
        t = k.tag
        if t == "br":
            out.append(br)
        elif t in ("strong", "b"):
            x = inline(k, br).strip()
            out.append(f"**{x}**" if x else "")
        elif t == "code":
            out.append(f"`{inline(k, ' ').strip()}`")
        elif t == "a":
            x = inline(k, br).strip()
            d = href_doc(k.attrs.get("href"))
            out.append(f"[{x}]({d}.html)" if d and x else x)
        elif t in ("svg", "img", "iframe", "button", "script", "style"):
            continue
        else:
            out.append(inline(k, br))
    s = "".join(out)
    s = re.sub(r"[ \t]*\n[ \t]*", "\n", s)
    return s


def text_of(n):
    return re.sub(r"\s+", " ", inline(n, " ")).strip()


def cell(n):
    x = re.sub(r"\s+", " ", block_inline(n, " ")).strip()
    return x.replace(" | ", " / ").replace("|", "/") or " "


def block_inline(n, br):
    """셀 · 목록 안처럼 한 줄로 모을 때: 안의 p · ul · li도 이어 붙인다."""
    parts = []
    buf = Node("x", {})
    for k in n.kids:
        if isinstance(k, Node) and k.tag in ("p", "div", "ul", "ol", "li"):
            if buf.kids:
                parts.append(inline(buf, br)); buf = Node("x", {})
            parts.append(block_inline(k, br))
        else:
            buf.kids.append(k)
    if buf.kids:
        parts.append(inline(buf, br))
    return br.join(p.strip() for p in parts if p.strip())


def table(n):
    rows = []
    for tr in n.find_all(lambda x: x.tag == "tr"):
        cells = [cell(c) for c in tr.kids if isinstance(c, Node) and c.tag in ("th", "td")]
        if cells:
            rows.append(cells)
    if not rows:
        return []
    w = max(len(r) for r in rows)
    rows = [r + [" "] * (w - len(r)) for r in rows]
    L = ["| " + " | ".join(rows[0]) + " |", "| " + " | ".join(["---"] * w) + " |"]
    L += ["| " + " | ".join(r) + " |" for r in rows[1:]]
    return L


def li_text(li):
    return re.sub(r"\s*\n\s*", " ", block_inline(li, "\n")).strip()


class Conv:
    def __init__(self):
        self.out = []

    def para(self, s):
        s = s.strip()
        if s:
            self.out += ["", s, ""]

    def lines(self, L):
        if L:
            self.out += [""] + L + [""]

    def blocks(self, n, tabprefix=""):
        buf = Node("x", {})

        def flush():
            if buf.kids:
                self.para(inline(buf))
                buf.kids.clear()

        for k in n.kids:
            if isinstance(k, str) or k.tag in ("strong", "b", "a", "code", "span", "br", "em", "i") and "tag" not in k.cls() and "fix" not in k.cls():
                buf.kids.append(k)
                continue
            flush()
            self.node(k, tabprefix)
        flush()

    def node(self, k, tp=""):
        t, c = k.tag, k.cls()
        if t in ("script", "style", "iframe", "img", "svg", "button", "h1"):
            return
        if t == "section":
            return self.blocks(k, tp)
        if t == "h2":
            title = text_of(k)
            if tp and not title.startswith("Do / Don"):
                title = f"{tp} · {title}"
            self.out += ["", f"#### {title}", ""]
            return
        if t == "h3":
            self.out += ["", f"##### {text_of(k)}", ""]
            return
        if t in ("h4", "h5"):
            self.out += ["", f"###### {text_of(k)}", ""]
            return
        if t == "p":
            if "lede" in c and not tp:
                return  # 머리 글은 따로
            return self.para(inline(k))
        if t == "ul":
            return self.lines([f"- {li_text(li)}" for li in k.kids if isinstance(li, Node) and li.tag == "li"])
        if t == "ol":
            L, i = [], 0
            for li in k.kids:
                if not (isinstance(li, Node) and li.tag == "li"):
                    continue
                i += 1
                tt = next(li.find_all(lambda x: "t" in x.cls()), None)
                dd = next(li.find_all(lambda x: "d" in x.cls()), None)
                nn = next(li.find_all(lambda x: "n" in x.cls()), None)
                num = text_of(nn) if nn else str(i)
                if tt is not None:
                    desc = re.sub(r"\s*\n\s*", " ", block_inline(dd, "\n")).strip() if dd is not None else ""
                    L.append(f"{num}. **{text_of(tt)}**" + (f" — {desc}" if desc else ""))
                else:
                    L.append(f"{i}. {li_text(li)}")
            return self.lines(L)
        if t == "table":
            return self.lines(table(k))
        if t == "figure":
            cap = next(k.find_all(lambda x: x.tag == "figcaption"), None)
            if cap is not None:
                self.para(text_of(cap))
            return
        if t == "details":
            s = next((x for x in k.kids if isinstance(x, Node) and x.tag == "summary"), None)
            if s is not None:
                self.out += ["", f"##### {text_of(s)}", ""]
            for x in k.kids:
                if isinstance(x, Node) and x.tag != "summary":
                    self.node(x, tp)
            return
        if t == "div":
            if "uxg-live" in c or "v26-meta" in c or "uxg-tabbar" in c:
                return
            if "uxg-callout" in c:
                h = next((x for x in k.kids if isinstance(x, Node) and "h" in x.cls()), None)
                sub = Conv()
                for x in k.kids:
                    if x is h:
                        continue
                    if isinstance(x, Node) and x.tag in ("p", "ul", "ol", "table", "div"):
                        sub.node(x)
                    elif isinstance(x, Node) or x.strip():
                        sub.blocks(_wrap(x))
                body = [x for l in sub.out for x in l.split("\n") if x.strip()]
                if h is not None:
                    self.lines([f"> **{text_of(h)}**"] + [f"> {l}" for l in body])
                else:
                    self.lines([f"> {l}" for l in body])
                return
            if "uxg-when" in c or "uxg-dd" in c:
                for box in k.kids:
                    if isinstance(box, Node):
                        self.blocks(box, tp)
                return
            if "uxg-states" in c:
                L = []
                for st in k.kids:
                    if not isinstance(st, Node):
                        continue
                    kk = next(st.find_all(lambda x: "k" in x.cls()), None)
                    rest = Node("x", {})
                    rest.kids = [x for x in st.kids if x is not kk]
                    desc = re.sub(r"\s*\n\s*", " ", block_inline(rest, "\n")).strip()
                    L.append(f"- **{text_of(kk)}**: {desc}" if kk is not None else f"- {desc}")
                return self.lines(L)
            if "spec" in c:
                tag = next((x for x in k.kids if isinstance(x, Node) and "tag" in x.cls()), None)
                h = next((x for x in k.kids if isinstance(x, Node) and x.tag in ("h3", "h4")), None)
                fix = next((x for x in k.kids if isinstance(x, Node) and "fix" in x.cls()), None)
                self.out += ["", text_of(tag) if tag is not None else "", f"##### {text_of(h) if h is not None else ''}", ""]
                for x in k.kids:
                    if x in (tag, h, fix) or not isinstance(x, Node):
                        continue
                    self.node(x, tp)
                if fix is not None:
                    self.para(text_of(fix))
                return
            if "uxg-tabpanel" in c:
                return  # Doc에서 따로
            return self.blocks(k, tp)
        # 그 밖: 안을 그대로
        self.blocks(k, tp)


def _wrap(x):
    n = Node("x", {})
    n.kids = [x]
    return n


def convert(sec):
    prose = next(sec.find_all(lambda x: "uxg-prose" in x.cls()))
    h1 = next(prose.find_all(lambda x: x.tag == "h1"))
    title = text_of(h1)
    tabs = [text_of(b) for b in prose.find_all(lambda x: x.tag == "button" and "uxg-tab" in x.cls())]
    panels = list(prose.find_all(lambda x: "uxg-tabpanel" in x.cls()))
    C = Conv()
    ledes = [p for p in prose.find_all(lambda x: x.tag == "p" and "lede" in x.cls())]
    lead = inline(ledes[0]).strip() if ledes else ""
    if panels:
        # 탭 앞의 글
        for k in prose.kids:
            if isinstance(k, Node) and "uxg-tabpanel" in k.cls():
                continue
            if isinstance(k, Node) and "uxg-tabbar" in k.cls():
                continue
            C.node(k) if isinstance(k, Node) else None
        for i, p in enumerate(panels):
            tp = "" if i == 0 else (tabs[i] if i < len(tabs) else f"탭 {i + 1}")
            if i > 0:
                C.out += ["", f"#### {tp}", ""]
            C.blocks(p, tp)
    else:
        C.blocks(prose)
    body = "\n".join(C.out)
    body = re.sub(r"\n{3,}", "\n\n", body).strip()
    md = (lead + "\n\n" + body).strip() + "\n"
    return title, md, tabs

# 새 문서의 자리: id → (경로, 이 문서 뒤에 둔다 · None이면 그 경로의 맨 앞). 원본 가이드 메뉴를 따른다
PLACE = {
    # v2.6 (20261218)
    "ui-structure": (["파운데이션 (Foundations)", "앱 구조"], None),
    "fd-color-policy": (["파운데이션 (Foundations)", "앱 구조"], "msg-system"),
    "layout-home": (["파운데이션 (Foundations)", "화면 유형"], "layout-columns"),
    "std-value-copy": (["패턴 (Patterns)", "표준 기능"], "std-value-find"),
    "home-comp": (["블록 (Blocks)", "홈 블록"], "view-transitions"),
    "widget-board": (["블록 (Blocks)", "홈 블록"], "home-comp"),
    "utility-popup": (["블록 (Blocks)", "상세·처리 블록"], "popup"),
    "form-format-input": (["컴포넌트 (Components)", "입력"], "ui-comp-input-extended"),
    "ui-comp-autocomplete-osk": (["컴포넌트 (Components)", "입력"], "form-format-input"),
    "ui-comp-pagination": (["컴포넌트 (Components)"], "ui-comp-table"),
    "ui-comp-divider": (["컴포넌트 (Components)"], "ui-comp-container"),
    "ui-comp-bottom-sheet": (["컴포넌트 (Components)"], "ui-comp-divider"),
}
# 업데이트에 없는 문서에도 적용하는 용어 정비 (v2.6: 모듈 → 블록, 컴퍼넌트 → 컴포넌트). 용어사전 · 버전 이력은 원본을 받을 때만 바꾼다
KEEP = {"glossary", "version-history"}


def term(s):
    s = s.replace("모듈로", "블록으로").replace("모듈 (Modules)", "블록 (Blocks)").replace("모듈", "블록").replace("컴퍼넌트", "컴포넌트")
    return s.replace("[행확장 편집](grid-expand.html)", "[행확장 조회](grid-expand.html)")


def parse_pages(src):
    s = re.sub(r"<!--.*?-->", "", src.read_text(encoding="utf-8"), flags=re.S)
    p = P()
    p.feed(s)
    pages = {}
    for sec in p.root.find_all(lambda x: x.tag == "section" and x.attrs.get("id", "").startswith("page-")):
        title, md, _ = convert(sec)
        pages[sec.attrs["id"][5:]] = (title, md)
    return pages


def main():
    if len(sys.argv) < 4:
        sys.exit(__doc__)
    src, rel, ver = Path(sys.argv[1]), sys.argv[2], sys.argv[3]
    V2 = Path(__file__).resolve().parent.parent
    G = V2 / "guides" / "ux-pattern"
    pages = parse_pages(src)
    if not pages:
        sys.exit('문서를 찾지 못했습니다. <section id="page-<문서 id>"> 안에 .uxg-prose가 있는 형식인지 확인하세요')
    index = json.loads((G / "index.json").read_text(encoding="utf-8"))
    docs = index["docs"]
    have = {d["id"] for d in docs}
    unplaced = [i for i in pages if i not in have and i not in PLACE]
    if unplaced:
        sys.exit(f"자리를 정하지 않은 새 문서: {unplaced} → 이 스크립트의 PLACE에 경로를 적고 다시 돌리세요")
    for d in docs:
        d["path"] = [term(x) for x in d["path"]]
        d["section"] = d["path"][0]
        f = G / f"{d['id']}.md"
        if d["id"] in pages:
            title, md = pages[d["id"]]
            d["title"] = title
            d["path"][-1] = re.sub(r"\s*\([A-Za-z &]+\)$", "", title)
            f.write_text(md, encoding="utf-8")
        elif d["id"] not in KEEP and f.exists():
            f.write_text(term(f.read_text(encoding="utf-8")), encoding="utf-8")
    added = []
    for nid in [i for i in PLACE if i in pages and i not in have]:  # PLACE 순서대로 (새 문서 뒤에 새 문서를 둘 수 있게)
        path, after = PLACE[nid]
        title, md = pages[nid]
        ids = [x["id"] for x in docs]
        at = next(i for i, x in enumerate(docs) if x["path"][: len(path)] == path) if after is None else ids.index(after) + 1
        docs.insert(at, {"id": nid, "title": title, "section": path[0], "path": path + [title], "file": f"pages/{nid}.html"})
        (G / f"{nid}.md").write_text(md, encoding="utf-8")
        added.append(nid)
    index["source"] = f"https://mocks.caumuse.kr/release/{rel}/"
    index["generated"] = date.today().isoformat()
    index["title"] = f"NEXT BSS · UX Pattern Guide (v{ver})"
    (G / "index.json").write_text(json.dumps(index, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    print(f"문서 {len(pages)}개 반영 (새 문서 {len(added)}: {' '.join(added) or '없음'}) · 전체 {len(docs)}")
    for script in ("structure_ux_guide.py", "sync_component_policy.py"):
        r = subprocess.run([sys.executable, str(V2 / "scripts" / script)], capture_output=True, text=True)
        print(r.stdout.strip()[-1500:])
        if r.returncode:
            sys.exit(f"!! {script} 실패 (바뀐 절 이름이면 그 스크립트의 참조를 고친다)\n{r.stderr[-1500:]}")
    cat = V2 / "catalog" / "catalog.json"
    t = cat.read_text(encoding="utf-8")
    t = re.sub(r'"uxGuide": "\d+"', f'"uxGuide": "{rel}"', t, count=1)
    t = re.sub(r'"uxGuideVersion": "[^"]*"', f'"uxGuideVersion": "{ver}"', t, count=1)
    cat.write_text(t, encoding="utf-8")
    print(f"기준 버전: UX 패턴 가이드 v{ver} ({rel})")


main()
