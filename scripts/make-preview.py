# Usage: npm run build && python3 scripts/make-preview.py out preview-out
# Then publish preview-out/ (mode replace) to the shared preview artifact listed in AGENTS.md.
# Turns the Next.js static export in out/ into a script-free, relative-path copy that works as a claude.ai artifact.
import os, re, shutil, sys
SRC, DST = sys.argv[1], sys.argv[2]
shutil.rmtree(DST, ignore_errors=True); os.makedirs(DST)
pages = []
for root, _, files in os.walk(SRC):
    for f in files:
        if f == 'index.html': pages.append(os.path.relpath(os.path.join(root, f), SRC))
pages = [p for p in pages if not p.startswith(('admin/', 'unsubscribe/'))]
used = set(['motion.js'])
def rel(prefix, url):
    u = url.split('#')[0].split('?')[0]; frag = url[len(u):] if '#' in url else ''
    if u.startswith('/_next/static/'): t = 'assets/static/' + u[len('/_next/static/'):]
    else: t = u.lstrip('/')
    full = os.path.join(SRC, t.replace('assets/static/', '_next/static/', 1) if t.startswith('assets/') else t)
    if t == '' or t.endswith('/'):
        t = t + 'index.html'
        if not os.path.exists(os.path.join(SRC, t)): return None
    elif os.path.isdir(full):
        t = t + '/index.html'
    elif not os.path.exists(full): return None
    used.add(t); return prefix + t + frag
for p in pages:
    s = open(os.path.join(SRC, p), encoding='utf-8').read()
    depth = p.count('/'); prefix = './' if depth == 0 else '../' * depth
    s = re.sub(r'<script[^>]*src="/_next/[^"]*"[^>]*></script>', '', s)
    s = re.sub(r'<script>\(?self\.__next_f.*?</script>', '', s, flags=re.S)
    s = re.sub(r'<link rel="(?:preload|modulepreload)" as="script"[^>]*/?>', '', s)
    def attr(m):
        r = rel(prefix, m.group(2)); return f'{m.group(1)}"{r}"' if r else m.group(0)
    s = re.sub(r'((?:href|src|poster)=)"(/(?!/)[^"]*)"', attr, s)
    def sset(m):
        parts = []
        for c in m.group(2).split(','):
            c = c.strip(); u, *d = c.split(' ')
            r = rel(prefix, u) if u.startswith('/') and not u.startswith('//') else u
            parts.append(' '.join([r or u] + d))
        return f'{m.group(1)}"{", ".join(parts)}"'
    s = re.sub(r'((?:srcSet|srcset|imageSrcSet)=)"([^"]*)"', sset, s)
    out = os.path.join(DST, p); os.makedirs(os.path.dirname(out), exist_ok=True)
    open(out, 'w', encoding='utf-8').write(s)
for t in sorted(used):
    if t.endswith('index.html'): continue
    src = os.path.join(SRC, t.replace('assets/static/', '_next/static/', 1) if t.startswith('assets/') else t)
    dst = os.path.join(DST, t); os.makedirs(os.path.dirname(dst), exist_ok=True)
    if t.endswith('.css'):
        c = open(src, encoding='utf-8').read()
        c = re.sub(r'url\(/_next/static/media/', 'url(../media/', c)
        for m in set(re.findall(r'url\(\.\./media/([^)]+)\)', c)):
            os.makedirs(os.path.join(DST, 'assets/static/media'), exist_ok=True)
            shutil.copy(os.path.join(SRC, '_next/static/media', m), os.path.join(DST, 'assets/static/media', m))
        open(dst, 'w', encoding='utf-8').write(c)
    else: shutil.copy(src, dst)
n = sum(len(f) for _, _, f in os.walk(DST))
print('pages', len(pages), 'files', n, 'MB', round(sum(os.path.getsize(os.path.join(r, x)) for r, _, f in os.walk(DST) for x in f) / 1e6, 1))
