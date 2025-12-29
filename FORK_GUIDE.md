# Astral Protocol - Uniswap V2 & V3 Fork Guide

## Overview

This guide provides exact directions for forking Uniswap V2 and V3 with the only modification being **admin fees**. The implementation is designed to be audit-ready with minimal changes to the original Uniswap codebase.

## Architecture

### Admin Fee Mechanism

- **Swap Fees**: Standard 0.3% fee on swaps
  - Admin receives a configurable portion (default: 0.05% = 1/6th of total fee)
  - Liquidity providers receive the remainder (0.25%)
- **Protocol Fees**: Standard liquidity fee mechanism remains unchanged

### Key Changes from Original Uniswap

1. **Factory Contract**: Added admin fee configuration
   - `adminFeeTo`: Address that receives admin fees
   - `adminFeeBps`: Admin fee in basis points (default: 5 = 0.05%)
   - `setAdminFeeTo()`: Set admin fee recipient
   - `setAdminFeeBps()`: Set admin fee percentage

2. **Pair Contract**: Modified swap function to collect admin fees
   - Admin fee deducted from swap amount before LP fee calculation
   - Admin fee sent directly to `adminFeeTo` address

## Uniswap V2 Fork Implementation

### Step 1: Factory Modifications

The Factory contract has been modified to include:
- Admin fee recipient address (`adminFeeTo`)
- Admin fee basis points (`adminFeeBps`, default 5 = 0.05%)
- Functions to update these values

### Step 2: Pair Contract Modifications

The Pair contract's `swap()` function has been modified to:
1. Calculate admin fee from input amount
2. Transfer admin fee to `adminFeeTo` address
3. Continue with standard swap logic (0.3% total fee, with admin portion removed)

### Step 3: Deployment Steps

#### For Ethereum Mainnet:

```bash
# 1. Compile contracts
yarn compile

# 2. Deploy Factory (replace with your admin address)
# Constructor: feeToSetter address (your admin address)
npx hardhat deploy --network mainnet --contract UniswapV2Factory --args [YOUR_ADMIN_ADDRESS]

# 3. Set admin fee recipient
# Call setAdminFeeTo(YOUR_ADMIN_ADDRESS) on Factory

# 4. Set admin fee percentage (optional, defaults to 5 bps = 0.05%)
# Call setAdminFeeBps(5) on Factory (5 = 0.05%, 10 = 0.1%, etc.)
```

#### For Other Chains (Polygon, BSC, Arbitrum, Optimism, etc.):

The same contracts work on all EVM-compatible chains. Simply:
1. Deploy Factory with your admin address
2. Set admin fee recipient
3. Optionally adjust admin fee percentage

### Step 4: Verification

After deployment, verify:
1. Factory is deployed with correct `feeToSetter`
2. `adminFeeTo` is set correctly
3. `adminFeeBps` is set to desired value (default: 5)
4. Test swap collects admin fees correctly

## Uniswap V3 Fork Implementation

### Overview

Uniswap V3 uses a different fee model:
- Multiple fee tiers: 0.05%, 0.3%, 1%
- Fees collected per swap
- Admin fee will be a percentage of collected fees

### Key Contracts to Modify

1. **Factory**: Add admin fee configuration
2. **Pool**: Modify `swap()` to collect admin fees
3. **PoolDeployer**: No changes needed

### Implementation Details

The V3 implementation includes:
- Admin fee recipient in Factory
- Admin fee basis points (default: 500 = 5% of collected fees)
- Fee collection in Pool's swap function
- Admin fee sent to `adminFeeTo` address

### Deployment Steps for V3

```bash
# 1. Compile V3 contracts
yarn compile:v3

# 2. Deploy Factory
# Constructor: owner address
npx hardhat deploy --network mainnet --contract UniswapV3Factory --args [YOUR_ADMIN_ADDRESS]

# 3. Set admin fee recipient
# Call setOwner(YOUR_ADMIN_ADDRESS) and setFeeProtocol() on Factory

# 4. Deploy pools will automatically use admin fee settings
```

## Security Considerations

### Audit-Ready Design

1. **Minimal Changes**: Only swap fee collection modified
2. **No Logic Changes**: Core AMM math unchanged
3. **Access Control**: Admin functions protected
4. **Fee Limits**: Admin fee capped at reasonable levels

### Admin Fee Limits

- **V2**: Admin fee recommended max: 10 bps (0.1% of swap)
- **V3**: Admin fee recommended max: 10% of collected fees

### Access Control

- Only `feeToSetter` (V2) or `owner` (V3) can modify admin settings
- Use multi-sig for production deployments

## Multi-Chain Deployment

### Supported Chains

- Ethereum Mainnet
- Polygon
- BSC (Binance Smart Chain)
- Arbitrum
- Optimism
- Avalanche
- Base
- Any EVM-compatible chain

### Deployment Checklist Per Chain

- [ ] Deploy Factory contract
- [ ] Set admin fee recipient
- [ ] Set admin fee percentage
- [ ] Verify contract on block explorer
- [ ] Test swap with admin fee collection
- [ ] Set up monitoring for admin fee collection

## Testing

Run the test suite:

```bash
# V2 Tests
yarn test

# V3 Tests (when implemented)
yarn test:v3
```

## Fee Structure Summary

### Uniswap V2
- **Total Swap Fee**: 0.3% (30 bps)
- **Admin Fee**: 0.05% (5 bps) - configurable
- **LP Fee**: 0.25% (25 bps)
- **Protocol Fee**: 1/6th of liquidity growth (when enabled)

### Uniswap V3
- **Swap Fee Tiers**: 0.05%, 0.3%, 1%
- **Admin Fee**: 5% of collected fees (configurable)
- **LP Fee**: 95% of collected fees

## Maintenance

### Updating Admin Fee Recipient

```solidity
// V2
factory.setAdminFeeTo(newAdminAddress);

// V3
factory.setOwner(newAdminAddress);
```

### Updating Admin Fee Percentage

```solidity
// V2 (in basis points of swap amount)
factory.setAdminFeeBps(10); // 0.1%

// V3 (in basis points of collected fees)
factory.setFeeProtocol(500); // 5%
```

## Support

For issues or questions:
- Review contract code comments
- Check test files for usage examples
- Ensure admin addresses are set correctly
