/* Дуэль: правила без интерфейса. Можно запускать отдельно, чтобы проверить баланс. */
const DN={web:['Сайт',2],vpn:['Удалённый вход',3],lap:['Рабочие места',1],cloud:['Облако',3],app:['Сервер приложений',2],file:['Файловый сервер',2],dc:['Контроллер домена',4],db:['База клиентов',3],bak:['Резервные копии',1],jmp:['Промежуточный сервер',1],eng:['Пульт завода',2],plant:['Станок',4]};
const DADJ={web:['app'],vpn:['lap','jmp'],lap:['file','app','cloud'],cloud:['file'],app:['db','file'],file:['dc','bak','app'],dc:['db','bak','jmp','app','file'],jmp:['eng'],eng:['plant'],db:[],bak:[],plant:[]};
const GOALS={ransom:['Вымогательство','Получить ключи домена и зашифровать серверы'],theft:['Кража данных','Дважды выгрузить базу клиентов'],ot:['Остановка завода','Загрузить чужую программу в станок']};
const DTOOL={mail:['Почтовый шлюз',2,'Режет фишинг','D3-MA'],mfa:['MFA с ключами FIDO2',2,'Закрывает вход по украденному паролю и сеансу','D3-MFA'],edr:['EDR',3,'Видит действия на узлах, помогает охоте','D3-PSA'],siem:['SIEM',3,'Повышает заметность всех действий','D3-DAM'],ndr:['NDR',2,'Видит перемещение, управление и вывод данных','D3-NTA'],waf:['WAF',1,'Мешает атаковать сайт','D3-ITF'],vuln:['Поиск уязвимостей',1,'Меньше дыр на сайте и серверах','D3-SYSVA'],pam:['PAM',2,'Труднее украсть и применить права администратора','D3-NRAM'],bkp:['Неизменяемые копии',2,'Копии почти невозможно удалить','D3-RF'],dlp:['DLP',2,'Мешает вывести данные','D3-PHDURA'],dec:['Ловушки',1,'Две ловушки в случайных местах с начала партии','D3-DF'],otm:['Мониторинг OT',2,'Видит команды станкам','D3-NTA']};
const cl01=v=>Math.min(.97,Math.max(.03,v));
/* Действия атакующего: c очки, p базовый шанс, z заметность, chan кто видит */
const RA={
 recon:{t:'T1595',n:'Разведка снаружи',tl:'Nmap',c:1,p:.95,z:.15,ch:['siem','waf'],d:'Узнать, какие средства защиты стоят, и поднять шанс входа.',tg:S=>S.R.recon?[]:['']},
 phish:{t:'T1566.001',n:'Фишинг с вложением',tl:'GoPhish',c:2,p:.62,z:.3,ch:['mail','edr'],d:'Попасть на рабочее место сотрудника.',tg:S=>S.R.foot.lap?[]:['lap'],m:{mail:-.24,edr:-.1},entry:1},
 aitm:{t:'T1557',n:'Кража сеанса',tl:'Evilginx',c:2,p:.6,z:.25,ch:['siem','mail'],d:'Войти в облако в обход обычного MFA.',tg:S=>S.R.foot.cloud?[]:['cloud'],m:{mfa:-.42,mail:-.1},entry:1},
 cred:{t:'T1133',n:'Вход по утёкшему паролю',tl:'купленный доступ',c:1,p:.42,z:.25,ch:['siem'],d:'Зайти через VPN как сотрудник.',tg:S=>S.R.foot.vpn?[]:['vpn'],m:{mfa:-.36},entry:1},
 webx:{t:'T1190',n:'Атака на сайт',tl:'Burp Suite, sqlmap',c:2,p:.55,z:.4,ch:['waf','siem'],d:'Захватить сайт через уязвимость.',tg:S=>S.R.foot.web?[]:['web'],m:{waf:-.2,vuln:-.18},entry:1},
 persist:{t:'T1053.005',n:'Закрепиться',tl:'планировщик заданий',c:1,p:.85,z:.25,ch:['edr','siem'],d:'Доступ может пережить чистку узла.',tg:S=>Object.keys(S.R.foot).filter(k=>!S.R.foot[k].per&&!S.B.iso[k])},
 c2:{t:'T1071.001',n:'Скрытое управление',tl:'Cobalt Strike, Sliver',c:1,p:.9,z:.2,ch:['ndr','siem'],d:'Все следующие действия становятся тише.',tg:S=>S.R.quiet||!live(S).length?[]:['']},
 map:{t:'T1069.002',n:'Карта прав домена',tl:'BloodHound',c:1,p:.85,z:.25,ch:['siem','edr'],d:'Перемещаться дальше станет легче.',tg:S=>S.R.map||!live(S).some(k=>k!=='web'&&k!=='cloud')?[]:['']},
 kerb:{t:'T1558.003',n:'Kerberoasting',tl:'Rubeus',c:1,p:.7,z:.3,ch:['siem'],d:'Получить пароль сервисной записи.',tg:S=>S.R.creds>0||!live(S).some(k=>k!=='web'&&k!=='cloud')?[]:[''],m:{pam:-.2}},
 lsass:{t:'T1003.001',n:'Пароли из памяти',tl:'Mimikatz',c:1,p:.65,z:.5,ch:['edr','siem'],d:'Получить права администратора.',tg:S=>S.R.creds>1?[]:live(S).filter(k=>['lap','file','app','vpn','jmp'].includes(k)),m:{edr:-.2,pam:-.2}},
 lat:{t:'T1021.002',n:'Перейти на соседний узел',tl:'PsExec, Impacket',c:1,p:.3,z:.35,ch:['ndr','edr','siem'],d:'Захватить узел, связанный с уже захваченным.',tg:S=>[...new Set(live(S).flatMap(k=>DADJ[k]))].filter(k=>!S.R.foot[k]&&!S.B.iso[k]),m:{pam:-.1}},
 blind:{t:'T1685',n:'Ослепить EDR',tl:'штатные средства администратора',c:1,p:.55,z:.6,ch:['edr','siem'],d:'EDR перестаёт видеть ваши действия до ответа защитника.',tg:S=>S.R.blind||S.R.creds<2||!live(S).length?[]:['']},
 dcs:{t:'T1003.006',n:'Ключи домена (DCSync)',tl:'Mimikatz, Impacket',c:1,p:.75,z:.6,ch:['siem','edr'],d:'Полная власть над доменом.',tg:S=>S.R.dom||S.R.creds<2||!live(S).some(k=>['file','dc','app'].includes(k))||S.B.iso.dc?[]:['dc'],m:{pam:-.18}},
 delb:{t:'T1490',n:'Уничтожить копии',tl:'консоль копирования',c:1,p:.8,z:.6,ch:['siem','edr'],d:'Без копий компании придётся платить.',tg:S=>S.R.nobak||S.B.off||S.B.iso.bak||!(S.R.dom||S.R.foot.bak)?[]:['bak'],m:{bkp:-.6}},
 enc:{t:'T1486',n:'Шифрование',tl:'программа-вымогатель',c:2,p:.85,z:.9,ch:['edr'],d:'Финал сценария вымогателя. Если копии целы, шанс заметно ниже: компания восстановится.',tg:S=>S.goal==='ransom'&&S.R.dom&&live(S).length?['file']:[],m:{edr:-.15}},
 exf:{t:'T1567.002',n:'Выгрузка базы',tl:'Rclone',c:2,p:.75,z:.5,ch:['ndr','dlp','siem'],d:'Нужно две успешные выгрузки.',tg:S=>S.goal==='theft'&&S.R.foot.db&&!S.B.iso.db?['db']:[],m:{dlp:-.28,ndr:-.05}},
 plc:{t:'T0843',n:'Программа в контроллер',tl:'инженерная среда',c:2,p:.5,z:.6,ch:['otm'],d:'Финал атаки на завод.',tg:S=>S.goal==='ot'&&S.R.foot.eng&&!S.B.iso.eng&&!S.B.iso.plant?['plant']:[],m:{otm:-.25}}};
