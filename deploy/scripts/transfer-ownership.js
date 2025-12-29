// ============ TRANSFER OWNERSHIP TO MULTI-SIG ============
const { ethers } = require("hardhat");

async function main() {
  const [deployer] = await ethers.getSigners();
  
  console.log("============================================");
  console.log("TRANSFER OWNERSHIP TO MULTI-SIG");
  console.log("============================================");
  console.log("Current owner:", deployer.address);
  console.log("Network:", network.name);
  console.log("============================================\n");

  // CRITICAL: Set your multi-sig address here!
  const MULTISIG_ADDRESS = process.env.MULTISIG_ADDRESS;
  
  if (!MULTISIG_ADDRESS || MULTISIG_ADDRESS === ethers.constants.AddressZero) {
    console.error("ERROR: MULTISIG_ADDRESS not set!");
    console.log("Set MULTISIG_ADDRESS in your .env file");
    process.exit(1);
  }

  console.log("New owner (multi-sig):", MULTISIG_ADDRESS);
  console.log("");

  // Get factory addresses
  const V2_FACTORY = process.env.V2_FACTORY_ADDRESS;
  const V3_FACTORY = process.env.V3_FACTORY_ADDRESS;

  // ============ V2 OWNERSHIP TRANSFER ============
  if (V2_FACTORY) {
    console.log("Transferring V2 Factory ownership...");
    const v2Factory = await ethers.getContractAt("AstralV2Factory", V2_FACTORY);
    
    const currentFeeToSetter = await v2Factory.feeToSetter();
    console.log("  Current feeToSetter:", currentFeeToSetter);
    
    if (currentFeeToSetter.toLowerCase() !== deployer.address.toLowerCase()) {
      console.log("  ERROR: You are not the current feeToSetter!");
    } else {
      // Transfer feeToSetter
      console.log("  Setting feeToSetter to multi-sig...");
      const tx = await v2Factory.setFeeToSetter(MULTISIG_ADDRESS);
      await tx.wait();
      console.log("  ✓ V2 feeToSetter transferred to:", MULTISIG_ADDRESS);
    }
  }

  // ============ V3 OWNERSHIP TRANSFER ============
  if (V3_FACTORY) {
    console.log("\nTransferring V3 Factory ownership...");
    const v3Factory = await ethers.getContractAt("AstralV3Factory", V3_FACTORY);
    
    const currentOwner = await v3Factory.owner();
    console.log("  Current owner:", currentOwner);
    
    if (currentOwner.toLowerCase() !== deployer.address.toLowerCase()) {
      console.log("  ERROR: You are not the current owner!");
    } else {
      // Transfer ownership
      console.log("  Setting owner to multi-sig...");
      const tx = await v3Factory.setOwner(MULTISIG_ADDRESS);
      await tx.wait();
      console.log("  ✓ V3 owner transferred to:", MULTISIG_ADDRESS);
    }
  }

  console.log("\n============================================");
  console.log("OWNERSHIP TRANSFER COMPLETE");
  console.log("============================================");
  console.log("\n⚠️  IMPORTANT: Verify the multi-sig can call admin functions!");
  console.log("Test by calling setAdminFeeNumerator (V2) or setProtocolFeePercent (V3)");
  console.log("from your multi-sig.");
}

main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error(error);
    process.exit(1);
  });
