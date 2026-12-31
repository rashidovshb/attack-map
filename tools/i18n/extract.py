import re,sys,json,collections
# сегменты: непрерывный русский текст между кавычками, тегами и подстановками
C='А-Яа-яЁё'
SEG=re.compile(r"[^'\"`<>{}\n\\]*["+C+r"][^'\"`<>{}\n\\]*")
def strip_comments(s):
    return re.sub(r"/\*.*?\*/",lambda m:' '*len(m.group()),s,flags=re.S)
def segs(p):
    s=strip_comments(open(p).read()) if p.endswith('.js') else re.sub(r"/\*.*?\*/|<!--.*?-->",lambda m:' '*len(m.group()),open(p).read(),flags=re.S)
    out=[]
    for m in SEG.finditer(s):
        t=m.group();a=m.start()
        l=len(t)-len(t.lstrip());r=len(t.rstrip())
        out.append((a+l,a+r,t.strip()))
    return out
if __name__=='__main__':
    tot=collections.OrderedDict()
    for p in ['index.html','cases.js','ir.js','kb.js','duel-core.js','duel.js','ref.js','net.js','base.js','build-core.js','build-fix.js','course-data.js','course.js','learn.js','build3d.js','build.js']:
        L=segs(p);new=0
        for _,_,t in L:
            if t not in tot: tot[t]=p;new+=len(t)
        print(p,len(L),'новых знаков',new)
    print('всего уникальных',len(tot),'знаков',sum(map(len,tot)))
