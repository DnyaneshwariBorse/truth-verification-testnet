/**
 * Deploy Script for Sepolia Testnet
 * Uses automated truth scoring
 */

const hre = require("hardhat");

async function main() {
  console.log("🚀 Deploying TruthVerification to Sepolia Testnet...\n");

  // Get the network
  const network = hre.network.name;
  console.log(`📡 Network: ${network}`);

  // Deploy contract
  const TruthVerification = await hre.ethers.getContractFactory("TruthVerification");
  const truth = await TruthVerification.deploy();

  await truth.waitForDeployment();
  const contractAddress = await truth.getAddress();

  console.log("\n✅ TruthVerification deployed to:", contractAddress);
  console.log("\n─────────────────────────────────────────────");
  console.log("📝 NEXT STEPS:");
  console.log("─────────────────────────────────────────────");
  console.log(`\n1. Update your backend/.env file:`);
  console.log(`   CONTRACT_ADDRESS=${contractAddress}`);
  console.log(`\n2. Restart your backend server:`);
  console.log(`   cd backend && npm start`);
  console.log(`\n3. Test the API:`);
  console.log(`   POST http://localhost:3000/api/verify`);
  console.log(`\n4. Deploy subgraph to The Graph Studio for Sepolia`);
  console.log("─────────────────────────────────────────────");

  // Quick test - verify the contract works
  console.log("\n🧪 Testing contract...");

  const testHash = "0xabcdef1234567890abcdef1234567890abcdef1234567890abcdef1234567890";
  const testScore = 85;

  const tx = await truth.verifyTruth(testHash, testScore);
  await tx.wait();

  const storedScore = await truth.queryTruthScore(testHash);
  console.log(`✅ Test verification successful! Score stored: ${storedScore}`);
  console.log(`🔗 Transaction: ${tx.hash}`);

  console.log("\n🎉 Deployment Complete!");
}

main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error("❌ Deploy failed:", error);
    process.exit(1);
  });
