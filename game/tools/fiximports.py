#!/usr/bin/env python3
# eslint no-undef 결과를 보고 src 안의 export 를 찾아 import 줄을 자동으로 보탠다 (개발용 도구)
import re, os, subprocess, json, sys
ROOT = '/home/claude/sf2'
SRC = os.path.join(ROOT, 'src')
exports = {}
for dp, dn, fn in os.walk(SRC):
    for f in fn:
        if not f.endswith('.js'): continue
        p = os.path.join(dp, f); s = open(p).read()
        for m in re.finditer(r'^export (?:async )?(?:function\*? |class |var |let |const )([A-Za-z_$][\w$]*)', s, re.M):
            exports.setdefault(m.group(1), p)
        for m in re.finditer(r'^export (?:var|let|const) (.+)$', s, re.M):
            depth = 0; cur = ''
            for ch in m.group(1):
                if ch in '([{': depth += 1
                elif ch in ')]}': depth -= 1
                if ch == ',' and depth == 0:
                    mm = re.match(r'\s*([A-Za-z_$][\w$]*)\s*=', cur)
                    if mm: exports.setdefault(mm.group(1), p)
                    cur = ''
                else: cur += ch
            mm = re.match(r'\s*([A-Za-z_$][\w$]*)\s*=', cur)
            if mm: exports.setdefault(mm.group(1), p)
        for m in re.finditer(r'^export \{([^}]+)\}', s, re.M):
            for n in m.group(1).split(','):
                n = n.strip().split(' as ')[-1].strip()
                if n: exports.setdefault(n, p)
out = subprocess.run(['npx', 'eslint', 'src', '-f', 'json', '--rule', 'no-redeclare: off'], cwd=ROOT, capture_output=True, text=True).stdout
data = json.loads(out)
missing_report = []
for fr in data:
    p = fr['filePath']; need = {}
    for msg in fr['messages']:
        if msg.get('ruleId') != 'no-undef': continue
        name = re.search(r"'([^']+)'", msg['message']).group(1)
        if name in exports and exports[name] != p:
            rel = os.path.relpath(exports[name], os.path.dirname(p))
            if not rel.startswith('.'): rel = './' + rel
            need.setdefault(rel, set()).add(name)
        else:
            missing_report.append((os.path.relpath(p, SRC), msg['line'], name))
    if not need: continue
    s = open(p).read()
    for rel, names in need.items():
        pat = re.compile(r"^import \{([^}]*)\} from '" + re.escape(rel) + r"';", re.M)
        m = pat.search(s)
        if m:
            cur = set(x.strip() for x in m.group(1).split(',') if x.strip()) | names
            s = s[:m.start()] + "import { " + ', '.join(sorted(cur)) + " } from '" + rel + "';" + s[m.end():]
        else:
            # 마지막 import 줄 뒤(없으면 맨 위)에 추가
            ims = list(re.finditer(r'^import .*;$', s, re.M))
            pos = ims[-1].end() + 1 if ims else 0
            s = s[:pos] + "import { " + ', '.join(sorted(names)) + " } from '" + rel + "';\n" + s[pos:]
    open(p, 'w').write(s)
    print('fixed', os.path.relpath(p, SRC), {k: sorted(v) for k, v in need.items()})
for r in missing_report: print('UNDEFINED', *r)
