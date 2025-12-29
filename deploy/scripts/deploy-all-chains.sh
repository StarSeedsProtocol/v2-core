#!/bin/bash

# ============ ASTRAL PROTOCOL MULTI-CHAIN DEPLOYMENT ============
# This script deploys V2 and V3 to multiple chains

set -e

echo "============================================"
echo "ASTRAL PROTOCOL MULTI-CHAIN DEPLOYMENT"
echo "============================================"
echo ""

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

# Check if .env exists
if [ ! -f .env ]; then
    echo -e "${RED}ERROR: .env file not found!${NC}"
    echo "Copy .env.example to .env and configure your settings."
    exit 1
fi

# Load environment variables
source .env

# Validate required variables
if [ -z "$PRIVATE_KEY" ] || [ "$PRIVATE_KEY" == "0x0000000000000000000000000000000000000000000000000000000000000000" ]; then
    echo -e "${RED}ERROR: PRIVATE_KEY not set in .env${NC}"
    exit 1
fi

# Define chains to deploy to
# Comment out chains you don't want to deploy to
CHAINS=(
    # "ethereum"      # Mainnet - uncomment when ready
    "sepolia"         # Testnet first!
    # "arbitrum"
    # "arbitrumSepolia"
    # "optimism"
    # "base"
    # "baseSepolia"
    # "polygon"
    # "bsc"
    # "avalanche"
)

# Create deployments directory
mkdir -p deployments

# Deploy to each chain
for chain in "${CHAINS[@]}"; do
    echo ""
    echo -e "${YELLOW}============================================${NC}"
    echo -e "${YELLOW}Deploying to: $chain${NC}"
    echo -e "${YELLOW}============================================${NC}"
    
    # Deploy V2
    echo -e "\n${GREEN}Deploying V2...${NC}"
    npx hardhat run scripts/deploy-v2.js --network $chain > deployments/${chain}-v2.json 2>&1 || {
        echo -e "${RED}V2 deployment failed on $chain${NC}"
        cat deployments/${chain}-v2.json
        continue
    }
    echo -e "${GREEN}V2 deployed successfully!${NC}"
    
    # Deploy V3
    echo -e "\n${GREEN}Deploying V3...${NC}"
    npx hardhat run scripts/deploy-v3.js --network $chain > deployments/${chain}-v3.json 2>&1 || {
        echo -e "${RED}V3 deployment failed on $chain${NC}"
        cat deployments/${chain}-v3.json
        continue
    }
    echo -e "${GREEN}V3 deployed successfully!${NC}"
    
    echo -e "\n${GREEN}✓ $chain deployment complete!${NC}"
done

echo ""
echo -e "${GREEN}============================================${NC}"
echo -e "${GREEN}ALL DEPLOYMENTS COMPLETE!${NC}"
echo -e "${GREEN}============================================${NC}"
echo ""
echo "Deployment files saved to ./deployments/"
ls -la deployments/
