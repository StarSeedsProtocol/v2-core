# Astral Protocol - Uniswap V2 & V3 Fork Guide

## Overview

This workspace contains forks of Uniswap V2 and V3 Core/Periphery contracts, prepared for deployment on ETH and other chains.
Modifications have been made to allow flexible admin fees.

## Code Status

### Uniswap V2
- **Locations**:
    - Core: `/workspace/contracts`
    - Periphery: `/workspace/v2-periphery` (cloned)
- **Status**: Standard V2 logic.
- **Admin Fee**: Defaults to 1/6th of the 0.3% swap fee.
- **How to enable**: Call `setFeeTo(address)` on the Factory contract after deployment.
- **Audit Note**: The current code is the standard verified V2 code. Enabling fees is safe.
- **Deployment Details**:
    - **CRITICAL**: If you recompile `UniswapV2Pair.sol` with different settings, the Init Code Hash changes.
    - Check `v2-periphery/contracts/libraries/UniswapV2Library.sol` line 24.
    - Ensure the hex string matches `keccak256(type(UniswapV2Pair).creationCode)`.
    - If using standard solc 0.5.16 with same settings, it usually matches standard Uniswap V2 hash (`96e8...`).

### Uniswap V3
- **Locations**:
    - Core: `/workspace/v3-core` (cloned)
    - Periphery: `/workspace/v3-periphery` (cloned)
- **Modification**:
    - **File**: `v3-core/contracts/UniswapV3Pool.sol`
    - **Change**: Removed the restriction in `setFeeProtocol` that limited protocol fees to 1/4 - 1/10.
    - **Effect**: You can now set the protocol fee to **any** fraction via the Factory.
- **Deployment Details**:
    - **CRITICAL**: Because we modified `UniswapV3Pool.sol`, the bytecode has changed.
    - **You MUST update the Init Code Hash** in the Periphery.
    - **File**: `v3-periphery/contracts/libraries/PoolAddress.sol`
    - **Action**:
        1. Compile `v3-core`.
        2. Get the `init code hash` of `UniswapV3Pool`. (In Hardhat/Foundry, it's `keccak256(bytecode)`).
        3. Replace the `POOL_INIT_CODE_HASH` constant in `PoolAddress.sol` with your new hash.
        4. If you don't do this, the Router and Periphery will generate wrong addresses and fail to interact with your pools.

## Deployment Instructions

### Prerequisites
- Node.js (v16+ recommended)
- Yarn or NPM
- Hardhat or Foundry (Forge)

### Step 1: Deploy V2
1.  Navigate to root directory.
2.  Deploy `contracts/UniswapV2Factory.sol` with `_feeToSetter` as your admin address.
3.  Deploy `contracts/interfaces/IERC20.sol` (or use WETH/Tokens).
4.  **Verify Hash**: Compute the hash of `UniswapV2Pair` and update `v2-periphery/contracts/libraries/UniswapV2Library.sol` if needed.
5.  Deploy `v2-periphery/contracts/UniswapV2Router02.sol` (passing Factory and WETH addresses).

### Step 2: Deploy V3
1.  Navigate to `v3-core`.
2.  Compile contracts.
3.  **Get Hash**: Compute `keccak256(UniswapV3Pool.creationCode)`.
4.  Update `v3-periphery/contracts/libraries/PoolAddress.sol` with this hash.
5.  Deploy `v3-core/contracts/UniswapV3Factory.sol`.
6.  Navigate to `v3-periphery`.
7.  Deploy `contracts/SwapRouter.sol` (passing Factory and WETH).
8.  Deploy `contracts/NonfungiblePositionManager.sol` (passing Factory, WETH, and TokenDescriptor).
    - Note: TokenDescriptor (NFTDescriptor) also needs deployment or linking.
9.  Deploy `contracts/QuoterV2.sol`.

### Step 3: Configuration (Admin Fees)
- **V2**: Call `factoryV2.setFeeTo(your_fee_address)`.
- **V3**:
    - Call `factoryV3.setOwner(your_admin_address)`.
    - Admin calls `factoryV3.setFeeProtocol(pool_address, protocol_fee_0, protocol_fee_1)`.
    - `feeProtocol` values are denominators (1/N).
      - Set to `2` for 50% fee.
      - Set to `4` for 25% fee.
      - Set to `10` for 10% fee.
      - Set to `0` to disable.

## Multi-Chain Deployment
- The contracts use `chainid` opcode (via Solidity version or explicit assembly), so they work on any EVM chain (BSC, Polygon, Avax, etc.) without code changes.
- Ensure you update the `INIT_CODE_HASH` in your frontend/SDK/Subgraph for each deployment if the compiled bytecode differs.
