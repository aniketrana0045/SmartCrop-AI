import re

with open('/home/aniketrana0045/smartcrop/static/index.html') as f:
    html = f.read()

ids = sorted(list(set(re.findall(r'id="([^"]+)"', html))))
print("Total IDs in index.html:", len(ids))
for i in ids:
    print(f"  - {i}")
