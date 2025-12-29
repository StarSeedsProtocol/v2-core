// Script to collect admin fees from all pairs
const hre = require("hardhat");

async function collectFeesFromPair(pairAddress, pairIndex, totalPairs) {
    try {
        const pair = await hre.ethers.getContractAt("UniswapV2Pair", pairAddress);
        
        // Get pair info
        const token0Address = await pair.token0();
        const token1Address = await pair.token1();
        const token0 = await hre.ethers.getContractAt("IERC20", token0Address);
        const token1 = await hre.ethers.getContractAt("IERC20", token1Address);
        
        // Get accumulated fees
        const [fees0, fees1] = await pair.getAdminFees();
        
        console.log(`\nPair ${pairIndex + 1}/${totalPairs}: ${pairAddress}`);
        console.log(`  Token0: ${token0Address}`);
        console.log(`  Token1: ${token1Address}`);
        console.log(`  Admin Fees Token0: ${hre.ethers.utils.formatEther(fees0)}`);
        console.log(`  Admin Fees Token1: ${hre.ethers.utils.formatEther(fees1)}`);
        
        // Collect if fees exist
        if (fees0.gt(0) || fees1.gt(0)) {
            console.log(`  Collecting fees...`);
            const tx = await pair.collectAdminFees();
            const receipt = await tx.wait();
            console.log(`  ✓ Fees collected! Tx: ${receipt.transactionHash}`);
            console.log(`  Gas used: ${receipt.gasUsed.toString()}`);
            return { fees0, fees1, success: true };
        } else {
            console.log(`  No fees to collect`);
            return { fees0, fees1, success: false };
        }
    } catch (error) {
        console.log(`  ✗ Error collecting fees: ${error.message}`);
        return { fees0: 0, fees1: 0, success: false, error: error.message };
    }
}

async function main() {
    const [signer] = await hre.ethers.getSigners();
    
    // Get factory address from command line or use default
    const factoryAddress = process.env.FACTORY_ADDRESS;
    if (!factoryAddress) {
        console.error("Please set FACTORY_ADDRESS environment variable");
        process.exit(1);
    }
    
    console.log("===================================");
    console.log("Astral Protocol Fee Collection");
    console.log("===================================");
    console.log("Network:", hre.network.name);
    console.log("Factory:", factoryAddress);
    console.log("Signer:", signer.address);
    console.log("===================================\n");
    
    const factory = await hre.ethers.getContractAt("UniswapV2Factory", factoryAddress);
    const feeTo = await factory.feeTo();
    const adminFeePercent = await factory.adminFeePercent();
    
    console.log("Fee Recipient:", feeTo);
    console.log("Admin Fee Percent:", adminFeePercent.toString(), "%");
    
    const pairCount = await factory.allPairsLength();
    console.log("Total Pairs:", pairCount.toString());
    
    if (pairCount.eq(0)) {
        console.log("\nNo pairs to collect fees from");
        return;
    }
    
    // Collect from all pairs
    const results = [];
    for (let i = 0; i < pairCount; i++) {
        const pairAddress = await factory.allPairs(i);
        const result = await collectFeesFromPair(pairAddress, i, pairCount);
        results.push({ pairAddress, ...result });
    }
    
    // Summary
    console.log("\n===================================");
    console.log("Collection Summary");
    console.log("===================================");
    const successfulCollections = results.filter(r => r.success).length;
    console.log(`Pairs processed: ${results.length}`);
    console.log(`Successful collections: ${successfulCollections}`);
    console.log(`No fees available: ${results.filter(r => !r.success && !r.error).length}`);
    console.log(`Errors: ${results.filter(r => r.error).length}`);
    
    // Save results
    const fs = require('fs');
    const fileName = `fee-collection-${hre.network.name}-${Date.now()}.json`;
    fs.writeFileSync(fileName, JSON.stringify({
        network: hre.network.name,
        factory: factoryAddress,
        feeTo,
        adminFeePercent: adminFeePercent.toString(),
        timestamp: new Date().toISOString(),
        results
    }, null, 2));
    console.log(`\n✓ Results saved to: ${fileName}`);
}

main()
    .then(() => process.exit(0))
    .catch((error) => {
        console.error(error);
        process.exit(1);
    });
