import { Server } from '@modelcontextprotocol/sdk/server/index.js';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import {
  CallToolRequestSchema,
  ListToolsRequestSchema,
} from '@modelcontextprotocol/sdk/types.js';

// Token prices (mock - in production fetch from API)
const PRICES = {
  ETH: 2500, WETH: 2500,
  BTC: 45000, WBTC: 45000,
  SOL: 100,
  USDC: 1, USDT: 1, DAI: 1,
};

const API_BASE = 'https://micronoise.vercel.app/api';

const server = new Server(
  {
    name: 'micronoise-swap',
    version: '1.0.0',
    description: 'Token swap via x402 payments on Base chain',
  },
  {
    capabilities: {
      tools: {},
    },
  }
);

// List available tools
server.setRequestHandler(ListToolsRequestSchema, async () => {
  return {
    tools: [
      {
        name: 'get_swap_quote',
        description: 'Get a quote for swapping one token for another',
        inputSchema: {
          type: 'object',
          properties: {
            fromToken: {
              type: 'string',
              description: 'Token to swap from (e.g., ETH, WETH, USDC, DAI)',
              enum: ['ETH', 'WETH', 'WBTC', 'SOL', 'USDC', 'USDT', 'DAI'],
            },
            toToken: {
              type: 'string',
              description: 'Token to receive (e.g., ETH, WETH, USDC, DAI)',
              enum: ['ETH', 'WETH', 'WBTC', 'SOL', 'USDC', 'USDT', 'DAI'],
            },
            amount: {
              type: 'number',
              description: 'Amount of fromToken to swap',
            },
          },
          required: ['fromToken', 'toToken', 'amount'],
        },
      },
      {
        name: 'execute_swap',
        description: 'Execute a token swap (returns payment request - pay 0.001 USDC to complete)',
        inputSchema: {
          type: 'object',
          properties: {
            fromToken: {
              type: 'string',
              description: 'Token to swap from',
              enum: ['ETH', 'WETH', 'WBTC', 'SOL', 'USDC', 'USDT', 'DAI'],
            },
            toToken: {
              type: 'string',
              description: 'Token to receive',
              enum: ['ETH', 'WETH', 'WBTC', 'SOL', 'USDC', 'USDT', 'DAI'],
            },
            amount: {
              type: 'number',
              description: 'Amount of fromToken to swap',
            },
            recipient: {
              type: 'string',
              description: 'Wallet address to receive tokens (optional)',
            },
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
            token: {
              type: 'string',
              description: 'Token symbol',
              enum: ['ETH', 'WETH', 'WBTC', 'SOL', 'USDC', 'USDT', 'DAI'],
            },
          },
          required: ['token'],
        },
      },
    ],
  };
});

// Handle tool calls
server.setRequestHandler(CallToolRequestSchema, async (request) => {
  const { name, arguments: args } = request.params;

  try {
    if (name === 'get_swap_quote') {
      const url = `${API_BASE}/swap/quote?from=${args.fromToken}&to=${args.toToken}&amount=${args.amount}`;
      const response = await fetch(url);
      const data = await response.json();
      
      return {
        content: [
          {
            type: 'text',
            text: JSON.stringify(data, null, 2),
          },
        ],
      };
    }

    if (name === 'execute_swap') {
      const url = `${API_BASE}/swap/execute?from=${args.fromToken}&to=${args.toToken}&amount=${args.amount}&recipient=${args.recipient || ''}`;
      const response = await fetch(url);
      
      if (response.status === 402) {
        const data = await response.json();
        return {
          content: [
            {
              type: 'text',
              text: `⚠️ Payment Required!\n\nPay ${data.accepts[0].amount} USDC to: ${data.accepts[0].payTo}\n\nThen retry the swap.`,
            },
          ],
        };
      }
      
      const data = await response.json();
      return {
        content: [
          {
            type: 'text',
            text: JSON.stringify(data, null, 2),
          },
        ],
      };
    }

    if (name === 'get_token_price') {
      const price = PRICES[args.token.toUpperCase()] || 'Unknown';
      return {
        content: [
          {
            type: 'text',
            text: `${args.token}: $${price} USD`,
          },
        ],
      };
    }

    return {
      content: [
        {
          type: 'text',
          text: `Unknown tool: ${name}`,
        },
      ],
    };
  } catch (error) {
    return {
      content: [
        {
          type: 'text',
          text: `Error: ${error.message}`,
        },
      ],
    };
  }
});

// Start the server
const transport = new StdioServerTransport();
await server.connect(transport);