const live=S=>Object.keys(S.R.foot).filter(k=>!S.B.iso[k]);
function rp(S,k,t,known){const A=RA[k];let p=A.p;for(const m in A.m||{})if(S.B.tools[m]&&(!known||S.R.seen))p+=A.m[m];if(A.entry&&S.R.recon)p+=.1;if(k==='webx'&&S.B.patch)p-=.3;if(k==='enc'&&!S.R.nobak)p-=S.B.off||S.B.tools.bkp?.34:.2;
 if(k==='lat'){p+=S.R.creds===2?.45:S.R.creds?.28:0;if(S.R.map)p+=.12;if(t==='dc')p-=.12;if(S.R.dom)p=.95}
 return cl01(p)}
function rz(S,k){const A=RA[k];let z=A.z*.35;for(const c of A.ch)if(S.B.tools[c]&&!(c==='edr'&&S.R.blind))z+=c==='siem'?.18:A.z*.62;if(S.R.quiet&&!A.entry&&k!=='c2')z*=.72;return cl01(z)}
/* Действия защитника */
const BA={
 hunt:{n:'Охота на узле',t:'D3-PLA',c:1,d:'Проверить узел руками. Находит скрытый доступ с шансом 60%, с EDR 85%.',tg:S=>Object.keys(DN).filter(k=>!S.B.known[k]&&!S.B.iso[k])},
 evict:{n:'Вычистить узел',t:'D3-PT',c:1,d:'Убрать найденного атакующего. Закрепление переживает чистку в половине случаев.',tg:S=>Object.keys(S.B.known)},
 iso:{n:'Изолировать узел',t:'D3-NI',c:1,d:'Никто не войдёт и не выйдет. Каждый ход добавляет простой.',tg:S=>Object.keys(DN).filter(k=>!S.B.iso[k])},
 back:{n:'Вернуть узел в сеть',t:'D3-RA',c:0,d:'Простой прекращается.',tg:S=>Object.keys(S.B.iso)},
 reset:{n:'Сменить пароли',t:'D3-CR',c:1,d:'Украденные права администратора и служб больше не действуют. Против ключей домена бесполезно.',tg:()=>['']},
 krb:{n:'Сбросить ключи домена',t:'D3-RIC',c:2,d:'Лишает атакующего власти над доменом. Простой +2.',tg:()=>['']},
 patch:{n:'Закрыть уязвимость сайта',t:'D3-SU',c:1,d:'Атаковать сайт становится заметно труднее.',tg:S=>S.B.patch?[]:['web']},
 trap:{n:'Поставить ловушку',t:'D3-CHN',c:1,d:'Первое действие против этого узла провалится и выдаст атакующего.',tg:S=>Object.keys(DN).filter(k=>!S.B.trap[k])},
 blk:{n:'Перекрыть управление',t:'D3-OTF',c:1,d:'Скрытый канал закрыт, у атакующего на ход меньше сил. EDR снова видит.',tg:()=>['']},
 off:{n:'Отключить копии от сети',t:'D3-NI',c:1,d:'Удалить их больше нельзя. Простой +1.',tg:S=>S.B.off||S.R.nobak?[]:['bak']}};
