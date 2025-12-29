# Astral Protocol V2 - Deployment Checklist

Complete this checklist for each chain deployment to ensure a smooth launch.

## Pre-Deployment

### 1. Code Preparation
- [ ] All contracts compiled without errors: `yarn compile`
- [ ] All tests passing: `yarn test`
- [ ] Code reviewed and audited (recommended for mainnet)
- [ ] Git commit created with version tag

### 2. Environment Setup
- [ ] `.env` file configured with correct network RPC URLs
- [ ] Deployment wallet has sufficient native tokens for gas
- [ ] Private key securely stored (hardware wallet recommended for mainnet)
- [ ] Block explorer API key configured for contract verification

### 3. Configuration Review
- [ ] Admin fee percentage confirmed (default: 16%)
- [ ] Fee recipient address verified (multisig recommended)
- [ ] Fee setter address verified (should be governance/multisig)

### 4. Network Selection
- [ ] Target network confirmed: ________________
- [ ] Network-specific considerations noted:
  - Gas price strategy: ________________
  - Expected gas costs: ________________
  - Block confirmation time: ________________

## Deployment

### 5. Factory Deployment
- [ ] Deploy factory contract: `yarn deploy:<network>`
- [ ] Factory address recorded: ________________
- [ ] Init code hash recorded: ________________
- [ ] Transaction hash recorded: ________________
- [ ] Block number recorded: ________________

### 6. Contract Verification
- [ ] Factory verified on block explorer
- [ ] Verification URL: ________________

### 7. Initial Configuration
- [ ] Fee recipient set via `setFeeTo()`
  - Address: ________________
  - Transaction: ________________
- [ ] Admin fee percentage confirmed via `adminFeePercent()`
  - Value: ______%

### 8. Pair Creation (Optional - can be done by users)
- [ ] Initial pairs created (e.g., WETH/USDC)
  - Pair 1: ________________ (address: ________________)
  - Pair 2: ________________ (address: ________________)
  - Pair 3: ________________ (address: ________________)

## Post-Deployment

### 9. Router Deployment
- [ ] Fork Uniswap V2 Periphery
- [ ] Update `pairFor()` function with new init code hash
- [ ] Deploy UniswapV2Router02
- [ ] Router address: ________________
- [ ] Router verified on block explorer

### 10. Testing
- [ ] Test swap on testnet/mainnet
  - Transaction: ________________
  - Admin fees accumulated: ________________
- [ ] Test liquidity addition
  - Transaction: ________________
- [ ] Test liquidity removal
  - Transaction: ________________
- [ ] Test admin fee collection
  - Transaction: ________________

### 11. Monitoring Setup
- [ ] Run fee monitor: `yarn monitor-fees`
- [ ] Set up automated fee collection (optional)
- [ ] Configure alerts for unusual activity

### 12. Documentation
- [ ] Update README with deployed addresses
- [ ] Save deployment info JSON file
- [ ] Document any deployment issues/notes
- [ ] Share addresses with team

### 13. Frontend Integration
- [ ] Update interface with factory address
- [ ] Update interface with router address
- [ ] Test swaps on interface
- [ ] Test liquidity provision on interface

### 14. Announcement
- [ ] Prepare deployment announcement
- [ ] List deployed contract addresses
- [ ] Share on social media/Discord/Telegram
- [ ] Update documentation site

## Multi-Chain Deployment Tracking

| Chain | Factory | Router | Init Code Hash | Status | Date |
|-------|---------|--------|----------------|--------|------|
| Ethereum | | | | ⬜ Not Started | |
| BSC | | | | ⬜ Not Started | |
| Polygon | | | | ⬜ Not Started | |
| Arbitrum | | | | ⬜ Not Started | |
| Optimism | | | | ⬜ Not Started | |
| Base | | | | ⬜ Not Started | |
| Avalanche | | | | ⬜ Not Started | |
| Fantom | | | | ⬜ Not Started | |

Status Key:
- ⬜ Not Started
- 🟡 In Progress
- ✅ Completed
- ❌ Failed/Blocked

## Security Checklist

### Pre-Mainnet
- [ ] Code audit completed (highly recommended)
- [ ] Security review conducted
- [ ] Test coverage >90%
- [ ] Gas optimization completed
- [ ] Emergency pause mechanism reviewed (if applicable)

### Access Control
- [ ] Fee setter is multisig or governance contract
- [ ] Fee recipient is secure address (multisig recommended)
- [ ] Private keys stored securely
- [ ] No admin keys in version control

### Monitoring
- [ ] Transaction monitoring configured
- [ ] Fee collection monitoring active
- [ ] Unusual activity alerts set up
- [ ] Team contact list for emergencies

## Emergency Contacts

| Role | Name | Contact |
|------|------|---------|
| Lead Developer | | |
| Security Lead | | |
| Operations | | |
| Community Manager | | |

## Notes

Use this section for deployment-specific notes, issues encountered, or special considerations:

```
[Date] [Network] - Notes:




```

## Rollback Plan

In case of critical issues:

1. **DO NOT** attempt to modify factory (it's immutable)
2. **CAN** change fee recipient address if needed
3. **CAN** adjust admin fee percentage
4. **SHOULD** communicate issues to community immediately
5. **MAY** deploy new factory if critical bug found

Emergency contacts: [List emergency contacts]

---

**Deployment Date:** ________________  
**Deployed By:** ________________  
**Version:** ________________  
**Git Commit:** ________________
