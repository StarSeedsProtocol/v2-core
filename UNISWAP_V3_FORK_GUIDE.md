# Astral Protocol - Uniswap V3 Fork Guide

This guide provides exact instructions for forking Uniswap V3 with admin fee functionality.

## Overview

Uniswap V3 is more complex than V2 due to concentrated liquidity. The fork strategy is similar but requires modifications in different locations.

## Architecture Differences

| Feature | V2 | V3 |
|---------|----|----|
| Liquidity | Uniform across price range | Concentrated in specific ranges |
| Fee Tiers | Single (0.3%) | Multiple (0.05%, 0.3%, 1%) |
| Positions | Fungible LP tokens | Non-fungible positions (NFTs) |
| Admin Fee Collection | On swap | On swap |

## Step-by-Step Fork Instructions

### 1. Clone Uniswap V3 Core

```bash
git clone https://github.com/Uniswap/v3-core.git astral-v3-core
cd astral-v3-core
npm install
```

### 2. Modify Factory Contract

**File:** `contracts/UniswapV3Factory.sol`

Add admin fee parameter after the `owner` variable:

```solidity
// Around line 30, after owner declaration
address public override owner;
uint8 public adminFeePercent = 16; // 16% of protocol fees

// Add new function (around line 100)
function setAdminFeePercent(uint8 _adminFeePercent) external {
    require(msg.sender == owner);
    require(_adminFeePercent <= 100, 'Invalid fee percent');
    adminFeePercent = _adminFeePercent;
    emit AdminFeePercentChanged(_adminFeePercent);
}

// Add event at the top with other events
event AdminFeePercentChanged(uint8 adminFeePercent);
```

**Update Interface:** `contracts/interfaces/IUniswapV3Factory.sol`

```solidity
// Add to interface
function adminFeePercent() external view returns (uint8);
function setAdminFeePercent(uint8 _adminFeePercent) external;
```

### 3. Modify Pool Contract

**File:** `contracts/UniswapV3Pool.sol`

The V3 pool already has protocol fee collection built-in. We need to add admin fee on top of it.

**Add storage variables** (around line 60):

```solidity
uint128 private adminFeesToken0;
uint128 private adminFeesToken1;
```

**Modify swap function** to collect admin fees (around line 640-680):

```solidity
// Inside the swap function, after protocol fee calculation
if (state.protocolFee > 0) {
    uint128 delta = zeroForOne
        ? uint128(-state.amountSpecifiedRemaining) - state.amountCalculated
        : uint128(state.amountCalculated);
    
    // Calculate admin portion of protocol fee
    uint8 adminFeePercent = IUniswapV3Factory(factory).adminFeePercent();
    uint128 adminFeeAmount = uint128((uint256(delta) * state.protocolFee * adminFeePercent) / 1000000 / 100);
    
    if (zeroForOne) {
        if (adminFeeAmount > 0) protocolFeesToken1 += adminFeeAmount;
    } else {
        if (adminFeeAmount > 0) protocolFeesToken0 += adminFeeAmount;
    }
}
```

### 4. Add Admin Fee Collection Function

Add to `UniswapV3Pool.sol` (around line 850, near `collectProtocol`):

```solidity
function collectAdminFees(
    address recipient,
    uint128 amount0Requested,
    uint128 amount1Requested
) external override lock onlyFactoryOwner returns (uint128 amount0, uint128 amount1) {
    amount0 = amount0Requested > protocolFeesToken0 ? protocolFeesToken0 : amount0Requested;
    amount1 = amount1Requested > protocolFeesToken1 ? protocolFeesToken1 : amount1Requested;

    if (amount0 > 0) {
        if (amount0 == protocolFeesToken0) amount0--; // ensure slot is not cleared
        protocolFeesToken0 -= amount0;
        TransferHelper.safeTransfer(token0, recipient, amount0);
    }
    if (amount1 > 0) {
        if (amount1 == protocolFeesToken1) amount1--; // ensure slot is not cleared
        protocolFeesToken1 -= amount1;
        TransferHelper.safeTransfer(token1, recipient, amount1);
    }

    emit CollectProtocol(msg.sender, recipient, amount0, amount1);
}

modifier onlyFactoryOwner() {
    require(msg.sender == IUniswapV3Factory(factory).owner());
    _;
}
```

