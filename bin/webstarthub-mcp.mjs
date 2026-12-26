#!/usr/bin/env node
/**
 * WebStartHub Audit — Local stdio MCP Server (zero dependencies, Node >= 18)
 *
 * Implements the Model Context Protocol (JSON-RPC 2.0 over stdio) for Claude Desktop,
 * Cursor, Antigravity, Windsurf, Hermes, and any MCP-compatible AI agent.
 *
 * Tools exposed:
 *   - audit_website(url, market?)
 *   - compare_websites(url, competitor_url, market?)
 *   - get_compliance_checklist(market?)
 *
 * Strictly obeys the public fair-use rate limits (15/hour, 30/day per IP; cached hits free).
 */

import readline from 'node:readline';

const REMOTE_MCP_URL = 'https://webstarthub.com/api/tools/mcp.php';
const VERSION = '1.0.0';
const PROTOCOL_VERSION = '2025-06-18';
const SUPPORTED_PROTOCOLS = new Set(['2025-03-26', '2025-06-18', '2025-11-25']);

const LOCAL_CHECKLISTS = {
  'en-gb': {
    market: 'en-gb',
    jurisdiction: 'United Kingdom (2026)',
    statutes: ['UK GDPR & PECR', 'Companies Act 2006', 'DMCCA', 'Consumer Contracts Regulations 2013', 'Equality Act / WCAG 2.1 AA'],
    items: [
      'Clear company identity: registered name, company number, registered office address, and direct contact email.',
      'UK GDPR privacy notice and zero non-essential cookies before explicit opt-in consent (PECR).',
      'No drip pricing: all mandatory fees and delivery costs shown upfront (DMCCA).',
      'Clear subscription cancellation path and authentic-review compliance (DMCCA).',
      'WCAG 2.1 AA keyboard navigation, semantic headings, alt text, and contrast.',
    ],
  },
  'de-de': {
    market: 'de-de',
    jurisdiction: 'Germany (2026)',
    statutes: ['§ 5 DDG (Impressum)', 'DSGVO & TDDDG', 'BFSG (WCAG 2.1 AA)', '§ 356a BGB (Widerrufsbutton)', 'PAngV & GPSR'],
    items: [
      'Complete Impressum under § 5 DDG (legal name, street address, direct email/phone, register court/number).',
      'DSGVO/TDDDG privacy notice, self-hosted fonts, and zero pre-consent marketing cookies.',
      'BFSG accessibility readiness (WCAG 2.1 AA; micro-enterprise exemption < 10 staff & <= 2M EUR).',
      'Online withdrawal button (§ 356a BGB), 30-day lowest prior price on discounts (PAngV), and GPSR safety info.',
    ],
  },
  'de-at': {
    market: 'de-at',
    jurisdiction: 'Austria (2026)',
    statutes: ['ECG / UGB / GewO (WKO Impressum)', 'DSGVO & TKG 2021', 'BaFG (WCAG 2.1 AA)', '§ 13a FAGG', 'PrAG, KSchG & GPSR'],
    items: [
      'WKO-ready Impressum (legal name, Firmenbuchnummer, court, WKO membership, authority, street address, direct contact).',
      'DSGVO & TKG 2021 privacy policy with zero pre-consent marketing cookies and local fonts.',
      'BaFG accessibility compliance (WCAG 2.1 AA) for covered digital services and shops.',
      'Online withdrawal flow (§ 13a FAGG), 30-day lowest prior price (PrAG), and GPSR product safety details.',
    ],
  },
  'de-ch': {
    market: 'de-ch',
    jurisdiction: 'Switzerland (2026)',
    statutes: ['revDSG / nDSG', 'UWG Art. 3 Abs. 1 lit. s', 'PBV', 'Swiss orthography (ss, no eszett)'],
    items: [
      'Swiss Impressum under UWG Art. 3 Abs. 1 lit. s: full legal identity, physical street address, and direct email.',
      'revDSG-compliant Datenschutzerklaerung detailing controller, purposes, cross-border transfers, and rights.',
      'Transparent final pricing under PBV (clear CHF/EUR display and any mandatory fees upfront).',
      'Optional EU export module (DSGVO/GPSR) only when targeting EU consumers.',
    ],
  },
  'hr-hr': {
    market: 'hr-hr',
    jurisdiction: 'Croatia (2026)',
    statutes: ['ZTD Art. 21', 'GDPR & AZOP', 'NN 59/26 & NN 132/26', 'GPSR', 'ZPPI & WCAG 2.1 AA'],
    items: [
      'Mandatory ZTD Art. 21 company disclosure (legal name, address, court register, MBS/MBO, OIB, share capital, IBAN/bank, management).',
      'GDPR/AZOP privacy notice with zero cookies or strict opt-in consent before analytics/marketing.',
      'Mandatory 30-day lowest prior price displayed alongside discounted prices.',
      'Prominent online withdrawal button (effective 19 June 2026) and GPSR safety/manufacturer data for ecommerce.',
      'WCAG 2.1 AA accessibility readiness (plus ZPPI for public/municipal portals).',
    ],
  },
};

