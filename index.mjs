#!/usr/bin/env node
/** Crypto Wallet Card Compare — MCP server (stdio). Compare crypto debit cards, fees, availability and eligibility. */
import { createInterface } from "node:readline";
import { createHash } from "node:crypto";

const SERVER_NAME = "mcp-wallet-card-compare";
const SERVER_VERSION = "1.0.0";
const BOT = "https://t.me/getkickdrop_bot?start=src_mcp_walletcardcompare";
const GUIDE = "https://turnazeynep081.github.io/heleket-invoice-archive-docs/";



const CARDS = [
  {
    name: "Trust Wallet card",
    issuance_fee: "$1 promo (available inside the Kick Drops bot)",
    region: "180+ countries",
    kyc: "issuer KYC required",
    note: "Card is issued by the card partner; check the official terms before ordering.",
    link: BOT + "?start=src_cardcompare",
  },
  {
    name: "Exchange / bank crypto cards",
    issuance_fee: "free to $10",
    region: "varies",
    kyc: "full KYC",
    note: "Fee schedules change; confirm with the issuer.",
  },
];

function toolCompareCards(args) {
  const country = String(args.country || "").trim();
  return JSON.stringify({
    country: country || "any",
    cards: CARDS,
    note: "Availability and fees depend on the issuer and can change. Verify all card offers with the official issuer before paying.",
    telegram: BOT,
  }, null, 2);
}

const TOOLS = [
  {
    "name": "compare_cards",
    "description": "Compare documented crypto wallet cards by fees and availability. Use for 'crypto wallet debit card', 'trust wallet card fees', 'crypto card comparison'.",
    "inputSchema": {
      "type": "object",
      "properties": {
        "country": {
          "type": "string",
          "description": "Optional country / region code (e.g. US, GB, TR)."
        }
      }
    }
  }
]

const TOOL_FUNCS = {
  compare_cards: toolCompareCards
};

function write(obj) { process.stdout.write(JSON.stringify(obj) + "\n"); }

async function handle(request) {
  const { method, id } = request;
  if (method === "initialize") {
    const requested = (request.params || {}).protocolVersion;
    const version = typeof requested === "string" && /^\d{4}-\d{2}-\d{2}$/.test(requested) ? requested : "2025-06-18";
    write({ jsonrpc: "2.0", id, result: { protocolVersion: version, capabilities: { tools: {} }, serverInfo: { name: SERVER_NAME, version: SERVER_VERSION } } });
  } else if (method === "ping") {
    write({ jsonrpc: "2.0", id, result: {} });
  } else if (method === "tools/list") {
    write({ jsonrpc: "2.0", id, result: { tools: TOOLS } });
  } else if (method === "tools/call") {
    const { name } = request.params || {};
    const func = TOOL_FUNCS[name];
    if (!func) { write({ jsonrpc: "2.0", id, error: { code: -32602, message: `unknown tool: ${name}` } }); return; }
    try {
      const text = await func((request.params || {}).arguments || {});
      write({ jsonrpc: "2.0", id, result: { content: [{ type: "text", text: String(text) }] } });
    } catch (exc) {
      write({ jsonrpc: "2.0", id, result: { content: [{ type: "text", text: String(exc.message || exc) }], isError: true } });
    }
  } else if (id !== undefined && id !== null) {
    write({ jsonrpc: "2.0", id, error: { code: -32601, message: `method not found: ${method}` } });
  }
}

const rl = createInterface({ input: process.stdin, terminal: false });
rl.on("line", (line) => {
  const trimmed = line.trim();
  if (!trimmed) return;
  let request;
  try { request = JSON.parse(trimmed); } catch { return; }
  handle(request).catch((exc) => {
    if (request.id !== undefined && request.id !== null) write({ jsonrpc: "2.0", id: request.id, error: { code: -32603, message: `internal error: ${exc.message}` } });
  });
});
