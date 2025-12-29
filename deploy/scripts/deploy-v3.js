// ============ ASTRAL PROTOCOL V3 DEPLOYMENT SCRIPT ============
const { ethers } = require("hardhat");

async function main() {
  const [deployer] = await ethers.getSigners();
  
  console.log("============================================");
  console.log("ASTRAL PROTOCOL V3 DEPLOYMENT");
  console.log("============================================");
  console.log("Deploying contracts with account:", deployer.address);
  console.log("Account balance:", (await deployer.getBalance()).toString());
  console.log("Network:", network.name);
  console.log("Chain ID:", (await ethers.provider.getNetwork()).chainId);
  console.log("============================================\n");

  // Configuration
  const PROTOCOL_FEE_RECIPIENT = process.env.ADMIN_FEE_TO || deployer.address;
  const PROTOCOL_FEE_PERCENT = process.env.V3_PROTOCOL_FEE_PERCENT || 10;

  // ============ DEPLOY FACTORY ============
  console.log("1. Deploying AstralV3Factory...");
  const AstralV3Factory = await ethers.getContractFactory("AstralV3Factory");
  const factory = await AstralV3Factory.deploy();
  await factory.deployed();
  console.log("   AstralV3Factory deployed to:", factory.address);

  // ============ CONFIGURE PROTOCOL FEE ============
  console.log("\n2. Configuring protocol fee...");
  
  // Set protocol fee recipient
  const tx1 = await factory.setProtocolFeeRecipient(PROTOCOL_FEE_RECIPIENT);
  await tx1.wait();
  console.log("   Protocol fee recipient set to:", PROTOCOL_FEE_RECIPIENT);
  
  // Set protocol fee percent
  const tx2 = await factory.setProtocolFeePercent(PROTOCOL_FEE_PERCENT);
  await tx2.wait();
  console.log("   Protocol fee percent set to:", PROTOCOL_FEE_PERCENT, "%");

  // ============ VERIFY FEE TIERS ============
  console.log("\n3. Verifying fee tiers...");
  const tiers = [
    { fee: 500, name: "0.05%" },
    { fee: 3000, name: "0.30%" },
    { fee: 10000, name: "1.00%" }
  ];
  
  for (const tier of tiers) {
    const tickSpacing = await factory.feeAmountTickSpacing(tier.fee);
    console.log(`   ${tier.name} fee tier: tickSpacing = ${tickSpacing}`);
  }

  // ============ GET POOL INIT CODE HASH ============
  console.log("\n4. Computing POOL_INIT_CODE_HASH...");
  const AstralV3Pool = await ethers.getContractFactory("AstralV3Pool");
  const poolInitCodeHash = ethers.utils.keccak256(AstralV3Pool.bytecode);
  console.log("   POOL_INIT_CODE_HASH:", poolInitCodeHash);
  console.log("\n   ⚠️  UPDATE THIS IN YOUR PERIPHERY CONTRACTS!");

  // ============ SUMMARY ============
  console.log("\n============================================");
  console.log("DEPLOYMENT SUMMARY");
  console.log("============================================");
  console.log("Network:", network.name);
  console.log("Factory:", factory.address);
  console.log("Owner:", deployer.address);
  console.log("ProtocolFeeRecipient:", PROTOCOL_FEE_RECIPIENT);
  console.log("ProtocolFeePercent:", PROTOCOL_FEE_PERCENT + "%");
  console.log("POOL_INIT_CODE_HASH:", poolInitCodeHash);
  console.log("============================================");
  
  // Save deployment info
  const deploymentInfo = {
    network: network.name,
    chainId: (await ethers.provider.getNetwork()).chainId,
    deployer: deployer.address,
    factory: factory.address,
    owner: deployer.address,
    protocolFeeRecipient: PROTOCOL_FEE_RECIPIENT,
    protocolFeePercent: PROTOCOL_FEE_PERCENT,
    poolInitCodeHash: poolInitCodeHash,
    feeTiers: {
      "0.05%": { fee: 500, tickSpacing: 10 },
      "0.30%": { fee: 3000, tickSpacing: 60 },
      "1.00%": { fee: 10000, tickSpacing: 200 }
    },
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