**Update Interface:** `contracts/interfaces/pool/IUniswapV3PoolOwnerActions.sol`

```solidity
function collectAdminFees(
    address recipient,
    uint128 amount0Requested,
    uint128 amount1Requested
) external returns (uint128 amount0, uint128 amount1);
```

### 5. Compile and Test

```bash
npm run compile
npm test
```

### 6. Deploy V3 Core

**Create deployment script:** `scripts/deploy-v3.js`

```javascript
const hre = require("hardhat");

async function main() {
    const [deployer] = await hre.ethers.getSigners();
    
    console.log("Deploying Astral V3 with account:", deployer.address);
    
    // Deploy Factory
    const Factory = await hre.ethers.getContractFactory("UniswapV3Factory");
    const factory = await Factory.deploy();
    await factory.deployed();
    
    console.log("Factory deployed to:", factory.address);
    console.log("Admin fee percent:", await factory.adminFeePercent());
    
    // Enable fee amounts (same as Uniswap V3)
    await factory.enableFeeAmount(500, 10);   // 0.05% fee, 10 tick spacing
    await factory.enableFeeAmount(3000, 60);  // 0.30% fee, 60 tick spacing
    await factory.enableFeeAmount(10000, 200); // 1.00% fee, 200 tick spacing
    
    console.log("Fee amounts enabled");
    
    return {
        factory: factory.address
    };
}

main()
    .then(() => process.exit(0))
    .catch(error => {
        console.error(error);
        process.exit(1);
    });
```

Run deployment:
```bash
npx hardhat run scripts/deploy-v3.js --network <network>
```

### 7. Fork and Deploy V3 Periphery

V3 requires the periphery contracts for user interaction (positions, swaps, etc.).

```bash
git clone https://github.com/Uniswap/v3-periphery.git astral-v3-periphery
cd astral-v3-periphery
npm install
```

**Update factory address** in deployment script to your deployed factory.

**Deploy periphery:**

```javascript
// scripts/deploy-periphery.js
const hre = require("hardhat");

async function main() {
    const factoryAddress = "YOUR_FACTORY_ADDRESS";
    const weth9Address = "WETH_ADDRESS_ON_CHAIN"; // e.g., 0xC02aaA39b223FE8D0A0e5C4F27eAD9083C756Cc2 on Ethereum
    
    // Deploy NFT Position Descriptor
    const NFTDescriptor = await hre.ethers.getContractFactory("NFTDescriptor");
    const nftDescriptor = await NFTDescriptor.deploy();
    await nftDescriptor.deployed();
    console.log("NFTDescriptor:", nftDescriptor.address);
    
    // Deploy Position Descriptor
    const PositionDescriptor = await hre.ethers.getContractFactory("NonfungibleTokenPositionDescriptor");
    const positionDescriptor = await PositionDescriptor.deploy(
        weth9Address,
        ethers.utils.formatBytes32String("ETH") // Native token symbol
    );
    await positionDescriptor.deployed();
    console.log("PositionDescriptor:", positionDescriptor.address);
    
    // Deploy Position Manager
    const PositionManager = await hre.ethers.getContractFactory("NonfungiblePositionManager");
    const positionManager = await PositionManager.deploy(
        factoryAddress,
        weth9Address,
        positionDescriptor.address
    );
    await positionManager.deployed();
    console.log("PositionManager:", positionManager.address);
    
    // Deploy Swap Router
    const SwapRouter = await hre.ethers.getContractFactory("SwapRouter");
    const swapRouter = await SwapRouter.deploy(factoryAddress, weth9Address);
    await swapRouter.deployed();
    console.log("SwapRouter:", swapRouter.address);
    
    // Deploy Quoter
    const Quoter = await hre.ethers.getContractFactory("Quoter");
    const quoter = await Quoter.deploy(factoryAddress, weth9Address);
    await quoter.deployed();
    console.log("Quoter:", quoter.address);
    
    // Deploy QuoterV2
    const QuoterV2 = await hre.ethers.getContractFactory("QuoterV2");
    const quoterV2 = await QuoterV2.deploy(factoryAddress, weth9Address);
    await quoterV2.deployed();
    console.log("QuoterV2:", quoterV2.address);
}

main()
    .then(() => process.exit(0))
    .catch(error => {
        console.error(error);
        process.exit(1);
    });
```

