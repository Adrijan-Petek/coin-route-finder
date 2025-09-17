# Coin Route Finder

Have you spent years collecting random tokens in your wallet?  
Now it's over — this program scans your wallet, finds your coins, and shows you where you can sell them and for how much.

## Features
- Connect wallet (MetaMask / WalletConnect)
- Scan ERC-20 tokens & balances
- Fetch live USD prices (CoinGecko)
- Show best routes (via 1inch & Uniswap)
- One-click swap (approve + execute)

## Prerequisites
- Node.js 18.x or later
- A Web3 wallet (MetaMask, etc.)
- Some ETH on Ethereum mainnet for gas fees

## Installation

1. Clone the repository:
```bash
git clone <your-repo-url>
cd coin-route-finder
```

2. Install dependencies:
```bash
npm install
```

3. Run the development server:
```bash
npm run dev
```

4. Open [http://localhost:3000](http://localhost:3000) in your browser.

## Usage

1. Connect your wallet using the wallet button in the header.
2. Click "Scan Wallet" to scan your ERC-20 token balances.
3. View your tokens with current balances and USD values.
4. Click "Open Swap Modal" to swap tokens.
5. Select from and to tokens, enter amount, get quote, and execute swap.

## Architecture

### Services
- `tokenList.js`: Fetches Uniswap token list
- `onchain.js`: Gets ERC-20 balances
- `prices.js`: Fetches prices from CoinGecko
- `routeFinder.js`: Gets quotes and builds swap transactions from 1inch
- `swap.js`: Handles token approvals

### Components
- `TokenScanner`: Scans wallet for tokens with balances
- `SwapModal`: UI for swapping tokens

## API Keys
- CoinGecko: No API key required (free tier)
- 1inch: No API key required (free tier)

## Contributing
1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Run tests: `npm test`
5. Submit a pull request

## License
MIT
