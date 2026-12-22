// Written words → speech sounds, in syllables. Pure: no audio, no page. First a list of words that English spells its own way, then spelling
// rules, tried in order for each letter. The rules follow the scheme published by the U.S. Naval Research Laboratory in 1976 (Elovitz and others,
// report 7948, public domain), written out anew and changed where it helped. Sounds are ARPAbet; [HH AH L OW1] in a line says a word by its sounds.
//   in a rule's surroundings:  # vowels · : any consonants or none · ^ one consonant · . a voiced one · + e, i or y · % an ending (e, es, ed, er, ing, ely) · & a hissing one
import { isVowel, CONSONANTS } from '../kit/worklets/phones.js';

const WORDS = Object.fromEntries(`a AX|an AE N|the DH AX|to T UW|of AH1 V|and AE N D|i AY|you Y UW|your Y AO R|yours Y AO R Z|we W IY|he HH IY|she SH IY|me M IY|my M AY|they DH EY|their DH EH R|there DH EH R|them DH EH M|this DH IH S|that DH AE T|these DH IY Z|those DH OW Z|then DH EH N|than DH AE N
is IH Z|are AA R|was W AH Z|were W ER|be B IY|been B IH N|being B IY1 IH NG|am AE M|as AE Z|his HH IH Z|has HH AE Z|have HH AE V|had HH AE D|do D UW|does D AH Z|done D AH N|don't D OW N T|did D IH D|go G OW|going G OW1 IH NG|gone G AO N|goes G OW Z|say S EY|says S EH Z|said S EH D|come K AH M|some S AH M|something S AH1 M TH IH NG|someone S AH1 M W AH N|one W AH N|once W AH N S|two T UW|four F AO R|eight EY T|zero Z IH1 R OW|seven S EH1 V AX N|eleven IH L EH1 V AX N|twelve T W EH L V|hundred HH AH1 N D R AX D|thousand TH AW1 Z AX N D|million M IH1 L Y AX N
what W AH T|who HH UW|whose HH UW Z|where W EH R|when W EH N|why W AY|which W IH CH|how HH AW|now N AW|know N OW|known N OW N|no N OW|not N AA T|nothing N AH1 TH IH NG|none N AH N|only OW1 N L IY|on AA N|or AO R|our AW R|out AW T|over OW1 V ER|other AH1 DH ER|another AX N AH1 DH ER|mother M AH1 DH ER|father F AA1 DH ER|brother B R AH1 DH ER|love L AH V|loved L AH V D|lover L AH1 V ER|loves L AH V Z|above AX B AH1 V|move M UW V|live L IH V|lives L IH V Z|give G IH V|given G IH1 V AX N|heaven HH EH1 V AX N|heart HH AA R T|hearts HH AA R T S|hear HH IH R|heard HH ER D|here HH IH R|head HH EH D|dead D EH D|death D EH TH|read R IY D|ready R EH1 D IY|bread B R EH D|breath B R EH TH|breathe B R IY DH|great G R EY T|break B R EY K|steak S T EY K|early ER1 L IY|earth ER TH|learn L ER N|world W ER L D|word W ER D|words W ER D Z|work W ER K|working W ER1 K IH NG|worth W ER TH|worry W ER1 IY
could K UH D|would W UH D|should SH UH D|put P UH T|push P UH SH|pull P UH L|full F UH L|good G UH D|goodbye G UH D B AY1|bye B AY|look L UH K|book B UH K|foot F UH T|blood B L AH D|flood F L AH D|door D AO R|floor F L AO R|poor P UH R|woman W UH1 M AX N|women W IH1 M AX N|people P IY1 P AX L|person P ER1 S AX N|human HH Y UW1 M AX N|humans HH Y UW1 M AX N Z|machine M AX SH IY1 N|machines M AX SH IY1 N Z|robot R OW1 B AA T|computer K AX M P Y UW1 T ER|system S IH1 S T AX M|error EH1 R ER|science S AY1 AX N S|test T EH S T|testing T EH1 S T IH NG|music M Y UW1 Z IH K|voice V OY S|singer S IH1 NG ER|sing S IH NG|singing S IH1 NG IH NG|sang S AE NG|song S AO NG|again AX G EH1 N|against AX G EH1 N S T|always AO1 L W EY Z|away AX W EY1|about AX B AW1 T|alone AX L OW1 N|along AX L AO1 NG|among AX M AH1 NG|alive AX L AY1 V|hello HH AX L OW1|today T AX D EY1|tonight T AX N AY1 T|tomorrow T AX M AA1 R OW|because B IH K AO1 Z|before B IH F AO1 R|behind B IH HH AY1 N D|believe B IH L IY1 V|begin B IH G IH1 N|between B IH T W IY1 N|become B IH K AH1 M|beautiful B Y UW1 T AX F AX L|beauty B Y UW1 T IY|every EH1 V R IY|everything EH1 V R IY TH IH NG|everyone EH1 V R IY W AH N|everybody EH1 V R IY B AA D IY|ever EH1 V ER|never N EH1 V ER|forever F ER EH1 V ER|evil IY1 V AX L|even IY1 V AX N|very V EH1 R IY|any EH1 N IY|many M EH1 N IY|anyone EH1 N IY W AH N|anything EH1 N IY TH IH NG|body B AA1 D IY|money M AH1 N IY|honey HH AH1 N IY|monday M AH1 N D EY|tuesday T UW1 Z D EY|wednesday W EH1 N Z D EY|thursday TH ER1 Z D EY|friday F R AY1 D EY|saturday S AE1 T ER D EY|sunday S AH1 N D EY
light L AY T|night N AY T|though DH OW|through TH R UW|thought TH AO T|enough IH N AH1 F|rough R AH F|tough T AH F|laugh L AE F|daughter D AO1 T ER|water W AO1 T ER|want W AA N T|wants W AA N T S|wanted W AA1 N T AX D|watch W AA CH|warm W AO R M|war W AO R|walk W AO K|talk T AO K|talking T AO1 K IH NG|half HH AE F|calm K AA M|eye AY|eyes AY Z|island AY1 L AX N D|sure SH UH R|sugar SH UH1 G ER|ocean OW1 SH AX N|sorry S AA1 R IY|please P L IY Z|thank TH AE NG K|thanks TH AE NG K S|welcome W EH1 L K AX M|happy HH AE1 P IY|birthday B ER1 TH D EY|dear D IH R|friend F R EH N D|friends F R EH N D Z|minute M IH1 N AX T|hour AW R|hours AW R Z|year Y IH R|years Y IH R Z|city S IH1 T IY|pretty P R IH1 T IY|busy B IH1 Z IY|building B IH1 L D IH NG|listen L IH1 S AX N|castle K AE1 S AX L|answer AE1 N S ER|question K W EH1 S CH AX N|future F Y UW1 CH ER|nature N EY1 CH ER|picture P IH1 K CH ER|fire F AY R|wire W AY R|desire D IH Z AY1 R|quiet K W AY1 AX T|silence S AY1 L AX N S|violence V AY1 AX L AX N S|moon M UW N|stars S T AA R Z|star S T AA R|sky S K AY|ghost G OW S T|most M OW S T|both B OW TH|child CH AY L D|children CH IH1 L D R AX N|wild W AY L D|mind M AY N D|find F AY N D|kind K AY N D|old OW L D|cold K OW L D|gold G OW L D|hold HH OW L D|told T OW L D|soul S OW L|shoulder SH OW1 L D ER|control K AX N T R OW1 L|electric IH L EH1 K T R IH K|electricity IH L EH K T R IH1 S AX T IY|energy EH1 N ER JH IY|memory M EH1 M ER IY|remember R IH M EH1 M B ER|forget F ER G EH1 T|perfect P ER1 F AX K T|dance D AE N S|dancing D AE1 N S IH NG|angel EY1 N JH AX L|danger D EY1 N JH ER|strange S T R EY N JH|change CH EY N JH|orange AO1 R AX N JH|idea AY D IY1 AX|area EH1 R IY AX|real R IY L|really R IH1 L IY|create K R IY EY1 T|created K R IY EY1 T AX D|radio R EY1 D IY OW|video V IH1 D IY OW|piano P IY AE1 N OW|studio S T UW1 D IY OW|homebrew HH OW1 M B R UW|synth S IH N TH|data D EY1 T AX|cake K EY K|okay OW K EY1|ok OW K EY1|yes Y EH S|yeah Y AE|oh OW|ooh UW|ah AA|la L AA|hey HH EY|hi HH AY|mr M IH1 S T ER|mrs M IH1 S AX Z|into IH1 N T UW|onto AA1 N T UW|under AH1 N D ER|until AX N T IH1 L|upon AX P AA1 N|us AH S|use Y UW Z|used Y UW Z D|useful Y UW1 S F AX L|sew S OW|shoe SH UW|lose L UW Z|whole HH OW L|breakfast B R EH1 K F AX S T|weather W EH1 DH ER|together T AX G EH1 DH ER|color K AH1 L ER|colour K AH1 L ER|station S T EY1 SH AX N|subject S AH1 B JH EH K T|experiment IH K S P EH1 R AX M AX N T|laboratory L AE1 B R AX T AO R IY|disappointed D IH S AX P OY1 N T AX D|satisfaction S AE T AX S F AE1 K SH AX N|satisfied S AE1 T AX S F AY D|institute IH1 N S T AX T UW T|apparatus AE P ER AE1 T AX S|procedure P R AX S IY1 JH ER|patient P EY1 SH AX N T|patience P EY1 SH AX N S|doctor D AA1 K T ER|instrument IH1 N S T R AX M AX N T|i'm AY M|i'll AY L|i've AY V|i'd AY D|you're Y AO R|you'll Y UW L|you've Y UW V|it's IH T S|can't K AE N T|won't W OW N T|isn't IH1 Z AX N T|wasn't W AH1 Z AX N T|didn't D IH1 D AX N T|doesn't D AH1 Z AX N T|we're W IH R|they're DH EH R|that's DH AE T S|let's L EH T S|what's W AH T S|there's DH EH R Z|he's HH IY Z|she's SH IY Z`
  .split(/[|\n]/).map(l => { const [w, ...p] = l.trim().split(' '); return [w, p.join(' ')]; }));

