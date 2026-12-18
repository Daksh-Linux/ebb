from pathlib import Path
import os
import shutil
import sys
import hashlib
from zipfile import ZipFile, ZIP_DEFLATED

ui=Path(__file__).resolve().parents[1]
workspace=Path.cwd()
src=Path(os.environ.get('CHROMIUM_SRC',workspace/'upstream/src')).resolve()
build=src/'out/ebb'
def digest(path):
    with path.open('rb') as stream:
        return hashlib.file_digest(stream,'sha256').hexdigest()
def stage():
    if not (workspace/'runtime_deps.txt').is_file():
        raise RuntimeError('Generate runtime_deps.txt from the completed Chromium build before staging.')
    assert (build/'chrome.dll').stat().st_size>100000000
    files=set()
    for line in (workspace/'runtime_deps.txt').read_text(encoding='utf-8-sig').splitlines():
        p=Path(line)
        if not p.parts or '..' in p.parts or p.is_absolute(): continue
        if len(p.parts)>1 and p.parts[0] not in ('locales','IwaKeyDistribution','MEIPreload','resources'):continue
        if p.suffix.lower() not in {'.exe','.dll','.pak','.bin','.manifest','.dat','.json','.pb'}:continue
        if p.name.lower() in ('dbghelp.dll','dbgcore.dll','msdia140.dll','vkicd_mock_icd.dll','vklayer_khronos_validation.dll'):continue
        if (build/p).is_file():files.add(p.as_posix())
    for x in ('snapshot_blob.bin','v8_context_snapshot.bin','vk_swiftshader_icd.json','dxil.dll','msvcp140.dll','msvcp140_atomic_wait.dll','vcruntime140.dll','vcruntime140_1.dll'):
        if (build/x).is_file():files.add(x)
    required={'chrome.exe','chrome.dll','chrome_renderer.dll','chrome_elf.dll','icudtl.dat','libEGL.dll','libGLESv2.dll','resources.pak','locales/en-US.pak','chrome_100_percent.pak','chrome_200_percent.pak'}
    assert not required-files,required-files
    assert files&{'snapshot_blob.bin','v8_context_snapshot.bin'}
    dest=ui/'engine'
    for file in sorted(files):
        (dest/file).parent.mkdir(exist_ok=True,parents=True)
        shutil.copy2(build/file,dest/file)
    shutil.copy2(src/'LICENSE',dest/'LICENSE')
    (dest/'ebb-native.txt').write_text('ebb 1.0.0 for Windows x64\nChromium 160.0.8195.45\nBase c939902b6dafdbe4085a31c5703569f2efd56588\nPatch SHA-256 '+digest(ui/'source/ebb.patch')+'\n',encoding='utf-8')
    print('Local runtime',len(files),'files',digest(dest/'chrome.dll'))
def package():
    archive=workspace/'ebb-native-Windows-x64.zip'
    with ZipFile(archive,'w',compression=ZIP_DEFLATED,compresslevel=4) as z:
        # Package only the staged runtime and its notices. Never ship the checkout.
        roots = ['ebb.exe','NOTICE','LICENSE','CHROMIUM-LICENSE','SECURITY.md','PRIVACY.md',
                 'MEDIA.md','FFMPEG-NOTICES.txt','LGPL-2.1.txt','source/FILTERS.md']
        files = [ui/name for name in roots]
        files += sorted((ui/'app').glob('*.png')) + sorted((ui/'app').glob('*.mp3'))
        files += sorted(f for f in (ui/'engine').rglob('*') if f.is_file())
        if not (ui/'engine/chrome.exe').is_file():
            raise RuntimeError('Stage Chromium before packaging')
        for file in files:
            if file.is_symlink() or not file.resolve().is_relative_to(ui):
                raise RuntimeError('Refusing a linked payload')
            z.write(file,'ebb-native/'+file.relative_to(ui).as_posix())
    with ZipFile(archive) as z:
        assert not z.testzip()
        print('Verified',len(z.namelist()),'files')
    print(archive,archive.stat().st_size,digest(archive))
if __name__=='__main__':
    if 'stage' in sys.argv:stage()
    elif 'zip' in sys.argv:package()

