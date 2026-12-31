/* Дуэль: правила без интерфейса. Можно запускать отдельно, чтобы проверить баланс. */
const DN={web:['Website',2],vpn:['Remote access',3],lap:['Desktops',1],cloud:['Cloud',3],app:['Application server',2],file:['File server',2],dc:['Domain controller',4],db:['Customer database',3],bak:['Backups',1],jmp:['Jump server',1],eng:['Plant console',2],plant:['Machine',4]};
const DADJ={web:['app'],vpn:['lap','jmp'],lap:['file','app','cloud'],cloud:['file'],app:['db','file'],file:['dc','bak','app'],dc:['db','bak','jmp','app','file'],jmp:['eng'],eng:['plant'],db:[],bak:[],plant:[]};
const GOALS={ransom:['Extortion','Get the domain keys and encrypt the servers'],theft:['Data theft','Export the customer database twice'],ot:['Plant shutdown','Load a foreign program into the machine']};
const DTOOL={mail:['Mail gateway',2,'Cuts phishing','D3-MA'],mfa:['MFA with FIDO2 keys',2,'Closes login with a stolen password or session','D3-MFA'],edr:['EDR',3,'Sees actions on nodes, helps with hunting','D3-PSA'],siem:['SIEM',3,'Makes every action more noticeable','D3-DAM'],ndr:['NDR',2,'Sees movement, control traffic and data export','D3-NTA'],waf:['WAF',1,'Gets in the way of attacks on the website','D3-ITF'],vuln:['Vulnerability scanning',1,'Fewer holes in the website and servers','D3-SYSVA'],pam:['PAM',2,'Administrator rights are harder to steal and use','D3-NRAM'],bkp:['Immutable backups',2,'Backups are almost impossible to delete','D3-RF'],dlp:['DLP',2,'Gets in the way of data export','D3-PHDURA'],dec:['Decoys',1,'Two decoys in random places from the start','D3-DF'],otm:['OT monitoring',2,'Sees commands to machines','D3-NTA']};
const cl01=v=>Math.min(.97,Math.max(.03,v));
/* Действия атакующего: c очки, p базовый шанс, z заметность, chan кто видит */
const RA={
 recon:{t:'T1595',n:'Outside reconnaissance',tl:'Nmap',c:1,p:.95,z:.15,ch:['siem','waf'],d:'Learn which defences are in place and raise the chance of entry.',tg:S=>S.R.recon?[]:['']},
 phish:{t:'T1566.001',n:'Phishing with an attachment',tl:'GoPhish',c:2,p:.62,z:.3,ch:['mail','edr'],d:'Reach an employee’s desktop.',tg:S=>S.R.foot.lap?[]:['lap'],m:{mail:-.24,edr:-.1},entry:1},
 aitm:{t:'T1557',n:'Session theft',tl:'Evilginx',c:2,p:.6,z:.25,ch:['siem','mail'],d:'Enter the cloud bypassing ordinary MFA.',tg:S=>S.R.foot.cloud?[]:['cloud'],m:{mfa:-.42,mail:-.1},entry:1},
 cred:{t:'T1133',n:'Login with a leaked password',tl:'bought access',c:1,p:.42,z:.25,ch:['siem'],d:'Enter through VPN as an employee.',tg:S=>S.R.foot.vpn?[]:['vpn'],m:{mfa:-.36},entry:1},
 webx:{t:'T1190',n:'Attack on the website',tl:'Burp Suite, sqlmap',c:2,p:.55,z:.4,ch:['waf','siem'],d:'Capture the website through a vulnerability.',tg:S=>S.R.foot.web?[]:['web'],m:{waf:-.2,vuln:-.18},entry:1},
 persist:{t:'T1053.005',n:'Gain persistence',tl:'task scheduler',c:1,p:.85,z:.25,ch:['edr','siem'],d:'Access may survive the cleaning of a node.',tg:S=>Object.keys(S.R.foot).filter(k=>!S.R.foot[k].per&&!S.B.iso[k])},
 c2:{t:'T1071.001',n:'Hidden control',tl:'Cobalt Strike, Sliver',c:1,p:.9,z:.2,ch:['ndr','siem'],d:'All further actions become quieter.',tg:S=>S.R.quiet||!live(S).length?[]:['']},
 map:{t:'T1069.002',n:'Map of domain rights',tl:'BloodHound',c:1,p:.85,z:.25,ch:['siem','edr'],d:'Moving further becomes easier.',tg:S=>S.R.map||!live(S).some(k=>k!=='web'&&k!=='cloud')?[]:['']},
 kerb:{t:'T1558.003',n:'Kerberoasting',tl:'Rubeus',c:1,p:.7,z:.3,ch:['siem'],d:'Get the password of a service account.',tg:S=>S.R.creds>0||!live(S).some(k=>k!=='web'&&k!=='cloud')?[]:[''],m:{pam:-.2}},
 lsass:{t:'T1003.001',n:'Passwords from memory',tl:'Mimikatz',c:1,p:.65,z:.5,ch:['edr','siem'],d:'Get administrator rights.',tg:S=>S.R.creds>1?[]:live(S).filter(k=>['lap','file','app','vpn','jmp'].includes(k)),m:{edr:-.2,pam:-.2}},
 lat:{t:'T1021.002',n:'Move to a neighbouring node',tl:'PsExec, Impacket',c:1,p:.3,z:.35,ch:['ndr','edr','siem'],d:'Capture a node connected to one you already hold.',tg:S=>[...new Set(live(S).flatMap(k=>DADJ[k]))].filter(k=>!S.R.foot[k]&&!S.B.iso[k]),m:{pam:-.1}},
 blind:{t:'T1685',n:'Blind the EDR',tl:'built-in administrator tools',c:1,p:.55,z:.6,ch:['edr','siem'],d:'EDR stops seeing your actions until the defender responds.',tg:S=>S.R.blind||S.R.creds<2||!live(S).length?[]:['']},
 dcs:{t:'T1003.006',n:'Domain keys (DCSync)',tl:'Mimikatz, Impacket',c:1,p:.75,z:.6,ch:['siem','edr'],d:'Full power over the domain.',tg:S=>S.R.dom||S.R.creds<2||!live(S).some(k=>['file','dc','app'].includes(k))||S.B.iso.dc?[]:['dc'],m:{pam:-.18}},
 delb:{t:'T1490',n:'Destroy the backups',tl:'backup console',c:1,p:.8,z:.6,ch:['siem','edr'],d:'Without backups the company will have to pay.',tg:S=>S.R.nobak||S.B.off||S.B.iso.bak||!(S.R.dom||S.R.foot.bak)?[]:['bak'],m:{bkp:-.6}},
 enc:{t:'T1486',n:'Encryption',tl:'ransomware',c:2,p:.85,z:.9,ch:['edr'],d:'The finale of the ransomware scenario. If the backups are intact, the chance is much lower: the company will recover.',tg:S=>S.goal==='ransom'&&S.R.dom&&live(S).length?['file']:[],m:{edr:-.15}},
 exf:{t:'T1567.002',n:'Database export',tl:'Rclone',c:2,p:.75,z:.5,ch:['ndr','dlp','siem'],d:'Two successful exports are needed.',tg:S=>S.goal==='theft'&&S.R.foot.db&&!S.B.iso.db?['db']:[],m:{dlp:-.28,ndr:-.05}},
 plc:{t:'T0843',n:'A program into the controller',tl:'engineering software',c:2,p:.5,z:.6,ch:['otm'],d:'The finale of the attack on the plant.',tg:S=>S.goal==='ot'&&S.R.foot.eng&&!S.B.iso.eng&&!S.B.iso.plant?['plant']:[],m:{otm:-.25}}};
