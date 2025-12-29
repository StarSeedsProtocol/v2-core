// ============ CREATE INITIAL POOLS/PAIRS SCRIPT ============
const { ethers } = require("hardhat");
const chainConfig = require("../config/chain-config.json");

async function main() {
  const [deployer] = await ethers.getSigners();
  const networkName = network.name;
  const config = chainConfig.chains[networkName];
  
  if (!config) {
    console.error(`No config found for network: ${networkName}`);
    process.exit(1);
  }

  console.log("============================================");
  console.log("CREATE INITIAL PAIRS/POOLS");
  console.log("============================================");
  console.log("Network:", networkName);
  console.log("Wrapped Native:", config.wrappedNativeName, config.wrappedNative);
  console.log("============================================\n");

  // Get factory addresses from deployment files or environment
  const V2_FACTORY = process.env.V2_FACTORY_ADDRESS;
  const V3_FACTORY = process.env.V3_FACTORY_ADDRESS;

  if (!V2_FACTORY && !V3_FACTORY) {
    console.error("No factory addresses provided!");
    console.log("Set V2_FACTORY_ADDRESS and/or V3_FACTORY_ADDRESS in .env");
    process.exit(1);
  }

  // ============ V2 PAIRS ============
  if (V2_FACTORY) {
    console.log("Creating V2 Pairs...\n");
    
    const v2Factory = await ethers.getContractAt("AstralV2Factory", V2_FACTORY);
    
    // Create pairs with stablecoins
    const stablecoins = config.stablecoins || {};
    
    for (const [name, address] of Object.entries(stablecoins)) {
      console.log(`Creating ${config.wrappedNativeName}/${name} pair...`);
      
      try {
        // Check if pair exists
        const existingPair = await v2Factory.getPair(config.wrappedNative, address);
        if (existingPair !== ethers.constants.AddressZero) {
          console.log(`  Pair already exists: ${existingPair}`);
          continue;
        }
        
        const tx = await v2Factory.createPair(config.wrappedNative, address);
        const receipt = await tx.wait();
        
        // Get pair address from event
        const event = receipt.events.find(e => e.event === 'PairCreated');
        console.log(`  Pair created: ${event.args.pair}`);
      } catch (error) {
        console.log(`  Error: ${error.message}`);
      }
    }
  }

  // ============ V3 POOLS ============
  if (V3_FACTORY) {
    console.log("\nCreating V3 Pools...\n");
    
    const v3Factory = await ethers.getContractAt("AstralV3Factory", V3_FACTORY);
    
    // Fee tiers to create pools for
    const feeTiers = [500, 3000, 10000]; // 0.05%, 0.30%, 1.00%
    const stablecoins = config.stablecoins || {};
    
    for (const [name, address] of Object.entries(stablecoins)) {
      for (const fee of feeTiers) {
        console.log(`Creating ${config.wrappedNativeName}/${name} pool (${fee/10000}% fee)...`);
        
        try {
          // Check if pool exists
          const existingPool = await v3Factory.getPool(config.wrappedNative, address, fee);
          if (existingPool !== ethers.constants.AddressZero) {
            console.log(`  Pool already exists: ${existingPool}`);
            continue;
          }
          
          const tx = await v3Factory.createPool(config.wrappedNative, address, fee);
          const receipt = await tx.wait();
          
          // Get pool address from event
          const event = receipt.events.find(e => e.event === 'PoolCreated');
          console.log(`  Pool created: ${event.args.pool}`);
        } catch (error) {
          console.log(`  Error: ${error.message}`);
        }
      }
    }
  }

  console.log("\n============================================");
  console.log("POOL CREATION COMPLETE");
  console.log("============================================");
}

main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error(error);
    process.exit(1);
  });
