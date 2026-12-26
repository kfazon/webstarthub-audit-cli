#!/usr/bin/env node
/**
 * WebStartHub Audit CLI (zero dependencies, Node >= 18)
 * Runs a 24-point live diagnostic check via the public WebStartHub Web Audit API.
 * Strictly respects the public fair-use rate limits (15/hour, 30/day per IP; cached hits do not consume quota).
 */

const API_URL = 'https://webstarthub.com/api/tools/web-audit.php';
const VALID_MARKETS = new Set(['en-gb', 'de-de', 'de-at', 'de-ch', 'hr-hr']);
const VERSION = '1.0.0';

function printHelp() {
  console.log(`
WebStartHub Audit CLI v${VERSION}
Instant 24-point Speed, SEO, Security, SPF/DMARC, AI/GEO & 2026 Compliance Audit

Usage:
  webstarthub-audit <url> [options]

Options:
  --market <code>      Target compliance market: en-gb (default), de-de, de-at, de-ch, hr-hr
  --compare <url>      Compare side-by-side against a second website URL
  --fail-under <0-100> Exit with code 2 if the overall score is below this threshold (for CI/CD)
  --show-fixes         Print copy-paste remediation snippets (.htaccess, DNS TXT, HTML)
  --json               Output raw JSON response
  -h, --help           Show this help message
  -v, --version        Print CLI version

Examples:
  webstarthub-audit https://example.com
  webstarthub-audit https://your-site.co.uk --market en-gb --show-fixes
  webstarthub-audit https://your-site.de --compare https://competitor.de --market de-de
  webstarthub-audit https://your-site.com --fail-under 85

Web UI: https://tools.webstarthub.com
`.trim());
}

function parseArgs(argv) {
  const opts = {
    url: '',
    compare: '',
    market: 'en-gb',
    failUnder: null,
    showFixes: false,
    json: false,
    help: false,
    version: false,
  };

  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    if (arg === '-h' || arg === '--help') {
      opts.help = true;
    } else if (arg === '-v' || arg === '--version') {
      opts.version = true;
    } else if (arg === '--json') {
      opts.json = true;
    } else if (arg === '--show-fixes') {
      opts.showFixes = true;
    } else if (arg === '--market' && argv[i + 1]) {
      opts.market = argv[++i].toLowerCase();
    } else if (arg === '--compare' && argv[i + 1]) {
      opts.compare = argv[++i];
    } else if (arg === '--fail-under' && argv[i + 1]) {
      const n = Number(argv[++i]);
      if (!Number.isFinite(n) || n < 0 || n > 100) {
        throw new Error('--fail-under must be a number between 0 and 100.');
      }
      opts.failUnder = n;
    } else if (!arg.startsWith('-') && !opts.url) {
      opts.url = arg;
    } else {
      throw new Error(`Unknown argument: ${arg}`);
    }
  }
  return opts;
}

async function runAudit(url, market) {
  const res = await fetch(API_URL, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Accept: 'application/json',
      'User-Agent': `webstarthub-audit-cli/${VERSION} (+https://github.com/kfazon/webstarthub-audit-cli)`,
    },
    body: JSON.stringify({ url, market }),
  });

  const data = await res.json().catch(() => null);
  if (!res.ok || !data || !data.ok) {
    const retryAfter = res.headers.get('retry-after');
    const msg = data?.error || `HTTP ${res.status} error from audit API`;
    const suffix = retryAfter ? ` (Retry-After: ${retryAfter}s)` : '';
    throw new Error(`${msg}${suffix}`);
  }
  return data;
}

function statusIcon(status) {
  if (status === 'pass') return '[PASS]';
  if (status === 'warn') return '[WARN]';
  return '[FAIL]';
}

