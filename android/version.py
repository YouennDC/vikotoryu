#!/usr/bin/env python3
"""Writes version.txt for a game folder. usage: version.py game VERSION SHELL "notes" out"""
import sys,os,hashlib
g,v,sh,notes,out=sys.argv[1:6]; L=[f'viko {int(v)} {int(sh)}',' '.join(notes.split())]
for r,d,f in os.walk(g):
    d.sort()
    for n in sorted(f):
        p=os.path.join(r,n); k=os.path.relpath(p,g).replace(os.sep,'/')
        if k in('bots.mjs','package.json','version.txt'): continue
        b=open(p,'rb').read(); L.append(f'{hashlib.sha256(b).hexdigest()} {len(b)} {k}')
open(out,'w').write('\n'.join(L)+'\n'); print(v,len(L)-2,'fichiers')
