// Single source for browser, Node and the generated section of Code.gs.
// The first label is also the option used in the assistant.
export var SERVICES_BY_CODE = {
  HL: ['Home Loans', 'Home Loan', 'Housing Loan'],
  PL: ['Personal Loans', 'Personal Loan'],
  BL: ['Business Loans', 'Business Loan'],
  LAP: ['Loan Against Property', 'LAP'],
  CA: ['CA Services', 'Chartered Accountant', 'CA & Accounting'],
  AC: ['Accounting Services', 'Accounting', 'Bookkeeping'],
  TX: ['Taxation and Financial Planning', 'Taxation Services', 'Taxation & Planning', 'Taxation Planning', 'Taxation', 'Income Tax', 'GST'],
  IW: ['Investment Services', 'Investment & Wealth', 'Investments', 'Investment', 'Wealth Management'],
  IS: ['Insurance Solutions', 'Insurance'],
  BR: ['Business Registration', 'Company Registration'],
  CC: ['Corporate Compliance'],
  AA: ['Audit & Assurance', 'Audit'],
  FP: ['Financial Planning'],
  CD: ['Credit & Debt Management', 'Debt Management', 'Credit Management'],
  CFA: ['Corporate Financial Consultancy', 'Corporate Financial Advisory', 'Corporate Consultancy'],
  GS: ['Government Schemes & Subsidies', 'Government Schemes', 'Subsidies'],
  GE: ['General Enquiry', 'Financial Consultancy']
};
export var MONTH_CODES = ['J','F','MR','AP','MY','JN','JL','AU','S','O','N','D'];
export var MONTHS = ['January','February','March','April','May','June','July','August','September','October','November','December'];
export var WORKFLOWS = {
  HL: ['Enquiry Received','Initial Consultation','Eligibility Assessment','Documents Requested','Documents Under Review','Application Processing','Awaiting Lender Decision','Service Completed'],
  TX: ['Enquiry Received','Initial Consultation','Information Collection','Document Review','Tax Preparation','Filing or Service Completion'],
  IS: ['Enquiry Received','Requirement Assessment','Plan Consultation','Application Processing','Awaiting Insurer Confirmation','Service Completed']
};
export function serviceCodeFor(service, category) {
  function normal(value) {
    return String(value || '').toLowerCase().replace(/&/g, ' and ').replace(/[^a-z0-9]+/g, ' ').trim();
  }
  function lookup(value) {
    var key = normal(value);
    return Object.keys(SERVICES_BY_CODE).find(function(code) {
      return SERVICES_BY_CODE[code].some(function(label) { return normal(label) === key; });
    });
  }
  return lookup(service) || lookup(category) || 'GE';
}

export function parseTrackingId(input) {
  if (typeof input !== 'string') return null;
  var id = input.trim().toUpperCase();
  var legacy = /^SA-([1-9]\d{3})(0[1-9]|1[0-2])-(?!0000$)(\d{4}|[1-9]\d{4,11})$/.exec(id);
  if (legacy) return { id: id, tab: MONTHS[Number(legacy[2])-1] + ' ' + legacy[1], code: '', sequence: Number(legacy[3]) };
  var match = /^SA-([A-Z]{3,5})(0[1-9]|[1-9]\d{1,11})-(\d{2})$/.exec(id);
  if (!match) return null;
  for (var code of Object.keys(SERVICES_BY_CODE)) {
    if (!match[1].startsWith(code)) continue;
    var month = MONTH_CODES.indexOf(match[1].slice(code.length));
    if (month >= 0) return { id: id, tab: MONTHS[month] + ' 20' + match[3], code: code, sequence: Number(match[2]) };
  }
  return null;
}