const AP=3,TURNS=12,DISR=14;
function newDuel(goal,tools,rnd=Math.random,apR=AP,apB=AP){const S={goal,turn:1,side:'red',ap:apR,apR,apB,rnd,R:{foot:{},creds:0,dom:0,quiet:0,recon:0,map:0,blind:0,nobak:0,exf:0,seen:0,slow:0},B:{tools:Object.fromEntries(tools.map(t=>[t,1])),iso:{},known:{},trap:{},patch:0,off:0,disr:0},ev:[],win:null};if(S.B.tools.dec){const k=Object.keys(DN);for(let i=0;i<2;i++)S.B.trap[k[Math.floor(rnd()*k.length)]]=1}return S}
const note=(S,e)=>{e.turn=S.turn;S.ev.push(e);return e};
function doRed(S,k,t){const A=RA[k],R=S.R,B=S.B;S.ap-=A.c;const p=rp(S,k,t),zz=rz(S,k);let ok=S.rnd()<p,det=S.rnd()<zz*(ok?1:1.15),trap=0;if(t&&B.trap[t]){delete B.trap[t];ok=false;det=true;trap=1}
 let from=k==='lat'?live(S).filter(x=>DADJ[x].includes(t))[0]:A.entry||k==='recon'?'atk':t||live(S)[0]||'atk';
 if(ok){if(k==='recon'){R.recon=1;R.seen=1}if(A.entry||k==='lat'){R.foot[t]={per:0}}if(k==='persist')R.foot[t].per=1;if(k==='c2')R.quiet=1;if(k==='map')R.map=1;if(k==='kerb')R.creds=Math.max(1,R.creds);if(k==='lsass')R.creds=2;if(k==='blind')R.blind=1;if(k==='dcs'){R.dom=1;R.creds=2;R.foot.dc??={per:0}}if(k==='delb')R.nobak=1;if(k==='exf'&&++R.exf>=2)S.win='red';if(k==='enc'||k==='plc')S.win='red'}
 if(det&&t&&R.foot[t]&&k!=='recon')B.known[t]=1;if(det&&!t){const f=live(S)[0];if(f&&k!=='recon'&&S.rnd()<.6)B.known[f]=1}
 return note(S,{side:'red',k,t,ok,det,trap,from})}
