"""Run against a locally generated rehearsal feed. No network or installation."""
from copy import deepcopy
from xml.etree import ElementTree as ET
from pathlib import Path
from update_check import validate
import sys
feed=ET.parse(sys.argv[1]).getroot()
identity=dict(feed[0].attrib)
name=identity['Uri'].split('/')[-1]
prev=dict(identity,Version='0.21.0.0')
validate(feed,identity,name,prev,True)
print('PASS increasing version within one preview channel')
def reject(label,**changes):
    params=dict(root=deepcopy(feed),identity=identity,filename=name,previous=prev,preview=True)
    params.update(changes)
    try:validate(**params)
    except ValueError:print('PASS rejected',label);return
    raise AssertionError(label)
reject('downgrade',previous=dict(prev,Version='2.0.0.0'))
reject('replay',previous=identity)
reject('wrong publisher',previous=dict(prev,Publisher='CN=Other'))
reject('other channel',previous=dict(prev,Name='Other'))
reject('preview promoted to production',preview=False)
for field,value in [('Publisher','CN=Other'),('Uri','https://other.invalid/'+name),('Version','1.1.0.0'),('ProcessorArchitecture','x86')]:
    root=deepcopy(feed);root[0].set(field,value);reject(field,root=root)
root=deepcopy(feed);root.set('Uri',root.get('Uri').replace('https:','http:'));reject('HTTP',root=root)
root=deepcopy(feed);ET.SubElement(root[1],'ForceUpdateFromAnyVersion');reject('forced rollback',root=root)
root=deepcopy(feed);root[1].remove(root[1][1]);reject('missing background check',root=root)
