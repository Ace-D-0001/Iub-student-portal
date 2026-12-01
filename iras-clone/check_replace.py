import json

with open(r'd:\shupto\iras-clone\pages.js', 'r', encoding='utf-8') as f:
    content = f.read()

json_str = content.replace('window.IRAS_PAGES = ', '', 1).rstrip().rstrip(';')
data = json.loads(json_str)
h = data['header']

target = '<span _ngcontent-ng-c2074650378="" class="logo-lg">'
print('Replace target found in header:', target in h)
print()

# Also check what withAvatar does - does it change the string?
# withAvatar replaces avatar placeholders but shouldn't affect logo spans
# Let's just confirm target is there
if target in h:
    idx = h.find(target)
    print('Context:', repr(h[max(0,idx-100):idx+200]))
