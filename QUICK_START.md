# 🚀 Astral Protocol - Quick Start Guide

**Get your fork deployed in under 30 minutes!**

---

## ⚡ Super Quick Deploy (5 minutes)

```bash
# 1. Install dependencies
yarn install

# 2. Configure
cp .env.example .env
# Edit .env and add your PRIVATE_KEY

# 3. Compile
yarn compile

# 4. Deploy to testnet
yarn deploy:sepolia
```

**Done!** Your factory is deployed. Save the factory address for next steps.

---

## 🔧 Common Operations

### Deploy to Mainnet

```bash
# Ethereum
yarn deploy:ethereum

# BSC
yarn deploy:bsc

# Polygon
yarn deploy:polygon

# Arbitrum
yarn deploy:arbitrum
```

### Monitor Fees

```bash
export FACTORY_ADDRESS=0x...
yarn monitor-fees
```

### Collect Fees

```bash
export FACTORY_ADDRESS=0x...
yarn collect-fees
```

### Update Admin Fee %

```bash
export FACTORY_ADDRESS=0x...
export NEW_FEE_PERCENT=20
yarn update-admin-fee
```

---

## 📝 Key Addresses to Save

After deploying, save these:

```
Network: Ethereum
Factory: 0x...
Init Code Hash: 0x...
```

You'll need these for:
- Router deployment
- Frontend integration
- Subgraph configuration

---

## 🎯 Next Steps

### 1. Deploy Router (Required for Swaps)

```bash
# Clone periphery
git clone https://github.com/Uniswap/v2-periphery.git astral-periphery
cd astral-periphery

# Update contracts/libraries/UniswapV2Library.sol
# Replace init code hash with yours

# Deploy
npx hardhat run scripts/deploy.js --network ethereum
```

### 2. Set Fee Recipient

```javascript
// Using ethers.js
const factory = await ethers.getContractAt("UniswapV2Factory", FACTORY_ADDRESS);
await factory.setFeeTo(YOUR_MULTISIG_ADDRESS);
```

### 3. Create Initial Pairs

```javascript
// Create WETH/USDC pair
await factory.createPair(WETH_ADDRESS, USDC_ADDRESS);
```

### 4. Add Initial Liquidity

Use the router to add liquidity to your pairs.

### 5. Fork Frontend

```bash
git clone https://github.com/Uniswap/interface.git astral-interface
cd astral-interface

# Update src/constants/addresses.ts with your factory/router
# Deploy frontend
```

---

## 💡 Pro Tips

### Gas Optimization
- Deploy during low gas periods
- Use aggressive gas settings for important txs
- Batch operations when possible

### Security
- Use multisig for fee setter
- Use multisig for fee recipient
- Never share private keys
- Verify contracts on block explorers

### Operations
- Collect fees weekly or monthly
- Monitor with alerts
- Keep documentation updated
- Test on testnet first, always

---

## 🐛 Common Issues & Solutions

### Issue: "Out of gas"
**Solution:** Increase gas limit in .env or transaction

### Issue: "Insufficient funds"
**Solution:** Ensure deployer wallet has ETH/BNB/MATIC for gas

### Issue: "Create2 already deployed"
**Solution:** Pair already exists, use getPair() to get address

### Issue: "UniswapV2: FORBIDDEN"
**Solution:** Not called by fee setter, switch account

### Issue: "UniswapV2: K"
**Solution:** Slippage too low or price impact too high in swap

---

## 📊 Fee Calculator

Calculate your potential revenue:

```
Daily Volume: $________
Trading Fee: 0.3%
Admin Fee %: 16% (of trading fee)

Daily Admin Fee = Volume × 0.003 × 0.16
                = Volume × 0.00048
                = $________

Monthly = Daily × 30
Yearly = Daily × 365
```

### Examples

| Daily Volume | Daily Admin Fee | Monthly | Yearly |
|--------------|-----------------|---------|--------|
| $1M | $480 | $14.4K | $175K |
| $10M | $4.8K | $144K | $1.75M |
| $100M | $48K | $1.44M | $17.5M |
| $1B | $480K | $14.4M | $175M |

---

## 🔗 Important Links

### Your Repository
- GitHub: `[Your repo URL]`
- Documentation: See `/docs` folder

### Uniswap Resources
- [V2 Docs](https://docs.uniswap.org/protocol/V2/introduction)
- [V2 Whitepaper](https://uniswap.org/whitepaper.pdf)
- [V2 Core](https://github.com/Uniswap/v2-core)
- [V2 Periphery](https://github.com/Uniswap/v2-periphery)
- [V2 SDK](https://github.com/Uniswap/v2-sdk)
- [Interface](https://github.com/Uniswap/interface)

### Networks
- [Ethereum](https://ethereum.org/)
- [BSC](https://www.bnbchain.org/)
- [Polygon](https://polygon.technology/)
- [Arbitrum](https://arbitrum.io/)
- [Optimism](https://optimism.io/)
- [Base](https://base.org/)

---

## 📞 Need Help?

1. **Check documentation**: Read the full guides in this repo
2. **Review code**: All contracts have detailed comments
3. **Test thoroughly**: Use testnets before mainnet
4. **Community**: Join DeFi developer communities

---

## ✅ Deployment Checklist (Copy & Use)

```
Pre-Deployment:
[ ] Dependencies installed
[ ] .env configured
[ ] Contracts compiled
[ ] Tests passed
[ ] Testnet deployment successful

Mainnet Deployment:
[ ] Factory deployed
[ ] Factory verified on explorer
[ ] Router deployed
[ ] Router verified on explorer
[ ] Initial pairs created
[ ] Initial liquidity added
[ ] Fee recipient set
[ ] Admin fee confirmed

Post-Deployment:
[ ] Frontend deployed
[ ] Documentation updated
[ ] Team notified
[ ] Community announced
[ ] Monitoring enabled
```

---

## 🎓 Learn More

### Understanding Admin Fees

**How it works:**
1. User swaps Token A for Token B
2. 0.3% fee charged (same as Uniswap)
3. 16% of that fee (0.048%) goes to protocol
4. 84% of that fee (0.252%) goes to LPs
5. Admin fees accumulate in pair contract
6. Anyone can trigger collection (fees go to `feeTo` address)

**Why this design:**
- ✅ No impact on core AMM logic
- ✅ LPs still earn most fees
- ✅ Protocol sustainable long-term
- ✅ Transparent and predictable

### Comparison with Uniswap V2

| Feature | Uniswap V2 | Astral Protocol |
|---------|------------|-----------------|
| Trading Fee | 0.3% | 0.3% |
| LP Fee | 0.3% | 0.252% |
| Protocol Fee | 0% (off by default) | 0.048% |
| Fee Mechanism | Optional (rarely used) | Always on, configurable |
| Sustainability | Relies on UNI token | Built-in revenue |

---

## 🌟 You're Ready!

Everything you need is in this repository. The contracts are battle-tested (99.9% Uniswap code), the deployment is straightforward, and the revenue model is proven.

**Now go build something amazing! 🚀**

---

*Questions? Read the comprehensive guides in this repository:*
- *ASTRAL_PROTOCOL_FORK_GUIDE.md - Full V2 guide*
- *UNISWAP_V3_FORK_GUIDE.md - V3 guide*
- *DEPLOYMENT_CHECKLIST.md - Detailed checklist*
- *IMPLEMENTATION_COMPLETE.md - Full summary*
