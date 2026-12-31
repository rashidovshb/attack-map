"""Собирает папки uz/ и en/ из русских файлов в корне.

Запуск из любой папки:  python3 tools/i18n/build.py
Русский текст меняют в корне. Новую строку добавляют в translations.json:
"русский": ["o‘zbekcha", "English"]. Непереведённые строки скрипт печатает в конце.
"""
import json,re,os,sys
HERE=os.path.dirname(os.path.abspath(__file__));sys.path.insert(0,HERE)
import extract as e
os.chdir(os.path.join(HERE,'..','..'))
fix=lambda s:s.replace("'","’").replace('`','’')
T=json.load(open(os.path.join(HERE,'translations.json'),encoding='utf8'))
D={'uz':{k:v[0] for k,v in T.items()},'en':{k:v[1] for k,v in T.items()}}
def ap(x,lg):
    x=fix(x)
    if lg=='en': x=x.replace('«','“').replace('»','”')
    return x
F=['guide','scene','live','model','atlas','range','range-core','viz','learn','course','prog-data','skill-data','path-data','rev-data','nov-data','arc-data','srv-data','skill','path','rev','nov','arc','srv','grow','start','labs','cli','course-data','base','net','build-core','build-fix','build','app','kb','ref','duel-core','duel','ir','cases']
# одно русское слово, но другой смысл в этом файле
OV={'en':{'scene':{'Домен':'Domain','База':'Database'},'duel':{'Закончить':'End','Вход':'Entry','Домен':'Domain','База':'Database','Права':'Rights','Шифр':'Encryption','Программы':'Programs','Не вышло':'Failed'},'range':{'пропущено':'allowed','Строка':'Row','Узлы':'Nodes','Узел':'Node','не работает':'not working'},'app':{'Карта':'Map'},'grow':{'Администратор серверов':'Server administrator','Аудитор':'Auditor','Закончить':'Finish'},'rev':{'Закончить':'Finish','Программа':'Program'},'skill':{'Программа':'Program'},'net':{'Программа':'Program','База':'Database'},'build':{'База':'Database','Клиент':'Client'},'build-core':{'База':'Database'},'arc-data':{'Сигналы':'Signals','Человек':'A person','Склад':'Repository'},'arc':{'Склад':'Repository'},'path-data':{'Вывод':'Conclusion'},'skill-data':{'Клиент':'Client'},'ir':{'Узлы':'Hosts'},'kb':{'Управление':'Command and control'},'cases':{'Управление':'Command and control'}},'uz':{'range':{'пропущено':'o‘tkazildi'},'app':{'Карта':'Xarita'},'path-data':{'Вывод':'Xulosa'}}}
miss={}
for lg in ('uz','en'):
    os.makedirs(lg,exist_ok=True)
    for f in F:
        p=f+'.js';s=open(p).read();o=[];last=0
        for a,b,t in e.segs(p):
            if t.endswith('$'): t=t[:-1].rstrip();b=a+len(t)
            if not t: continue
            v=OV[lg].get(f,{}).get(t) or D[lg].get(t)
            if v is None:
                if not s[:a].rsplit('\n',1)[-1].lstrip().startswith('//') and not t.startswith('//'): miss.setdefault(t,f)
                continue
            pre=s[last:a]
            if re.match(r'[,.:;?!]',v) and not re.match(r'[,.:;?!]',t) and pre.endswith(' '): pre=pre[:-1]
            o.append(pre);o.append(ap(v,lg));last=b
        o.append(s[last:]);r=''.join(o)
        if lg=='en': r=r.replace('«','“').replace('»','”')
        if f=='ref' and lg=='en': r=r.replace('${ru}<small>${en}</small>','${en}').replace('${TN[t.ta][2]}, ${TN[t.ta][1]}','${TN[t.ta][1]}')
        if f=='ir': r=r.replace("/^[A-Z]{2}|^[A-Z]/","/^[A-Z]{2}|^[A-Z]\\d/")
        if lg=='uz': r=re.sub(r'\b(Qadam|Topshiriq|Bosqich|Savol|Dars|Yurish|yurish) (\$\{[^}]+\})',lambda m:m[2]+'-'+m[1].lower(),r).replace("Davom etish: dars':'Darsni boshlash:'} ${num(nx)}","Davom etish: ':''}${num(nx)}-dars${nd()?'':'ni boshlash'}").replace("'Darsga: '+num(cur)","num(cur)+'-darsga'")
        if lg=='en': r=r.replace(".replace('.',',')","")
        open(f'{lg}/{p}','w').write(r)
    # статичный текст страницы
    m={}
    for a,b,t in e.segs('index.html'):
        v=D[lg].get(t)
        if v is None: miss.setdefault(t,'index.html')
        else: m[re.sub(r'\s+',' ',t)]=ap(v,lg)
    open(f'{lg}/ui.js','w').write('(()=>{const T='+json.dumps(m,ensure_ascii=False)+''';
const g=s=>{const k=s.replace(/\\s+/g,' ').trim();return T[k]?s.replace(s.trim(),()=>T[k]):s};
const w=document.createTreeWalker(document.documentElement,NodeFilter.SHOW_TEXT),L=[];while(w.nextNode())if(!/SCRIPT|STYLE/.test(w.currentNode.parentNode.nodeName))L.push(w.currentNode);L.forEach(n=>{const v=g(n.data);if(v!==n.data)n.data=v});
document.querySelectorAll('[aria-label],[title],[placeholder],meta[content]').forEach(e=>['aria-label','title','placeholder','content'].forEach(a=>{const v=e.getAttribute(a);if(v){const x=g(v);if(x!==v)e.setAttribute(a,x)}}));
})();
''')
print('без перевода:',len(miss))
for t,f in miss.items(): print(f+'\t'+t)
