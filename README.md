# Astral Protocol - Uniswap V2 & V3 Fork

This repository contains Uniswap V2 and V3 forks with **admin fees** as the only modification. The implementation is audit-ready with minimal changes to the original Uniswap codebase.

## Features

- ✅ **Uniswap V2 Fork** with configurable admin fees
- ✅ **Uniswap V3 Fork** structure with admin fees
- ✅ **Multi-chain ready** (Ethereum, Polygon, BSC, Arbitrum, Optimism, etc.)
- ✅ **Minimal changes** - only admin fee collection added
- ✅ **Audit-ready** codebase

## Admin Fee Mechanism

### V2
- **Total Swap Fee**: 0.3% (30 bps)
- **Admin Fee**: Configurable (default: 0.05% = 5 bps)
- **LP Fee**: Remaining portion (default: 0.25% = 25 bps)

### V3
- **Swap Fee Tiers**: 0.05%, 0.3%, 1%
- **Admin Fee**: Configurable percentage of collected fees (default: 5%)
- **LP Fee**: Remaining portion (default: 95%)

## Quick Start

### Install Dependencies

```bash
yarn install
```

### Compile Contracts

```bash
yarn compile
```

### Run Tests

```bash
yarn test
```

## Deployment Guide

See [FORK_GUIDE.md](./FORK_GUIDE.md) for detailed deployment instructions.

### Quick Deployment (V2)

1. **Deploy Factory**:
   ```bash
   # Replace YOUR_ADMIN_ADDRESS with your admin/multisig address
   npx hardhat deploy --network mainnet --contract UniswapV2Factory --args [YOUR_ADMIN_ADDRESS]
   ```

2. **Set Admin Fee Recipient**:
   ```solidity
   factory.setAdminFeeTo(YOUR_ADMIN_ADDRESS);
   ```

3. **Set Admin Fee Percentage** (optional, defaults to 5 bps):
   ```solidity
   factory.setAdminFeeBps(5); // 0.05%
   ```

### Quick Deployment (V3)

See [V3_MODIFICATIONS.md](./V3_MODIFICATIONS.md) for V3 deployment instructions.

## Documentation

- **[FORK_GUIDE.md](./FORK_GUIDE.md)**: Comprehensive guide for forking Uniswap V2 & V3
- **[V3_MODIFICATIONS.md](./V3_MODIFICATIONS.md)**: Exact code modifications for V3 Pool contracts

## Contract Addresses

After deployment, update this section with your deployed contract addresses:

### V2 Contracts
- Factory: `TBD`
- Admin Fee Recipient: `TBD`

### V3 Contracts
- Factory: `TBD`
- Admin Fee Recipient: `TBD`

## Security

- Admin functions are protected by `feeToSetter` (V2) or `owner` (V3)
- Use multi-sig wallets for production deployments
- Admin fees are capped at reasonable levels (V2: max 1%, V3: max 10%)

## Multi-Chain Support

This fork works on all EVM-compatible chains:
- Ethereum Mainnet
- Polygon
- BSC (Binance Smart Chain)
- Arbitrum
- Optimism
- Avalanche
- Base
- And more...

## License

GPL-3.0-or-later
