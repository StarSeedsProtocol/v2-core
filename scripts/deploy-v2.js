// Deployment script for Astral Protocol Uniswap V2 Fork
const hre = require("hardhat");

async function main() {
    const [deployer] = await hre.ethers.getSigners();
    
    console.log("===================================");
    console.log("Astral Protocol V2 Deployment");
    console.log("===================================");
    console.log("Deploying contracts with account:", deployer.address);
    console.log("Account balance:", hre.ethers.utils.formatEther(await deployer.getBalance()), "ETH");
    console.log("Network:", hre.network.name);
    console.log("===================================\n");

    // Deploy Factory
    console.log("Deploying UniswapV2Factory...");
    const Factory = await hre.ethers.getContractFactory("UniswapV2Factory");
    const factory = await Factory.deploy(deployer.address); // feeToSetter
    await factory.deployed();
    
    console.log("✓ Factory deployed to:", factory.address);
    console.log("  - Fee To Setter:", await factory.feeToSetter());
    console.log("  - Admin Fee Percent:", await factory.adminFeePercent(), "%");
    
    // Set fee recipient
    console.log("\nSetting fee recipient...");
    const setFeeToTx = await factory.setFeeTo(deployer.address);
    await setFeeToTx.wait();
    console.log("✓ Fee recipient set to:", await factory.feeTo());
    
    // Get init code hash for Router deployment
    const initCodeHash = hre.ethers.utils.keccak256(
        (await hre.ethers.getContractFactory("UniswapV2Pair")).bytecode
    );
    
    console.log("\n===================================");
    console.log("Deployment Summary");
    console.log("===================================");
    console.log("Factory Address:", factory.address);
    console.log("Init Code Hash:", initCodeHash);
    console.log("Admin Fee:", await factory.adminFeePercent(), "% of swap fees");
    console.log("Fee Recipient:", await factory.feeTo());
    console.log("Fee Setter:", await factory.feeToSetter());
    console.log("===================================\n");
    
    console.log("Next Steps:");
    console.log("1. Verify factory contract on block explorer");
    console.log("2. Deploy Router with this factory address");
    console.log("3. Update frontend with factory and router addresses");
    console.log("4. Create initial pairs");
    
    // Save deployment info
    const fs = require('fs');
    const deploymentInfo = {
        network: hre.network.name,
        factory: factory.address,
        initCodeHash: initCodeHash,
        adminFeePercent: (await factory.adminFeePercent()).toString(),
        feeTo: await factory.feeTo(),
        feeToSetter: await factory.feeToSetter(),
        deployedAt: new Date().toISOString(),
        deployer: deployer.address
    };
    
    const fileName = `deployment-${hre.network.name}-${Date.now()}.json`;
    fs.writeFileSync(fileName, JSON.stringify(deploymentInfo, null, 2));
    console.log(`\n✓ Deployment info saved to: ${fileName}`);
}

main()
    .then(() => process.exit(0))
    .catch((error) => {
        console.error(error);
        process.exit(1);
    });
