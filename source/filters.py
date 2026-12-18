"""Generate ebb_filter_data.inc from reviewed EasyList and EasyPrivacy files."""
import hashlib
import pathlib
import re

SOURCES = {
    'easylist.txt': 'ba5b8b39b89c6692d5691998338ae0854ac62986fba4516dae7e553400025296',
    'easyprivacy.txt': '31741480e87e884c7ab576daab3cbd741075d908ac488b15ea20c7382626763e'
}
# Accept only full DNS hosts. Do not turn a scoped rule into a global rule.
label = r'[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?'
rule = re.compile(r'\|\|((?:' + label + r'\.)+[a-z]{2,63})\^(?:\$third-party)?')
exception = re.compile(r'@@\|\|(?:\*\.)?([a-z0-9.-]+)(?:[/:^$]|$)')
hosts = set()
paths = set()
selectors = set()
omitted_selectors = set()
path_rule = re.compile(r'\|\|((?:' + label + r'\.)+[a-z]{2,63})(/[a-zA-Z0-9_/-][a-zA-Z0-9_./-]{2,100})')
ad_path = re.compile(r'adserv|adtech|/ads?[/_.-]|adtag|adunit|advert|prebid|pagead|adsense|adsbygoogle|adscript|adslot|doubleclick|adframe|adroll|adfox|popunder', re.I)
slot = re.compile(r'##([.#](?:ads?|advertisement)[-_][A-Za-z0-9_-]{0,36}(?:banner|slot|leaderboard|container|wrapper|rectangle|skyscraper|billboard)(?:[-_][A-Za-z0-9_-]{1,18})?)')
allow = set('''youtube.com youtube-nocookie.com ytimg.com googlevideo.com google.com
    googleapis.com googleusercontent.com gstatic.com cloudflare.com cloudfront.net
    amazonaws.com azureedge.net jsdelivr.net akamai.net fastly.net github.io
    microsoft.com facebook.com apple.com amazon.com'''.split())

for name, digest in SOURCES.items():
    data = pathlib.Path(name).read_bytes()
    if hashlib.sha256(data).hexdigest() != digest:
        raise ValueError('Unexpected snapshot of ' + name)
    for line in data.decode('utf-8').splitlines():
        if m := rule.fullmatch(line):
            if len(m[1]) <= 253:
                hosts.add(m[1])
        elif m := exception.match(line):
            allow.add(m[1].strip('.'))
        elif line.endswith('$badfilter') and (m := rule.fullmatch(line[:-10])):
            allow.add(m[1])
        elif name == 'easylist.txt':
            if m := slot.fullmatch(line):
                selectors.add(m[1])
            elif '#@#' in line:
                omitted_selectors.add(line.split('#@#', 1)[1])
            elif (m := path_rule.fullmatch(line)) and ad_path.search(m[2]):
                paths.add((m[1], m[2]))

# Prefer false negatives if a rule needs exceptions this matcher cannot express.
for host in allow:
    while '.' in host:
        hosts.discard(host)
        host = host.split('.', 1)[1]

def fingerprint(host):
    h = 14695981039346656037
    for byte in host.encode('ascii')[::-1]:
        h = ((h ^ byte) * 1099511628211) & 0xffffffffffffffff
    return h

values = sorted({fingerprint(h) for h in hosts})
assert len(values) == len(hosts) and 75000 < len(values) < 150000
assert 'a-ads.com' in hosts
with open('ebb_filter_data.inc', 'w', encoding='utf-8', newline='\n') as out:
    print('// Derived from EasyList and EasyPrivacy by The EasyList authors.', file=out)
    print('// https://easylist.to/ | CC BY-SA 3.0 | https://creativecommons.org/licenses/by-sa/3.0/', file=out)
    print('// Full-host rules only, converted to sorted reversed FNV-1a hashes by filters.py.', file=out)
    print('inline constexpr uint64_t kFilteredHosts[] = {', file=out)
    for i in range(0, len(values), 4):
        print('    ' + ' '.join(f'0x{v:016x}ULL,' for v in values[i:i+4]), file=out)
    print('};', file=out)
    # Limit the matcher to exact ASCII paths and directory prefixes.
    paths = sorted((h,p) for h,p in paths if h not in allow and
                   not any(a.endswith('.' + h) for a in allow))
    print('struct AdEndpoint { std::string_view host; std::string_view path; };', file=out)
    print('inline constexpr AdEndpoint kAdEndpoints[] = {', file=out)
    for h, p in paths:
        print(f'    {{"{h}", "{p}"}},', file=out)
    print('};', file=out)
with open('ebb_slot_style.inc', 'w', encoding='utf-8', newline='\n') as out:
    print('// Derived from EasyList by The EasyList authors. Filtered ad slot IDs and classes.', file=out)
    print('// https://easylist.to/ | CC BY-SA 3.0 | https://creativecommons.org/licenses/by-sa/3.0/', file=out)
    print('inline constexpr char kExtraSlots[] =', file=out)
    selectors = sorted(selectors - omitted_selectors)
    for i in range(0, len(selectors), 100):
        print('R"CSS(', file=out)
        print(',\n'.join(selectors[i:i+100]) + ' { display: none !important; }', file=out)
        print(')CSS"', file=out)
    print(';', file=out)
print('Ad paths and slot selectors:', len(paths), len(selectors))
print('Sample:', selectors[:4], paths[:6])
print('Third-party host entries:', len(values))
print('Included samples:', sorted(hosts & {'a-ads.com','adclick.pk','adserverplus.com','adtech.de','ads.cc','adclicka.com','adclickbyte.com','advertisingiq.com','adclicks.io'}))
print('YouTube entries:', sorted(x for x in hosts if x.endswith(('.youtube.com','.googlevideo.com','.ytimg.com'))))