const TOOLS = [
  {
    name: 'audit_website',
    description:
      'Run a live 24-point website audit covering Speed (DNS/TLS/TTFB waterfall), Google SEO, Security & SSL headers, Email Trust (SPF/DMARC), AI/GEO (/llms.txt), and 2026 EU/DACH/UK compliance signals — including copy-paste remediation snippets (.htaccess, DNS TXT, HTML). Fair-use limit: 15/hour & 30/day per IP; 24h cached hits do not consume quota.',
    inputSchema: {
      type: 'object',
      properties: {
        url: {
          type: 'string',
          description: 'Public website URL to audit (e.g. "https://example.com"). Private IPs and localhost are blocked.',
        },
        market: {
          type: 'string',
          enum: ['en-gb', 'de-de', 'de-at', 'de-ch', 'hr-hr'],
          default: 'en-gb',
          description: 'Target compliance jurisdiction and language (default: en-gb).',
        },
      },
      required: ['url'],
      additionalProperties: false,
    },
    annotations: { readOnlyHint: true, openWorldHint: true },
  },
  {
    name: 'compare_websites',
    description:
      'Run a 1-on-1 head-to-head benchmark comparing two public websites across Overall Score, Speed, SEO, Security & SSL, Email Trust, 2026 Compliance, TTFB, and critical issue counts.',
    inputSchema: {
      type: 'object',
      properties: {
        url: { type: 'string', description: 'Primary public website URL.' },
        competitor_url: { type: 'string', description: 'Competitor public website URL to compare against.' },
        market: {
          type: 'string',
          enum: ['en-gb', 'de-de', 'de-at', 'de-ch', 'hr-hr'],
          default: 'en-gb',
          description: 'Target compliance jurisdiction and language (default: en-gb).',
        },
      },
      required: ['url', 'competitor_url'],
      additionalProperties: false,
    },
    annotations: { readOnlyHint: true, openWorldHint: true },
  },
  {
    name: 'get_compliance_checklist',
    description:
      'Return the structured 2026 website & ecommerce legal compliance checklist for UK, Germany, Austria, Switzerland, or Croatia. Served locally with zero network calls and zero quota usage.',
    inputSchema: {
      type: 'object',
      properties: {
        market: {
          type: 'string',
          enum: ['en-gb', 'de-de', 'de-at', 'de-ch', 'hr-hr'],
          default: 'en-gb',
          description: 'Jurisdiction code: en-gb, de-de, de-at, de-ch, or hr-hr.',
        },
      },
      additionalProperties: false,
    },
    annotations: { readOnlyHint: true, openWorldHint: false },
  },
];

function send(msg) {
  process.stdout.write(JSON.stringify(msg) + '\n');
}