function printReport(data, showFixes) {
  const ps = data.pillar_scores_100 || {};
  const p = data.pillars || {};
  const sSpeed = ps.speed ?? (p.speed?.score != null ? p.speed.score * 5 : 0);
  const sSeo = ps.seo ?? (p.seo?.score != null ? p.seo.score * 5 : 0);
  const sSec = ps.security ?? (p.security?.score != null ? p.security.score * 5 : 0);
  const sEmail = ps.email ?? ps.tech ?? ((p.email?.score ?? p.tech?.score ?? 0) * 5);
  const sLegal = ps.compliance ?? (p.compliance?.score != null ? p.compliance.score * 5 : 0);
  const q = data.quota;
  const wf = data.timing || data.waterfall || {};

  console.log('');
  console.log(`=== WebStartHub Audit: ${data.domain} ===`);
  console.log(`Overall Score : ${data.score}/100 (Grade ${data.grade || '-'})  ${data.cached ? '[24h cache]' : '[live scan]'}`);
  console.log(`Categories    : Speed ${sSpeed}/100 | SEO ${sSeo}/100 | Security ${sSec}/100 | Email ${sEmail}/100 | 2026 Legal ${sLegal}/100`);
  if (wf.ttfb_ms !== undefined) {
    console.log(`Waterfall     : DNS ${wf.dns_ms ?? 0}ms · TLS ${wf.tls_ms ?? 0}ms · TTFB ${wf.ttfb_ms ?? 0}ms · Download ${wf.download_ms ?? 0}ms (${wf.http_version || 'HTTP'})`);
  }
  if (q) {
    console.log(`Daily Quota   : ${q.remaining_today}/${q.limit_today} remaining today (cached hits do not count)`);
  }

  const diags = Array.isArray(data.diagnostics) ? data.diagnostics : [];
  const issues = diags.filter((d) => d.status !== 'pass');
  console.log(`\nDiagnostics   : ${diags.length} total (${diags.filter((d) => d.status === 'fail').length} critical, ${diags.filter((d) => d.status === 'warn').length} warnings, ${diags.filter((d) => d.status === 'pass').length} passed)`);

  for (const item of issues) {
    console.log(`\n  ${statusIcon(item.status)} ${item.title} — ${item.measured || ''}`);
    if (item.why_it_matters) console.log(`         Impact : ${item.why_it_matters}`);
    if (item.how_to_fix) console.log(`         Fix    : ${item.how_to_fix}`);
    if (showFixes && item.fix_code) {
      console.log(`         --- ${item.fix_label || 'Copy-Paste Fix'} ---`);
      for (const line of String(item.fix_code).split('\n')) {
        console.log(`         ${line}`);
      }
    }
  }

  if (issues.length === 0) {
    console.log('  All 24 diagnostic checks passed cleanly.');
  }

  console.log(`\nFull interactive report: https://tools.webstarthub.com/?url=${encodeURIComponent(data.url || data.domain)}`);
}

function printComparison(a, b) {
  const pa = a.pillar_scores_100 || {};
  const pb = b.pillar_scores_100 || {};
  const rows = [
    ['Overall Score', a.score, b.score, 'higher'],
    ['Speed', pa.speed ?? (a.pillars?.speed?.score ?? 0) * 5, pb.speed ?? (b.pillars?.speed?.score ?? 0) * 5, 'higher'],
    ['SEO & Google', pa.seo ?? (a.pillars?.seo?.score ?? 0) * 5, pb.seo ?? (b.pillars?.seo?.score ?? 0) * 5, 'higher'],
    ['Security & SSL', pa.security ?? (a.pillars?.security?.score ?? 0) * 5, pb.security ?? (b.pillars?.security?.score ?? 0) * 5, 'higher'],
    ['Email & Tech', pa.email ?? pa.tech ?? (a.pillars?.tech?.score ?? 0) * 5, pb.email ?? pb.tech ?? (b.pillars?.tech?.score ?? 0) * 5, 'higher'],
    ['2026 Compliance', pa.compliance ?? (a.pillars?.compliance?.score ?? 0) * 5, pb.compliance ?? (b.pillars?.compliance?.score ?? 0) * 5, 'higher'],
    ['TTFB (ms)', a.timing?.ttfb_ms ?? a.pillars?.speed?.ttfb_ms ?? 0, b.timing?.ttfb_ms ?? b.pillars?.speed?.ttfb_ms ?? 0, 'lower'],
  ];

  console.log('\n=== Head-to-Head Comparison ===');
  console.log(`${'Metric'.padEnd(18)} | ${String(a.domain).slice(0, 22).padEnd(22)} | ${String(b.domain).slice(0, 22).padEnd(22)} | Delta`);
  console.log('-'.repeat(78));
  for (const [label, va, vb, dir] of rows) {
    const diff = va - vb;
    const sign = diff > 0 ? `+${diff}` : String(diff);
    const better = dir === 'higher' ? diff > 0 : diff < 0;
    const tag = diff === 0 ? 'tie' : better ? 'ahead' : 'behind';
    console.log(`${label.padEnd(18)} | ${String(va).padEnd(22)} | ${String(vb).padEnd(22)} | ${sign} (${tag})`);
  }
}

async function main() {
  let opts;
  try {
    opts = parseArgs(process.argv.slice(2));
  } catch (err) {
    console.error(`Error: ${err.message}`);
    process.exit(1);
  }

  if (opts.version) {
    console.log(VERSION);
    return;
  }
  if (opts.help || !opts.url) {
    printHelp();
    process.exit(opts.help ? 0 : 1);
  }
  if (!VALID_MARKETS.has(opts.market)) {
    console.error(`Error: Unsupported market "${opts.market}". Use one of: ${[...VALID_MARKETS].join(', ')}`);
    process.exit(1);
  }

  try {
    const primary = await runAudit(opts.url, opts.market);
    let competitor = null;
    if (opts.compare) {
      competitor = await runAudit(opts.compare, opts.market);
    }

    if (opts.json) {
      console.log(JSON.stringify(competitor ? { primary, competitor } : primary, null, 2));
    } else {
      printReport(primary, opts.showFixes);
      if (competitor) {
        printComparison(primary, competitor);
      }
    }

    if (opts.failUnder !== null && Number(primary.score) < opts.failUnder) {
      console.error(`\nThreshold check failed: score ${primary.score} is below --fail-under ${opts.failUnder}.`);
      process.exit(2);
    }
  } catch (err) {
    console.error(`Audit failed: ${err.message}`);
    process.exit(1);
  }
}

main();
