import test from 'node:test';
import assert from 'node:assert/strict';
import marketProxy from './market-proxy.js';

const {
  isValidSymbol,
  sanitizeYahooParams,
  buildYahooChartUrls,
  buildBinanceKlinesUrls,
} = marketProxy;

test('isValidSymbol accepts valid equity and index symbols and rejects unsafe inputs', () => {
  assert.equal(isValidSymbol('NVDA'), true);
  assert.equal(isValidSymbol('THYAO.IS'), true);
  assert.equal(isValidSymbol('BRK-B'), true);
  assert.equal(isValidSymbol('^GSPC'), true);
  assert.equal(isValidSymbol('../etc/passwd'), false);
  assert.equal(isValidSymbol('NVDA?foo=1'), false);
  assert.equal(isValidSymbol(''), false);
  assert.equal(isValidSymbol('NVDA/AAPL'), false);
});

test('sanitizeYahooParams falls back safely on unsupported intervals or ranges', () => {
  assert.deepEqual(sanitizeYahooParams('5m', '5d'), { interval: '5m', range: '5d' });
  assert.deepEqual(sanitizeYahooParams('99m', 'invalid'), { interval: '15m', range: '1mo' });
});

test('buildYahooChartUrls constructs allowlisted Yahoo Finance v8 chart endpoints', () => {
  const urls = buildYahooChartUrls('nvda', '15m', '1mo');
  assert.equal(urls.length, 2);
  assert.equal(
    urls[0],
    'https://query2.finance.yahoo.com/v8/finance/chart/NVDA?interval=15m&range=1mo&includePrePost=false'
  );
  assert.throws(() => buildYahooChartUrls('http://evil.com', '15m', '1mo'));
});

test('buildBinanceKlinesUrls validates crypto symbol and clamps limit', () => {
  const urls = buildBinanceKlinesUrls('btcusdt', '1h', 5000);
  assert.equal(urls.length, 2);
  assert.equal(
    urls[0],
    'https://data-api.binance.vision/api/v3/klines?symbol=BTCUSDT&interval=1h&limit=1000'
  );
  assert.throws(() => buildBinanceKlinesUrls('BTC/USDT', '1h', 300));
});
