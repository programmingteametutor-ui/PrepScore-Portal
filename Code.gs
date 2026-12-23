/**
 * Sends the interview Sheet and report Doc to the portal.
 * Paste this into the Sheet: Extensions > Apps Script. See README.md.
 */
const DOC_LINK  = 'PASTE THE GOOGLE DOC LINK HERE';
const SITE_LINK = 'https://YOUR-USERNAME.github.io/interview-portal/';

/** Run this once. It prints the private team link in the execution log. */
function setup() {
  const store = PropertiesService.getScriptProperties();
  store.setProperty('SHEET', SpreadsheetApp.getActiveSpreadsheet().getId());
  if (!store.getProperty('KEY')) store.setProperty('KEY', makeKey_());
  readAll_(); // checks that both files can be read
  console.log('Everything works. Your private team link:\n' + SITE_LINK.replace(/[#?].*$/, '') + '#k-' + store.getProperty('KEY'));
}

/** Run this to cancel the old team link and make a new one. */
function newTeamLink() {
  PropertiesService.getScriptProperties().setProperty('KEY', makeKey_());
  setup();
}

function makeKey_() { return (Utilities.getUuid() + Utilities.getUuid()).replace(/-/g, '').slice(0, 48); }

function doGet() { return ContentService.createTextOutput('The portal data service is running.'); }

function doPost(e) {
  let out;
  try {
    const key = PropertiesService.getScriptProperties().getProperty('KEY');
    const sent = String(JSON.parse(e.postData.contents).key || '');
    out = key && sent === key ? readAll_() : {error: 'key'};
  } catch (err) {
    console.error(err);
    out = {error: 'read'};
  }
  return ContentService.createTextOutput(JSON.stringify(out)).setMimeType(ContentService.MimeType.JSON);
}

function readAll_() {
  const sheetId = PropertiesService.getScriptProperties().getProperty('SHEET');
  const docId = (DOC_LINK.match(/\/document\/d\/([\w-]{20,})/) || [])[1];
  if (!docId) throw new Error('DOC_LINK is not a Google Doc link.');
  const sheet = Sheets.Spreadsheets.get(sheetId, {ranges: ['A1:Z10000'], includeGridData: true,
    fields: 'sheets(data(rowData(values(formattedValue,hyperlink,chipRuns,textFormatRuns(format(link))))))'});
  const doc = Docs.Documents.get(docId, {includeTabsContent: true});
  return {sheet: sheet, doc: {tabs: (doc.tabs || []).map(slimTab_)}, docId: docId};
}

// Keeps only the words, headings, bullets and tables, so the page loads faster.
function slimTab_(t) {
  const body = (t.documentTab && t.documentTab.body && t.documentTab.body.content) || [];
  return {
    tabProperties: {tabId: t.tabProperties.tabId, title: t.tabProperties.title},
    documentTab: {body: {content: body.map(slimBlock_).filter(Boolean)}},
    childTabs: (t.childTabs || []).map(slimTab_)
  };
}
function slimBlock_(b) {
  if (b.paragraph) {
    const text = words_(b.paragraph);
    if (!text.trim()) return null;
    const p = {elements: [{textRun: {content: text}}], paragraphStyle: {namedStyleType: (b.paragraph.paragraphStyle || {}).namedStyleType}};
    if (b.paragraph.bullet) p.bullet = {};
    return {paragraph: p};
  }
  if (b.table) return {table: {tableRows: b.table.tableRows.map(r => ({tableCells: r.tableCells.map(c => ({content: [
    {paragraph: {elements: [{textRun: {content: (c.content || []).map(x => x.paragraph ? words_(x.paragraph) : '').join(' ')}}]}}]}))}))}};
  return null;
}
function words_(p) {
  return (p.elements || []).map(e =>
    e.textRun ? e.textRun.content :
    e.richLink && e.richLink.richLinkProperties ? e.richLink.richLinkProperties.title :
    e.person && e.person.personProperties ? e.person.personProperties.name :
    e.dateElement && e.dateElement.dateElementProperties ? e.dateElement.dateElementProperties.displayText : '').join('');
}
