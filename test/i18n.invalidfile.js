// Run $ npm test
// Regression tests for issue #124: in dev mode a locale file that cannot be
// parsed must never be overwritten (translators would lose their work).
const assert = require('assert');
const fs = require('fs');
const os = require('os');
const path = require('path');
const I18n = require('../i18n');

describe('i18n-2 unparseable locale files', () => {
  let dir;
  const broken = '{ "Hello": "Hola", ';

  beforeEach(() => {
    I18n.localeCache = {};
    dir = fs.mkdtempSync(path.join(os.tmpdir(), 'i18n-invalid-'));
    fs.writeFileSync(path.join(dir, 'en.json'), broken, 'utf8');
  });

  afterEach(() => {
    fs.rmSync(dir, { recursive: true, force: true });
    I18n.localeCache = {};
  });

  it('keeps the broken file untouched when loading in dev mode', () => {
    const i18n = new I18n({ locales: ['en'], directory: dir, devMode: true });

    assert.ok(i18n);
    assert.equal(fs.readFileSync(path.join(dir, 'en.json'), 'utf8'), broken);
  });

  it('refuses to translate (and so to write) instead of overwriting in dev mode', () => {
    const i18n = new I18n({ locales: ['en'], directory: dir, devMode: true });

    assert.throws(() => i18n.__('New key'), /parse errors/);
    assert.equal(fs.readFileSync(path.join(dir, 'en.json'), 'utf8'), broken);
    assert.equal(fs.existsSync(path.join(dir, 'en.json.tmp')), false);
  });

  it('never writes the broken file in production mode', () => {
    const i18n = new I18n({ locales: ['en'], directory: dir, devMode: false });

    assert.equal(i18n.__('New key'), 'New key');
    assert.equal(fs.readFileSync(path.join(dir, 'en.json'), 'utf8'), broken);
  });

  it('still creates a missing locale file in dev mode', () => {
    fs.rmSync(path.join(dir, 'en.json'));
    const i18n = new I18n({ locales: ['en'], directory: dir, devMode: true });

    assert.equal(i18n.__('Hello'), 'Hello');
    assert.deepEqual(JSON.parse(fs.readFileSync(path.join(dir, 'en.json'), 'utf8')), { Hello: 'Hello' });
  });
});
