# subset of Galmuri (OFL) BDF fonts -> src/glyphs.js ; run with -I
import sys,glob,re
root,fd=sys.argv[1:3]
chars=set(chr(c) for c in range(32,127))
for f in glob.glob(root+'/src/*.js')+[root+'/main.js']:
    if f.endswith('glyphs.js'): continue
    chars|=set(c for c in open(f,encoding='utf8').read() if ord(c)>126)
out=['// Glyph subset of the Galmuri pixel fonts, Copyright (c) 2019-2025 Lee Minseo (quiple@quiple.dev), SIL Open Font License 1.1','export const GLYPHS = {']
for name,file in (('r','Galmuri11'),('b','Galmuri11-Bold'),('t','Galmuri14')):
    g={};cur=None;asc=0;bits=None
    for l in open(f'{fd}/{file}.bdf',encoding='utf8'):
        p=l.split()
        if not p: continue
        if p[0]=='FONT_ASCENT': asc=int(p[1])
        elif p[0]=='ENCODING': cur=int(p[1]);bits=None
        elif p[0]=='DWIDTH': adv=int(p[1])
        elif p[0]=='BBX': bbx=list(map(int,p[1:5]))
        elif p[0]=='BITMAP': bits=[]
        elif p[0]=='ENDCHAR':
            if cur>=0 and chr(cur) in chars: g[cur]=(adv,bbx,bits)
            bits=None
        elif bits is not None: bits.append(p[0])
    out.append(f'{name}: {{ asc: {asc}, g: {{')
    for c,(adv,(w,h,x,y),b) in sorted(g.items()):
        out.append(f'{c}:[{adv},{w},{h},{x},{asc-y-h},"{".".join(b)}"],')
    out.append('} },')
    miss=[c for c in chars if ord(c) not in g and ord(c)>126]
    if miss: print(name,'missing',''.join(miss))
out.append('};')
open(root+'/src/glyphs.js','w',encoding='utf8').write('\n'.join(out))
