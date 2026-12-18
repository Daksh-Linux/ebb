"""Check Windows update metadata. Trust validation still belongs to Windows."""
from pathlib import Path
from urllib.parse import urlsplit
from xml.etree import ElementTree as ET
import re,sys

def check(ok,reason):
    if not ok: raise ValueError(reason)

def version(v):
    check(bool(re.fullmatch(r'[0-9]{1,5}(\.[0-9]{1,5}){3}',v)), 'version syntax')
    n=tuple(map(int,v.split('.')))
    check(max(n)<=65535 and n[-1]==0,'version range')
    return n

def validate(root,identity,filename,previous=None,preview=False):
    ns='{http://schemas.microsoft.com/appx/appinstaller/2018}'
    check(root.tag==ns+'AppInstaller','descriptor schema')
    check([n.tag for n in root]==[ns+'MainPackage',ns+'UpdateSettings'],'unexpected package or settings')
    pkg,settings=root
    check(len(pkg)==0 and len(settings)==2,'unexpected nested settings')
    for k in ['Name','Publisher','ProcessorArchitecture','Version']:
        check(pkg.get(k) and pkg.get(k)==identity.get(k),'mismatched '+k)
    v=version(pkg.get('Version'))
    check(root.get('Version')==pkg.get('Version'),'inconsistent feed version')
    check(pkg.get('ProcessorArchitecture')=='x64','architecture')
    check(re.fullmatch('[a-zA-Z0-9.-]{3,50}',pkg.get('Name')),'package name')
    check(filename==pkg.get('Name')+'-'+pkg.get('Version')+'-x64.msix','filename')
    if previous:
        check(all(previous[k]==identity[k] for k in ['Name','Publisher','ProcessorArchitecture']),'upgrade identity change')
        check(v>version(previous['Version']),'non-increasing release')
    base=root.get('Uri','')
    u=urlsplit(base)
    check(u.scheme=='https' and u.hostname and u.username is None and not u.query and not u.fragment and '\\' not in base and base.endswith('/ebb.appinstaller'),'update address')
    check(pkg.get('Uri')==base.rsplit('/',1)[0]+'/'+filename,'package location')
    if not preview:
        check(not u.hostname.endswith('.invalid') and not identity['Name'].startswith('DakshHQ.EbbPreview.') and identity['Publisher']!='CN=Ebb Package Test','preview identity or endpoint')
    launch,background=settings
    check(launch.tag==ns+'OnLaunch' and launch.attrib==dict(HoursBetweenUpdateChecks='4',ShowPrompt='true',UpdateBlocksActivation='false'),'launch settings')
    check(background.tag==ns+'AutomaticBackgroundTask' and not background.attrib,'background updates')
    check(len(launch)==len(background)==0,'unexpected settings')

if __name__=='__main__':
    from zipfile import ZipFile
    def read(path):
        with ZipFile(path) as z:
            return ET.fromstring(z.read('AppxManifest.xml')).find('{*}Identity').attrib
    validate(ET.parse(sys.argv[1]).getroot(),read(sys.argv[2]),Path(sys.argv[2]).name,read(sys.argv[3]) if len(sys.argv)>3 else None)
    print('Production descriptor metadata passed')