function doBlue(S,k,t){const A=BA[k],R=S.R,B=S.B;S.ap-=A.c;let ok=true,msg='';
 if(k==='hunt'){const f=R.foot[t];ok=!!f&&S.rnd()<(B.tools.edr&&!R.blind?.85:.6);if(ok){B.known[t]=1;msg='Найден скрытый доступ.'}else msg='Следов не видно. Это не гарантия, что узел чист.'}
 if(k==='evict'){const f=R.foot[t];delete B.known[t];if(f){if(f.per&&S.rnd()<.5){ok=false;f.per=0;msg='Закрепление сработало: атакующий вернулся, но второй раз этот приём не поможет.'}else{delete R.foot[t];msg='Доступ убран.'}}}
 if(k==='iso'){B.iso[t]=1;B.disr+=DN[t][1]/2;msg='Узел отрезан.'}if(k==='back')delete B.iso[t];
 if(k==='reset'){if(R.dom){ok=false;msg='Пароли сменены, но у атакующего ключи домена: он выпустит себе новые билеты.'}else{msg=R.creds?'Украденные пароли больше не действуют.':'Пароли сменены. Были ли они украдены, пока неизвестно.';R.creds=0}}
 if(k==='krb'){R.dom=0;R.creds=0;B.disr+=2;msg='Старые билеты домена недействительны.'}if(k==='patch')B.patch=1;if(k==='trap')B.trap[t]=1;if(k==='blk'){R.quiet=0;R.blind=0;R.slow=1;msg='Исходящие соединения отфильтрованы.'}if(k==='off'){B.off=1;B.disr+=1}
 return note(S,{side:'blue',k,t,ok,msg})}
function endTurn(S){if(S.win)return;if(S.side==='red'){S.side='blue';S.ap=S.apB;return}
 for(const k in S.B.iso)S.B.disr+=DN[k][1]/4;if(S.B.disr>=DISR){S.win='red';S.why='disr';return}
 if(S.turn>=7&&!Object.keys(S.R.foot).length){S.win='blue';S.why='out';return}if(++S.turn>TURNS){S.win='blue';S.why='time';return}
 S.side='red';S.ap=S.apR-(S.R.slow?1:0);S.R.slow=0}
