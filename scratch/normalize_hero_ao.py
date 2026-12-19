import bpy
from pathlib import Path
root = Path.cwd()
for model in ('blackthorne_keep', 'widows_notch'):
    path = root / 'assets' / 'studio_8k_master' / model / 'textures' / f'{model}_ao_8192.png'
    if not path.exists():
        matches = list((root / 'assets' / 'studio_8k_master' / model).rglob('*_ao_8192.png'))
        if len(matches) != 1:
            raise RuntimeError(f'Expected one AO map for {model}, got {matches}')
        path = matches[0]
    image = bpy.data.images.load(str(path), check_existing=False)
    old = tuple(int(v) for v in image.size)
    if old != (8192, 8192):
        image.scale(8192, 8192)
        image.filepath_raw = str(path)
        image.file_format = 'PNG'
        image.save()
    print(f'{model}: {old[0]}x{old[1]} -> {int(image.size[0])}x{int(image.size[1])}: {path}', flush=True)
    bpy.data.images.remove(image, do_unlink=True)
