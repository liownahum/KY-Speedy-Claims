'use strict';
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const { createHash } = require('node:crypto');

const root = path.resolve(__dirname, '..');
const pipeline = process.argv.includes('--pipeline');
const installer = process.argv.includes('--installer');
if (pipeline && installer) throw new Error('Choose --pipeline or --installer, not both.');
const destinationArg = process.argv.slice(2).find(arg => arg !== '--pipeline' && arg !== '--installer');
const destination = path.resolve(destinationArg || path.join(root, 'local', installer ? 'setup-workbook' : pipeline ? 'form-test' : 'live-test'));
const names = ['VoucherCore.js', 'ClaimCore.js', 'ClaimProcessor.js', 'ClaimRecovery.js', 'ReceiptPrintCore.js', 'Voucher.gs', 'Prototype.gs', 'ClaimStore.gs', 'ClaimFiles.gs', 'ClaimPipeline.gs', 'ClaimExports.gs', 'ClaimRecovery.gs', 'SetupWorkbook.gs', 'FinanceEntry.gs', 'ReceiptPacks.gs', 'FinanceUi.gs'];
const pdfLib = fs.readFileSync(path.join(root, 'vendor/pdf-lib-1.17.1.min.js'), 'utf8');
if (createHash('sha256').update(pdfLib).digest('hex') !== '0f9a5cad07941f0826586c94e089d89b918c46e5c17cf2d5a3c6f666e3bc694f') throw new Error('Pinned pdf-lib browser dependency changed. Review the dependency and its licence before building.');
let html = fs.readFileSync(path.join(root, 'src/FinanceUi.html'), 'utf8');
for (const [marker, code] of [['<!--KY_PDF_LIB-->', pdfLib], ['<!--KY_RECEIPT_RENDERER-->', fs.readFileSync(path.join(root, 'src/ReceiptPackRenderer.js'), 'utf8')]]) {
  if (!html.includes(marker)) throw new Error('Missing finance HTML asset marker: ' + marker);
  if (/<\/script/i.test(code)) throw new Error('Embedded browser asset contains a closing script tag.');
  html = html.replace(marker, () => '<script>' + code + '</script>');
}
const script = names.map(name => '// Source: src/' + name + '\n' + fs.readFileSync(path.join(root, 'src', name), 'utf8')).join('\n\n') + '\n\n// Offline finance dialog and pinned browser dependency.\nvar KY_FINANCE_HTML_ = ' + JSON.stringify(html) + ';';
const manifest = fs.readFileSync(path.join(root, 'src', 'appsscript.json'), 'utf8');
JSON.parse(manifest);
const fingerprint = createHash('sha256').update(script + '\n' + manifest).digest('hex');
const combined = '/* KY Speedy Claims ' + (installer ? 'setup-workbook' : 'manual live-test') + ' bundle. Source SHA-256: ' + fingerprint + ' */\n\n' + script;
new vm.Script(combined, { filename: 'Code.gs' });
fs.mkdirSync(destination, { recursive: true });
fs.writeFileSync(path.join(destination, 'Code.gs'), combined + '\n');
fs.writeFileSync(path.join(destination, 'appsscript.json'), manifest);
// Ship the linked handbook too, so standalone downloads have working local links.
fs.cpSync(path.join(root, 'docs'), path.join(destination, 'docs'), { recursive: true });
fs.cpSync(path.join(root, 'src'), path.join(destination, 'src'), { recursive: true });
fs.cpSync(path.join(root, 'vendor'), path.join(destination, 'vendor'), { recursive: true });
fs.copyFileSync(path.join(root, 'README.md'), path.join(destination, 'README.md'));
const guide = fs.readFileSync(path.join(root, 'docs', installer ? 'setup-workbook.md' : pipeline ? 'form-pipeline-test.md' : 'manual-test.md'), 'utf8');
fs.writeFileSync(path.join(destination, 'START-HERE.md'), guide.replace(/\]\(([^)]+)\)/g, (match, target) => {
  if (target.includes('://') || target.startsWith('#')) return match;
  return '](' + path.posix.normalize('docs/' + target) + ')';
}));
console.log('Built Code.gs, appsscript.json, and START-HERE.md. Source fingerprint: ' + fingerprint.slice(0, 12) + '.');
