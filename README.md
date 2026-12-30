# WebStartHub Website Audit — MCP Server, CLI & GitHub Action

[![WebStartHub MCP server on Glama](https://glama.ai/mcp/servers/kfazon/webstarthub-audit-cli/badge)](https://glama.ai/mcp/servers/kfazon/webstarthub-audit-cli)

Zero-dependency **MCP Server (Remote Streamable HTTP + Local stdio)**, **CLI**, and **GitHub Action** for instant **24-point website audits** covering **Speed (DNS/TLS/TTFB waterfall)**, **Google SEO**, **Security & SSL Headers**, **Email Trust (SPF / DMARC)**, **AI/GEO (`/llms.txt`)**, **1-on-1 competitor benchmarking**, and **2026 UK / DE / AT / CH / HR legal compliance** — with **1-click copy-paste remediation snippets** and **no login or API key required**.

- **Interactive Web App:** [tools.webstarthub.com](https://tools.webstarthub.com/)
- **Remote MCP Endpoint (Zero Install):** `https://webstarthub.com/api/tools/mcp.php`
- **Glama MCP Listing & Inspector:** [glama.ai/mcp/servers/kfazon/webstarthub-audit-cli](https://glama.ai/mcp/servers/kfazon/webstarthub-audit-cli) — browse all exposed tools, review quality grades, and test the server online with [MCP Inspector](https://glama.ai/mcp/inspector) before installing.
- **Official MCP Registry:** `io.github.kfazon/webstarthub-audit-cli`
- **Free Fair-Use Quota:** Up to **15 live scans/hour** and **30 live scans/day** per IP. Repeated checks served from the 24-hour cache do **not** consume daily quota.

---

## 1. Connect AI Agents via MCP (Claude, Cursor, Antigravity, Windsurf, Hermes)

### Option A — Remote Streamable HTTP MCP (Recommended, Zero Installation)

Point any MCP client that supports Streamable HTTP directly to:

```text
https://webstarthub.com/api/tools/mcp.php
```

Example MCP config (Cursor / Antigravity / Windsurf / Claude):

```json
{
  "mcpServers": {
    "webstarthub-audit": {
      "url": "https://webstarthub.com/api/tools/mcp.php"
    }
  }
}
```

### Option B — Local `stdio` MCP Server (Claude Desktop & Local Agents)

Requires Node.js >= 18, zero npm dependencies:

```bash
git clone https://github.com/kfazon/webstarthub-audit-cli.git
```

Add to your `claude_desktop_config.json` (or `.cursor/mcp.json`):

```json
{
  "mcpServers": {
    "webstarthub-audit": {
      "command": "node",
      "args": ["/absolute/path/to/webstarthub-audit-cli/bin/webstarthub-mcp.mjs"]
    }
  }
}
```

### Exposed MCP Tools (Compact, Low-Context Footprint)

| Tool | Purpose | Quota Usage |
| :--- | :--- | :--- |
| `audit_website(url, market?)` | 24-point Speed, SEO, Security/SSL, SPF/DMARC, AI/GEO & 2026 compliance audit with copy-paste fixes (`.htaccess`, DNS TXT, HTML) and visual report link. | 1 scan (0 if 24h cached) |
| `compare_websites(url, competitor_url, market?)` | 1-on-1 head-to-head benchmark across Overall Score, 5 categories, TTFB, and critical issues. | 2 scans (0 if cached) |
| `get_compliance_checklist(market?)` | Structured 2026 legal & accessibility checklist for `en-gb`, `de-de`, `de-at`, `de-ch`, or `hr-hr`. | 0 (served locally) |

---

## 2. What the 24-Point Audit Checks

1. **Speed & Network Waterfall:** Real DNS lookup, TLS handshake, TTFB, download time, HTTP/2 & HTTP/3 support, GZIP/Brotli compression, and HTML payload weight.
2. **SEO & Google Readiness:** `<title>` length, `<meta description>` length, single `H1` structure, canonical tag, OpenGraph tags, JSON-LD structured data, `robots.txt`, `sitemap.xml`, and `/llms.txt` AI discovery file.
3. **Security & SSL:** Valid HTTPS, HTTP→HTTPS redirect, HSTS, Content-Security-Policy (CSP), `X-Content-Type-Options`, `X-Frame-Options`, `Referrer-Policy`, and mobile viewport.
4. **Email Deliverability & Trust:** Live DNS checks for **SPF** and **DMARC** policies (`p=quarantine` / `p=reject` vs. missing or `p=none`), with ready-to-paste DNS TXT records.
5. **2026 Legal & Accessibility Readiness (5 Markets):**
   - `en-gb` — UK GDPR, PECR, Companies Act 2006, DMCCA readiness signals
   - `de-de` — § 5 DDG Impressum, DSGVO/TDDDG, BFSG accessibility signals
   - `de-at` — ECG/UGB Impressum, DSGVO/TKG 2021, BaFG signals
   - `de-ch` — Swiss `revDSG` & `UWG Art. 3 Abs. 1 lit. s` readiness
   - `hr-hr` — ZTD Art. 21, GDPR/AZOP, 2026 consumer protection & WCAG 2.1 AA signals

---

## 3. Command-Line Usage (CLI)

```bash
# Instant 24-point audit
node bin/webstarthub-audit.mjs https://example.com

# Show ready-to-paste .htaccess, DNS TXT & HTML fixes
node bin/webstarthub-audit.mjs https://your-site.co.uk --market en-gb --show-fixes

# Head-to-head comparison against a competitor
node bin/webstarthub-audit.mjs https://your-site.de --compare https://competitor.de --market de-de

# Fail CI/CD pipeline if overall score drops below 85
node bin/webstarthub-audit.mjs https://your-site.com --fail-under 85

# Raw JSON output
node bin/webstarthub-audit.mjs https://your-site.com --json
```

---

## 4. Use as a GitHub Action

```yaml
name: Post-Deploy Website Audit
on:
  workflow_dispatch:
  schedule:
    - cron: '0 8 * * 1'

jobs:
  audit:
    runs-on: ubuntu-latest
    steps:
      - name: Run WebStartHub 24-Point Audit
        uses: kfazon/webstarthub-audit-cli@main
        with:
          url: 'https://your-site.com'
          market: 'en-gb'
          fail-under: '85'
```

---

## 5. 1-Click Browser Bookmarklet

Create a new bookmark in Chrome, Firefox, Edge, or Safari and paste this one-liner as its URL. Click it on any website to open its full interactive audit instantly:

```javascript
javascript:window.open('https://tools.webstarthub.com/?url='+encodeURIComponent(location.href),'_blank','noopener');
```

---

## 6. Free Browser Tools Hub (9 Tools · Zero Uploads · Zero Login)

Alongside the Website Audit MCP & CLI, the [WebStartHub Free Tools Hub](https://webstarthub.com/en-gb/tools/) provides 9 free small-business utilities (localized for UK, DE, AT, CH & HR) — 8 of which run **100% client-side in your browser** with zero server uploads:

| Tool | What It Does | Direct Link |
| :--- | :--- | :--- |
| **Website Audit (0–100)** | 24-point Speed, SEO, SSL, SPF/DMARC, AI/GEO & 2026 compliance check + 1-on-1 compare | [Website Audit](https://webstarthub.com/en-gb/tools/website-audit/) |
| **E-Invoice XML & ZUGFeRD Viewer** | Local UBL 2.1, Peppol BIS 3.0, XRechnung CII & ZUGFeRD PDF viewer with A4 print & CSV export | [E-Invoice Viewer](https://webstarthub.com/en-gb/tools/ubl-einvoice-viewer/) |
| **2026 Statutory Disclosure Generator** | Market-isolated company disclosure templates (UK Companies Act, DE § 5 DDG, AT ECG, CH UWG, HR ZTD) | [Disclosure Generator](https://webstarthub.com/en-gb/tools/company-disclosure-generator/) |
| **Business Email Signature Generator** | 600px table inline-CSS dark-mode-safe HTML for Outlook, Gmail & Apple Mail (1-click rich copy) | [Email Signature](https://webstarthub.com/en-gb/tools/email-signature-generator/) |
| **WebP / JPEG / PNG Image Optimizer** | Local HTML5 Canvas batch resizer (up to 10 images) with 1600/1200/800px presets & 1-click `.ZIP` | [Image Optimizer](https://webstarthub.com/en-gb/tools/image-optimizer/) |
| **Website & Commission ROI Calculator** | 36-month agency vs. €0-upfront TCO and portal commission savings (0% direct bookings) | [ROI Calculator](https://webstarthub.com/en-gb/tools/website-roi-calculator/) |
| **Google SERP & Snippet Preview** | True pixel-width Google title (580 px) & description (920 px) simulator | [SERP Preview](https://webstarthub.com/en-gb/tools/google-serp-preview/) |
| **2026 Website Compliance Checklist** | Interactive jurisdiction-specific compliance checklist (UK, DE, AT, CH, HR) | [2026 Checklist](https://webstarthub.com/en-gb/tools/website-compliance-2026/) |
| **Business QR Code Generator** | Local SVG & PNG generator for EPC SEPA payments, Google Reviews cards & Guest Wi-Fi | [QR Generator](https://webstarthub.com/en-gb/tools/business-qr-generator/) |

---

## Fair Use & Security

- **Public URLs only:** Private IP ranges, loopback addresses, link-local metadata endpoints, and non-standard ports are strictly blocked (SSRF protection).
- **Server-side rate limits:** Enforced identically across Web UI, CLI, and MCP (`15/hour`, `30/day` per IP, max 4 concurrent live uncached scans, 512 KB HTML streaming cap).
- **Need a full site crawl?** Order a one-off Deep Audit (no subscription) at [tools.webstarthub.com](https://tools.webstarthub.com/#deep-audit): **Standard (€49, up to 50 pages + Desktop/Mobile Vision UX PDF + 3 rewritten Hero/Meta variants)** or **Pro (€99, up to 250 pages + 2-competitor PDF + 250-URL developer CSV export)**.

## License

MIT © [WebStartHub](https://webstarthub.com/en-gb/) / INMAR d.o.o.