const RULES = Object.fromEntries(Object.entries({
  a: `[a] =AX| [are] =AA R| [ar]o=AX R|[ar]#=EH R|^[as]#=EY S|[a]wa=AX|[aw]=AO| :[any]=EH N IY|[a]^+#=EY|#:[ally]=AX L IY| [al]#=AX L|[again]=AX G EH N|#:[ag]e=IH JH|[a]^+:#=AE| :[a]^+ =EY|[a]^%=EY| [arr]=AX R|[arr]=AE R| :[ar] =AA R|[ar] =ER|[ar]=AA R|[air]=EH R|[ai]=EY|[ay]=EY|[au]=AO|#:[al] =AX L|#:[als] =AX L Z|[alk]=AO K|[all]=AO L|[alt]=AO L T|[ald]=AO L D|[al]^=AE L| :[able]=EY B AX L|[able]=AX B AX L|[ang]+=EY N JH|[a]=AE`,
  b: ` [be]^#=B IH|[being]=B IY IH NG| [both] =B OW TH| [bus]#=B IH Z|[buil]=B IH L|[bb]=B|m[b] =|[b]=B`,
  c: ` [ch]^=K|^e[ch]=K|[ch]=CH| s[ci]#=S AY|[ci]a=SH|[ci]o=SH|[ci]en=SH|[c]+=S|[ck]=K|[com]%=K AH M|[cc]+=K S|[cc]=K|[c]=K`,
  d: `#:[ded] =D AX D|.e[d] =D|#:^e[d] =T| [de]^#=D IH| [do] =D UW| [does]=D AH Z| [doing]=D UW IH NG| [dow]=D AW|[du]a=JH UW|[dg]=JH|[dd]=D|[d]=D`,
  e: `#:[e] =|':^[e] =| :[e] =IY|#[ed] =D|#:[e]d =|[ev]er=EH V|[e]^%=IY|[eri]#=IY R IY|[eri]=EH R IH|#:[er]#=ER|[er]#=EH R|[er]=ER| [even]=IY V EH N|#:[e]w=|t[ew]=UW|s[ew]=UW|r[ew]=UW|d[ew]=UW|l[ew]=UW|z[ew]=UW|n[ew]=UW|j[ew]=UW|th[ew]=UW|ch[ew]=UW|sh[ew]=UW|[ew]=Y UW|[e]o=IY|#:&[es] =AX Z|#:[e]s =|#:[ely] =L IY|#:[ement]=M EH N T|[eful]=F AX L|[ee]=IY|[earn]=ER N| [ear]^=ER|[ead]=EH D|#:[ea] =IY AX|[ea]su=EH|[ear]=IH R|[ea]=IY|[eigh]=EY|[ei]=IY| [eye]=AY|[ey]=IY|[eu]=Y UW|[e]=EH`,
  f: `[ful]=F AX L|[ff]=F|[f]=F`,
  g: `[giv]=G IH V| [g]i^=G|[ge]t=G EH|su[gges]=G JH EH S|[gg]=G| b#[g]=G|[g]+=JH|[great]=G R EY T|#[gh]=|[gn] =N| [gn]=N|[g]=G`,
  h: ` [hav]=HH AE V| [here]=HH IH R| [hour]=AW ER|[how]=HH AW|[h]#=HH|[h]=`,
  i: ` [in]=IH N| [i] =AY| :[ind] =AY N D|[ier]=IY ER|#:r[ied] =IY D|[ied] =AY D|[ien]=IY EH N|[ie]t=AY EH| :[i]%=AY|[i]%=IY|[ie]=IY|[i]^+:#=IH|[ir]#=AY R|[iz]%=AY Z|[is]%=AY Z|[i]d%=AY|+^[i]^+=IH|[i]t%=AY|#:^[i]^+=IH|[i]^+=AY|[ir]=ER|[igh]=AY|[ild]=AY L D|[ign] =AY N|[ign]^=AY N|[ign]%=AY N|[ique]=IY K|[i]=IH`,
  j: `[j]=JH`, k: ` [k]n=|[kk]=K|[k]=K`,
  l: `[lo]c#=L OW|l[l]=|#:^[l]%=AX L|[lead]=L IY D|[l]=L`,
  m: `[mov]=M UW V|[mm]=M|[m]=M`,
  n: `e[ng]+=N JH|[ng]r=NG G|[ng]#=NG G|[ngl]%=NG G AX L|[ng]=NG|[nk]=NG K| [now] =N AW|[nn]=N|m[n] =|[n]=N`,
  o: `[of] =AX V|[orough]=ER OW|#:[or] =ER|#:[ors] =ER Z|[or]=AO R| [one]=W AH N|[ow]=OW| [over]=OW V ER|[ov]=AH V|[o]^%=OW|[o]^en=OW|[o]^i#=OW|[ol]d=OW L|[ought]=AO T|[ough]=AH F| [ou]=AW|h[ou]s#=AW|[ous]=AX S|[our]=AO R|[ould]=UH D|^[ou]^l=AH|[oup]=UW P|[ou]=AW|[oy]=OY|[oing]=OW IH NG|[oi]=OY|[oor]=AO R|[ook]=UH K|[ood]=UH D|[oo]=UW|[o]e=OW|[o] =OW|[oa]=OW| [only]=OW N L IY| [once]=W AH N S|[on't]=OW N T|c[o]n=AA|[o]ng=AO| :^[o]n=AH|i[on]=AX N|#:[on] =AX N|#^[on]=AX N|[o]st =OW|[of]^=AO F|[other]=AH DH ER|[oss] =AO S|#:^[om]=AX M|[o]=AA`,
  p: `[ph]=F|[peop]=P IY P|[pow]=P AW|[pp]=P|[p]=P`, q: `[quar]=K W AO R|[qu]=K W|[q]=K`,
  r: ` [re]^#=R IY|[rr]=R|[r]=R`,
  s: `[sh]=SH|#[sion]=ZH AX N|[some]=S AH M|#[sur]#=ZH ER|[sur]#=SH ER|#[su]#=ZH UW|#[ssu]#=SH UW|#[sed] =Z D|#[s]#=Z|[said]=S EH D|^[sion]=SH AX N|[s]s=|.[s] =Z|#:.e[s] =Z|#:^##[s] =Z|#:^#[s] =S|u[s] =S| :#[s] =Z| [sch]=S K|[s]c+=|#[sm]=Z M|#[sn]'=Z AX N|[s]=S`,
  t: ` [the] =DH AX|[to] =T UW|[that] =DH AE T| [this] =DH IH S| [they]=DH EY| [there]=DH EH R|[ther]=DH ER|[their]=DH EH R| [than] =DH AE N| [them] =DH EH M| [these] =DH IY Z| [then]=DH EH N|[through]=TH R UW|[those]=DH OW Z|[though] =DH OW| [thus]=DH AH S|[th]=TH|#:[ted] =T AX D|s[ti]#n=CH|[ti]o=SH|[ti]a=SH|[tien]=SH AX N|[tur]#=CH ER|[tu]a=CH UW| [two]=T UW|[tch]=CH|[tt]=T|[t]=T`,
  u: ` [un]i=Y UW N| [un]=AH N| [upon]=AX P AO N|t[ur]#=UH R|s[ur]#=UH R|r[ur]#=UH R|d[ur]#=UH R|l[ur]#=UH R|[ur]#=Y UH R|[ur]=ER|[u]^ =AH|[u]^^=AH|[uy]=AY| g[u]#=|g[u]%=|g[u]#=W|#n[u]=Y UW|t[u]=UW|s[u]=UW|r[u]=UW|d[u]=UW|l[u]=UW|[u]=Y UW`,
  v: `[view]=V Y UW|[v]=V`,
  w: ` [were]=W ER|[wa]s=W AA|[wa]t=W AA|[where]=W EH R|[what]=W AA T|[whol]=HH OW L|[who]=HH UW|[wh]=W|[war]=W AO R|[wor]^=W ER|[wr]=R|[w]=W`,
  x: ` [x]=Z|[x]=K S`,
  y: `[young]=Y AH NG| [you]=Y UW| [yes]=Y EH S| [y]=Y|#:^[y] =IY|#:^[y]i=IY| :[y] =AY| :[y]#=AY| :[y]^+:#=IH| :[y]^#=AY|[y]=IH`,
  z: `[zz]=Z|[z]=Z`,
}).map(([l, all]) => [l, all.split('|').map(rule => {
  const [, left, what, right, say] = rule.match(/^(.*?)\[(.+?)\](.*?)=(.*)$/);
  const re = s => [...s].map(c => ({ '#': '[aeiouy]+', ':': '[^aeiouy ]*', '^': '[^aeiouy ]', '.': '[bdvgjlmnrwz]', '+': '[eiy]', '%': '(?:er|e|es|ed|ing|ely)(?= |$)', '&': '(?:s|c|g|z|x|j|ch|sh)', ' ': ' ' }[c] ?? c)).join('');
  return { what, left: new RegExp(re(left) + '$'), right: new RegExp('^' + re(right)), say: say.trim() ? say.trim().split(' ') : [] };
})]));
function byRule(word) {
  const w = ` ${word} `, out = [];
  for (let i = 1; i < w.length - 1;) {
    const r = RULES[w[i]]?.find(r => w.startsWith(r.what, i) && r.left.test(w.slice(0, i)) && r.right.test(w.slice(i + r.what.length)));
    if (r) { out.push(...r.say); i += r.what.length; } else i++;
  }
  return out;
}
// endings on a word from the list: loves, walking, dreamed
function spelled(w) {
  if (Object.hasOwn(WORDS, w)) return WORDS[w].split(' ');
  const base = [[/^(.+)'s$/, 's'], [/^(.+)s$/, 's'], [/^(.+)ing$/, 'ing'], [/^(.+)ed$/, 'ed'], [/^(.+)ly$/, 'ly']];
  for (const [re, end] of base) {
    const b = w.match(re)?.[1]; if (!b || !Object.hasOwn(WORDS, b)) continue;
    const p = WORDS[b].split(' '), z = p.at(-1).replace(/\d/, ''), deaf = /^(P|T|K|F|TH|S|SH|CH)$/.test(z), hiss = /^(S|Z|SH|ZH|CH|JH)$/.test(z);
    return [...p, ...(end === 's' ? (hiss ? ['AX', 'Z'] : [deaf ? 'S' : 'Z']) : end === 'ing' ? ['IH', 'NG'] : end === 'ly' ? ['L', 'IY'] : /^[TD]$/.test(z) ? ['AX', 'D'] : [deaf ? 'T' : 'D'])];
  }
  return byRule(w);
}
const ONES = 'zero one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen'.split(' ');
const TEN = { 2: 'twenty', 3: 'thirty', 4: 'forty', 5: 'fifty', 6: 'sixty', 7: 'seventy', 8: 'eighty', 9: 'ninety' };
const number = n => (n < 20 ? ONES[n] : n < 100 ? TEN[Math.floor(n / 10)] + (n % 10 ? ' ' + ONES[n % 10] : '') : n < 1000 ? ONES[Math.floor(n / 100)] + ' hundred' + (n % 100 ? ' ' + number(n % 100) : '') : n < 1e6 ? number(Math.floor(n / 1000)) + ' thousand' + (n % 1000 ? ' ' + number(n % 1000) : '') : [...String(n)].map(d => ONES[d]).join(' '));

const PAIRS = /^((P|B|K|G|F) [LR]|(T|D|TH|SH) R|(T|D|K|G|TH|S) W|S [PTKMNLF]|(P|B|K|F|M|HH|V) Y|S P [LRY]|S T R|S K [RWLY])$/;
// sounds → [{ on, v, off, stress }]
export function syllables(phones) {
  const all = phones.map(p => p.toUpperCase().match(/^([A-Z]+)(\d?)$/)).filter(Boolean).map(([, p, s]) => ({ p, s: +s })).filter(({ p }) => isVowel(p) || Object.hasOwn(CONSONANTS, p)), out = []; let wait = [];
  for (const { p, s } of all) {
    if (!isVowel(p)) { wait.push(p); continue; }
    let on = wait;
    if (out.length) { let n = Math.min(1, wait.length); while (n < wait.length && n < 3 && PAIRS.test(wait.slice(-n - 1).join(' '))) n++; if (wait.at(-1) === 'NG') n = 0; on = n ? wait.slice(-n) : []; out.at(-1).off.push(...wait.slice(0, wait.length - n)); }
    out.push({ on, v: p, off: [], stress: s === 1 ? 1 : 0 }); wait = [];
  }
  if (out.length) out.at(-1).off.push(...wait); else if (wait.length) out.push({ on: wait, v: 'AX', off: [], stress: 1 });
  return out;
}
const PREFIX = /^(a[bcdfglmnprst]?|be|de|re|ex|en|un|in|im|con|com|pre|pro|dis|per|sur|for)(?=[^aeiou]*[aeiouy].*[^e])/;
function stressed(w, all) {
  if (all.length && !all.some(s => s.stress)) {
    let i = all.length > 1 && /(tion|sion|cian|ic|ical|ity)s?$/.test(w) ? Math.max(0, all.length - (/(ical|ity)s?$/.test(w) ? 3 : 2)) : all.length === 2 && PREFIX.test(w) ? 1 : 0;
    if (all[i].v === 'AX' && all.length > 1) i = all.findIndex(s => s.v !== 'AX'); all[Math.max(0, i)].stress = 1;
  }
  return all;
}
const SMALL = new Set('a an the to of and is are was were be am as or in on at for from with that than but if it its my your his her our we he she they you me us them can will would could should do does had has have been i\'m it\'s'.split(' '));
export const LONGEST = 400;
// a line → { words: [{ text, from, to (places in the line), end: '' | ',' | '.' | '?' | '!' }], syl: [{ on, v, off, stress, word, last, small } | { hold: true, word } (~) | { rest: true, word } (-)] }
const seen = new Map();
export function speech(line) {
  line = String(line ?? '').slice(0, LONGEST); if (seen.has(line)) return seen.get(line);
  const words = [], syl = [];
  for (const m of line.matchAll(/\[([^\]]*)\]|~+|(?<![^\s-])-+(?![^\s-])|[\p{L}\d]+(?:['’][\p{L}]+)*|([.,;:!?…\n]+)/gu)) {
    const text = m[0], at = { text, from: m.index, to: m.index + text.length, end: '' };
    if (m[2]) { if (words.length) words.at(-1).end = /\?/.test(text) ? '?' : /!/.test(text) ? '!' : /[.…\n]/.test(text) ? '.' : ','; continue; }
    if (text[0] === '~') { const word = words.push(at) - 1; for (const _ of text) syl.push({ hold: true, word }); continue; }
    if (text[0] === '-') { const word = words.push(at) - 1; for (const _ of text) syl.push({ rest: true, word }); continue; }
    const low = text.toLowerCase().replace(/’/g, "'").normalize('NFD').replace(/[\u0300-\u036f]/g, ''), parts = m[1] != null ? [m[1]] : /^\d+$/.test(low) ? number(+low).split(' ') : [low];
    const all = m[1] != null ? stressed('', syllables(m[1].split(/[\s-]+/))) : parts.flatMap(w => stressed(w, syllables(spelled(w))));
    if (!all.length) continue;
    const word = words.push(at) - 1; all.forEach((s, i) => syl.push({ ...s, word, part: [i, all.length], last: i === all.length - 1, small: SMALL.has(low) }));
  }
  const out = { words, syl }; if (seen.size > 60) seen.clear(); seen.set(line, out); return out;
}
