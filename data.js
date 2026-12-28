// Reads the Google Sheet and Google Doc and turns them into the portal's data.
// Nothing here contains interview data. Rules you may want to edit are at the top.
(function (root) {
'use strict';

// 1. Domains. A "domain" column in the Sheet always wins; otherwise the first matching rule is used.
const DOMAINS = {an:'Data & BI Analytics',ba:'Business & Systems Analysis',cl:'Cloud, DevOps & Infrastructure',sw:'Software Engineering & QA',cy:'Cybersecurity',de:'Data Engineering & AI',he:'Healthcare & Clinical',pr:'Product, Projects & Commercial',op:'Supply Chain & Operations',fi:'Finance, Risk & Pricing',en:'Engineering & Manufacturing'};
const EXACT = {"software engineer, database reliability & performance": "sw", "business intelligence database developer": "an", "business intelligence developer": "an", "business intelligence developer ii": "an", "business reporting developer": "an", "associate power bi developer": "an", "bi analyst/developer": "an", "application/reports developer": "an", "enterprise analytics platform engineer (data analytics developer iv)": "de", "data analyst, supply chain": "an", "warehouse data analyst": "an", "finance data analyst ii": "an", "financial management data analyst": "an", "research data analyst": "an", "patient services data analyst": "an", "data analyst participant support operations & clinical operations": "an", "customer experience analyst": "an", "medical informaticist ii (hybrid) institute for informatics, data science and biostatistics": "he", "product owner, manufacturing vision & quality systems": "pr", "product owner, digital insights & martech ops": "pr", "technical product owner": "pr", "digital operations product owner": "pr", "software asset management business analyst": "ba", "devsecops engineer": "cl", "cctv, intruder and fire alarm engineer s, best rates, task security systems": "en", "it transportation systems analyst": "ba", "distribution systems analyst": "ba", "facilities management systems analyst dis req14188": "ba", "finance systems analyst": "ba", "business analyst financial systems": "ba", "business analyst, capacity management - pa residency": "ba", "business systems analyst workday time tracking & absence management": "ba", "junior business/systems analyst (product intelligence and customer procurement support)": "ba", "business analyst commercial insurance": "ba", "senior business analyst commercial p&c insurance (technical)": "ba", "loan servicing business analyst": "ba", "private markets business analyst alternative investments": "ba", "technology business analyst client data & aum reporting": "ba", "clinical systems analyst": "he", "mobile application developer react native / .net": "sw", "growth platform, marketing engineer": "sw", "consultant, data engineer": "de", "sap 4 hana analytics specialist ii": "an", "big data engineer": "de", "ai and application business analyst": "ba", "senior it specialist (cloud infrastructure and ai solutions specialist)": "cl", "senior specialist, intelligence platform databricks engineer": "de", "boston scientific - enterprise data platform architect": "de", "bmet cybersecurity specialist": "cy", "partner network support specialist": "pr", "robotics software engineer": "sw", "enterprise applications developer/analyst ii": "sw", "software developer java/c#": "sw", "analytics engineer, semantic layer": "de", "financial analyst, global digital ecommerce": "fi", "portfolio analyst": "fi", "geus/cybersecurity engineer": "cy", "asset data analyst": "an", "senior digital analytics": "an", "pricing analyst, revenue operations": "fi", "sales analyst ahold": "pr", "analyst, global procurement reporting & analytics": "an", "travel business analytics specialist": "an", "data analytics engineer": "de", "sre - security & compliance": "cl", "service delivery automation analyst": "op", "delivery coordinator (all genders)": "pr", "senior it and security specialist": "cy", "manufacturing test engineer shift based": "en", "implementation consultant": "pr", "transformation consultant, digital health": "he", "salesforce executive": "pr", "freshsales configuration designer": "pr", "education application analyst": "ba", "regulatory analyst remote": "fi", "pmo analyst": "pr", "software engineer, fleet management": "sw", "qa specialist": "sw", "benefit operations specialist": "op", "system performance analyst": "an", "production automation engineer": "en", "application engineer": "sw", "application support engineer": "cl", "business operations analyst procurement": "op", "uconn it sle data administrator": "an", "analyst, crm & systems integration": "ba", "senior endur coordinator and business analyst": "ba", "senior analyst it change management servicenow": "cl", "consultant, full stack developer": "sw", "staff, systems and infrastructure engineer, information security": "cy", "information analyst iii (us)": "an", "senior business analyst workflow configuration": "ba", "mroqc health informatics sr. analyst": "he", "digital delivery consultant, ism": "pr", "senior analyst, third party risk management": "cy", "travel security and intel analyst": "cy"};
const RULES = [["he", "340b|clinical|patient|ehr|health|payor|revenue cycle|revenue integrity|risk adjustment|risk coding|trauma|medical|biostat|iowa strong|veeva"], ["cy", "secur|cyber|red team|attackiq|iam\\b|identity|third party risk"], ["fi", "pricing|financ|fincrime|fp&a|chargeback|card services|private markets|portfolio analyst|loan|benefit operations|regulatory|commercial insurance|commercial p&c|endur|licensing associate"], ["de", "data engineer|big data|\\bai\\b|\\bml\\b|/ai|ml/|machine learn|data scientist|databricks|data platform|analytics engineer|behavior cloning|staff platform engineer data|sle data admin"], ["en", "gmp|calibration|manufactur|mechanical|process engineer|production automation|robotics|cctv|additive|marine|technical specialist packing|capacity planning engineer"], ["op", "supply|logistic|3pl|procurement|sourcing|warehouse|transport planner|freight|expedite|distribution|inventory|capacity|forecasting|workforce|delivery coordinator|facilities|travel sec|process improvement|process optim|business operations|program operations|service delivery"], ["sw", "software (engineer|develop)|developer(?!.*(bi|power|report))|full stack|front end|backend|qa |quality assurance|mobile app|react|programmer|application engineer|technical associate software|modeling and sim|marketing engineer|senior qa"], ["cl", "devops|cloud|sre\\b|site reliab|kubernetes|network|infrastructure|systems admin|datacenter|noc |support engineer|it support|collaboration engineer|ucaas|systems engineer|platform engineer|database admin|development operations|application support|it senior|it systems admin|automation engineer server|operations engineer|engineer datacenter|change management servicenow|database reliab"], ["ba", "business (systems?|/systems)|business analyst|systems? (analyst|integration|optim)|bus sys|it analyst|it business|application.*analyst|applications analyst|crm & systems|hris|hr analyst|software asset|technical (business|documentation)|consulting analyst|implementation consult|configuration|programmer|project management business|sap business"], ["an", "analyt|data analyst|insight|\\bbi\\b|business intell|reporting|reports|power bi|data|information analyst|digital analyst|system performance|informat"]].map(([d, p]) => [d, new RegExp(p, 'i')]);

// 2. Interview types: different spellings that mean the same thing.
const TYPES = {'hiring manager':'Hiring Manager','hiring_manager':'Hiring Manager','assessment based':'Assessment','assessment':'Assessment','technical':'Technical','leadership':'Leadership','behavioral':'Behavioral','behavioural':'Behavioral','cultural fit':'Cultural Fit'};

// 3. Kinds of gap, matched by keyword.
const THEMES = [["Mock scores and unfinished practice", "mock (score|perf|deliv|depth)|score ceiling|incomplete|completion|chat (prep|timing)|low .*mock"], ["Behavioural, leadership and executive answers", "behavio|leadership|executive|star\\b|star-|hiring manager|mentor|stakeholder"], ["Network and OT/ICS security", "\\bot\\b|ot/|ics|segmentation|routing|scada"], ["SQL and data modelling", "sql|star.?schema|data model|dimensional|cte"], ["Detection and alert tuning", "siem|alert|detection|false.positive|edr"], ["Power BI, DAX and reporting tools", "power bi|dax|excel|ssrs|tableau|reporting tool"], ["Kubernetes, containers and CI/CD", "kubernetes|container|ci/cd|crd|operator"], ["Industry or company context", "domain|industry|higher.ed|healthcare|e-commerce|company|insurance|context"], ["Statistics and quality methods", "spc|cp/cpk|gage|statistic|metrology|calibration|fmea"], ["JavaScript, frontend and coding", "javascript|react|frontend|front-end|coding|algorithm|next\\.js|typescript"]].map(([n, p]) => [n, new RegExp(p, 'i')]);

const tidy = s => String(s ?? '').replace(/[\u000b\n\r\t\u00a0]+/g, ' ').replace(/\s+/g, ' ').trim();
const plain = s => tidy(s).replace(/[<>"'&]/g, '');
const titleName = s => tidy(s).split(' ').map(w => w && (w === w.toUpperCase() && w.length > 3 ? w[0] + w.slice(1).toLowerCase() : w[0].toUpperCase() + w.slice(1))).join(' ');
function domainOf(role) {
  const l = tidy(role).toLowerCase();
  if (EXACT[l]) return EXACT[l];
  for (const [d, re] of RULES) if (re.test(l)) return d;
  return 'pr';
}
const MON = {jan:1,feb:2,mar:3,apr:4,may:5,jun:6,jul:7,aug:8,sep:9,oct:10,nov:11,dec:12}, two = n => String(n).padStart(2, '0');
function isoDate(s) {
  s = tidy(s); let m;
  if ((m = s.match(/\b(20\d\d)[-/.](\d{1,2})[-/.](\d{1,2})\b/))) return `${m[1]}-${two(m[2])}-${two(m[3])}`;
  if ((m = s.match(/\b(\d{1,2})(?:st|nd|rd|th)?[ -]([A-Za-z]{3})[a-z]*,?[ -](20\d\d)/)) && MON[m[2].toLowerCase()]) return `${m[3]}-${two(MON[m[2].toLowerCase()])}-${two(m[1])}`;
  if ((m = s.match(/\b([A-Za-z]{3})[a-z]* (\d{1,2}),? (20\d\d)/)) && MON[m[1].toLowerCase()]) return `${m[3]}-${two(MON[m[1].toLowerCase()])}-${two(m[2])}`;
  if ((m = s.match(/\b(\d{1,2})[/.](\d{1,2})[/.](20\d\d)\b/))) { let [, d, k, y] = m; if (+k > 12) [d, k] = [k, d]; return `${y}-${two(k)}-${two(d)}`; }
  return '';
}
const dayGap = (a, b) => a && b ? Math.abs(Date.parse(a) - Date.parse(b)) / 864e5 : 99;

/* ---------- Sheet ---------- */
function readSheet(json) {
  const grid = (json.sheets?.[0]?.data?.[0]?.rowData || []).map(r => (r.values || []).map(c => {
    const chip = (c.chipRuns || []).map(x => x.chip?.richLinkProperties?.uri).find(Boolean), run = (c.textFormatRuns || []).map(x => x.format?.link?.uri).find(Boolean);
    return {v: tidy(c.formattedValue), l: c.hyperlink || chip || run || (/^https?:/.test(c.formattedValue || '') ? tidy(c.formattedValue) : '')};
  }));
  const h = (grid[0] || []).map(c => c.v), find = (...n) => { for (const x of n) { let i = h.indexOf(x); if (i < 0) i = h.findIndex(y => y.toLowerCase() === x.toLowerCase()); if (i >= 0) return i; } return -1; };
  const C = {s: find('student_name', 'student', 'candidate', 'candidate name'), r: find('role'), c: find('client', 'company'), d: find('interview_date', 'date'), t: find('scenario_interview_type', 'interview_type', 'type'), m: find('remarks'), dom: find('domain'), done: find('Report'), by: find('Done By'), link: find('Report Link'), note: h.lastIndexOf('Remarks')};
  const miss = [['student_name', C.s], ['role', C.r], ['interview_date', C.d], ['scenario_interview_type', C.t]].filter(x => x[1] < 0).map(x => x[0]);
  if (miss.length) throw new Error('The first tab of the Sheet has no column named ' + miss.join(', ') + '.');
  const rows = [], names = Object.entries(DOMAINS);
  grid.slice(1).forEach((g, i) => {
    const v = k => C[k] >= 0 ? g[C[k]]?.v || '' : '';
    if (!v('s')) return;
    const role = tidy(v('r')) || 'Role not recorded', own = v('dom').toLowerCase(), dom = own && (names.find(([k, n]) => k === own || n.toLowerCase() === own)?.[0]) || domainOf(role), ty = v('t');
    const x = {n: i + 2, s: titleName(v('s')), r: role[0].toUpperCase() + role.slice(1), c: v('c'), d: isoDate(v('d')), t: TYPES[ty.toLowerCase()] || plain(ty) || 'Not recorded', dom, rd: /no matching/i.test(v('m')) ? 0 : 1};
    const tr = v('m').match(/id=(\d+)/); if (tr) x.tr = tr[1];
    if (v('by')) x.by = titleName(v('by'));
    if (C.note >= 0 && C.note !== C.m && g[C.note]?.v) x.note = g[C.note].v;
    x.link = (C.link >= 0 && g[C.link]?.l) || ''; x.done = /^done$/i.test(v('done'));
    rows.push(x);
  });
  return rows;
}

/* ---------- Doc ---------- */
const ID = /\b(?=[a-z0-9]*\d)(?=[a-z0-9]*[a-z])[a-z0-9]{22,26}\b/;
function clean(s) {
  s = tidy(s).replace(/\*\*/g, '');
  if (ID.test(s)) {
    s = s.replace(new RegExp(ID.source, 'g'), '\u0001')
      .replace(/\s*\((?:student ?ID|candidate ID|interviewId|ID)?:?\s*\u0001\)/gi, '')
      .replace(/\s*(?:linked to|linked ID|Requested ID|student ?Id|interview ?Id|ID|session)?s?:?\s*\u0001/gi, ' ')
      .replace(/\(\s*[,;:&]*\s*/g, '(').replace(/\s*[,;]?\s*\)/g, ')').replace(/\s*\(\)/g, '').replace(/\s+([,;.)])/g, '$1').replace(/([,;])(?:\s*[,;])+/g, '$1');
  }
  return tidy(s.replace(/\*(\w[^*]*)\*/g, '$1'));
}
const paraText = p => (p.elements || []).map(e => e.textRun?.content ?? e.richLink?.richLinkProperties?.title ?? e.person?.personProperties?.name ?? e.dateElement?.dateElementProperties?.displayText ?? '').join('');
const cellText = c => (c.content || []).map(x => x.paragraph ? paraText(x.paragraph) : '').join(' ');
function tabList(tabs, out = []) { for (const t of tabs || []) { out.push(t); tabList(t.childTabs, out); } return out; }
const HEAD = /^\d{1,2}\. (Candidate Details|Executive|Topic|Classification|Preparation|Which Prep|Key|Final Eval|Overall)/;
function blocksOf(tab) {
  const out = [];
  for (const el of tab.documentTab?.body?.content || []) {
    if (el.table) {
      let t = el.table.tableRows.map(r => r.tableCells.map(c => clean(cellText(c))));
      while (t.length && t[0].every(x => !x)) t = t.slice(1);
      if (!t.length) continue;
      // A first column that only numbers the rows (#, No., S.No) is not content.
      const nums = t.slice(1).map(r => r[0]);
      if (t[0].length > 2 && (/^(#|(s|sr|sl|q)?\.?\s*no\.?|number)$/i.test(t[0][0]) || (nums.length > 1 && nums.every(x => /^\d{1,2}[.)]?$/.test(x))))) t = t.map(r => r.slice(1));
      const keep = t[0].map((h, i) => i).filter(i => !/^(Record|Session|Mock|Candidate|Student|Interview) ID$/i.test(t[0][i]));
      t = t.map(r => keep.map(i => r[i] ?? '')).filter(r => !/^((Scheduled |Requested )?Interview|Candidate|Student) ID$/i.test(r[0]));
      if (t.length > 1) out.push(['t', ...t]);
    } else if (el.paragraph) {
      const s = clean(paraText(el.paragraph)).replace(/^[·•]\s*/, '');
      if (!s || s === '-' || /^(Candidate|Student|Record) ID:?/i.test(s)) continue;
      const st = el.paragraph.paragraphStyle?.namedStyleType || '';
      if (/^(HEADING|TITLE)/.test(st) || HEAD.test(s)) out.push(['h', s.replace(/^\d+(\.\d+)?\.?\s+/, '')]);
      else if (el.paragraph.bullet || /^\d+\.\s/.test(s)) out.push(['l', s.replace(/^\d+\.\s+/, '')]);
      else out.push(['p', s]);
    }
  }
  return out;
}
function status(x) {
  x = x.toLowerCase();
  if (/^under-/.test(x)) return 'p'; if (x.includes('not adequately')) return 'x';
  if (/cannot|not available|not verif|unverif|not determ|verify/.test(x)) return 'u';
  if (/missed|gap|not (covered|directly)|no match|unrelated|not aligned|mismatch|low\b/.test(x) && !/partial/.test(x)) return 'x';
  if (/partial|concept|related|moderate|some|limited/.test(x)) return 'p';
  if (/exact|direct|strong|high|match|align/.test(x)) return 'c';
  return 'u';
}
// "40–45%" -> [40,45]; ignores numbers that are completion or mock scores.
function pctOf(s) {
  const m = String(s || '').match(/(\d{1,3})(?:\.\d+)?\s*%?\s*(?:[–—-]|to)\s*(\d{1,3})(?:\.\d+)?\s*%/) || String(s || '').match(/(\d{1,3})(?:\.\d+)?\s*%/);
  const o = !m && String(s || '').match(/(?<![\d.\/])(\d{1,2}(?:\.\d+)?)\s*(?:\/|out of)\s*(10|5)(?![\d%\/])/i);
  if (o && +o[1] <= +o[2]) return [Math.round(o[1] / o[2] * 100)];
  if (!m) return null; const v = [+m[1], m[2] == null ? null : +m[2]].filter(x => x != null);
  return v.every(x => x <= 100) ? v : null;
}
const mid = a => a.reduce((x, y) => x + y, 0) / a.length, avg = a => a.length ? mid(a) : null;
const NEG = /\b(not|no|never|without|lacked)\b[^.;]{0,60}\b(cover\w*|drill\w*|test\w*|practi[cs]\w*|emphasi\w*|coverage|evidence|preparation|identified|relevant|tuning|specific|HR KPI)\b|^only generic|limited specific evidence|not assessed/i;
function sourceOf(text) {
  if (!text || /not available|unavailable|not supplied|not documented|no specific preparation/i.test(text)) return '?';
  let chat = false, mock = false, neg = false;
  for (const p of text.split(/(?<=[.;])\s+(?=[A-Z0-9])/)) {
    const c = /\b(scenario chats?|scenarios?:|chat msgs?|chat messages?|chats?\b|scenario prep)/i.test(p), m = /\bmocks?\b|\bQ\d+/i.test(p), n = NEG.test(p) && !/^(partially|lighter)/i.test(p);
    if (n) { neg = true; continue; }
    if (c) chat = true; if (m) mock = true;
    if (/\bboth\b/i.test(p) && !c && !m) chat = mock = true;
  }
  return chat && mock ? 'B' : chat ? 'C' : mock ? 'M' : neg ? 'N' : '?';
}
function typeIn(s) { s = String(s || '').toLowerCase(); return [['Hiring Manager', /hiring manager/], ['Technical', /technical/], ['Leadership', /leadership/], ['Behavioral', /behaviou?ral/], ['Cultural Fit', /cultur/], ['Assessment', /assessment/]].filter(x => x[1].test(s)).map(x => x[0]); }

// A tab normally holds one report. If a second report title appears further down, it starts another report.
function readTab(tab, docId) {
  const all = blocksOf(tab), cut = all.map((b, i) => i > 4 && b[0] === 'h' && /interview preparation .{0,20}report/i.test(b[1]) ? i : -1).filter(i => i > 0);
  return [0, ...cut].map((a, i) => readReport(tab, docId, all.slice(a, cut[i]), i)).filter(Boolean);
}
function readReport(tab, docId, B = blocksOf(tab), part = 0) {
  const id = tab.tabProperties?.tabId || '', title = part ? '' : tidy(tab.tabProperties?.title);
  if (B.length < 3) return null;
  const all = B.flatMap(b => b[0] === 't' ? b.slice(1).map(r => r.join(' | ')) : [b[1]]), text = all.join('\n');
  const F = {}; // label -> value
  for (const b of B) {
    if (b[0] === 't') for (const r of b.slice(1)) if (r.length === 2) F[r[0].toLowerCase()] ??= r[1];
    if (b[0] !== 't') { const m = b[1].match(/^([A-Z][A-Za-z /#-]{2,45}):\s*(.+)/); if (m) F[m[1].toLowerCase()] ??= m[2]; }
  }
  const f = re => { for (const k in F) if (re.test(k)) return F[k]; return ''; };
  const intro = B.slice(0, 5).filter(b => b[0] !== 't').map(b => b[1]).join(' ');
  const r = {id, doc: docId || '', title, name: f(/^candidate( name)?$/) || title.replace(/[–_(\d].*$/, '')};
  if (/^tab\b/i.test(r.name) || !r.name.trim()) r.name = (intro.match(/(?:—|–|-)\s*([A-Z][A-Za-z ]+?)(?:\s+Role:|$|\s+Interview)/) || [])[1] || title;
  r.name = titleName(r.name.replace(/\(.*$/, ''));
  r.role = f(/^(target |job )?(role|position)/) || (intro.match(/Role:\s*(.+?)\s+(?:Company|Client|Interview)/) || [])[1] || '';
  r.company = (f(/^(target )?(company|client)$/) || (intro.match(/Company:\s*(.+?)\s+(?:Interview|Role)/) || [])[1] || '').replace(/\s*\(.*$/, '');
  if (/^not |closest/i.test(r.company)) r.company = '';
  // "Company and role | DHL, Warehouse Data Analyst" and subtitle lines such as
  // "Role, Company · Cultural Fit interview, 20 October 2026" or "Hiring Manager Interview | Role | Company | Date"
  const pairCR = f(/^company (and|&) role/); if (pairCR) { const k = pairCR.indexOf(','); if (k > 0) { r.company = r.company || pairCR.slice(0, k).trim(); r.role = r.role || pairCR.slice(k + 1).trim(); } }
  const sub = B.slice(0, 4).map(b => b[0] === 't' ? '' : b[1]).find(x => /interview\s*(,|\|)/i.test(x) && isoDate(x)) || '', bits = sub.split(/\s*[|·]\s*/);
  if (bits.length >= 4 && /interview$/i.test(bits[0])) { r.role = r.role || bits[1]; r.company = r.company || bits[2]; }
  else if (bits.length >= 2 && !r.role) r.role = bits[0];
  r.round = f(/^(requested |scheduled )?(actual )?interview round|^interview type|^requested interview$|^interview date and round|^interview (and|&) (round|date)/) || (/interview/i.test(sub) ? bits.find(x => /interview/i.test(x)) : '') || (intro.match(/Interview Round:\s*(.+?)\s+(?:Target|Interview|Scheduled|Date)/) || [])[1] || '';
  r.dates = [...new Set(Object.keys(F).filter(k => /interview/.test(k) && /date|scheduled|^requested interview$/.test(k) && !/mock|chat|closest|transcript/.test(k)).concat(Object.keys(F).filter(k => /^(scheduled|target) (date|interview)|^date/.test(k))).map(k => isoDate(F[k])).concat(isoDate((intro.match(/Interview Date:\s*(.{6,20})/) || [])[1] || ''))
    .concat(isoDate(sub)).filter(Boolean))];
  r.trs = [...new Set([...text.matchAll(/#\s?(\d{3,5})\b/g)].map(m => m[1]))];

  // Overall match
  const lines = all.filter(l => /overall|combined|final assessment|estimated/i.test(l) && /effective|preparation/i.test(l));
  const pick = [/^overall preparation effectiveness\b/i, /^combined (preparation )?effectiveness\b/i, /^overall (preparation )?effectiveness\b/i, /^(final assessment|overall assessment)/i];
  r.eff = null;
  for (const re of pick) { for (const l of lines) if (re.test(l.replace(/^[-\s]+/, '')) && !/(cannot|0%)/.test(l)) { const p = pctOf(l.split(/coverage/i)[0].length > 40 ? l.split(/\(|coverage/i)[0] + ' ' + (pctOf(l.split(/\(|coverage/i)[0]) ? '' : l) : l); if (p) { r.eff = p; break; } } if (r.eff) break; }

  // Ratings table: chat and mock separately
  const want = typeIn(r.round)[0]; let ch = [], mk = [], cov = null, ce = null;
  for (const b of B) {
    if (b[0] !== 't') continue; const H = b[1];
    const usual = /^(Preparation )?(Activity|Component)/i.test(H[0]), find = re => H.findIndex((h, i) => i > 0 && re.test(h) && !/mock score|completion|recorded score/i.test(h));
    const ci = find(/cover/i); let ei = find(/effective/i); if (ei < 0) ei = find(/usefulness|helpfulness|rating|alignment score|match %|relevance/i);
    if (usual ? ci < 0 || ei < 0 : ei < 0 || !b.slice(2).some(x => /chat/i.test(x[0])) || !b.slice(2).some(x => /mock/i.test(x[0]))) continue;
    for (const row of b.slice(2)) {
      const n = row[0], c = (ci < 0 ? null : pctOf(row[ci])), e = pctOf(row[ei]);
      if (/combined|^overall/i.test(n)) { cov = c; ce = e; continue; }
      if (/recruiter|coding|system design|later|more (useful|effective)|contributed/i.test(n)) continue;
      const o = [c && mid(c), e && mid(e)];
      if (/chat/i.test(n)) ch.push(o); else if (/mock/i.test(n)) mk.push([...o, typeIn(n)]);
    }
  }
  const same = mk.filter(x => !x[2].length || x[2].includes(want)); if (same.length) mk = same;
  const pair = a => { const c = avg(a.map(x => x[0]).filter(x => x != null)), e = avg(a.map(x => x[1]).filter(x => x != null)); return c == null && e == null ? null : [c, e]; };
  r.ch = pair(ch); r.mk = pair(mk); r.cov = cov;
  if (!r.ch && !r.mk) { // written as bullets under a heading
    let k = ''; const o = {c: [null, null], m: [null, null]};
    for (const b of B) { const s = b[1]; if (b[0] === 't') continue; if (/^scenario chats?$/i.test(s)) k = 'c'; else if (/mock interview$/i.test(s)) k = 'm'; else if (k && /^topic coverage:/i.test(s)) o[k][0] = pctOf(s) && mid(pctOf(s)); else if (k && /^effectiveness:/i.test(s)) { o[k][1] = pctOf(s) && mid(pctOf(s)); k = ''; } }
    if (o.c[1] != null) r.ch = o.c; if (o.m[1] != null) r.mk = o.m;
  }
  if (!r.eff && ce) r.eff = ce;
  if (!r.eff) for (const l of all) { const m = /overall (preparation )?effectiveness|overall effectiveness/i.test(l) && pctOf(l.slice(l.search(/overall (preparation )?effectiveness|overall effectiveness/i))); if (m) { r.eff = m; break; } }

  if (!r.eff) for (const l of all) {
    if (/mock (interview )?(score|performance)|completion|target|\/100/i.test(l)) continue;
    const m = l.match(/(overall|combined|final|total)[^|:.]{0,60}(effective|alignment|match|readiness|coverage|rating|usefulness|preparation)[^|:.]{0,40}[|:–-]?/i), p = m && pctOf(l.slice(m.index));
    if (p) { r.eff = p; break; }
  }

  // "15% topic coverage / 34–42% effectiveness": the second number is the rating
  for (const l of lines) if (/^(overall|combined) (preparation )?effectiveness/i.test(l.replace(/^[-\s]+/, ''))) {
    const m = l.match(/coverage\W{0,6}[^|%\d]{0,12}(\d{1,3}(?:\s*[–-]\s*\d{1,3})?\s*%)\s*(?:activity |overall |preparation )?effectiveness/i), p = m && pctOf(m[1]);
    if (p) { r.eff = p; break; }
  }
  const notRated = all.some(l => /overall (preparation )?effectiveness/i.test(l) && /not rated/i.test(l)) || B.some(b => b[0] === 't' && /^prepar/i.test(b[1][0]) && b.slice(2).some(x => /^combined/i.test(x[0]) && x.slice(1, 3).every(y => /not rated/i.test(y))));
  if (notRated) r.eff = null;

  // Mock score: the row for this round if there is one, otherwise the score the report repeats most
  const cand = []; for (const l of all) if (/mock/i.test(l) && !/target|aim|at least|retake|\bto \d+[–-]\d+\+?\/100/i.test(l)) { const same_ = typeIn(l).includes(want); for (const m of l.matchAll(/(?<![\d.])(\d{1,3}(?:\.\d)?)(?:[–-](\d{1,3}))?\/100/g)) if (+m[1] <= 100) cand.push([m[2] ? [+m[1], +m[2]] : [+m[1]], same_]); }
  // Newer reports write "score 81" without /100
  if (!cand.length) for (const l of all) if (/mock/i.test(l) && !/target|aim|at least|threshold/i.test(l)) for (const m of l.matchAll(/\bscored?\b(?: of| was)?:?\s*(\d{2,3})\b(?!\s*(?:%|[–-]\s*\d))/gi)) if (+m[1] <= 100) cand.push([[+m[1]], typeIn(l).includes(want)]);
  const ofType = cand.filter(x => x[1]); if (ofType.length) cand.splice(0, cand.length, ...ofType);
  const tally = {}; cand.forEach(([v, s_]) => { const k = v.join(); tally[k] = (tally[k] || 0) + (s_ ? 1.5 : 1); });
  const best = Object.entries(tally).sort((a, b) => b[1] - a[1] || mid(b[0].split(',').map(Number)) - mid(a[0].split(',').map(Number)))[0];
  r.mock = best ? best[0].split(',').map(Number) : null;

  // Was there a real transcript to compare with?
  const ref = f(/transcript/), none = /not available|unavailable|not verified|no .{0,40}transcript/i;
  r.b = !r.eff && (notRated || none.test(ref) || /transcript[^.]{0,80}(is|was|are)? ?(not available|unavailable|missing|not verified|has not been verified)/i.test(text)) ? 'n' : /closest (available |matching |role)|against (transcript )?#\d+ only|vs\.? #\d+\)/i.test(text) ? 'c' : 'm';

  // Why a report has no rating: a similar transcript exists (it could be rated), no transcript, or no percentage found
  r.nr = r.eff ? '' : r.b !== 'n' ? 'blank' : /closest[^.|]{0,60}(transcript|#\d)|closest (available|matching|record)|reference only|provisional/i.test(text) ? 'close' : 'none';

  // Topics, gaps, strongest and weakest areas
  r.cm = []; // chat topic -> asked in the mock? y / p / n
  r.tp = []; r.gaps = []; r.cnt = {c: 0, p: 0, x: 0, u: 0};
  for (const b of B) {
    if (b[0] !== 't') continue; const H = b[1];
    if (/^(scenario )?chat topic/i.test(H[0])) {
      const k = H.findIndex(h => /in (the )?(ai )?mock|^mock coverage/i.test(h));
      if (k > 0) for (const row of b.slice(2)) { const v = /^part/i.test(row[k]) ? 'p' : /^yes/i.test(row[k]) ? 'y' : /^no\b/i.test(row[k]) ? 'n' : ''; if (v && row[0]) r.cm.push([row[0], v]); }
      continue;
    }
    const mi = H.length > 2 ? H.findIndex(h => /^(Match|Alignment|Classification)/i.test(h)) : -1;
    if (mi > 0 && !/Preparation Topic/i.test(H[0])) {
      const ev = H.map((h, i) => i).filter(i => i && i !== mi && /prepar|scenario|mock|coverage/i.test(H[i]) && !/^actual/i.test(H[i]));
      const pi = H.findIndex(h => /^practi[cs]ed in/i.test(h)), given = x => pi < 0 ? '' : /^both|chat (and|&|\+) mock/i.test(x) ? 'B' : /^(scenario )?chat/i.test(x) ? 'C' : /^(ai )?mock/i.test(x) ? 'M' : /^(neither|none|not practi)/i.test(x) ? 'N' : '';
      b[0] = 'm'; b.splice(1, 0, mi);
      for (const row of b.slice(3)) { const s = status(row[mi]); r.cnt[s]++; r.tp.push([row[0], given(row[pi]) || sourceOf(ev.map(i => /mock/i.test(H[i]) && !/chat|scenario/i.test(H[i]) && row[i] ? 'Mock: ' + row[i] : row[i]).join(' ')), s]); row.push(s); }
    } else {
      const gi = /^(Identified )?Gap/i.test(H[0]) ? 0 : /^priority/i.test(H[0]) && /^gap/i.test(H[1] || '') ? 1 : -1, both = /evidence/i.test(H[gi] || '');
      if (gi >= 0) for (const row of b.slice(2)) {
        let g = row[gi], m = row.length > gi + 2 ? row[gi + 1] : '';
        if (both) { const k = g.match(/^(.{4,70}?)(?::\s+|\s+\()(.+)$/); if (k) { g = k[1]; m = k[2].includes('(') ? k[2] : k[2].replace(/\)$/, ''); } }
        r.gaps.push({g, m, f: row[row.length - 1]});
      }
    }
  }
  // No Match Type column: use the first topic table that has a chat column and a mock column.
  if (!r.tp.length) for (const b of B) {
    if (b[0] !== 't' || !/topic/i.test(b[1][0])) continue;
    const c = b[1].findIndex((h, i) => i && /chat/i.test(h)), m = b[1].findIndex((h, i) => i && /mock/i.test(h)); if (c < 0 || m < 0) continue;
    const did = x => !!x && !/^(none|no\b|not (found|practi|covered))/i.test(x);
    for (const row of b.slice(2)) { const p = did(row[c]), q = did(row[m]); r.cnt.u++; r.tp.push([row[0].replace(/^T\d+\s+/, ''), p && q ? 'B' : p ? 'C' : q ? 'M' : 'N', 'u']); }
    break;
  }
  const under = re => { const i = B.findIndex(b => b[0] === 'h' && re.test(b[1])); if (i < 0) return ''; for (const b of B.slice(i + 1)) { if (b[0] === 'h') break; if (b[0] === 't') return b[2]?.[0] || ''; if (b[0] === 'l') return b[1].split(/[:.]/)[0]; } return ''; };
  const covered = B.filter(b => b[0] === 'm').flatMap(b => b.slice(3)).filter(x => x.at(-1) === 'c').map(x => x[0]);
  const real = x => /^(not (confirmed|rated|available|verified|assess)|cannot|unknown)/i.test(x) ? '' : x;
  r.best = real(f(/^strongest/)) || under(/strength/i) || covered.slice(0, 2).join('; ') || 'Not stated';
  r.gap = real(f(/^most important|^major preparation gap|^primary gap/)) || r.gaps[0]?.g || under(/gaps/i).replace(/^Gap \d+$/, '') || 'Not stated';
  const con = B.findLastIndex(b => b[0] !== 't' && b[0] !== 'm' && /overall conclusion|final conclusion|final assessment|overall evaluation|final evaluation|conclusion/i.test(b[1]));
  let v = con < 0 ? '' : B.slice(con).map(b => b[0] === 'p' ? b[1].replace(/^(Overall|Final) (Conclusion|Assessment)\s*:?\s*/i, '') : '').find(s => s.length > 40) || '';
  if (!v) v = B.filter(b => b[0] === 'p' && b[1].length > 60).at(-1)?.[1] || '';
  r.v = v.split(/(?<=[a-z)%]\.)\s+(?=[A-Z])/).slice(0, 2).join(' '); if (r.v.length > 330) r.v = r.v.slice(0, 320).replace(/\s\S*$/, '') + '…';
  // Process signals
  const chat = B.flatMap(b => b[0] === 't' ? b.slice(2).map(x => x.join(' ')) : b[0] === 'm' ? [] : [b[1]]).filter(l => /scenario chat/i.test(l) && !/earlier|later|previous|prior|remain|recommend/i.test(l)).flatMap(l => [...l.matchAll(/(\d{1,3}(?:\.\d+)?)%(?= ?(?:completion|completed|progress|recorded|\)|,|;|$| \|))/g)].map(m => +m[1])).filter(x => x > 0);
  r.late = (chat.length > 0 && Math.max(...chat) < 95) || /(completed|conducted|occurred|recorded)[^.]{0,60}\bafter the (actual |requested )?(\d+ \w+ )?interview|post-interview only|coverage was 0%/i.test(text);
  r.off = /unrelated .{0,60}(scenario|project)|(scenario|project|framing|context)[^.]{0,80}(instead of|rather than|diverged|unrelated)|(domain|topic|stack|industry) (mismatch|divergence)|mismatch between preparation|instead of (business|hospital|on-prem)|heavily (into|on|toward)[^.]{0,80}(rather than|instead of)/i.test(text) && (!r.eff || mid(r.eff) < 70);
  r.wrong = /no (dedicated |separate )?(hiring manager|hm|leadership|technical)[^.]{0,30} mock|did not complete a dedicated [^.]{0,30}mock|(hiring manager|leadership|technical)[^.|]{0,40}mock[^.|]{0,20}\| ?not (completed|recorded)|wrong mock category|no Leadership-type/i.test(text);
  r.body = B; if (r.body[0]?.[0] === 'h' && /interview preparation|report/i.test(r.body[0][1])) r.body = r.body.slice(1);
  return r;
}

/* ---------- Join ---------- */
const words = s => new Set(tidy(s).toLowerCase().replace(/[^a-z0-9 ]/g, ' ').split(' ').filter(w => w.length > 1));
const overlap = (a, b) => { const x = words(a), y = words(b); let n = 0; x.forEach(w => y.has(w) && n++); return n / Math.max(1, Math.min(x.size, y.size)); };
const tabId = u => (String(u || '').match(/[?&#]tab=(t\.[\w-]+)/) || [])[1] || '', docIn = u => (String(u || '').match(/\/document\/d\/([\w-]+)/) || [])[1] || '';
// Tab ids such as t.0 repeat in every Doc, so the Doc has to match too.
const sameTab = (u, r) => !!tabId(u) && tabId(u) === r.id && (!docIn(u) || !r.doc || docIn(u) === r.doc);
// docs: [{docId, tabs}, ...], or one Doc and its id
function build(sheetJson, docs, docId) {
  const list = Array.isArray(docs) ? docs : [{docId, tabs: docs.tabs}];
  const I = readSheet(sheetJson), reps = list.flatMap(d => tabList(d.tabs).flatMap(t => readTab(t, d.docId))), pairs = [];
  reps.forEach((r, ri) => I.forEach((x, xi) => {
    if (overlap(r.name, x.s) < .75) return;
    const role = overlap(r.role, x.r), types = typeIn(r.round), near = Math.min(99, ...r.dates.map(d => dayGap(d, x.d)));
    const co = r.company && x.c ? overlap(r.company, x.c) : null;
    if (co === 0 && role < .7) return; if (role < .4 && r.role) return;
    const linked = sameTab(x.link, r) || (x.tr && r.trs[0] === x.tr);
    if (types.length && !types.includes(x.t) && !linked) return;
    let p = role * 3 + (near === 0 ? 5 : near <= 2 ? 2 : near <= 7 ? 0 : -4) + (types[0] === x.t ? 3 : types.includes(x.t) ? 2 : -3) + (co ? 2 : co === 0 ? -4 : 0);
    if (x.tr && r.trs[0] === x.tr) p += 4; else if (x.tr && r.trs.includes(x.tr)) p += 1;
    if (sameTab(x.link, r)) p += 4; if (x.done || x.by) p += 1;
    if (p >= 6) pairs.push([p, ri, xi]);
  }));
  pairs.sort((a, b) => b[0] - a[0]);
  const ofR = {}, ofX = {}; for (const [, ri, xi] of pairs) if (ofR[ri] == null && ofX[xi] == null) { ofR[ri] = xi; ofX[xi] = ri; }
  const R = [], G = [];
  reps.forEach((r, i) => {
    const second = ofR[i] == null ? pairs.find(p => p[1] === i && p[0] >= 9)?.[2] : null, x = I[ofR[i] ?? second], alt = ofR[i] == null && second != null;
    const base = x ? {s: x.s, r: x.r, c: x.c || r.company, d: x.d, t: x.t, dom: x.dom, row: x.n, by: x.by || ''} : {s: r.name, r: r.role || 'Role not recorded', c: r.company, d: r.dates[0] || '', t: typeIn(r.round)[0] || 'Not recorded', dom: domainOf(r.role), row: null, by: ''};
    if (x && !x.c && r.company && !alt) { x.c = r.company; x.cx = 1; }
    if (x && !alt) x.rep = i;
    if (r.b === 'm' && x && r.dates.length && !r.dates.includes(x.d)) r.b = 'd'; else if (r.b === 'm' && r.dates.length > 1) r.b = 'd';
    if (!r.gaps.length) r.gaps = [{g: r.gap, m: '', f: ''}];
    r.gaps.forEach(g => G.push({rep: i, ...g, th: THEMES.map((t, k) => t[1].test(g.g + ' ' + g.m) ? k : -1).filter(k => k >= 0)}));
    const o = {id: i, ...base, link: `https://docs.google.com/document/d/${r.doc}/edit?tab=${r.id}`, tab: r.id};
    if (alt) o.alt = 1; for (const k of ['eff', 'cov', 'b', 'mock', 'best', 'gap', 'v', 'cnt', 'ch', 'mk', 'tp', 'cm', 'body', 'late', 'off', 'wrong', 'nr']) o[k] = r[k]; R.push(o);
  });
  I.forEach(x => { if (x.rep == null && (x.done || x.by)) x.note = (x.note ? x.note + '. ' : '') + (x.done ? 'Marked done, but no matching report was found in the document.' : 'A reviewer is assigned, but no matching report was found in the document.'); delete x.link; delete x.done; });
  return {I, R, G};
}
root.PortalData = {build, readReport, tabList, DOMAINS, THEMES: THEMES.map(t => t[0])};
})(typeof self !== 'undefined' ? self : globalThis);
