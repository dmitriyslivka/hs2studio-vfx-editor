"""Release only tracked asset families and generated presets, never game DLLs or UserProjects."""
from pathlib import Path
from zipfile import ZipFile, ZIP_DEFLATED
from json import loads
root=Path(__file__).resolve().parent
patterns='''index.html package.json package-lock.json tsconfig.json vite.config.ts *.md *.mjs *.py before.png after.png src/*.tsx src/*.ts src/*.css src/utils/*.ts
Studio/*.cs Studio/*.md Studio/Aether.csproj Studio/Build.ps1 Studio/Unity/Assets/Aether.shader Studio/Unity/Assets/Editor/BuildAether.cs
Studio/Projects/Aether??.json Studio/Projects/LB???.json Studio/Projects/Art???.json Studio/Projects/Volume??.json Studio/Projects/Cinema???.json Studio/Projects/Fantasy???.json Studio/Frames/*.jpg Studio/Control/*.json
public/*.jpg public/*.png public/*.md public/*.html public/frames/*.jpg public/fx/*.jpg'''.split()
files={f for pattern in patterns for f in root.glob(pattern) if f.is_file() and f.resolve()==f}
with ZipFile(root/'public/Aether-source.zip','w',ZIP_DEFLATED) as z:
    for f in sorted(files):z.write(f,f.relative_to(root))
with ZipFile(root/'public/Studio-Control.zip','w',ZIP_DEFLATED) as z:
    assets=set()
    for f in sorted((root/'Studio/Control').glob('*.json')):
        z.write(f,'UserProjects/'+f.name)
        assets.update(l['image'] for l in loads(f.read_text(encoding='utf8'))['layers'] if l['image'])
    for name in sorted(assets):
        assert Path(name).name==name
        z.write(root/'public'/name,'Assets/'+name)
    z.write(root/'README.md','README.md')
print('Packaged',len(files),'source files and',len(assets),'control assets')
