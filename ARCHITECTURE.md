# Astral Protocol Architecture

## System Overview

```
┌─────────────────────────────────────────────────────────────┐
│                     Astral Protocol V2                       │
│                   (Uniswap V2 Fork + Admin Fees)            │
└─────────────────────────────────────────────────────────────┘
```

## Contract Architecture

```
                    ┌──────────────────┐
                    │   UniswapV2      │
                    │     Factory      │
                    │                  │
                    │ • feeTo          │
                    │ • feeToSetter    │
                    │ • adminFeePercent│ ⭐ NEW
                    └────────┬─────────┘
                             │
                             │ creates
                             ↓
              ┌──────────────────────────────┐
              │       UniswapV2Pair          │
              │                              │
              │ • token0, token1             │
              │ • reserve0, reserve1         │
              │ • adminFees0, adminFees1     │ ⭐ NEW
              │                              │
              │ Functions:                   │
              │ • swap()                     │ ⭐ MODIFIED
              │ • mint()                     │ ⭐ MODIFIED
              │ • burn()                     │ ⭐ MODIFIED
              │ • collectAdminFees()         │ ⭐ NEW
              │ • getAdminFees()             │ ⭐ NEW
              └──────────────────────────────┘
```

## Fee Flow

```
┌───────────────────────────────────────────────────────────────┐
│                         User Swap                              │
│                    (1 ETH → USDC)                             │
└───────────────┬───────────────────────────────────────────────┘
                │
                ↓
┌───────────────────────────────────────────────────────────────┐
│                    Trading Fee (0.3%)                          │
│                    = 0.003 ETH                                │
└───────────────┬───────────────────────────────────────────────┘
                │
                ├──────────────────┬──────────────────────────────┐
                │                  │                              │
                ↓                  ↓                              ↓
    ┌───────────────────┐  ┌──────────────┐        ┌──────────────────┐
    │   LP Fee (84%)    │  │ Admin Fee    │        │ Calculation      │
    │   = 0.00252 ETH   │  │ (16%)        │        │                  │
    │                   │  │ = 0.00048 ETH│        │ 0.003 × 0.16 =   │
    │ → Stays in Pool   │  │              │        │ 0.00048 ETH      │
    │ → Rewards LPs     │  │ → adminFees0 │        │                  │
    └───────────────────┘  └──────┬───────┘        └──────────────────┘
                                   │
                                   ↓
                        ┌────────────────────┐
                        │  collectAdminFees()│
                        │  Called by anyone  │
                        └──────┬─────────────┘
                               │
                               ↓
                        ┌────────────────┐
                        │  feeTo Address │
                        │  (Protocol)    │
                        └────────────────┘
```

## Swap Flow with Admin Fees

```
1. User initiates swap
   │
   ├─→ Router validates parameters
   │
   └─→ Transfers input token to pair
       │
       └─→ Pair.swap() called
           │
           ├─→ Calculate output amount
           │   │
           │   └─→ Apply 0.3% fee (x*y=k check)
           │
           ├─→ Calculate admin fee  ⭐ NEW
           │   │
           │   └─→ adminFee = inputAmount × 0.003 × adminFeePercent / 100
           │       = inputAmount × 0.00048 (if adminFeePercent = 16)
           │
           ├─→ Accumulate admin fee  ⭐ NEW
           │   │
           │   └─→ adminFees0 += adminFee
           │
           ├─→ Update reserves (excluding admin fees)  ⭐ MODIFIED
           │
           ├─→ Transfer output token to user
           │
           └─→ Emit Swap event
```

## Admin Fee Collection Flow

```
┌────────────────────────────────────────────────────────────┐
│                    Anyone can trigger                       │
│               pair.collectAdminFees()                       │
└──────────────────────┬─────────────────────────────────────┘
                       │
                       ↓
            ┌──────────────────────┐
            │ Check feeTo != 0x0   │
            └──────────┬───────────┘
                       │
                       ↓
         ┌─────────────────────────────┐
         │ Get accumulated admin fees  │
         │ adminFees0, adminFees1      │
         └──────────┬──────────────────┘
                    │
                    ↓
         ┌─────────────────────────────┐
         │ Reset admin fees to 0       │
         └──────────┬──────────────────┘
                    │
                    ↓
         ┌─────────────────────────────┐
         │ Transfer tokens to feeTo    │
         └──────────┬──────────────────┘
                    │
                    ↓
         ┌─────────────────────────────┐
         │ Emit AdminFeesCollected     │
         └─────────────────────────────┘
```

