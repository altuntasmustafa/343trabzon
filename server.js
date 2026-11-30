'use strict';

const express = require('express');
const path = require('path');
const {
  buildYahooChartUrls,
  buildBinanceKlinesUrls,
} = require('./lib/market-proxy');

const app = express();
const PORT = Number.parseInt(process.env.PORT || '3000', 10) || 3000;
const HOST = '0.0.0.0';

const WWW_DIR = path.join(__dirname, 'www');
const LIGHTWEIGHT_CHARTS_PATH = path.join(
  __dirname,
  'node_modules',
  'lightweight-charts',
  'dist',
  'lightweight-charts.standalone.production.js'
);

async function fetchJsonWithTimeout(url, headers, timeoutMs = 10000) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(url, { headers, signal: controller.signal });
    const text = await res.text();
    let json = null;
    try {
      json = JSON.parse(text);
    } catch (_) {
      // Non-JSON response
    }
    return { ok: res.ok, status: res.status, json, text };
  } finally {
    clearTimeout(timer);
  }
}

app.get('/lightweight-charts.js', (_req, res) => {
  res.sendFile(LIGHTWEIGHT_CHARTS_PATH);
});

app.get('/api/health', (_req, res) => {
  res.json({ status: 'ok' });
});

app.get('/api/yahoo/chart/:symbol', async (req, res) => {
  let urls;
  try {
    urls = buildYahooChartUrls(req.params.symbol, req.query.interval, req.query.range);
  } catch (err) {
    return res.status(400).json({ error: err.message || 'Invalid symbol' });
  }

  let lastStatus = 502;
  let lastError = 'Yahoo Finance unavailable';

  for (const url of urls) {
    try {
      const upstream = await fetchJsonWithTimeout(url, {
        'User-Agent':
          'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36',
        Accept: 'application/json',
      });
      if (upstream.ok && upstream.json) {
        return res.status(200).json(upstream.json);
      }
      lastStatus = upstream.status || 502;
      lastError = `Upstream HTTP ${lastStatus}`;
    } catch (err) {
      lastError = err && err.message ? err.message : 'Network error';
    }
  }

  return res.status(lastStatus >= 400 ? lastStatus : 502).json({
    error: lastError,
  });
});

app.get('/api/binance/klines', async (req, res) => {
  let urls;
  try {
    urls = buildBinanceKlinesUrls(req.query.symbol, req.query.interval, req.query.limit);
  } catch (err) {
    return res.status(400).json({ error: err.message || 'Invalid symbol' });
  }

  let lastStatus = 502;
  let lastError = 'Binance API unavailable';

  for (const url of urls) {
    try {
      const upstream = await fetchJsonWithTimeout(url, {
        Accept: 'application/json',
      });
      if (upstream.ok && upstream.json) {
        return res.status(200).json(upstream.json);
      }
      lastStatus = upstream.status || 502;
      lastError = `Upstream HTTP ${lastStatus}`;
    } catch (err) {
      lastError = err && err.message ? err.message : 'Network error';
    }
  }

  return res.status(lastStatus >= 400 ? lastStatus : 502).json({
    error: lastError,
  });
});

app.use(express.static(WWW_DIR));

app.use((req, res) => {
  if (req.method === 'GET' && !req.path.startsWith('/api/')) {
    return res.sendFile(path.join(WWW_DIR, 'index.html'));
  }
  return res.status(404).json({ error: 'Not found' });
});

app.listen(PORT, HOST, () => {
  console.log(`AI TradingView dev server running at http://${HOST}:${PORT}`);
});