const live=S=>Object.keys(S.R.foot).filter(k=>!S.B.iso[k]);
function rp(S,k,t,known){const A=RA[k];let p=A.p;for(const m in A.m||{})if(S.B.tools[m]&&(!known||S.R.seen))p+=A.m[m];if(A.entry&&S.R.recon)p+=.1;if(k==='webx'&&S.B.patch)p-=.3;if(k==='enc'&&!S.R.nobak)p-=S.B.off||S.B.tools.bkp?.34:.2;
 if(k==='lat'){p+=S.R.creds===2?.45:S.R.creds?.28:0;if(S.R.map)p+=.12;if(t==='dc')p-=.12;if(S.R.dom)p=.95}
 return cl01(p)}
function rz(S,k){const A=RA[k];let z=A.z*.35;for(const c of A.ch)if(S.B.tools[c]&&!(c==='edr'&&S.R.blind))z+=c==='siem'?.18:A.z*.62;if(S.R.quiet&&!A.entry&&k!=='c2')z*=.72;return cl01(z)}
/* Действия защитника */
const BA={
 hunt:{n:'Hunt on a node',t:'D3-PLA',c:1,d:'Check a node by hand. Finds hidden access with a 60% chance, 85% with EDR.',tg:S=>Object.keys(DN).filter(k=>!S.B.known[k]&&!S.B.iso[k])},
 evict:{n:'Clean a node',t:'D3-PT',c:1,d:'Remove a discovered attacker. Persistence survives cleaning in half of the cases.',tg:S=>Object.keys(S.B.known)},
 iso:{n:'Isolate a node',t:'D3-NI',c:1,d:'Nobody gets in or out. Every turn adds downtime.',tg:S=>Object.keys(DN).filter(k=>!S.B.iso[k])},
 back:{n:'Return a node to the network',t:'D3-RA',c:0,d:'Downtime stops.',tg:S=>Object.keys(S.B.iso)},
 reset:{n:'Change passwords',t:'D3-CR',c:1,d:'Stolen administrator and service rights stop working. Useless against domain keys.',tg:()=>['']},
 krb:{n:'Reset the domain keys',t:'D3-RIC',c:2,d:'Takes power over the domain away from the attacker. Downtime +2.',tg:()=>['']},
 patch:{n:'Close the website vulnerability',t:'D3-SU',c:1,d:'Attacking the website becomes much harder.',tg:S=>S.B.patch?[]:['web']},
 trap:{n:'Set a decoy',t:'D3-CHN',c:1,d:'The first action against this node will fail and reveal the attacker.',tg:S=>Object.keys(DN).filter(k=>!S.B.trap[k])},
 blk:{n:'Block the control channel',t:'D3-OTF',c:1,d:'The hidden channel is closed and the attacker has less strength for a turn. EDR sees again.',tg:()=>['']},
 off:{n:'Take the backups offline',t:'D3-NI',c:1,d:'They can no longer be deleted. Downtime +1.',tg:S=>S.B.off||S.R.nobak?[]:['bak']}};