## Multi-Chain Architecture

```
┌──────────────┐     ┌──────────────┐     ┌──────────────┐
│  Ethereum    │     │     BSC      │     │   Polygon    │
│              │     │              │     │              │
│  Factory: 0x.│     │  Factory: 0x.│     │  Factory: 0x.│
│  Router:  0x.│     │  Router:  0x.│     │  Router:  0x.│
└──────────────┘     └──────────────┘     └──────────────┘

┌──────────────┐     ┌──────────────┐     ┌──────────────┐
│  Arbitrum    │     │  Optimism    │     │    Base      │
│              │     │              │     │              │
│  Factory: 0x.│     │  Factory: 0x.│     │  Factory: 0x.│
│  Router:  0x.│     │  Router:  0x.│     │  Router:  0x.│
└──────────────┘     └──────────────┘     └──────────────┘

        All using identical contracts
        Only factory/router addresses differ
```

## State Variables Changes

### Factory
```solidity
// ORIGINAL
address public feeTo;
address public feeToSetter;
mapping(address => mapping(address => address)) public getPair;
address[] public allPairs;

// ADDED ⭐
uint8 public adminFeePercent;  // 0-100, default 16
```

### Pair
```solidity
// ORIGINAL
address public token0;
address public token1;
uint112 private reserve0;
uint112 private reserve1;
uint public kLast;

// ADDED ⭐
uint112 private adminFees0;
uint112 private adminFees1;
```

## Function Modifications

### New Functions ⭐
```solidity
// Factory
function setAdminFeePercent(uint8) external

// Pair
function collectAdminFees() external
function getAdminFees() external view returns (uint112, uint112)
```

### Modified Functions 🔧
```solidity
// Pair
function swap(...)           // + admin fee calculation
function mint(...)           // account for admin fees
function burn(...)           // account for admin fees
function skim(...)           // don't skim admin fees
function sync(...)           // account for admin fees
```

### Unchanged Functions ✅
```solidity
// Factory
function createPair(...)
function setFeeTo(...)
function setFeeToSetter(...)

// Pair
function initialize(...)
function getReserves(...)
function price0CumulativeLast()
function price1CumulativeLast()
```

## Data Flow Diagram

```
┌─────────────┐
│   Users     │
└──────┬──────┘
       │
       │ Swaps, adds/removes liquidity
       ↓
┌──────────────────┐
│  Router Contract │  (Unchanged from Uniswap)
└────────┬─────────┘
         │
         │ Calls pair functions
         ↓
┌────────────────────────────────────┐
│         Pair Contract              │
│                                    │
│  ┌──────────────────────────────┐ │
│  │  Core AMM (x*y=k)            │ │  ✅ Unchanged
│  └──────────────────────────────┘ │
│                                    │
│  ┌──────────────────────────────┐ │
│  │  Admin Fee Collection        │ │  ⭐ New
│  │  • Accumulate during swaps   │ │
│  │  • Store separately          │ │
│  │  • Collect to feeTo          │ │
│  └──────────────────────────────┘ │
└────────────────────────────────────┘
         │
         │ Admin fees
         ↓
┌────────────────┐
│ feeTo Address  │
│ (Protocol      │
│  Treasury)     │
└────────────────┘
```

## Comparison: Original vs Modified

```
╔══════════════════════════════════════════════════════════════╗
║                    UNISWAP V2                                ║
╠══════════════════════════════════════════════════════════════╣
║                                                              ║
║  User Swap → 0.3% Fee → All to LPs                         ║
║                                                              ║
║  (Protocol fee mechanism exists but rarely activated)        ║
║                                                              ║
╚══════════════════════════════════════════════════════════════╝

╔══════════════════════════════════════════════════════════════╗
║                 ASTRAL PROTOCOL V2                           ║
╠══════════════════════════════════════════════════════════════╣
║                                                              ║
║  User Swap → 0.3% Fee → Split:                             ║
║                         • 0.252% to LPs (84%)               ║
║                         • 0.048% to Protocol (16%)          ║
║                                                              ║
║  (Admin fee always active, percentage configurable)          ║
║                                                              ║
╚══════════════════════════════════════════════════════════════╝
```

