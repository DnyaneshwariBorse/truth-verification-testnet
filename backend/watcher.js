/**
 * Event Watcher Service
 * Listens for blockchain events and auto-processes verifications
 */

require("dotenv").config();
const { ethers } = require("ethers");
const { TruthScoreCalculator, CONTRACT_ABI } = require("./truthScoreService");

class TruthScoreWatcher {
    constructor() {
        this.providerUrl = process.env.RPC_URL;
        this.contractAddress = process.env.CONTRACT_ADDRESS;

        // Use WebSocket for real-time events if available
        this.provider = new ethers.JsonRpcProvider(this.providerUrl);
        this.contract = new ethers.Contract(this.contractAddress, CONTRACT_ABI, this.provider);
        this.calculator = new TruthScoreCalculator();

        this.isRunning = false;
        this.processedEvents = new Set();
    }

    /**
     * Start watching for events
     */
    async start() {
        console.log(`
╔════════════════════════════════════════════╗
║     👁️ Truth Score Watcher Started         ║
╠════════════════════════════════════════════╣
║  Contract: ${this.contractAddress.slice(0, 20)}...  ║
║  Network: Arbitrum One                     ║
╚════════════════════════════════════════════╝
    `);

        this.isRunning = true;

        // Listen for TruthVerified events
        this.contract.on("TruthVerified", async (dataHash, score, verifier, timestamp, metadata, event) => {
            const eventId = event.log.transactionHash + "-" + event.log.index;

            if (this.processedEvents.has(eventId)) return;
            this.processedEvents.add(eventId);

            console.log(`\n📡 New TruthVerified Event:`);
            console.log(`   Hash: ${dataHash}`);
            console.log(`   Score: ${score}`);
            console.log(`   Verifier: ${verifier}`);
            console.log(`   Block: ${event.log.blockNumber}`);
            console.log(`   Tx: ${event.log.transactionHash}`);
        });

        // Listen for QueryTruthScore events
        this.contract.on("QueryTruthScore", async (queryHash, score, event) => {
            console.log(`\n📊 QueryTruthScore Event:`);
            console.log(`   Hash: ${queryHash}`);
            console.log(`   Score: ${score}`);
        });

        console.log("👂 Listening for events...\n");

        // Keep alive
        this.keepAlive();
    }

    /**
     * Process pending verification queue
     * Call this for items that need automated scoring
     */
    async processVerificationQueue(items) {
        console.log(`\n📋 Processing ${items.length} items from queue...`);

        for (const item of items) {
            try {
                const result = await this.calculator.verifyAndSubmit(item.dataHash, item.metadata);
                console.log(`✅ Processed: ${item.dataHash} → Score: ${result.score}`);
            } catch (error) {
                console.error(`❌ Failed: ${item.dataHash} - ${error.message}`);
            }

            // Rate limiting
            await this.sleep(1000);
        }
    }

    /**
     * Poll for new data to verify (alternative to WebSocket)
     */
    async startPolling(intervalMs = 30000) {
        console.log(`🔄 Starting polling every ${intervalMs / 1000}s...`);

        while (this.isRunning) {
            try {
                // Check for new blocks
                const blockNumber = await this.provider.getBlockNumber();
                console.log(`📦 Current block: ${blockNumber}`);

                // Query recent events
                const filter = this.contract.filters.TruthVerified();
                const events = await this.contract.queryFilter(filter, blockNumber - 100, blockNumber);

                console.log(`📊 Recent verifications: ${events.length}`);

            } catch (error) {
                console.error(`⚠️ Polling error: ${error.message}`);
            }

            await this.sleep(intervalMs);
        }
    }

    /**
     * Keep the watcher alive
     */
    keepAlive() {
        setInterval(() => {
            if (this.isRunning) {
                console.log(`💓 Watcher alive - ${new Date().toISOString()}`);
            }
        }, 60000); // Heartbeat every minute
    }

    /**
     * Stop the watcher
     */
    stop() {
        console.log("🛑 Stopping watcher...");
        this.isRunning = false;
        this.contract.removeAllListeners();
    }

    sleep(ms) {
        return new Promise(resolve => setTimeout(resolve, ms));
    }
}

// Run if executed directly
if (require.main === module) {
    const watcher = new TruthScoreWatcher();
    watcher.start();

    // Handle graceful shutdown
    process.on("SIGINT", () => {
        watcher.stop();
        process.exit(0);
    });
}

module.exports = { TruthScoreWatcher };
