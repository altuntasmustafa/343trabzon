'use strict';

const YAHOO_HOSTS = [
  'https://query2.finance.yahoo.com',
  'https://query1.finance.yahoo.com',
];

const BINANCE_HOSTS = [
  'https://data-api.binance.vision',
  'https://api.binance.com',
];

const ALLOWED_YAHOO_INTERVALS = new Set([
  '1m', '2m', '5m', '15m', '30m', '60m', '90m', '1h', '1d', '5d', '1wk', '1mo',
]);

const ALLOWED_YAHOO_RANGES = new Set([
  '1d', '5d', '1mo', '3mo', '6mo', '1y', '2y', '5y', '10y', 'ytd', 'max',
]);

const ALLOWED_BINANCE_INTERVALS = new Set([
  '1m', '3m', '5m', '15m', '30m', '1h', '2h', '4h', '6h', '8h', '12h', '1d', '3d', '1w',
]);

const SYMBOL_REGEX = /^[A-Za-z0-9._^=-]{1,20}$/;
const CRYPTO_SYMBOL_REGEX = /^[A-Z0-9]{2,20}$/;

function isValidSymbol(symbol) {
  if (typeof symbol !== 'string') return false;
  const trimmed = symbol.trim();
  if (!trimmed || trimmed.includes('..')) return false;
  return SYMBOL_REGEX.test(trimmed);
}

function sanitizeYahooParams(interval, range) {
  const safeInterval = ALLOWED_YAHOO_INTERVALS.has(interval) ? interval : '15m';
  const safeRange = ALLOWED_YAHOO_RANGES.has(range) ? range : '1mo';
  return { interval: safeInterval, range: safeRange };
}

function buildYahooChartUrls(symbol, interval, range) {
  const clean = typeof symbol === 'string' ? symbol.trim().toUpperCase() : '';
  if (!isValidSymbol(clean)) {
    throw new Error('Invalid ticker symbol');
  }
  const safe = sanitizeYahooParams(interval, range);
  return YAHOO_HOSTS.map(
    (host) =>
      `${host}/v8/finance/chart/${encodeURIComponent(clean)}?interval=${encodeURIComponent(safe.interval)}&range=${encodeURIComponent(safe.range)}&includePrePost=false`
  );
}

function buildBinanceKlinesUrls(symbol, interval, limit) {
  const clean = typeof symbol === 'string' ? symbol.trim().toUpperCase() : '';
  if (!CRYPTO_SYMBOL_REGEX.test(clean)) {
    throw new Error('Invalid crypto symbol');
  }
  const safeInterval = ALLOWED_BINANCE_INTERVALS.has(interval) ? interval : '15m';
  const parsedLimit = Number.parseInt(String(limit ?? '300'), 10);
  const safeLimit = Number.isFinite(parsedLimit)
    ? Math.max(10, Math.min(1000, parsedLimit))
    : 300;
  return BINANCE_HOSTS.map(
    (host) =>
      `${host}/api/v3/klines?symbol=${encodeURIComponent(clean)}&interval=${encodeURIComponent(safeInterval)}&limit=${safeLimit}`
  );
}

module.exports = {
  YAHOO_HOSTS,
  BINANCE_HOSTS,
  isValidSymbol,
  sanitizeYahooParams,
  buildYahooChartUrls,
  buildBinanceKlinesUrls,
};