### 8. Admin Fee Management Scripts

**Monitor V3 Fees:** `scripts/monitor-v3-fees.js`

```javascript
const hre = require("hardhat");

async function main() {
    const factoryAddress = process.env.V3_FACTORY_ADDRESS;
    const factory = await hre.ethers.getContractAt("UniswapV3Factory", factoryAddress);
    
    const poolCount = await factory.poolCount();
    console.log(`Total pools: ${poolCount}`);
    
    // Iterate through all pools (V3 doesn't have allPools array like V2)
    // You'll need to track pool addresses separately or use The Graph
    
    // Example for a specific pool:
    const pool = await hre.ethers.getContractAt(
        "UniswapV3Pool",
        "POOL_ADDRESS"
    );
    
    const slot0 = await pool.slot0();
    const [fees0, fees1] = await pool.protocolFees();
    
    console.log("Pool:", pool.address);
    console.log("Protocol Fees Token0:", fees0.toString());
    console.log("Protocol Fees Token1:", fees1.toString());
}

main().catch(console.error);
```

**Collect V3 Fees:** `scripts/collect-v3-fees.js`

```javascript
const hre = require("hardhat");

async function collectFromPool(poolAddress, recipient) {
    const pool = await hre.ethers.getContractAt("UniswapV3Pool", poolAddress);
    
    // Collect all available admin fees
    const tx = await pool.collectAdminFees(
        recipient,
        ethers.constants.MaxUint128,
        ethers.constants.MaxUint128
    );
    
    const receipt = await tx.wait();
    console.log(`Collected fees from ${poolAddress}`);
    console.log(`Transaction: ${receipt.transactionHash}`);
}

async function main() {
    const [signer] = await hre.ethers.getSigners();
    const recipient = process.env.FEE_RECIPIENT || signer.address;
    
    // List of pool addresses to collect from
    const pools = [
        "0x...", // WETH/USDC
        "0x...", // WETH/USDT
        // Add more pools
    ];
    
    for (const poolAddress of pools) {
        await collectFromPool(poolAddress, recipient);
    }
}

main().catch(console.error);
```

## V3 vs V2 Comparison

### Complexity

| Aspect | V2 | V3 |
|--------|----|----|
| Contracts | 3 core contracts | 10+ contracts |
| Testing | Simpler | More complex |
| Deployment | Factory + Router | Factory + Periphery (5+ contracts) |
| Upgrades | Limited | More modular |

### Admin Fee Implementation

| Aspect | V2 | V3 |
|--------|----|----|
| Collection Point | Swap function | Swap function |
| Storage | Per pair | Per pool |
| Fee Tiers | Single (0.3%) | Multiple (0.05%, 0.3%, 1%) |
| Positions | Fungible | Non-fungible (NFTs) |

## Recommended Approach for Astral Protocol

### Option 1: V2 First (Recommended)
1. ✅ Launch V2 fork (simpler, faster to market)
2. ✅ Gain traction and TVL
3. ✅ Launch V3 later for advanced users

**Pros:**
- Faster deployment
- Simpler to maintain
- Lower gas costs for users
- Easier frontend integration

**Cons:**
- Less capital efficient
- No concentrated liquidity

### Option 2: V3 First
1. Launch V3 fork directly
2. Offer concentrated liquidity from day 1

**Pros:**
- More capital efficient
- Competitive with modern DEXs
- Advanced features

**Cons:**
- More complex deployment
- Higher development/audit costs
- More complex UX

