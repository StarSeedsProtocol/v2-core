// ============ ASTRAL PROTOCOL V2 DEPLOYMENT SCRIPT ============
const { ethers } = require("hardhat");

async function main() {
  const [deployer] = await ethers.getSigners();
  
  console.log("============================================");
  console.log("ASTRAL PROTOCOL V2 DEPLOYMENT");
  console.log("============================================");
  console.log("Deploying contracts with account:", deployer.address);
  console.log("Account balance:", (await deployer.getBalance()).toString());
  console.log("Network:", network.name);
  console.log("Chain ID:", (await ethers.provider.getNetwork()).chainId);
  console.log("============================================\n");

  // Configuration
  const FEE_TO_SETTER = process.env.FEE_TO_SETTER || deployer.address;
  const ADMIN_FEE_TO = process.env.ADMIN_FEE_TO || deployer.address;
  const ADMIN_FEE_NUMERATOR = process.env.V2_ADMIN_FEE_NUMERATOR || 5;

  // ============ DEPLOY FACTORY ============
  console.log("1. Deploying AstralV2Factory...");
  const AstralV2Factory = await ethers.getContractFactory("AstralV2Factory");
  const factory = await AstralV2Factory.deploy(FEE_TO_SETTER);
  await factory.deployed();
  console.log("   AstralV2Factory deployed to:", factory.address);

  // ============ CONFIGURE ADMIN FEE ============
  console.log("\n2. Configuring admin fee...");
  
  // Set admin fee recipient
  const tx1 = await factory.setAdminFeeTo(ADMIN_FEE_TO);
  await tx1.wait();
  console.log("   Admin fee recipient set to:", ADMIN_FEE_TO);
  
  // Set admin fee numerator
  const tx2 = await factory.setAdminFeeNumerator(ADMIN_FEE_NUMERATOR);
  await tx2.wait();
  console.log("   Admin fee numerator set to:", ADMIN_FEE_NUMERATOR, "/ 30");
  console.log("   (Protocol gets", (ADMIN_FEE_NUMERATOR / 30 * 0.30).toFixed(4), "% of swaps)");

  // ============ GET INIT CODE HASH ============
  console.log("\n3. Computing INIT_CODE_HASH...");
  const AstralV2Pair = await ethers.getContractFactory("AstralV2Pair");
  const initCodeHash = ethers.utils.keccak256(AstralV2Pair.bytecode);
  console.log("   INIT_CODE_HASH:", initCodeHash);
  console.log("\n   ⚠️  UPDATE THIS IN YOUR ROUTER'S pairFor() FUNCTION!");

  // ============ SUMMARY ============
  console.log("\n============================================");
  console.log("DEPLOYMENT SUMMARY");
  console.log("============================================");
  console.log("Network:", network.name);
  console.log("Factory:", factory.address);
  console.log("FeeToSetter:", FEE_TO_SETTER);
  console.log("AdminFeeTo:", ADMIN_FEE_TO);
  console.log("AdminFeeNumerator:", ADMIN_FEE_NUMERATOR);
  console.log("INIT_CODE_HASH:", initCodeHash);
  console.log("============================================");
  
  // Save deployment info
  const deploymentInfo = {
    network: network.name,
    chainId: (await ethers.provider.getNetwork()).chainId,
    deployer: deployer.address,
    factory: factory.address,
    feeToSetter: FEE_TO_SETTER,
    adminFeeTo: ADMIN_FEE_TO,
    adminFeeNumerator: ADMIN_FEE_NUMERATOR,
    initCodeHash: initCodeHash,
    timestamp: new Date().toISOString()
  };
  
  console.log("\nDeployment info JSON:");
  console.log(JSON.stringify(deploymentInfo, null, 2));
  
  return deploymentInfo;
}

main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error(error);
    process.exit(1);
  });
