// Script to update admin fee percentage
const hre = require("hardhat");

async function main() {
    const [signer] = await hre.ethers.getSigners();
    
    // Get parameters
    const factoryAddress = process.env.FACTORY_ADDRESS;
    const newFeePercent = process.env.NEW_FEE_PERCENT;
    
    if (!factoryAddress || !newFeePercent) {
        console.error("Please set FACTORY_ADDRESS and NEW_FEE_PERCENT environment variables");
        console.error("Example: FACTORY_ADDRESS=0x... NEW_FEE_PERCENT=20 node scripts/update-admin-fee.js");
        process.exit(1);
    }
    
    const newFeePercentNum = parseInt(newFeePercent);
    if (isNaN(newFeePercentNum) || newFeePercentNum < 0 || newFeePercentNum > 100) {
        console.error("NEW_FEE_PERCENT must be a number between 0 and 100");
        process.exit(1);
    }
    
    console.log("===================================");
    console.log("Update Admin Fee Percentage");
    console.log("===================================");
    console.log("Network:", hre.network.name);
    console.log("Factory:", factoryAddress);
    console.log("Signer:", signer.address);
    console.log("===================================\n");
    
    const factory = await hre.ethers.getContractAt("UniswapV2Factory", factoryAddress);
    
    // Check current settings
    const currentFeePercent = await factory.adminFeePercent();
    const feeToSetter = await factory.feeToSetter();
    
    console.log("Current Admin Fee:", currentFeePercent.toString(), "%");
    console.log("Fee To Setter:", feeToSetter);
    console.log("New Admin Fee:", newFeePercentNum, "%");
    
    if (signer.address.toLowerCase() !== feeToSetter.toLowerCase()) {
        console.error("\n✗ Error: Signer is not the fee setter");
        console.error(`  Signer: ${signer.address}`);
        console.error(`  Fee Setter: ${feeToSetter}`);
        process.exit(1);
    }
    
    // Calculate impact
    const swapFee = 0.003; // 0.3%
    const currentAdminFeeActual = (swapFee * currentFeePercent) / 100;
    const newAdminFeeActual = (swapFee * newFeePercentNum) / 100;
    const currentLPFee = swapFee - currentAdminFeeActual;
    const newLPFee = swapFee - newAdminFeeActual;
    
    console.log("\n--- Fee Structure Impact ---");
    console.log(`Current: ${(currentAdminFeeActual * 100).toFixed(4)}% to protocol, ${(currentLPFee * 100).toFixed(4)}% to LPs`);
    console.log(`New:     ${(newAdminFeeActual * 100).toFixed(4)}% to protocol, ${(newLPFee * 100).toFixed(4)}% to LPs`);
    
    // Confirm
    console.log("\nProceed with update? (This action cannot be undone)");
    console.log("Press Ctrl+C to cancel, or wait 10 seconds to continue...");
    await new Promise(resolve => setTimeout(resolve, 10000));
    
    // Update
    console.log("\nUpdating admin fee percentage...");
    const tx = await factory.setAdminFeePercent(newFeePercentNum);
    console.log("Transaction sent:", tx.hash);
    
    const receipt = await tx.wait();
    console.log("✓ Transaction confirmed in block:", receipt.blockNumber);
    console.log("Gas used:", receipt.gasUsed.toString());
    
    // Verify
    const updatedFeePercent = await factory.adminFeePercent();
    console.log("\nUpdated Admin Fee:", updatedFeePercent.toString(), "%");
    
    if (updatedFeePercent.toNumber() === newFeePercentNum) {
        console.log("✓ Admin fee successfully updated!");
    } else {
        console.log("✗ Warning: Admin fee does not match expected value");
    }
    
    // Save update info
    const fs = require('fs');
    const updateInfo = {
        network: hre.network.name,
        factory: factoryAddress,
        previousFeePercent: currentFeePercent.toString(),
        newFeePercent: newFeePercentNum.toString(),
        txHash: tx.hash,
        blockNumber: receipt.blockNumber,
        timestamp: new Date().toISOString(),
        updatedBy: signer.address
    };
    
    const fileName = `admin-fee-update-${hre.network.name}-${Date.now()}.json`;
    fs.writeFileSync(fileName, JSON.stringify(updateInfo, null, 2));
    console.log(`\n✓ Update info saved to: ${fileName}`);
}

main()
    .then(() => process.exit(0))
    .catch((error) => {
        console.error(error);
        process.exit(1);
    });
