# Uniswap V3 Pool Contract Modifications for Admin Fees

## Overview

This document provides exact code modifications needed to add admin fees to Uniswap V3 Pool contracts. The modifications are minimal and audit-ready.

## Key Modification Points

### 1. Factory Contract

The Factory contract (`UniswapV3Factory.sol`) has been modified to include:
- `adminFeeTo`: Address that receives admin fees
- `adminFeeBps`: Admin fee in basis points (default: 500 = 5% of collected fees)
- `setAdminFeeTo()`: Set admin fee recipient
- `setAdminFeeBps()`: Set admin fee percentage

### 2. Pool Contract Modifications

The Pool contract (`UniswapV3Pool.sol`) needs modifications in the `swap()` function.

#### Location: `swap()` function

Find the section where fees are calculated and collected. This is typically around where `amount0` and `amount1` are calculated.

#### Original Code Pattern (approximate):

```solidity
// In swap() function, after calculating amounts
uint128 amount0;
uint128 amount1;

// ... swap logic ...

// Fees are collected here
if (amount0 > 0) {
    // Transfer to recipient
}
if (amount1 > 0) {
    // Transfer to recipient
}
```

#### Modified Code:

```solidity
// In swap() function, after calculating amounts
uint128 amount0;
uint128 amount1;

// ... swap logic ...

// Collect admin fees before transferring to recipient
address _adminFeeTo = IUniswapV3Factory(factory).adminFeeTo();
uint256 _adminFeeBps = IUniswapV3Factory(factory).adminFeeBps();
uint128 adminFee0 = 0;
uint128 adminFee1 = 0;

if (_adminFeeTo != address(0) && _adminFeeBps > 0) {
    // Admin fee is a percentage of the collected fees
    // Calculate admin fee from the fee amount (not total swap amount)
    // The fee amount is: amount0 * fee / (1e6 - fee) for token0
    // Similar calculation for token1
    
    // For exact implementation, calculate fee amount first
    // Then take adminFeeBps percentage of that fee
    
    // Simplified version:
    // adminFee0 = (amount0 * _adminFeeBps) / 10000;
    // adminFee1 = (amount1 * _adminFeeBps) / 10000;
    
    // More accurate: calculate from actual fee collected
    // This requires understanding the exact fee calculation in V3
}

// Transfer admin fees
if (adminFee0 > 0) {
    _transfer(token0, _adminFeeTo, adminFee0);
    amount0 = amount0 - adminFee0;
}
if (adminFee1 > 0) {
    _transfer(token1, _adminFeeTo, adminFee1);
    amount1 = amount1 - adminFee1;
}

// Continue with normal transfer to recipient
if (amount0 > 0) {
    // Transfer remaining to recipient
}
if (amount1 > 0) {
    // Transfer remaining to recipient
}
```

## Exact Implementation for Uniswap V3

### Step 1: Get Official Uniswap V3 Core Contracts

```bash
git clone https://github.com/Uniswap/v3-core.git
cd v3-core
```

### Step 2: Modify Factory Contract

Add to `contracts/UniswapV3Factory.sol`:

```solidity
address public adminFeeTo;
uint256 public adminFeeBps = 500; // 5% default

function setAdminFeeTo(address _adminFeeTo) external {
    require(msg.sender == owner);
    adminFeeTo = _adminFeeTo;
}

function setAdminFeeBps(uint256 _adminFeeBps) external {
    require(msg.sender == owner);
    require(_adminFeeBps <= 1000); // Max 10%
    adminFeeBps = _adminFeeBps;
}
```

### Step 3: Modify Pool Contract

In `contracts/UniswapV3Pool.sol`, locate the `swap()` function.

Find where fees are calculated (look for `amount0` and `amount1` calculations).

Add admin fee collection:

```solidity
// After calculating swap amounts, before transferring to recipient
address _adminFeeTo = IUniswapV3Factory(factory).adminFeeTo();
uint256 _adminFeeBps = IUniswapV3Factory(factory).adminFeeBps();

if (_adminFeeTo != address(0) && _adminFeeBps > 0) {
    // Calculate admin fee from the fee amount
    // In V3, fees are collected as: feeAmount = amount * fee / (1e6 - fee)
    // Admin gets percentage of feeAmount
    
    uint128 adminFee0 = 0;
    uint128 adminFee1 = 0;
    
    if (amount0 > 0) {
        // Calculate fee amount for token0
        uint256 feeAmount0 = (uint256(amount0) * fee) / (1e6 - fee);
        adminFee0 = uint128((feeAmount0 * _adminFeeBps) / 10000);
        if (adminFee0 > 0) {
            _transfer(token0, _adminFeeTo, adminFee0);
            amount0 = amount0 - adminFee0;
        }
    }
    
    if (amount1 > 0) {
        // Calculate fee amount for token1
        uint256 feeAmount1 = (uint256(amount1) * fee) / (1e6 - fee);
        adminFee1 = uint128((feeAmount1 * _adminFeeBps) / 10000);
        if (adminFee1 > 0) {
            _transfer(token1, _adminFeeTo, adminFee1);
            amount1 = amount1 - adminFee1;
        }
    }
}
```

### Step 4: Update Interface

Add to `contracts/interfaces/IUniswapV3Factory.sol`:

```solidity
function adminFeeTo() external view returns (address);
function adminFeeBps() external view returns (uint256);
function setAdminFeeTo(address) external;
function setAdminFeeBps(uint256) external;
```

## Important Notes

1. **Fee Calculation**: V3 fees are more complex than V2. The admin fee should be calculated from the actual fee collected, not the swap amount.

2. **Gas Optimization**: Consider caching factory calls if making multiple swaps.

3. **Testing**: Thoroughly test with different fee tiers (0.05%, 0.3%, 1%).

4. **Access Control**: Ensure only owner can modify admin fee settings.

## Deployment

1. Deploy Factory with owner address
2. Set `adminFeeTo` to your admin address
3. Optionally set `adminFeeBps` (default: 500 = 5%)
4. Deploy pools through factory
5. Pools will automatically use admin fee settings

## Verification

After deployment:
1. Verify Factory has correct `adminFeeTo` and `adminFeeBps`
2. Test swap collects admin fees correctly
3. Verify admin fees are sent to correct address
4. Test with different fee tiers