## Security Model

```
┌────────────────────────────────────────────────────────────┐
│                    Security Layers                          │
└────────────────────────────────────────────────────────────┘

Layer 1: Core AMM Logic
    ✅ Unchanged from Uniswap V2
    ✅ Extensively audited
    ✅ Battle-tested with $100B+ volume
    
Layer 2: Fee Collection
    ⭐ New addition
    ✅ Isolated from core logic
    ✅ Cannot access LP funds
    ✅ Cannot access user funds
    ✅ Only accumulates swap fees
    
Layer 3: Access Control
    ✅ Only feeToSetter can change admin fee %
    ✅ Admin fee capped at 100%
    ✅ Fee collection is permissionless
    ✅ Fees always go to feeTo address

Layer 4: Economic Safety
    ✅ LPs still earn majority of fees
    ✅ No impact on swap pricing
    ✅ No impact on liquidity provision
    ✅ Transparent and predictable
```

## Gas Costs

```
╔═══════════════════════════════════════════════════════════╗
║  Operation              │  V2 Original  │  Astral V2     ║
╠═════════════════════════╪═══════════════╪════════════════╣
║  First Swap (Cold)      │  ~120,000     │  ~125,000      ║
║  Subsequent Swap (Warm) │  ~60,000      │  ~65,000       ║
║  Add Liquidity          │  ~150,000     │  ~155,000      ║
║  Remove Liquidity       │  ~120,000     │  ~125,000      ║
║  Collect Admin Fees     │  N/A          │  ~50,000       ║
╚═════════════════════════╧═══════════════╧════════════════╝

Additional gas: ~5,000 per operation (~4% increase)
Cost at 50 gwei: ~$0.25 extra per swap
```

## Integration Points

```
Frontend (Interface)
        ↓
    Router
        ↓
    ┌─────────┐
    │  Pairs  │ ← Admin monitors fees here
    └─────────┘
        ↓
    Collection Script ← Automated/manual trigger
        ↓
    Treasury Wallet
```

## Monitoring & Automation

```
┌──────────────────────────────────────────────────────────┐
│                    Monitoring Stack                       │
└──────────────────────────────────────────────────────────┘

1. Fee Monitoring Script (monitor-fees.js)
   ├─→ Runs on schedule (cron/manual)
   ├─→ Queries all pairs
   ├─→ Reports accumulated fees
   └─→ Alerts if fees > threshold

2. Fee Collection Script (collect-fees.js)
   ├─→ Triggered manually or automatically
   ├─→ Collects from all pairs
   ├─→ Logs results
   └─→ Sends notifications

3. Analytics Dashboard (optional)
   ├─→ Real-time fee tracking
   ├─→ Historical data
   ├─→ Revenue projections
   └─→ Performance metrics

4. Automation Options:
   ├─→ Chainlink Keepers
   ├─→ Gelato Network
   ├─→ Custom bot
   └─→ Manual execution
```

## Upgrade Path

```
Current: V2 with Admin Fees
    │
    ├─→ Option 1: Stay with V2
    │   • Simpler
    │   • Lower gas
    │   • Proven model
    │
    ├─→ Option 2: Add V3
    │   • Deploy V3 alongside V2
    │   • Both running simultaneously
    │   • Users choose based on needs
    │
    └─→ Option 3: Migrate to V3
        • Launch V3 with admin fees
        • Incentivize migration
        • Gradually sunset V2
```

## Summary

```
┌─────────────────────────────────────────────────────────────┐
│                    Key Takeaways                            │
├─────────────────────────────────────────────────────────────┤
│                                                             │
│  ✅ 99.9% Uniswap V2 code (proven & audited)              │
│  ⭐ 0.1% new code (admin fee collection)                   │
│  💰 Sustainable revenue model (0.048% per swap)            │
│  🔒 Secure (no access to user/LP funds)                    │
│  🌐 Multi-chain ready (deploy anywhere)                    │
│  📈 Scalable (same as Uniswap V2)                          │
│  🛠️ Easy to maintain (minimal custom code)                │
│  🔧 Configurable (adjust fee % as needed)                  │
│                                                             │
└─────────────────────────────────────────────────────────────┘
```

---

*This architecture provides a sustainable, secure, and scalable DEX protocol based on battle-tested Uniswap V2 code with minimal, auditable modifications.*