async function forwardRemoteToolCall(id, name, args) {
  const res = await fetch(REMOTE_MCP_URL, {
    method: 'POST',
    signal: AbortSignal.timeout(25000),
    headers: {
      'Content-Type': 'application/json',
      Accept: 'application/json, text/event-stream',
      'User-Agent': `webstarthub-audit-mcp/${VERSION} (+https://github.com/kfazon/webstarthub-audit-cli)`,
    },
    body: JSON.stringify({
      jsonrpc: '2.0',
      id,
      method: 'tools/call',
      params: { name, arguments: args || {} },
    }),
  });

  const payload = await res.json().catch(() => null);
  if (!res.ok || !payload) {
    return {
      content: [{ type: 'text', text: `Upstream MCP error (HTTP ${res.status}).` }],
      isError: true,
    };
  }
  if (payload.error) {
    return {
      content: [{ type: 'text', text: payload.error.message || 'MCP tool error.' }],
      isError: true,
    };
  }
  return payload.result;
}

async function handleRequest(req) {
  const { id, method, params } = req;

  // Notifications have no "id" property at all
  if (!Object.prototype.hasOwnProperty.call(req, 'id')) {
    return;
  }
  if (id === null || (typeof id !== 'string' && typeof id !== 'number')) {
    send({ jsonrpc: '2.0', id: null, error: { code: -32600, message: 'Invalid JSON-RPC id.' } });
    return;
  }

  if (method === 'initialize') {
    const requested = String(params?.protocolVersion || '');
    const negotiated = SUPPORTED_PROTOCOLS.has(requested) ? requested : PROTOCOL_VERSION;
    send({
      jsonrpc: '2.0',
      id,
      result: {
        protocolVersion: negotiated,
        capabilities: { tools: { listChanged: false } },
        serverInfo: { name: 'webstarthub-audit-mcp', version: VERSION },
        instructions:
          'Use audit_website for a 24-point Speed/SEO/Security/Email/2026-Legal audit with copy-paste fixes, compare_websites for 1-on-1 competitor benchmarking, or get_compliance_checklist for 2026 UK/DE/AT/CH/HR rules.',
      },
    });
    return;
  }

  if (method === 'ping') {
    send({ jsonrpc: '2.0', id, result: {} });
    return;
  }

  if (method === 'tools/list') {
    send({ jsonrpc: '2.0', id, result: { tools: TOOLS } });
    return;
  }

  if (method === 'tools/call') {
    const toolName = String(params?.name || '');
    const args = params?.arguments && typeof params.arguments === 'object' ? params.arguments : {};

    if (toolName === 'get_compliance_checklist') {
      const m = String(args.market || 'en-gb').toLowerCase();
      const entry = {
        ...(LOCAL_CHECKLISTS[m] || LOCAL_CHECKLISTS['en-gb']),
        disclaimer:
          'Technical and structural readiness checklist only — not formal legal advice. Consult qualified local counsel for custom terms.',
        interactive_tool: 'https://tools.webstarthub.com/',
      };
      send({
        jsonrpc: '2.0',
        id,
        result: {
          content: [{ type: 'text', text: JSON.stringify(entry, null, 2) }],
          structuredContent: entry,
          isError: false,
        },
      });
      return;
    }

    if (toolName === 'audit_website' || toolName === 'compare_websites') {
      try {
        const result = await forwardRemoteToolCall(id, toolName, args);
        send({ jsonrpc: '2.0', id, result });
      } catch (err) {
        send({
          jsonrpc: '2.0',
          id,
          result: {
            content: [{ type: 'text', text: `Request failed: ${err.message}` }],
            isError: true,
          },
        });
      }
      return;
    }

    send({
      jsonrpc: '2.0',
      id,
      error: { code: -32602, message: `Unknown tool: ${toolName}` },
    });
    return;
  }

  send({
    jsonrpc: '2.0',
    id,
    error: { code: -32601, message: `Method not found: ${method}` },
  });
}

const rl = readline.createInterface({ input: process.stdin, crlfDelay: Infinity });
rl.on('line', (line) => {
  const trimmed = line.trim();
  if (!trimmed) return;
  let parsed;
  try {
    parsed = JSON.parse(trimmed);
  } catch {
    send({ jsonrpc: '2.0', id: null, error: { code: -32700, message: 'Parse error' } });
    return;
  }
  handleRequest(parsed).catch((err) => {
    if (parsed && parsed.id !== undefined && parsed.id !== null) {
      send({ jsonrpc: '2.0', id: parsed.id, error: { code: -32603, message: err.message } });
    }
  });
});
