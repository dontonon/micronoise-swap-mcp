# micronoise-swap-mcp

MCP server for token swaps via x402 payments on Base chain.

## Features

- **get_swap_quote** - Get swap quote (FREE)
- **execute_swap** - Execute swap (0.001 USDC fee via x402)
- **get_token_price** - Get token price in USD

## Installation

```bash
npm install micronoise-swap-mcp
```

## Usage with Claude Desktop

Add to your Claude Desktop config:

```json
{
  "mcpServers": {
    "micronoise-swap": {
      "command": "npx",
      "args": ["-y", "micronoise-swap-mcp"]
    }
  }
}
```

## Supported Tokens

- ETH, WETH
- WBTC
- SOL
- USDC, USDT, DAI

## API

- **Quote**: https://micronoise.vercel.app/api/swap/quote
- **Execute**: https://micronoise.vercel.app/api/swap/execute
- **Demo**: https://micronoise.vercel.app/swap

## License

MIT
