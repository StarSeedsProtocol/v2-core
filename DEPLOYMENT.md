# Deployment Guide - Astral Protocol Uniswap Fork

## Prerequisites

1. Node.js >= 10
2. Hardhat or Truffle (for deployment)
3. Admin/multisig wallet address
4. Sufficient ETH/gas for deployment

## Uniswap V2 Deployment

### Step 1: Prepare Environment

```bash
# Install dependencies
yarn install

# Compile contracts
yarn compile

# Run tests to verify
yarn test
```

### Step 2: Configure Deployment Script

Create `scripts/deploy-v2.js`:

```javascript
const hre = require("hardhat");

async function main() {
  const [deployer] = await hre.ethers.getSigners();
  console.log("Deploying with account:", deployer.address);

  // Replace with your admin address (use multisig for production)
  const ADMIN_ADDRESS = "0x..."; // Your admin/multisig address

  // Deploy Factory
  const UniswapV2Factory = await hre.ethers.getContractFactory("UniswapV2Factory");
  const factory = await UniswapV2Factory.deploy(ADMIN_ADDRESS);
  await factory.deployed();
  console.log("Factory deployed to:", factory.address);

  // Set admin fee recipient
  const tx1 = await factory.setAdminFeeTo(ADMIN_ADDRESS);
  await tx1.wait();
  console.log("Admin fee recipient set to:", ADMIN_ADDRESS);

  // Set admin fee (optional, defaults to 5 bps = 0.05%)
  const tx2 = await factory.setAdminFeeBps(5);
  await tx2.wait();
  console.log("Admin fee set to: 5 bps (0.05%)");

  console.log("\n=== Deployment Summary ===");
  console.log("Factory:", factory.address);
  console.log("Admin Address:", ADMIN_ADDRESS);
  console.log("Admin Fee: 5 bps (0.05%)");
  console.log("\nNext steps:");
  console.log("1. Verify contracts on block explorer");
  console.log("2. Test swap with admin fee collection");
  console.log("3. Update frontend/router to use new factory");
}

main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error(error);
    process.exit(1);
  });
```

### Step 3: Deploy to Network

#### Ethereum Mainnet

```bash
# Set network in hardhat.config.js
npx hardhat run scripts/deploy-v2.js --network mainnet
```

#### Polygon

```bash
npx hardhat run scripts/deploy-v2.js --network polygon
```

#### BSC

```bash
npx hardhat run scripts/deploy-v2.js --network bsc
```

#### Arbitrum

```bash
npx hardhat run scripts/deploy-v2.js --network arbitrum
```

### Step 4: Verify Contracts

```bash
# Verify Factory
npx hardhat verify --network mainnet <FACTORY_ADDRESS> <ADMIN_ADDRESS>
```

### Step 5: Post-Deployment Setup

1. **Verify Admin Settings**:
   ```solidity
   factory.feeToSetter() // Should be your admin address
   factory.adminFeeTo()  // Should be your admin address
   factory.adminFeeBps() // Should be 5 (or your chosen value)
   ```

2. **Test Swap**:
   - Create a test pair
   - Add liquidity
   - Perform a swap
   - Verify admin fee is collected correctly

3. **Update Router** (if using Uniswap router):
   - Deploy or update router to use new factory
   - Update frontend to use new router address

## Uniswap V3 Deployment

### Step 1: Get V3 Contracts

```bash
# Clone official V3 core contracts
git clone https://github.com/Uniswap/v3-core.git
cd v3-core

# Apply modifications from V3_MODIFICATIONS.md
```

### Step 2: Deploy Factory

```javascript
const hre = require("hardhat");

async function main() {
  const [deployer] = await hre.ethers.getSigners();
  const ADMIN_ADDRESS = "0x..."; // Your admin/multisig address

  // Deploy Factory
  const UniswapV3Factory = await hre.ethers.getContractFactory("UniswapV3Factory");
  const factory = await UniswapV3Factory.deploy();
  await factory.deployed();
  console.log("V3 Factory deployed to:", factory.address);

  // Set admin fee recipient
  await factory.setAdminFeeTo(ADMIN_ADDRESS);
  console.log("Admin fee recipient set");

  // Set admin fee (default: 500 bps = 5%)
  await factory.setAdminFeeBps(500);
  console.log("Admin fee set to: 500 bps (5%)");
}

main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error(error);
    process.exit(1);
  });
```

### Step 3: Deploy Pools

Pools are created automatically when users call `createPool()` on the factory.

## Multi-Chain Deployment Checklist

For each chain:

- [ ] Deploy Factory contract
- [ ] Set admin fee recipient (`setAdminFeeTo`)
- [ ] Set admin fee percentage (`setAdminFeeBps`)
- [ ] Verify contract on block explorer
- [ ] Test swap with admin fee collection
- [ ] Verify admin fees are sent to correct address
- [ ] Update documentation with contract addresses
- [ ] Set up monitoring for admin fee collection

## Configuration Values

### Recommended Admin Fees

**V2**:
- Default: 5 bps (0.05% of swap amount)
- Maximum: 10 bps (0.1% of swap amount)

**V3**:
- Default: 500 bps (5% of collected fees)
- Maximum: 1000 bps (10% of collected fees)

### Access Control

- **V2**: `feeToSetter` can modify admin settings
- **V3**: `owner` can modify admin settings
- **Recommendation**: Use multisig wallet for production

## Testing

### Local Testing

```bash
# Run all tests
yarn test

# Test specific contract
yarn test UniswapV2Factory.spec.ts
yarn test UniswapV2Pair.spec.ts
```

### Testnet Testing

1. Deploy to testnet (Goerli, Mumbai, etc.)
2. Test all functions:
   - Create pair/pool
   - Add liquidity
   - Swap tokens
   - Verify admin fee collection
   - Remove liquidity

## Monitoring

Set up monitoring for:
- Admin fee collection events
- Factory contract calls
- Large swaps
- Admin fee recipient balance

## Support

For issues:
1. Check [FORK_GUIDE.md](./FORK_GUIDE.md)
2. Review contract code comments
3. Check test files for usage examples
