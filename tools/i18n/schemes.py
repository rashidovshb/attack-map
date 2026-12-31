"""Собирает viz-data.js для трёх языков из schemes/*.txt.

@ урок раздел название, A участники, > от кого, кому, вид и подпись, = что узнал участник, : пояснение.
Три языка идут через черту: русский|o‘zbekcha|English
"""
import os
HERE=os.path.dirname(os.path.abspath(__file__));ROOT=os.path.join(HERE,'..','..')
import json,re,sys
O=[{},{},{}];cur=None;n=0
def tri(s):
    p=[x.strip() for x in s.split('|')]
    if len(p)==3:return p
    return [s.strip()]*3
for f in('1.txt','2.txt','3.txt'):
    for ln,l in enumerate(open(os.path.join(HERE,'schemes',f),encoding='utf8'),1):
        l=l.rstrip('\n')
        if not l:continue
        try:
            c,r=l[0],l[1:].strip()
            if c=='@':
                k,i,t=r.split(' ',2);t=tri(t);n+=1
                for q in range(3):O[q].setdefault(k,{})[i]=dict(t=t[q],a=[],s=[])
                cur=(k,i)
            elif c=='A':
                for a in r.split(' ; '):
                    ic,nm=a.split(':',1);nm=tri(nm)
                    for q in range(3):O[q][cur[0]][cur[1]]['a'].append([ic.strip(),nm[q]])
            elif c=='>':
                a,b,kd,t=r.split(' ',3);t=tri(t)
                for q in range(3):O[q][cur[0]][cur[1]]['s'].append([int(a),int(b),kd,t[q],'',{}])
            elif c=='=':
                i,t=r.split(' ',1);t=tri(t)
                for q in range(3):O[q][cur[0]][cur[1]]['s'][-1][5][i]=t[q]
            elif c==':':
                t=[x.strip() for x in r.split('|')];assert len(t)==3,len(t)
                for q in range(3):O[q][cur[0]][cur[1]]['s'][-1][4]=t[q]
        except Exception as e:sys.exit(f'{f}:{ln} {e} {l[:80]}')
for q,d in enumerate(('','uz/','en/')):
    for k in O[q].values():
        for v in k.values():
            for s in v['s']:
                assert s[4],(v['t'],s);assert max(s[0],s[1])<len(v['a'])
                if not s[5]:s.pop()
    t=json.dumps(O[q],ensure_ascii=False,separators=(',',':'))
    if q:
        m=re.findall('[а-яА-ЯёЁ]+',t);assert not m,m[:5]
    open(os.path.join(ROOT,d,'viz-data.js'),'w',encoding='utf8').write('/* Живые схемы к урокам: участники и шаги. Собрано из viz1.txt и viz2.txt. */\nconst VZD='.replace('Живые схемы к урокам: участники и шаги. Собрано из viz1.txt и viz2.txt.','Live lesson schemes: actors and steps.')+t+';\n')
print('схем',n,'шагов',sum(len(v['s']) for k in O[0].values() for v in k.values()))
