"""Rebuild the embedded Tailwind CSS inside ../index.html.

Run after adding new Tailwind classes to index.html:
    cd tools
    python build_css.py
Needs Node/npm (downloads tailwindcss 3.4.17 via npx on first run).
"""
import pathlib, re, subprocess, shutil

here = pathlib.Path(__file__).resolve().parent
index = here.parent / 'index.html'
out = here / 'tailwind-build.css'
npx = shutil.which('npx') or shutil.which('npx.cmd')
subprocess.run([npx, '--yes', 'tailwindcss@3.4.17', '-c', 'tailwind.config.js',
                '-i', 'tailwind-input.css', '-o', str(out), '--minify'], cwd=here, check=True)
css = out.read_text(encoding='utf-8')
html = index.read_text(encoding='utf-8')
html, n = re.subn(r'(<style id="tailwind-build">).*?(</style>)', lambda m: m.group(1) + css + m.group(2), html, count=1, flags=re.S)
if n != 1:
    raise SystemExit('Could not find <style id="tailwind-build"> in index.html')
index.write_text(html, encoding='utf-8', newline='')
out.unlink()
print(f'Embedded {len(css):,} bytes of CSS into index.html')