### Option 3: Both Simultaneously
1. Launch V2 and V3 together
2. Users choose based on needs

**Pros:**
- Maximum flexibility
- Appeal to all user types

**Cons:**
- Split liquidity
- Double the maintenance
- Confusing for users

## Gas Costs Comparison

| Operation | V2 | V3 |
|-----------|----|----|
| Swap | ~120k gas | ~150k-180k gas |
| Add Liquidity | ~150k gas | ~200k-250k gas |
| Remove Liquidity | ~120k gas | ~150k-200k gas |
| Admin Fee Collection | ~50k gas | ~60k gas |

## Migration Strategy

If you start with V2 and later want V3:

1. Deploy V3 contracts
2. Keep V2 running
3. Incentivize V3 migration (liquidity mining)
4. Gradually sunset V2 (optional)

## Multi-Chain Considerations

### V3 on Different Chains

V3 is more gas-intensive, making it better suited for:
- ✅ Ethereum mainnet
- ✅ Arbitrum (L2)
- ✅ Optimism (L2)
- ✅ Base (L2)
- ⚠️ BSC (consider V2 instead due to centralization)
- ⚠️ Polygon (V3 can work but V2 may be more popular)

### V2 on Different Chains

V2 works well everywhere:
- ✅ All EVM chains
- ✅ Lower gas costs
- ✅ Simpler for users

## Testing Strategy

### V3 Test Checklist

- [ ] Deploy factory
- [ ] Enable fee amounts
- [ ] Create pool for each fee tier
- [ ] Add liquidity at different price ranges
- [ ] Execute swaps through ranges
- [ ] Verify admin fees accumulated
- [ ] Collect admin fees
- [ ] Test position NFT minting
- [ ] Test position modification
- [ ] Test position burning

### Integration Testing

- [ ] Test with Periphery contracts
- [ ] Test with frontend
- [ ] Test multi-hop swaps
- [ ] Test with aggregators (1inch, Paraswap, etc.)

## Frontend Integration

### V3 Interface

You can fork the Uniswap V3 interface:

```bash
git clone https://github.com/Uniswap/interface.git astral-interface
cd astral-interface
```

**Update configuration** to use your deployed contracts.

Key files to modify:
- `src/constants/addresses.ts` - Contract addresses
- `src/constants/chains.ts` - Supported chains
- `src/theme/index.tsx` - Branding

## Subgraph (The Graph)

V3 heavily relies on The Graph for indexing. You'll need to deploy your own subgraph.

```bash
git clone https://github.com/Uniswap/v3-subgraph.git astral-v3-subgraph
cd astral-v3-subgraph
```

Update `subgraph.yaml` with your factory address and deploy to The Graph.

## Summary

### For Astral Protocol, I recommend:

1. **Start with V2** (already implemented in this repo)
   - Faster to market
   - Simpler maintenance
   - Lower risk
   - Proven product-market fit

2. **Plan V3 for later** (use this guide when ready)
   - Deploy after gaining traction
   - Target power users
   - Deploy on L2s first (lower gas)

3. **Multi-Chain Strategy**
   - V2 on all chains
   - V3 on Ethereum + L2s only

### Timeline Suggestion:

- **Month 1-2**: Launch V2 on Ethereum testnet
- **Month 2-3**: Launch V2 on Ethereum mainnet
- **Month 3-6**: Launch V2 on other chains (BSC, Polygon, etc.)
- **Month 6-9**: Develop and test V3
- **Month 9-12**: Launch V3 on Ethereum and L2s

This approach minimizes risk while maximizing speed to market.

---

## Additional Resources

- [Uniswap V3 Core](https://github.com/Uniswap/v3-core)
- [Uniswap V3 Periphery](https://github.com/Uniswap/v3-periphery)
- [Uniswap V3 Whitepaper](https://uniswap.org/whitepaper-v3.pdf)
- [Uniswap V3 Book](https://uniswapv3book.com/)

## Questions?

Open an issue on GitHub or contact the Astral Protocol team.
