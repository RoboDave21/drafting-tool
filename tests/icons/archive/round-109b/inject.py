import re
p='C:/Users/David Grbic/Coding/Programs/drafting-tool/tests/icons/compare.html'
s=open(p,encoding='utf-8').read()
e=open('emap.js',encoding='utf-8').read()
a=s.index('  const EMAP = {'); b=s.index('  };\n',a)+5
s=s[:a]+e+s[b:]
open(p,'w',encoding='utf-8',newline='\n').write(s)
print('ok')
