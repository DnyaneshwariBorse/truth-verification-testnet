/**
 * Debug Script - Check if events are being emitted correctly
 */
require("dotenv").config();
const { ethers } = require("ethers");

const CONTRACT_ABI = [
    "event QueryTruthScore(bytes32 indexed queryHash, uint256 score)",
    "event TruthVerified(bytes32 indexed dataHash, uint256 score, address indexed verifier, uint256 timestamp, string metadata)"
];

async function debug() {
    console.log("\n🔍 DEBUG: Checking Contract Events\n");
    console.log("=".repeat(50));

    // Config check
    console.log("\n📋 Configuration:");
    console.log(`   RPC_URL: ${process.env.RPC_URL || "NOT SET!"}`);
    console.log(`   CONTRACT: ${process.env.CONTRACT_ADDRESS || "NOT SET!"}`);

    const provider = new ethers.JsonRpcProvider(process.env.RPC_URL);
    const contract = new ethers.Contract(process.env.CONTRACT_ADDRESS, CONTRACT_ABI, provider);

    // Get current block
    const currentBlock = await provider.getBlockNumber();
    console.log(`   Current Block: ${currentBlock}`);

    // Check for recent events (last 1000 blocks)
    const fromBlock = currentBlock - 1000;
    console.log(`\n📡 Scanning events from block ${fromBlock} to ${currentBlock}...`);

    // Query QueryTruthScore events
    const filter1 = contract.filters.QueryTruthScore();
    const events1 = await contract.queryFilter(filter1, fromBlock, currentBlock);

    console.log(`\n✅ Found ${events1.length} QueryTruthScore events:`);

    if (events1.length === 0) {
        console.log("   ⚠️  NO EVENTS FOUND!");
        console.log("   This means either:");
        console.log("   1. No transactions sent to this contract recently");
        console.log("   2. Wrong contract address in .env");
        console.log("   3. Contract not deployed on this network");
    } else {
        events1.forEach((event, i) => {
            console.log(`\n   Event ${i + 1}:`);
            console.log(`   - Block: ${event.blockNumber}`);
            console.log(`   - TxHash: ${event.transactionHash}`);
            console.log(`   - QueryHash: ${event.args.queryHash}`);
            console.log(`   - Score: ${event.args.score.toString()}`);
        });
    }

    // Query TruthVerified events
    const filter2 = contract.filters.TruthVerified();
    const events2 = await contract.queryFilter(filter2, fromBlock, currentBlock);

    console.log(`\n✅ Found ${events2.length} TruthVerified events`);

    console.log("\n" + "=".repeat(50));
    console.log("DEBUG COMPLETE\n");
}

debug().catch(console.error);
