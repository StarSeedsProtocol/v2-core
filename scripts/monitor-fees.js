// Script to monitor admin fees across all pairs
const hre = require("hardhat");

async function getPairInfo(pairAddress) {
    try {
        const pair = await hre.ethers.getContractAt("UniswapV2Pair", pairAddress);
        
        const token0Address = await pair.token0();
        const token1Address = await pair.token1();
        const [fees0, fees1] = await pair.getAdminFees();
        const [reserve0, reserve1] = await pair.getReserves();
        
        return {
            pairAddress,
            token0: token0Address,
            token1: token1Address,
            adminFees0: fees0,
            adminFees1: fees1,
            reserve0,
            reserve1,
            success: true
        };
    } catch (error) {
        return {
            pairAddress,
            success: false,
            error: error.message
        };
    }
}

async function main() {
    const factoryAddress = process.env.FACTORY_ADDRESS;
    if (!factoryAddress) {
        console.error("Please set FACTORY_ADDRESS environment variable");
        process.exit(1);
    }
    
    console.log("===================================");
    console.log("Astral Protocol Fee Monitor");
    console.log("===================================");
    console.log("Network:", hre.network.name);
    console.log("Factory:", factoryAddress);
    console.log("Time:", new Date().toISOString());
    console.log("===================================\n");
    
    const factory = await hre.ethers.getContractAt("UniswapV2Factory", factoryAddress);
    const feeTo = await factory.feeTo();
    const adminFeePercent = await factory.adminFeePercent();
    const pairCount = await factory.allPairsLength();
    
    console.log("Configuration:");
    console.log("  Fee Recipient:", feeTo);
    console.log("  Admin Fee Percent:", adminFeePercent.toString(), "%");
    console.log("  Total Pairs:", pairCount.toString());
    console.log("");
    
    if (pairCount.eq(0)) {
        console.log("No pairs found");
        return;
    }
    
    // Get all pair info
    console.log("Collecting pair data...\n");
    const pairs = [];
    for (let i = 0; i < pairCount; i++) {
        const pairAddress = await factory.allPairs(i);
        const pairInfo = await getPairInfo(pairAddress);
        pairs.push(pairInfo);
        
        if (pairInfo.success) {
            console.log(`Pair ${i + 1}/${pairCount}: ${pairAddress}`);
            console.log(`  Token0: ${pairInfo.token0}`);
            console.log(`  Token1: ${pairInfo.token1}`);
            console.log(`  Admin Fees: ${hre.ethers.utils.formatEther(pairInfo.adminFees0)} / ${hre.ethers.utils.formatEther(pairInfo.adminFees1)}`);
            console.log(`  Reserves: ${hre.ethers.utils.formatEther(pairInfo.reserve0)} / ${hre.ethers.utils.formatEther(pairInfo.reserve1)}`);
            
            if (pairInfo.adminFees0.gt(0) || pairInfo.adminFees1.gt(0)) {
                console.log(`  💰 Fees available for collection`);
            }
            console.log("");
        }
    }
    
    // Summary statistics
    const successfulPairs = pairs.filter(p => p.success);
    const pairsWithFees = successfulPairs.filter(p => 
        p.adminFees0.gt(0) || p.adminFees1.gt(0)
    );
    
    console.log("===================================");
    console.log("Summary");
    console.log("===================================");
    console.log(`Total Pairs: ${pairs.length}`);
    console.log(`Active Pairs: ${successfulPairs.length}`);
    console.log(`Pairs with Collectable Fees: ${pairsWithFees.length}`);
    console.log("===================================");
    
    if (pairsWithFees.length > 0) {
        console.log("\nPairs with fees ready to collect:");
        pairsWithFees.forEach((pair, i) => {
            console.log(`  ${i + 1}. ${pair.pairAddress}`);
        });
        console.log("\nRun 'node scripts/collect-fees.js' to collect fees");
    }
    
    // Save monitoring data
    const fs = require('fs');
    const monitoringData = {
        network: hre.network.name,
        factory: factoryAddress,
        feeTo,
        adminFeePercent: adminFeePercent.toString(),
        timestamp: new Date().toISOString(),
        totalPairs: pairs.length,
        activePairs: successfulPairs.length,
        pairsWithFees: pairsWithFees.length,
        pairs: pairs.map(p => ({
            ...p,
            adminFees0: p.adminFees0?.toString(),
            adminFees1: p.adminFees1?.toString(),
            reserve0: p.reserve0?.toString(),
            reserve1: p.reserve1?.toString()
        }))
    };
    
    const fileName = `fee-monitor-${hre.network.name}-${Date.now()}.json`;
    fs.writeFileSync(fileName, JSON.stringify(monitoringData, null, 2));
    console.log(`\n✓ Monitoring data saved to: ${fileName}`);
}

main()
    .then(() => process.exit(0))
    .catch((error) => {
        console.error(error);
        process.exit(1);
    });
