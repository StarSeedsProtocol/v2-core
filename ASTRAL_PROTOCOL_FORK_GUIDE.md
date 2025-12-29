# Astral Protocol - Complete Uniswap V2 & V3 Fork Guide

## Table of Contents
1. [Overview](#overview)
2. [What's Changed (Audit Scope)](#whats-changed-audit-scope)
3. [V2 Fork - Complete Code](#v2-fork---complete-code)
4. [V3 Fork - Complete Code](#v3-fork---complete-code)
5. [Deployment Instructions](#deployment-instructions)
6. [Multi-Chain Deployment](#multi-chain-deployment)
7. [Post-Deployment Checklist](#post-deployment-checklist)
8. [Router & Periphery Setup](#router--periphery-setup)
9. [Security Considerations](#security-considerations)

---

## Overview

This guide provides **exact code** to fork Uniswap V2 and V3 with **admin/protocol fees only**. The changes are minimal and isolated to reduce audit scope.

### Fee Structure

#### V2 (AstralV2)
- **Total swap fee**: 0.30% (unchanged from Uniswap)
- **LP share**: 0.25% (configurable)
- **Protocol share**: 0.05% (configurable via `adminFeeNumerator`)

#### V3 (AstralV3)
- **Swap fees**: 0.05%, 0.30%, or 1.00% (unchanged from Uniswap)
- **Protocol share**: 10% of swap fees (configurable via `protocolFeePercent`)

---

## What's Changed (Audit Scope)

### V2 Changes (~25 lines of new code)

| File | Changes |
|------|---------|
| `AstralV2Factory.sol` | Added `adminFeeTo`, `adminFeeNumerator`, setter functions |
| `AstralV2Pair.sol` | Added admin fee collection in `swap()` function |
| `AstralV2ERC20.sol` | Rebranded name/symbol only |

### V3 Changes (~20 lines of new code)

| File | Changes |
|------|---------|
| `AstralV3Factory.sol` | Added `protocolFeePercent`, `protocolFeeRecipient`, setters |
| `AstralV3Pool.sol` | Modified `collectProtocol()` to use factory's recipient |

### What's NOT Changed (No Audit Needed)
- AMM math (constant product formula)
- Liquidity provision/removal logic
- Price oracle (TWAP) logic
- Flash loan logic
- ERC20 token logic
- Libraries (Math, SafeMath, UQ112x112, TickMath, etc.)

---

## V2 Fork - Complete Code

### Directory Structure
```
astral-v2/
├── contracts/
│   ├── AstralV2Factory.sol      ← MODIFIED (admin fee)
│   ├── AstralV2Pair.sol         ← MODIFIED (admin fee)
│   ├── AstralV2ERC20.sol        ← REBRANDED ONLY
│   ├── interfaces/
│   │   ├── IAstralV2Factory.sol ← MODIFIED
│   │   ├── IAstralV2Pair.sol    ← MODIFIED
│   │   ├── IAstralV2ERC20.sol
│   │   ├── IAstralV2Callee.sol
│   │   └── IERC20.sol
│   └── libraries/
│       ├── Math.sol             ← UNCHANGED
│       ├── SafeMath.sol         ← UNCHANGED
│       └── UQ112x112.sol        ← UNCHANGED
```

### Key Admin Fee Code (AstralV2Factory.sol)

```solidity
// New state variables
address public adminFeeTo;
uint256 public adminFeeNumerator = 5;           // 5/30 = ~16.67% of fees
uint256 public constant ADMIN_FEE_DENOMINATOR = 30;

// Setter functions
function setAdminFeeTo(address _adminFeeTo) external {
    require(msg.sender == feeToSetter, 'AstralV2: FORBIDDEN');
    adminFeeTo = _adminFeeTo;
}

function setAdminFeeNumerator(uint256 _adminFeeNumerator) external {
    require(msg.sender == feeToSetter, 'AstralV2: FORBIDDEN');
    require(_adminFeeNumerator <= ADMIN_FEE_DENOMINATOR, 'AstralV2: FEE_TOO_HIGH');
    adminFeeNumerator = _adminFeeNumerator;
}
```

### Key Admin Fee Code (AstralV2Pair.sol - swap function)

```solidity
// Inside swap() function, after calculating amounts:
address _adminFeeTo = IAstralV2Factory(factory).adminFeeTo();
if (_adminFeeTo != address(0)) {
    uint256 _adminFeeNumerator = IAstralV2Factory(factory).adminFeeNumerator();
    if (_adminFeeNumerator > 0) {
        if (amount0In > 0) {
            uint256 adminFee0 = amount0In.mul(_adminFeeNumerator) / 10000;
            if (adminFee0 > 0) {
                _safeTransfer(token0, _adminFeeTo, adminFee0);
                balance0 = IERC20(token0).balanceOf(address(this));
            }
        }
        if (amount1In > 0) {
            uint256 adminFee1 = amount1In.mul(_adminFeeNumerator) / 10000;
            if (adminFee1 > 0) {
                _safeTransfer(token1, _adminFeeTo, adminFee1);
                balance1 = IERC20(token1).balanceOf(address(this));
            }
        }
    }
}
```

---

## V3 Fork - Complete Code

### Directory Structure
```
astral-v3-core/
├── contracts/
│   ├── AstralV3Factory.sol      ← MODIFIED (protocol fee config)
│   ├── AstralV3Pool.sol         ← MODIFIED (fee collection)
│   ├── AstralV3PoolDeployer.sol
│   ├── NoDelegateCall.sol
│   ├── interfaces/
│   │   ├── IAstralV3Factory.sol ← MODIFIED
│   │   ├── IAstralV3Pool.sol
│   │   └── pool/
│   │       └── ... (unchanged)
│   └── libraries/
│       └── ... (copy from Uniswap V3, unchanged)
```

### Key Protocol Fee Code (AstralV3Factory.sol)

```solidity
// New state variables
uint8 public protocolFeePercent = 10;  // 10% of swap fees
address public protocolFeeRecipient;

// Setter functions
function setProtocolFeePercent(uint8 _protocolFeePercent) external {
    require(msg.sender == owner, 'AstralV3: FORBIDDEN');
    require(_protocolFeePercent <= 100, 'AstralV3: FEE_TOO_HIGH');
    protocolFeePercent = _protocolFeePercent;
}

function setProtocolFeeRecipient(address _recipient) external {
    require(msg.sender == owner, 'AstralV3: FORBIDDEN');
    require(_recipient != address(0), 'AstralV3: ZERO_ADDRESS');
    protocolFeeRecipient = _recipient;
}
```

### Key Protocol Fee Code (AstralV3Pool.sol - collectProtocol)

```solidity
function collectProtocol(...) external returns (uint128 amount0, uint128 amount1) {
    require(msg.sender == IAstralV3Factory(factory).owner());
    
    // ASTRAL: Always send to factory's protocolFeeRecipient
    address _recipient = IAstralV3Factory(factory).protocolFeeRecipient();
    if (_recipient == address(0)) {
        _recipient = recipient;
    }
    
    // ... rest of collection logic unchanged
    TransferHelper.safeTransfer(token0, _recipient, amount0);
    TransferHelper.safeTransfer(token1, _recipient, amount1);
}
```

---

## Deployment Instructions

### Prerequisites

```bash
# Install dependencies
cd deploy
npm install

# Copy and configure environment
cp .env.example .env
# Edit .env with your settings
```

### Required .env Configuration

```bash
# Your deployer private key (use a dedicated deployment wallet!)
PRIVATE_KEY=0x...

# Protocol treasury address (USE MULTI-SIG!)
ADMIN_FEE_TO=0x...

# Admin address for changing settings (USE MULTI-SIG!)
FEE_TO_SETTER=0x...

# V2 fee config: 5 = 0.05% to protocol, 0.25% to LPs
V2_ADMIN_FEE_NUMERATOR=5

# V3 fee config: 10 = 10% of swap fees go to protocol
V3_PROTOCOL_FEE_PERCENT=10
```

### Deploy to Testnet First!

```bash
# Deploy V2 to Sepolia
npm run deploy:v2:sepolia

# Deploy V3 to Sepolia
npm run deploy:v3:sepolia
```

### Deploy to Mainnet

```bash
# Deploy V2 to Ethereum
npm run deploy:v2:ethereum

# Deploy V3 to Ethereum
npm run deploy:v3:ethereum
```

---

## Multi-Chain Deployment

### Supported Chains

| Chain | Network Name | Chain ID |
|-------|--------------|----------|
| Ethereum | `ethereum` | 1 |
| Arbitrum One | `arbitrum` | 42161 |
| Optimism | `optimism` | 10 |
| Base | `base` | 8453 |
| Polygon | `polygon` | 137 |
| BSC | `bsc` | 56 |
| Avalanche | `avalanche` | 43114 |
| Sepolia (testnet) | `sepolia` | 11155111 |

### Deploy to All Chains

```bash
# Edit deploy-all-chains.sh to uncomment desired chains
chmod +x scripts/deploy-all-chains.sh
npm run deploy:all
```

### Chain-Specific Configuration

#### Wrapped Native Token Addresses

| Chain | WETH/Wrapped Token |
|-------|-------------------|
| Ethereum | `0xC02aaA39b223FE8D0A0e5C4F27eAD9083C756Cc2` |
| Arbitrum | `0x82aF49447D8a07e3bd95BD0d56f35241523fBab1` |
| Optimism | `0x4200000000000000000000000000000000000006` |
| Base | `0x4200000000000000000000000000000000000006` |
| Polygon | `0x0d500B1d8E8eF31E21C99d1Db9A6444d3ADf1270` (WMATIC) |
| BSC | `0xbb4CdB9CBd36B01bD1cBaEBF2De08d9173bc095c` (WBNB) |
| Avalanche | `0xB31f66AA3C1e785363F0875A1B74E27b85FD66c7` (WAVAX) |

---

## Post-Deployment Checklist

### Immediate Actions

- [ ] **Verify contracts** on block explorers
  ```bash
  npx hardhat verify --network ethereum <FACTORY_ADDRESS> <CONSTRUCTOR_ARGS>
  ```

- [ ] **Update INIT_CODE_HASH** in router contracts
  - The deployment script outputs this hash
  - Update in `AstralV2Library.pairFor()` for V2
  - Update in periphery contracts for V3

- [ ] **Create initial pairs/pools** (e.g., WETH/USDC, WETH/USDT)

- [ ] **Transfer ownership to multi-sig**
  ```solidity
  // V2
  factory.setFeeToSetter(MULTISIG_ADDRESS);
  
  // V3
  factory.setOwner(MULTISIG_ADDRESS);
  ```

### Security Checklist

- [ ] Admin addresses are multi-sig wallets
- [ ] Private keys are securely stored
- [ ] Contracts verified on all block explorers
- [ ] Test swaps working correctly
- [ ] Admin fees accumulating as expected

---

## Router & Periphery Setup

### V2 Router

You need to deploy the router separately. Clone from Uniswap V2 Periphery and update:

1. **Update Factory Address** in constructor
2. **Update INIT_CODE_HASH** in `UniswapV2Library.sol`:

```solidity
// In UniswapV2Library.pairFor()
pair = address(uint(keccak256(abi.encodePacked(
    hex'ff',
    factory,
    keccak256(abi.encodePacked(token0, token1)),
    hex'YOUR_NEW_INIT_CODE_HASH_HERE'  // ← Update this!
))) >> 96));
```

### V3 Periphery

Clone from Uniswap V3 Periphery and update:

1. **SwapRouter.sol** - Update factory address
2. **NonfungiblePositionManager.sol** - Update factory address
3. **PoolAddress.sol** - Update POOL_INIT_CODE_HASH:

```solidity
bytes32 internal constant POOL_INIT_CODE_HASH = 
    0xYOUR_NEW_POOL_INIT_CODE_HASH_HERE;  // ← Update this!
```

---

## Security Considerations

### Admin Fee Security

1. **Use Multi-Sig**: Always use a multi-sig wallet (e.g., Gnosis Safe) for:
   - `feeToSetter` (V2)
   - `owner` (V3)
   - `adminFeeTo` / `protocolFeeRecipient`

2. **Fee Limits**: The contracts enforce maximum fees:
   - V2: `adminFeeNumerator <= 30` (max 100% of swap fees)
   - V3: `protocolFeePercent <= 100` (max 100% of swap fees)

3. **Timelock (Optional)**: Consider adding a timelock for admin functions:
   ```solidity
   // Add to factory
   uint256 public constant TIMELOCK_DELAY = 2 days;
   ```

### Audit Recommendations

With only admin fee changes, your audit scope is minimal:

**Files to Audit:**
- `AstralV2Factory.sol` - ~15 new lines
- `AstralV2Pair.sol` - ~15 new lines
- `AstralV3Factory.sol` - ~20 new lines
- `AstralV3Pool.sol` - ~10 modified lines

**Total: ~60 lines of new/modified code**

The rest is unchanged from audited Uniswap code.

---

## Summary

### Quick Start Commands

```bash
# 1. Setup
cd deploy
npm install
cp .env.example .env
# Edit .env

# 2. Test deployment
npm run deploy:v2:sepolia
npm run deploy:v3:sepolia

# 3. Production deployment
npm run deploy:v2:ethereum
npm run deploy:v3:ethereum

# 4. Verify
npx hardhat verify --network ethereum <ADDRESS>
```

### Key Addresses After Deployment

Save these for each chain:
- V2 Factory Address
- V2 INIT_CODE_HASH
- V3 Factory Address  
- V3 POOL_INIT_CODE_HASH
- Router Address (after periphery deployment)

---

## Support

For Astral Protocol specific questions, refer to your internal documentation.

For Uniswap mechanics, see:
- [Uniswap V2 Docs](https://docs.uniswap.org/contracts/v2/overview)
- [Uniswap V3 Docs](https://docs.uniswap.org/contracts/v3/overview)
