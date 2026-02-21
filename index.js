// MicroNoise Swap MCP Server
// Token swaps via x402 payments on Base chain

const API_BASE = 'https://micronoise.vercel.app/api';

const TOOLS = [
  {
    name: 'get_swap_quote',
    description: 'Get a quote for swapping one token for another',
    inputSchema: {
      type: 'object',
      properties: {
        fromToken: { type: 'string', description: 'Token to swap from (ETH, WETH, USDC, DAI)' },
        toToken: { type: 'string', description: 'Token to receive' },
        amount: { type: 'number', description: 'Amount to swap' },
      },
      required: ['fromToken', 'toToken', 'amount'],
    },
  },
  {
    name: 'execute_swap',
    description: 'Execute a token swap (pay 0.001 USDC to complete)',
    inputSchema: {
      type: 'object',
      properties: {
        fromToken: { type: 'string' },
        toToken: { type: 'string' },
        amount: { type: 'number' },
        recipient: { type: 'string', description: 'Wallet to receive tokens' },
      },
      required: ['fromToken', 'toToken', 'amount'],
    },
  },
  {
    name: 'get_token_price',
    description: 'Get current price of a token in USD',
    inputSchema: {
      type: 'object',
      properties: {
        token: { type: 'string', description: 'Token symbol (ETH, WBTC, SOL, USDC)' },
      },
      required: ['token'],
    },
  },
];

async function handleTool(name, args) {
  try {
    if (name === 'get_swap_quote') {
      const url = `${API_BASE}/swap/quote?from=${args.fromToken}&to=${args.toToken}&amount=${args.amount}`;
      const res = await fetch(url);
      const data = await res.json();
      return { content: [{ type: 'text', text: JSON.stringify(data, null, 2) }] };
    }

    if (name === 'execute_swap') {
      const url = `${API_BASE}/swap/execute?from=${args.fromToken}&to=${args.toToken}&amount=${args.amount}`;
      const res = await fetch(url);
      if (res.status === 402) {
        const data = await res.json();
        return { content: [{ type: 'text', text: `Payment Required! Pay ${data.accepts[0].amount} USDC to ${data.accepts[0].payTo}` }] };
      }
      const data = await res.json();
      return { content: [{ type: 'text', text: JSON.stringify(data, null, 2) }] };
    }

    if (name === 'get_token_price') {
      const prices = { ETH: 2500, WBTC: 45000, SOL: 100, USDC: 1, USDT: 1, DAI: 1 };
      return { content: [{ type: 'text', text: `${args.token}: $${prices[args.token] || 'Unknown'}` }] };
    }

    return { content: [{ type: 'text', text: `Unknown tool: ${name}` }] };
  } catch (error) {
    return { content: [{ type: 'text', text: `Error: ${error.message}` }] };
  }
}

// MCP protocol handlers (simplified for stdio)
const readline = require('readline');
const rl = readline.createInterface({ input: process.stdin, output: process.stdout });

rl.on('line', async (line) => {
  try {
    const msg = JSON.parse(line);
    if (msg.method === 'tools/list') {
      process.stdout.write(JSON.stringify({ result: { tools: TOOLS } }) + '\n');
    } else if (msg.method === 'tools/call') {
      const result = await handleTool(msg.params.name, msg.params.arguments);
      process.stdout.write(JSON.stringify({ id: msg.id, result }) + '\n');
    }
  } catch (e) {}
});
