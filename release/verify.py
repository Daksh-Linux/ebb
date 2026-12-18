"""Inspect both Windows packages without installing them. Run before signing."""
from pathlib import Path
from xml.etree import ElementTree as ET
from zipfile import ZipFile
import hashlib,sys
from update_check import validate

def require(ok,message):
    if not ok: raise ValueError(message)

def inspect(path):
    with ZipFile(path) as z:
        require(z.testzip() is None,'Corrupt archive')
        files=z.namelist()
        require({'AppxManifest.xml','AppxBlockMap.xml','ebb.exe','engine/chrome.exe','engine/chrome_renderer.dll','engine/chrome.dll','engine/LICENSE','engine/ebb-native.txt','NOTICE','LICENSE','app/Dawn.png','app/Dusk.png','app/low-tide.mp3'}<=set(files),'Missing required files')
        require(len(set(n.casefold() for n in files))==len(files),'Duplicate paths')
        require(not any('..' in Path(n).parts or n.startswith('/') or n.lower().endswith(('.pem','.key','.pfx','.pdb','.ps1','.cjs')) for n in files),'Unexpected payload')
        root=ET.fromstring(z.read('AppxManifest.xml'))
        ident=root.find('{*}Identity').attrib
        require(ident['ProcessorArchitecture']=='x64','Unexpected architecture')
        require(root.find('.//{*}Application').get('Executable')=='ebb.exe','Incorrect entry point')
        require({p.get('Name') for p in root.findall('.//{*}Protocol')}=={'http','https'},'Protocol associations')
        require({c.get('Name') for c in root.findall('.//{*}Capability')}=={'runFullTrust'},'Unexpected capabilities')
        code=Path(__file__).resolve().parent
        expected={path:h for h,path in (line.split('  ',1) for line in (code/'engine.sha256').read_text().splitlines())}
        require({n for n in files if n.startswith('engine/')}==set(expected),'Engine inventory mismatch')
        require({'MEDIA.md','FFMPEG-NOTICES.txt','LGPL-2.1.txt','PRIVACY.md','SECURITY.md','FILTERS.md','CHROMIUM-LICENSE'}<=set(files),'Missing legal notices')
        payload={}
        for n in files:
            if n in ('AppxManifest.xml','AppxBlockMap.xml','AppxSignature.p7x','[Content_Types].xml'):continue
            with z.open(n) as stream:
                payload[n]=hashlib.file_digest(stream,'sha256').hexdigest()
            if n in expected:require(payload[n]==expected[n],'Unexpected bytes in '+n)
        return ident,payload

def main(store,direct,feed):
    a,ha=inspect(store)
    b,hb=inspect(direct)
    require(a['Name']!=b['Name'] and a['Version']==b['Version'] and ha==hb,'Channel separation or engine mismatch')
    root=ET.parse(feed).getroot()
    validate(root,b,Path(direct).name,preview=b['Name'].startswith('DakshHQ.EbbPreview.'))
    pkg=root.find('{*}MainPackage')
    require(all(pkg.get(k)==b[k] for k in ('Version','Name','Publisher','ProcessorArchitecture')),'Feed identity mismatch')
    require(root.get('Uri').startswith('https://') and pkg.get('Uri')==root.get('Uri').rsplit('/',1)[0]+'/'+Path(direct).name,'Feed address mismatch')
    require(root.find('.//{*}AutomaticBackgroundTask') is not None and root.find('.//{*}OnLaunch').get('HoursBetweenUpdateChecks')=='4','Update settings')
    require(root.find('.//{*}ForceUpdateFromAnyVersion') is None,'Downgrade option')
    print('Verified package structure, distinct identities, shared engine and direct update metadata',ha['engine/chrome.dll'])
if __name__=='__main__': main(*sys.argv[1:])
