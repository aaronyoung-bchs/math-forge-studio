"""Build index.html from the source files in ../src.

Edit the files in src/, then run:
    cd tools
    python build.py

What it does:
1. Joins the files listed in src/PARTS.txt, in that order, into ../index.html.
   All the JavaScript files land inside one <script> tag, so they share one scope
   exactly as if they were still a single file. Order matters: a file can only use
   a `const`/`let` declared in an earlier file at load time.
2. Runs Tailwind over src/ and embeds the CSS into <style id="tailwind-build">,
   so the page needs no CSS download (works behind school filters).

Needs Python 3 and Node/npm (downloads tailwindcss 3.4.17 via npx on first run).
Also writes the private figure-check.html when tools/figure-check.js exists.
Use --no-css to skip step 2 when only testing JavaScript; never publish a --no-css build.
"""
import pathlib, re, shutil, subprocess, sys

here = pathlib.Path(__file__).resolve().parent
root = here.parent
src = root / 'src'
index = root / 'index.html'

parts = [line.strip() for line in (src / 'PARTS.txt').read_text(encoding='utf-8').splitlines()
         if line.strip() and not line.startswith('#')]
missing = [p for p in parts if not (src / p).is_file()]
if missing:
    raise SystemExit(f'Missing source files listed in PARTS.txt: {missing}')
unlisted = sorted(str(p.relative_to(src)).replace('\\', '/') for p in src.rglob('*')
                  if p.is_file() and p.name != 'PARTS.txt'
                  and str(p.relative_to(src)).replace('\\', '/') not in parts)
if unlisted:
    raise SystemExit(f'Files in src/ that PARTS.txt does not list (add them or delete them): {unlisted}')

html = ''.join((src / p).read_bytes().decode('utf-8') for p in parts)

css = ''
if '--no-css' not in sys.argv:
    out = here / 'tailwind-build.css'
    npx = shutil.which('npx') or shutil.which('npx.cmd')
    subprocess.run([npx, '--yes', 'tailwindcss@3.4.17', '-c', 'tailwind.config.js',
                    '-i', 'tailwind-input.css', '-o', str(out), '--minify'], cwd=here, check=True)
    css = out.read_text(encoding='utf-8')
    out.unlink()

html, n = re.subn(r'(<style id="tailwind-build">)(</style>)', lambda m: m.group(1) + css + m.group(2), html, count=1)
if n != 1:
    raise SystemExit('Could not find an empty <style id="tailwind-build"></style> in src/head.html')

index.write_bytes(html.encode('utf-8'))
print(f'Built index.html from {len(parts)} source files ({len(html):,} bytes, {len(css):,} bytes of CSS)')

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
