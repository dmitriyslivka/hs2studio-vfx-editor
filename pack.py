"""Rebuild the source download without scanning game folders or user projects."""
from pathlib import Path
from zipfile import ZipFile, ZIP_DEFLATED

root = Path(__file__).resolve().parent
files = '''README.md PROGRESS.md API.md pack.py verify.mjs package.json package-lock.json index.html tsconfig.json vite.config.ts
src/App.tsx src/Inspector.tsx src/index.css src/geometry.ts src/main.tsx src/model.ts src/scene.ts src/software.ts
public/gallery.jpg public/core.jpg public/plasma.jpg
Studio/Build.ps1 Studio/Aether.csproj Studio/Geometry.cs Studio/Plugin.cs Studio/Runtime.cs Studio/Library.md
Studio/Unity/Assets/Editor/BuildAether.cs Studio/Unity/Assets/Aether.shader'''.split()
files += [f'Studio/Projects/Aether{i:02}.json' for i in range(1, 27)]
files += [f'Studio/Projects/Volume{i:02}.json' for i in range(1, 6)]
files += [f'Studio/Frames/{i:02}.jpg' for i in range(1, 27)]
files += [f'Studio/Projects/LB{i:03}.json' for i in range(1,91)]
files += 'src/Library.tsx src/bundle.ts src/collection.ts library.mjs textures.py CATALOG.md public/CATALOG.md public/atlas.jpg public/rei.jpg public/glyph.png public/silk.jpg public/vortex.jpg'.split()
output = root / 'public/Aether-source.zip'
temporary = output.with_suffix('.tmp')
with ZipFile(temporary, 'w', ZIP_DEFLATED) as arc:
    for name in sorted(files):
        f = root / name
        if not f.is_file() or f.resolve() != f:
            raise ValueError(name)
        arc.write(f, name)
temporary.replace(output)
print(output, len(files), 'source files')
