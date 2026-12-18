"""Build the suite's pages from the source files in ../src.

Edit the files in src/, then run:
    python tools/build.py

Source layout (roadmap Step 10.5):
    src/core/      the shared engine every app uses (math typing, the question/figure model and the .mathforge
                   format, every figure, the figure editor, dragging, pictures, PNG export, saving, bug reports)
    src/anvil/     the worksheet app: the page, question cards, worksheet actions, startup
    src/present/   present mode (part of the Anvil site for now)
    src/builds/    one parts list per app. Each names its output file in a "# output: <file>" line and lists
                   its source files in load order. anvil.txt builds the site's index.html.

What it does, for each parts list:
1. Joins the listed files, in that order, into the output page. All the JavaScript lands inside one
   <script> tag, so the files share one scope exactly as if they were a single file. Order matters: a
   file can only use a `const`/`let` declared in an earlier file at load time.
2. Runs Tailwind over src/ and embeds the CSS into <style id="tailwind-build">, so the page needs no
   CSS download (works behind school filters).
Every file in src/ must be used by at least one parts list (README-style .md notes are allowed).

Needs Python 3 and Node/npm (downloads tailwindcss 3.4.17 via npx on first run).
Also writes the private figure-check.html (from the Anvil build) when tools/figure-check.js exists.
Use --no-css to skip step 2 when only testing JavaScript; never publish a --no-css build.
"""
import pathlib, re, shutil, subprocess, sys

here = pathlib.Path(__file__).resolve().parent
root = here.parent
src = root / 'src'
builds_dir = src / 'builds'


def read_parts(path):
    lines = path.read_text(encoding='utf-8').splitlines()
    output = None
    parts = []
    for line in lines:
        line = line.strip()
        m = re.match(r'#\s*output:\s*(\S+)', line)
        if m:
            output = m.group(1)
        elif line and not line.startswith('#'):
            parts.append(line)
    if not output:
        raise SystemExit(f'{path.name} needs a line like "# output: index.html"')
    missing = [p for p in parts if not (src / p).is_file()]
    if missing:
        raise SystemExit(f'Missing source files listed in builds/{path.name}: {missing}')
    return output, parts


builds = {p.stem: read_parts(p) for p in sorted(builds_dir.glob('*.txt'))}
if 'anvil' not in builds:
    raise SystemExit('src/builds/anvil.txt is missing (it builds the site\'s index.html)')
used = {p for _, parts in builds.values() for p in parts}
unlisted = sorted(rel for rel in (str(p.relative_to(src)).replace('\\', '/') for p in src.rglob('*') if p.is_file())
                  if rel not in used and not rel.startswith('builds/') and not rel.endswith('.md'))
if unlisted:
    raise SystemExit(f'Files in src/ that no parts list in src/builds/ uses (add them or delete them): {unlisted}')

css = ''
if '--no-css' not in sys.argv:
    out = here / 'tailwind-build.css'
    npx = shutil.which('npx') or shutil.which('npx.cmd')
    subprocess.run([npx, '--yes', 'tailwindcss@3.4.17', '-c', 'tailwind.config.js',
                    '-i', 'tailwind-input.css', '-o', str(out), '--minify'], cwd=here, check=True)
    css = out.read_text(encoding='utf-8')
    out.unlink()

pages = {}
for name, (output, parts) in builds.items():
    html = ''.join((src / p).read_bytes().decode('utf-8') for p in parts)
    html, n = re.subn(r'(<style id="tailwind-build">)(</style>)', lambda m: m.group(1) + css + m.group(2), html, count=1)
    if n != 1:
        raise SystemExit(f'builds/{name}.txt: could not find an empty <style id="tailwind-build"></style> in its page')
    (root / output).write_bytes(html.encode('utf-8'))
    pages[name] = html
    print(f'Built {output} ({name}) from {len(parts)} source files ({len(html):,} bytes, {len(css):,} bytes of CSS)')
html = pages['anvil']


# Private figure check page (roadmap Step 2.3): the same app plus tools/figure-check.js, which replaces
# the app's startup with a page that draws every figure. Skipped when the script isn't there (e.g. a fresh clone).
check_js = here / 'figure-check.js'
if check_js.is_file():
    script = '  <script>\n' + check_js.read_text(encoding='utf-8') + '\n  </script>\n</body>'
    page, n = re.subn(r'</body>', lambda m: script, html, count=1)
    if n != 1:
        raise SystemExit('Could not find </body> for the figure check page')
    (root / 'figure-check.html').write_bytes(page.encode('utf-8'))
    print('Built figure-check.html (private; open it to see every figure)')
