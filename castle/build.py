"""Build the offline game. Keep both original script scopes and initialization order."""
import argparse
import hashlib
import json
from pathlib import Path
from tempfile import NamedTemporaryFile

ROOT = Path(__file__).resolve().parent
SRC = ROOT / 'src'
RELEASE = ROOT / 'index.html'
OUTPUT = ROOT / 'out' / '스틱파이터즈_캐슬브레이크_물리프로토타입.html'
# Digests of the three MIT libraries after removing PeerJS's source map line.
LIBS = {
    'phaser': '62081f6a1b51d040473f919ffedef9009953c20833518e146da5a8d1c9405ea8',
    'fabric': '48f8f0915beb512fc7fe1b48c0eeb075dd0803c790efdfd75cd007f9c3eea2ca',
    'peerjs': '94107a30d65c981103b0b748f298b8a42a3e9f89b343d4856ed10088790b6f8e',
}


def read(name):
    return (SRC / name).read_text(encoding='utf-8')


def libraries(installed):
    if installed:
        scripts = [(ROOT / 'node_modules' / name / 'dist' / (name + '.min.js'))
                   .read_text(encoding='utf-8') for name in LIBS]
        scripts[2] = scripts[2].replace('//# sourceMappingURL=peerjs.min.js.map', '')
    else:
        # Only reuse the immutable library blocks. Never take gameplay from the bundle.
        scripts = RELEASE.read_text(encoding='utf-8').split('<script>', 4)[1:4]
        scripts = [part.split('</script>', 1)[0] for part in scripts]
    if len(scripts) != len(LIBS):
        raise ValueError('Missing bundled libraries. Use --installed with pinned versions.')
    for (name, digest), code in zip(LIBS.items(), scripts):
        if hashlib.sha256(code.encode()).hexdigest() != digest:
            raise ValueError(f'{name} differs from pinned build. Check library versions.')
    return dict(zip(LIBS, scripts))


def insert(template, marker, content):
    if template.count(marker) != 1:
        raise ValueError(f'Expected one {marker} marker')
    return template.replace(marker, content)


def assemble():
    groups = json.loads(read('modules.json'))
    seen = set()
    visited = set()

    def join(group):
        if group in visited or group not in groups:
            raise ValueError(f'Duplicate, recursive or unknown module group: {group}')
        visited.add(group)
        chunks = []
        for name in groups[group]:
            if name.startswith('@'):
                chunks.append(join(name[1:]) + '\n')
                continue
            if name in seen:
                raise ValueError(f'Duplicate source: {name}')
            seen.add(name)
            part = read(name)
            if not part.endswith('\n'):
                raise ValueError(f'Add a final newline to {name}')
            chunks.append(part)
        return ''.join(chunks)

    game = insert(read('game.js'), '/*@@GAME@@*/\n', join('game'))
    game = insert(game, '/* @@POSES@@ */', 'Object.assign(PO, {\n' + read('poses_add.txt') + '\n});')
    game = insert(game, '/*@@NET@@*/', join('network'))
    editor = insert(read('editor.js'), '/*@@EDITOR@@*/\n', join('editor'))
    if set(groups) != visited:
        raise ValueError(f'Unused module groups: {sorted(set(groups) - visited)}')
    expected = {p.relative_to(SRC).as_posix() for p in SRC.rglob('*.js')} - {'game.js', 'editor.js'}
    if seen != expected:
        raise ValueError(f'Check modules.json: {sorted(seen ^ expected)}')
    if any('</script' in code.lower() for code in (game, editor)):
        raise ValueError('Embedded JavaScript contains a closing script tag')
    return game, editor


def build(installed=False):
    game, editor = assemble()
    return read('shell.html').format(**libraries(installed), CSS=read('editor/style.css'),
        EDITOR_HTML=read('editor/panel.html'), voice=read('voice.html').strip(),
        game=game, editor=editor).encode('utf-8')


def write_bundle(target, data):
    """Keep the previous file intact if a write fails or is interrupted."""
    if target.exists() and target.read_bytes() == data:
        return
    with NamedTemporaryFile(dir=target.parent, delete=False) as tmp:
        path = Path(tmp.name)
        try:
            tmp.write(data)
            tmp.close()
            path.chmod(target.stat().st_mode & 0o777 if target.exists() else 0o644)
            path.replace(target)
        finally:
            path.unlink(missing_ok=True)


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--installed', action='store_true', help='Read pinned libraries from node_modules')
    mode = parser.add_mutually_exclusive_group()
    mode.add_argument('--check', action='store_true', help='Fail if index.html is stale')
    mode.add_argument('--update', action='store_true', help='Also refresh castle/index.html')
    args = parser.parse_args()
    data = build(args.installed)
    OUTPUT.parent.mkdir(exist_ok=True)
    write_bundle(OUTPUT, data)
    print(OUTPUT.name, len(data), hashlib.sha256(data).hexdigest())
    if args.update:
        write_bundle(RELEASE, data)
    elif args.check and RELEASE.read_bytes() != data:
        raise SystemExit('Stale castle/index.html. Run python3 castle/build.py --update')
