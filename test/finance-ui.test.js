'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');

test('finance dialog has only the explicitly approved six scopes and no operator identity permission', () => {
  const manifest = JSON.parse(fs.readFileSync('src/appsscript.json', 'utf8'));
  assert.deepEqual(manifest.oauthScopes.slice().sort(), [
    'https://www.googleapis.com/auth/drive',
    'https://www.googleapis.com/auth/spreadsheets',
    'https://www.googleapis.com/auth/script.external_request',
    'https://www.googleapis.com/auth/forms',
    'https://www.googleapis.com/auth/script.scriptapp',
    'https://www.googleapis.com/auth/script.container.ui'
  ].sort());
  assert.match(fs.readFileSync('src/FinanceUi.gs', 'utf8'), /showModalDialog/);
  for (const name of ['FinanceUi.gs', 'FinanceEntry.gs', 'ReceiptPacks.gs']) assert.doesNotMatch(fs.readFileSync('src/' + name, 'utf8'), /Session\.(getActiveUser|getEffectiveUser)/);
});
