# Astral Protocol V2 Core

[![License](https://img.shields.io/badge/License-GPLv3-blue.svg)](https://www.gnu.org/licenses/gpl-3.0)

**Astral Protocol** is a decentralized exchange (DEX) protocol forked from Uniswap V2 with admin fee functionality. This allows the protocol to collect a configurable percentage of trading fees for protocol development and sustainability.

## 🌟 Key Features

- ✅ **Battle-tested Uniswap V2 codebase** - Built on proven, audited AMM technology
- 💰 **Admin fee collection** - Configurable protocol fees (default: 16% of trading fees)
- 🔧 **Minimal modifications** - Only fee collection added, core AMM logic unchanged
- 🌐 **Multi-chain support** - Deploy on Ethereum, BSC, Polygon, Arbitrum, Optimism, Base, and more
- 🛡️ **Audit-friendly** - Minimal changes mean existing Uniswap audits cover 99.9% of code

## 📊 Fee Structure

| Parameter | Default Value | Description |
|-----------|---------------|-------------|
| Trading Fee | 0.30% | Total fee per swap (unchanged from Uniswap V2) |
| Admin Fee % | 16% | Percentage of trading fee that goes to protocol |
| **Effective Admin Fee** | **0.048%** | 16% of 0.30% goes to protocol treasury |
| **Effective LP Fee** | **0.252%** | 84% of 0.30% goes to liquidity providers |

The admin fee percentage is adjustable by the protocol owner (0-100%).

## 🚀 Quick Start

### Installation

```bash
# Clone the repository
git clone https://github.com/astral-protocol/core-v2.git
cd core-v2

# Install dependencies
npm install
# or
yarn install
```

### Configuration

1. Copy the example environment file:
```bash
cp .env.example .env
```

2. Edit `.env` and add your configuration:
```env
PRIVATE_KEY=your_deployment_private_key
ETHEREUM_RPC=https://eth.llamarpc.com
ETHERSCAN_API_KEY=your_etherscan_api_key
```

### Compilation

```bash
yarn compile
```

### Testing

```bash
yarn test
```

### Deployment

Deploy to testnet (Sepolia):
```bash
yarn deploy:sepolia
```

Deploy to mainnet:
```bash
# Ethereum
yarn deploy:ethereum

# BSC
yarn deploy:bsc

# Polygon
yarn deploy:polygon

# Arbitrum
yarn deploy:arbitrum

# Optimism
yarn deploy:optimism

# Avalanche
yarn deploy:avalanche

# Base
yarn deploy:base
```

## 📝 Contract Addresses

### Ethereum Mainnet
```
Factory: [To be deployed]
Init Code Hash: [Generated on deployment]
```

### BSC
```
Factory: [To be deployed]
Init Code Hash: [Generated on deployment]
```

### Polygon
```
Factory: [To be deployed]
Init Code Hash: [Generated on deployment]
```

## 🔧 Admin Operations

### Monitor Accumulated Fees

```bash
FACTORY_ADDRESS=0x... yarn monitor-fees
```

### Collect Admin Fees

Collect fees from all pairs:
```bash
FACTORY_ADDRESS=0x... yarn collect-fees
```

### Update Admin Fee Percentage

Change the admin fee percentage (requires fee setter privileges):
```bash
FACTORY_ADDRESS=0x... NEW_FEE_PERCENT=20 yarn update-admin-fee
```

## 📖 Contract Architecture

### Core Contracts

1. **UniswapV2Factory** - Creates and manages trading pairs
   - Added: `adminFeePercent` parameter
   - Added: `setAdminFeePercent()` function

2. **UniswapV2Pair** - Individual trading pair contract
   - Added: `adminFees0` and `adminFees1` storage for accumulated fees
   - Added: `getAdminFees()` view function
   - Added: `collectAdminFees()` function
   - Modified: `swap()` to collect admin fees
   - Modified: `mint()`, `burn()`, `skim()`, `sync()` to account for admin fees

3. **Interfaces** - Updated to include new functions

### What Changed from Uniswap V2?

**Additions:**
- Admin fee collection mechanism in swap function
- Admin fee storage and retrieval functions
- Admin fee percentage configuration

**Unchanged:**
- Core AMM formula (x * y = k)
- Liquidity provision and removal logic
- Price oracle (TWAP) functionality
- Flash swap capability
- Router compatibility
- LP token mechanics

## 🔐 Security

### Audit Status

- **Base Code**: Uniswap V2 is extensively audited and battle-tested
- **Modifications**: Admin fee additions are minimal and isolated
- **Audit Coverage**: ~99.9% of code is covered by existing Uniswap audits
- **Custom Audit**: Recommended for production deployment

### Security Features

- ✅ No admin control over user funds or LP positions
- ✅ Admin fees only collected from trading fees, not LP deposits
- ✅ Fee percentage capped at 100% (maximum 0.3% of trade)
- ✅ Only fee setter can modify admin fee percentage
- ✅ All original Uniswap V2 security properties maintained

### Known Considerations

1. Admin fee percentage can be changed by fee setter - transparency recommended
2. Accumulated fees remain in pair contract until collected - no impact on trading
3. Fee collection is permissionless (anyone can trigger, fees go to designated address)

## 🛠️ Development

### Project Structure

```
.
├── contracts/           # Solidity contracts
│   ├── interfaces/     # Contract interfaces
│   ├── libraries/      # Utility libraries
│   └── test/          # Test contracts
├── scripts/            # Deployment and management scripts
├── test/              # Test suite
└── hardhat.config.js  # Hardhat configuration
```

### Running Tests

```bash
# Run all tests
yarn test

# Run specific test file
npx hardhat test test/UniswapV2Pair.spec.ts

# Run with gas reporting
REPORT_GAS=true yarn test
```

### Local Development

```bash
# Start local hardhat node
npx hardhat node

# Deploy to local node (in another terminal)
npx hardhat run scripts/deploy-v2.js --network localhost
```

## 🌐 Multi-Chain Deployment Strategy

1. **Testnet Deployment** - Deploy and test on Goerli/Sepolia
2. **Ethereum Mainnet** - Primary deployment
3. **L2s and Sidechains** - Deploy to Arbitrum, Optimism, Base, Polygon
4. **Alternative L1s** - Deploy to BSC, Avalanche, Fantom, etc.
5. **Frontend Update** - Update interface with new contract addresses

## 📚 Additional Resources

- [Uniswap V2 Documentation](https://docs.uniswap.org/protocol/V2/introduction)
- [Uniswap V2 Whitepaper](https://uniswap.org/whitepaper.pdf)
- [Complete Fork Guide](./ASTRAL_PROTOCOL_FORK_GUIDE.md)

## 🤝 Contributing

We welcome contributions! Please follow these steps:

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Add tests for new functionality
5. Submit a pull request

## 📄 License

This project is licensed under GPL-3.0-or-later - see the [LICENSE](./LICENSE) file for details.

Based on [Uniswap V2](https://github.com/Uniswap/uniswap-v2-core) with modifications for admin fee collection.

## ⚠️ Disclaimer

This software is provided "as is" without warranty of any kind. Use at your own risk. The developers assume no liability for any losses incurred through the use of this protocol.

---

**Built with ❤️ by Astral Protocol Team**

For questions and support, please open an issue on GitHub.
