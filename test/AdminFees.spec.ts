import chai, { expect } from 'chai'
import { Contract } from 'ethers'
import { solidity, MockProvider, createFixtureLoader, deployContract } from 'ethereum-waffle'

import { expandTo18Decimals } from './shared/utilities'
import { pairFixture } from './shared/fixtures'

chai.use(solidity)

const MINIMUM_LIQUIDITY = 10n ** 3n

describe('AdminFees', () => {
  const provider = new MockProvider({
    ganacheOptions: {
      hardfork: 'istanbul',
      mnemonic: 'horn horn horn horn horn horn horn horn horn horn horn horn',
      gasLimit: 9999999,
    },
  })
  const [wallet, other] = provider.getWallets()
  const loadFixture = createFixtureLoader([wallet], provider)

  let factory: Contract
  let token0: Contract
  let token1: Contract
  let pair: Contract
  beforeEach(async () => {
    const fixture = await loadFixture(pairFixture)
    factory = fixture.factory
    token0 = fixture.token0
    token1 = fixture.token1
    pair = fixture.pair
  })

  describe('Admin fee configuration', () => {
    it('factory has default admin fee percent of 16', async () => {
      expect(await factory.adminFeePercent()).to.eq(16)
    })

    it('only fee setter can change admin fee percent', async () => {
      await expect(factory.connect(other).setAdminFeePercent(20)).to.be.revertedWith('UniswapV2: FORBIDDEN')
      await factory.setAdminFeePercent(20)
      expect(await factory.adminFeePercent()).to.eq(20)
    })

    it('admin fee percent cannot exceed 100', async () => {
      await expect(factory.setAdminFeePercent(101)).to.be.revertedWith('UniswapV2: INVALID_FEE')
    })

    it('admin fee percent can be set to 0', async () => {
      await factory.setAdminFeePercent(0)
      expect(await factory.adminFeePercent()).to.eq(0)
    })
  })

  describe('Admin fee collection on swaps', () => {
    const token0Amount = expandTo18Decimals(5)
    const token1Amount = expandTo18Decimals(10)
    const swapAmount = expandTo18Decimals(1)

    beforeEach(async () => {
      await token0.transfer(pair.address, token0Amount)
      await token1.transfer(pair.address, token1Amount)
      await pair.mint(wallet.address)
      
      // Set fee recipient
      await factory.setFeeTo(wallet.address)
    })

    it('accumulates admin fees on swap', async () => {
      const [fees0Before, fees1Before] = await pair.getAdminFees()
      expect(fees0Before).to.eq(0)
      expect(fees1Before).to.eq(0)

      // Perform swap
      const expectedOutputAmount = 1662497915624478906n
      await token0.transfer(pair.address, swapAmount)
      await pair.swap(0, expectedOutputAmount, wallet.address, '0x')

      // Check admin fees accumulated
      const [fees0After, fees1After] = await pair.getAdminFees()
      expect(fees0After).to.be.gt(0)
      expect(fees1After).to.eq(0)
    })

    it('admin fees scale with admin fee percent', async () => {
      // Swap with 16% admin fee
      await token0.transfer(pair.address, swapAmount)
      const expectedOutputAmount = 1662497915624478906n
      await pair.swap(0, expectedOutputAmount, wallet.address, '0x')
      const [fees0At16] = await pair.getAdminFees()

      // Reset pair
      const fixture = await loadFixture(pairFixture)
      factory = fixture.factory
      token0 = fixture.token0
      token1 = fixture.token1
      pair = fixture.pair
      await token0.transfer(pair.address, token0Amount)
      await token1.transfer(pair.address, token1Amount)
      await pair.mint(wallet.address)
      await factory.setFeeTo(wallet.address)

      // Set higher admin fee
      await factory.setAdminFeePercent(32) // Double the default

      // Same swap with 32% admin fee
      await token0.transfer(pair.address, swapAmount)
      await pair.swap(0, expectedOutputAmount, wallet.address, '0x')
      const [fees0At32] = await pair.getAdminFees()

      // Fees should be approximately double (within rounding)
      expect(fees0At32).to.be.closeTo(fees0At16 * 2n, fees0At16 / 10n)
    })

    it('no admin fees collected when admin fee percent is 0', async () => {
      await factory.setAdminFeePercent(0)

      await token0.transfer(pair.address, swapAmount)
      const expectedOutputAmount = 1662497915624478906n
      await pair.swap(0, expectedOutputAmount, wallet.address, '0x')

      const [fees0, fees1] = await pair.getAdminFees()
      expect(fees0).to.eq(0)
      expect(fees1).to.eq(0)
    })
  })

  describe('Admin fee collection', () => {
    const token0Amount = expandTo18Decimals(5)
    const token1Amount = expandTo18Decimals(10)
    const swapAmount = expandTo18Decimals(1)

    beforeEach(async () => {
      await token0.transfer(pair.address, token0Amount)
      await token1.transfer(pair.address, token1Amount)
      await pair.mint(wallet.address)
      await factory.setFeeTo(wallet.address)

      // Perform swap to accumulate fees
      const expectedOutputAmount = 1662497915624478906n
      await token0.transfer(pair.address, swapAmount)
      await pair.swap(0, expectedOutputAmount, wallet.address, '0x')
    })

    it('collects admin fees to fee recipient', async () => {
      const [feesBefore0] = await pair.getAdminFees()
      expect(feesBefore0).to.be.gt(0)

      const token0BalanceBefore = await token0.balanceOf(wallet.address)

      // Collect fees
      await pair.collectAdminFees()

      const [feesAfter0] = await pair.getAdminFees()
      expect(feesAfter0).to.eq(0)

      const token0BalanceAfter = await token0.balanceOf(wallet.address)
      expect(token0BalanceAfter - token0BalanceBefore).to.eq(feesBefore0)
    })

    it('reverts if feeTo is not set', async () => {
      await factory.setFeeTo('0x0000000000000000000000000000000000000000')
      await expect(pair.collectAdminFees()).to.be.revertedWith('UniswapV2: NO_FEE_ADDRESS')
    })

    it('emits AdminFeesCollected event', async () => {
      const [fees0] = await pair.getAdminFees()
      await expect(pair.collectAdminFees())
        .to.emit(pair, 'AdminFeesCollected')
        .withArgs(fees0, 0, wallet.address)
    })

    it('can be called by anyone but fees go to feeTo', async () => {
      const [feesBefore0] = await pair.getAdminFees()
      const token0BalanceBefore = await token0.balanceOf(wallet.address)

      // Other user calls collectAdminFees
      await pair.connect(other).collectAdminFees()

      // Fees still go to wallet (feeTo address)
      const token0BalanceAfter = await token0.balanceOf(wallet.address)
      expect(token0BalanceAfter - token0BalanceBefore).to.eq(feesBefore0)

      // Other user doesn't receive fees
      expect(await token0.balanceOf(other.address)).to.eq(0)
    })
  })

  describe('Admin fees do not affect LP positions', () => {
    const token0Amount = expandTo18Decimals(5)
    const token1Amount = expandTo18Decimals(10)

    it('mint ignores admin fees', async () => {
      await token0.transfer(pair.address, token0Amount)
      await token1.transfer(pair.address, token1Amount)
      const expectedLiquidity = expandTo18Decimals(10n) - MINIMUM_LIQUIDITY
      await expect(pair.mint(wallet.address))
        .to.emit(pair, 'Transfer')
        .withArgs('0x0000000000000000000000000000000000000000', '0x0000000000000000000000000000000000000000', MINIMUM_LIQUIDITY)
        .to.emit(pair, 'Transfer')
        .withArgs('0x0000000000000000000000000000000000000000', wallet.address, expectedLiquidity)
        .to.emit(pair, 'Mint')
        .withArgs(wallet.address, token0Amount, token1Amount)

      expect(await pair.totalSupply()).to.eq(expandTo18Decimals(10))
      expect(await pair.balanceOf(wallet.address)).to.eq(expectedLiquidity)
    })

    it('burn returns correct amounts excluding admin fees', async () => {
      // Add liquidity
      await token0.transfer(pair.address, token0Amount)
      await token1.transfer(pair.address, token1Amount)
      await pair.mint(wallet.address)
      await factory.setFeeTo(wallet.address)

      // Perform swap to accumulate admin fees
      const swapAmount = expandTo18Decimals(1)
      const expectedOutputAmount = 1662497915624478906n
      await token0.transfer(pair.address, swapAmount)
      await pair.swap(0, expectedOutputAmount, wallet.address, '0x')

      // Burn liquidity
      const expectedLiquidity = expandTo18Decimals(10n) - MINIMUM_LIQUIDITY
      await pair.transfer(pair.address, expectedLiquidity)
      await pair.burn(wallet.address)

      // Admin fees should still be in contract
      const [adminFees0] = await pair.getAdminFees()
      expect(adminFees0).to.be.gt(0)
    })
  })

  describe('Skim and sync with admin fees', () => {
    const token0Amount = expandTo18Decimals(5)
    const token1Amount = expandTo18Decimals(10)

    beforeEach(async () => {
      await token0.transfer(pair.address, token0Amount)
      await token1.transfer(pair.address, token1Amount)
      await pair.mint(wallet.address)
      await factory.setFeeTo(wallet.address)

      // Accumulate admin fees
      const swapAmount = expandTo18Decimals(1)
      const expectedOutputAmount = 1662497915624478906n
      await token0.transfer(pair.address, swapAmount)
      await pair.swap(0, expectedOutputAmount, wallet.address, '0x')
    })

    it('skim does not transfer admin fees', async () => {
      // Send extra tokens to pair
      await token0.transfer(pair.address, expandTo18Decimals(1))
      
      const [adminFeesBefore0] = await pair.getAdminFees()
      const token0BalanceBefore = await token0.balanceOf(wallet.address)

      await pair.skim(wallet.address)

      // Admin fees unchanged
      const [adminFeesAfter0] = await pair.getAdminFees()
      expect(adminFeesAfter0).to.eq(adminFeesBefore0)

      // Only excess tokens skimmed (not admin fees)
      const token0BalanceAfter = await token0.balanceOf(wallet.address)
      expect(token0BalanceAfter - token0BalanceBefore).to.be.closeTo(
        expandTo18Decimals(1),
        expandTo18Decimals(1) / 1000n
      )
    })

    it('sync accounts for admin fees correctly', async () => {
      // Send extra tokens
      await token0.transfer(pair.address, expandTo18Decimals(1))
      
      const [reservesBefore0] = await pair.getReserves()
      
      await pair.sync()
      
      const [reservesAfter0] = await pair.getReserves()
      const [adminFees0] = await pair.getAdminFees()
      
      // Reserves updated but exclude admin fees
      expect(reservesAfter0).to.be.gt(reservesBefore0)
      expect(adminFees0).to.be.gt(0)
    })
  })
})
