/**
 * Test Script for Automated Truth Score
 * Tests the scoring algorithm without blockchain
 */

require("dotenv").config();
const { TruthScoreCalculator } = require("./truthScoreService");

async function runTests() {
    console.log(`
╔════════════════════════════════════════════╗
║     🧪 Truth Score Calculator Tests        ║
╚════════════════════════════════════════════╝
`);

    const calculator = new TruthScoreCalculator();

    // Test cases
    const testCases = [
        {
            name: "Valid hash with full metadata",
            dataHash: "0xabcdef1234567890abcdef1234567890abcdef1234567890abcdef1234567890",
            metadata: {
                source: "https://ethereum.org/data",
                description: "Ethereum transaction data for AI training dataset verification with full provenance",
                timestamp: new Date().toISOString(),
                category: "blockchain",
                tags: ["ethereum", "transactions", "verified"],
                references: ["source1", "source2", "source3"]
            }
        },
        {
            name: "Valid hash with minimal metadata",
            dataHash: "0x1234567890abcdef1234567890abcdef1234567890abcdef1234567890abcdef",
            metadata: {
                source: "https://unknown-source.com"
            }
        },
        {
            name: "Valid hash with no metadata",
            dataHash: "0xdeadbeef1234567890abcdef1234567890abcdef1234567890abcdef12345678",
            metadata: {}
        },
        {
            name: "Short hash format",
            dataHash: "0xabc123",
            metadata: {
                source: "https://thegraph.com/data"
            }
        },
        {
            name: "Old data timestamp",
            dataHash: "0x9876543210abcdef9876543210abcdef9876543210abcdef9876543210abcdef",
            metadata: {
                timestamp: "2024-01-01T00:00:00Z",
                source: "https://ipfs.io/archive"
            }
        }
    ];

    console.log("Running test cases...\n");

    for (const testCase of testCases) {
        console.log(`─────────────────────────────────────────────`);
        console.log(`📌 Test: ${testCase.name}`);
        console.log(`   Hash: ${testCase.dataHash.slice(0, 20)}...`);

        try {
            const result = await calculator.calculateScore(testCase.dataHash, testCase.metadata);

            console.log(`\n   📊 Score: ${result.score}/100`);
            console.log(`   📋 Factors:`);
            for (const [factor, value] of Object.entries(result.factors)) {
                const bar = "█".repeat(Math.round(value / 2.5)) + "░".repeat(10 - Math.round(value / 2.5));
                console.log(`      ${factor.padEnd(20)}: ${bar} ${value.toFixed(1)}`);
            }
            console.log("");
        } catch (error) {
            console.log(`   ❌ Error: ${error.message}\n`);
        }
    }

    console.log(`─────────────────────────────────────────────`);
    console.log(`\n✅ All tests completed!`);
    console.log(`\nNext steps:`);
    console.log(`1. Configure .env with your PRIVATE_KEY`);
    console.log(`2. Run: npm start (to start API server)`);
    console.log(`3. POST to http://localhost:3000/api/verify with dataHash`);
}

runTests().catch(console.error);