const AP=3,TURNS=12,DISR=14;
function newDuel(goal,tools,rnd=Math.random,apR=AP,apB=AP){const S={goal,turn:1,side:'red',ap:apR,apR,apB,rnd,R:{foot:{},creds:0,dom:0,quiet:0,recon:0,map:0,blind:0,nobak:0,exf:0,seen:0,slow:0},B:{tools:Object.fromEntries(tools.map(t=>[t,1])),iso:{},known:{},trap:{},patch:0,off:0,disr:0},ev:[],win:null};if(S.B.tools.dec){const k=Object.keys(DN);for(let i=0;i<2;i++)S.B.trap[k[Math.floor(rnd()*k.length)]]=1}return S}
const note=(S,e)=>{e.turn=S.turn;S.ev.push(e);return e};
function doRed(S,k,t){const A=RA[k],R=S.R,B=S.B;S.ap-=A.c;const p=rp(S,k,t),zz=rz(S,k);let ok=S.rnd()<p,det=S.rnd()<zz*(ok?1:1.15),trap=0;if(t&&B.trap[t]){delete B.trap[t];ok=false;det=true;trap=1}
 let from=k==='lat'?live(S).filter(x=>DADJ[x].includes(t))[0]:A.entry||k==='recon'?'atk':t||live(S)[0]||'atk';
 if(ok){if(k==='recon'){R.recon=1;R.seen=1}if(A.entry||k==='lat'){R.foot[t]={per:0}}if(k==='persist')R.foot[t].per=1;if(k==='c2')R.quiet=1;if(k==='map')R.map=1;if(k==='kerb')R.creds=Math.max(1,R.creds);if(k==='lsass')R.creds=2;if(k==='blind')R.blind=1;if(k==='dcs'){R.dom=1;R.creds=2;R.foot.dc??={per:0}}if(k==='delb')R.nobak=1;if(k==='exf'&&++R.exf>=2)S.win='red';if(k==='enc'||k==='plc')S.win='red'}
 if(det&&t&&R.foot[t]&&k!=='recon')B.known[t]=1;if(det&&!t){const f=live(S)[0];if(f&&k!=='recon'&&S.rnd()<.6)B.known[f]=1}
 return note(S,{side:'red',k,t,ok,det,trap,from})}
function doBlue(S,k,t){const A=BA[k],R=S.R,B=S.B;S.ap-=A.c;let ok=true,msg='';
 if(k==='hunt'){const f=R.foot[t];ok=!!f&&S.rnd()<(B.tools.edr&&!R.blind?.85:.6);if(ok){B.known[t]=1;msg='Hidden access found.'}else msg='No traces are visible. That does not guarantee the node is clean.'}
 if(k==='evict'){const f=R.foot[t];delete B.known[t];if(f){if(f.per&&S.rnd()<.5){ok=false;f.per=0;msg='Persistence worked: the attacker is back, but this trick will not help twice.'}else{delete R.foot[t];msg='Access removed.'}}}
 if(k==='iso'){B.iso[t]=1;B.disr+=DN[t][1]/2;msg='The node is cut off.'}if(k==='back')delete B.iso[t];
 if(k==='reset'){if(R.dom){ok=false;msg='Passwords are changed, but the attacker has the domain keys and will issue new tickets.'}else{msg=R.creds?'Stolen passwords no longer work.':'Passwords are changed. Whether they had been stolen is not yet known.';R.creds=0}}
 if(k==='krb'){R.dom=0;R.creds=0;B.disr+=2;msg='Old domain tickets are invalid.'}if(k==='patch')B.patch=1;if(k==='trap')B.trap[t]=1;if(k==='blk'){R.quiet=0;R.blind=0;R.slow=1;msg='Outgoing connections are filtered.'}if(k==='off'){B.off=1;B.disr+=1}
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