const opts=(S,side)=>Object.entries(side==='red'?RA:BA).flatMap(([k,A])=>A.c>S.ap?[]:A.tg(S).map(t=>({k,t})));
const DEST={ransom:['file','dc'],theft:['db'],ot:['eng']};
function dist(S,to){/* сколько переходов от захваченных узлов до цели */const q=live(S).map(k=>[k,0]),seen={};while(q.length){const [k,d]=q.shift();if(seen[k])continue;seen[k]=1;if(k===to)return d;DADJ[k].filter(x=>!S.B.iso[x]).forEach(x=>q.push([x,d+1]))}return 99}
function aiRed(S,hard){const O=opts(S,'red');if(!O.length)return null;const L=live(S),R=S.R,to=S.goal==='ransom'?(L.includes('file')||L.includes('dc')?'dc':'file'):S.goal==='theft'?'db':'eng';let best=null;
 for(const o of O){const p=rp(S,o.k,o.t,!hard);let v=0;const A=RA[o.k];if(A.entry){const T={...S,R:{...R,foot:{...R.foot,[o.t]:{}}}};const g=dist(S,to)-dist(T,to);v=L.length?(g>0?Math.min(g,3)*1.1:.5):6-dist(T,to)*.5}
  if(o.k==='recon')v=L.length?0:2.2;if(o.k==='persist')v=['file','app','lap','jmp','eng','db'].includes(o.t)?1.5:.9;if(o.k==='c2')v=1.7;if(o.k==='map')v=1.6;if(o.k==='kerb')v=2.6;if(o.k==='lsass')v=R.creds?2.4:3.4;if(o.k==='blind')v=S.B.tools.edr&&hard?1.6:.2;
  if(o.k==='lat'){const T={...S,R:{...R,foot:{...R.foot,[o.t]:{}}}};const g=dist(S,to)-dist(T,to);v=g>0?5:.7}if(o.k==='dcs')v=S.goal==='ransom'?8:3;if(o.k==='delb')v=S.B.tools.bkp&&(hard||S.R.seen)?3:9;if(['enc','exf','plc'].includes(o.k))v=20;
  v=v*p/A.c*(1+S.rnd()*.25);if(!best||v>best.v)best={...o,v}}return best&&best.v>.3?best:null}
function aiBlue(S,hard){const O=opts(S,'blue');const B=S.B,last=S.ev.filter(e=>e.side==='red'&&e.det&&e.turn>=S.turn-1),has=(k,t)=>O.find(o=>o.k===k&&(t===undefined||o.t===t));const used=S.ev.filter(e=>e.side==='blue'&&e.turn===S.turn);
 const kn=Object.keys(B.known);if(last.some(e=>e.k==='dcs'&&e.ok)&&S.R.dom&&has('krb'))return has('krb');
 for(const k of ['db','eng','dc','file','app','jmp','lap','vpn','web','cloud','bak'])if(kn.includes(k)&&has('evict',k))return has('evict',k);
 if(last.some(e=>['lsass','kerb'].includes(e.k)&&e.ok)&&!used.some(e=>e.k==='reset')&&has('reset'))return has('reset');
 if(last.some(e=>e.k==='c2'||e.k==='exf')&&!used.some(e=>e.k==='blk')&&has('blk'))return has('blk');
 if(S.goal==='ransom'&&hard&&last.length&&has('off'))return has('off');if(last.some(e=>e.k==='webx')&&has('patch'))return has('patch');
 const free=O.filter(o=>o.k==='back'&&!last.some(e=>e.t===o.t));if(free.length)return free[0];
 const h=O.filter(o=>o.k==='hunt'&&!used.some(e=>e.k==='hunt'&&e.t===o.t));const pr={lap:3,app:3,file:3.2,web:2,vpn:2,cloud:1.5,dc:2,db:2.5,jmp:1.6,eng:1.8,bak:.5,plant:.2};
 if(!last.length&&hard&&S.rnd()<.35){const t=O.filter(o=>o.k==='trap'&&['file','dc','db','eng'].includes(o.t));if(t.length)return t[Math.floor(S.rnd()*t.length)]}
 if(h.length){let b=null;for(const o of h){let v=pr[o.t]*(S.rnd()+.4);if(last.some(e=>e.t===o.t||DADJ[e.t]?.includes(o.t)))v*=1.8;if(!b||v>b.v)b={...o,v}}return b}return null}
const PRE={auto:['edr','mfa','pam','ndr','vuln']};
function aiTools(S,budget){const w={edr:3,siem:2,mfa:3,pam:2.4,ndr:2,mail:2,waf:1.2,vuln:1.4,bkp:1.6,dlp:1.2,dec:1.2,otm:1};let b=budget,out=[];const L=Object.keys(w).sort((a,c)=>w[c]*(.5+S()) -w[a]*(.5+S()));for(const k of L)if(DTOOL[k][1]<=b){out.push(k);b-=DTOOL[k][1]}return out}
if(typeof module!=='undefined')module.exports={newDuel,doRed,doBlue,endTurn,aiRed,aiBlue,aiTools,opts,DTOOL,GOALS,DN,RA,BA};
