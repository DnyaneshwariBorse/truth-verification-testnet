/**
 * Gas Fee Monitor for Arbitrum Mainnet
 * Tracks gas usage and costs for TruthVerification transactions
 */

require("dotenv").config();
const { ethers } = require("ethers");

class GasMonitor {
    constructor() {
        this.provider = new ethers.JsonRpcProvider(process.env.RPC_URL);
        this.contractAddress = process.env.CONTRACT_ADDRESS;
        this.totalGasUsed = BigInt(0);
        this.totalCostETH = 0;
        this.transactions = [];
    }

    /**
     * Get current Arbitrum gas prices
     */
    async getCurrentGasPrice() {
        const feeData = await this.provider.getFeeData();
        return {
            gasPrice: feeData.gasPrice,
            gasPriceGwei: ethers.formatUnits(feeData.gasPrice, "gwei"),
            maxFeePerGas: feeData.maxFeePerGas,
            maxPriorityFeePerGas: feeData.maxPriorityFeePerGas
        };
    }

    /**
     * Estimate gas for a single verification
     */
    async estimateVerifyGas(dataHash, score) {
        const wallet = new ethers.Wallet(process.env.PRIVATE_KEY, this.provider);
        const contract = new ethers.Contract(
            this.contractAddress,
            ["function verifyTruth(bytes32 dataHash, uint256 score) external"],
            wallet
        );

        const gasEstimate = await contract.verifyTruth.estimateGas(dataHash, score);
        const gasPrice = await this.getCurrentGasPrice();

        const costWei = gasEstimate * gasPrice.gasPrice;
        const costETH = parseFloat(ethers.formatEther(costWei));

        return {
            gasUnits: gasEstimate.toString(),
            gasPriceGwei: gasPrice.gasPriceGwei,
            estimatedCostETH: costETH.toFixed(8),
            estimatedCostUSD: await this.ethToUSD(costETH)
        };
    }

    /**
     * Estimate gas for batch verification
     */
    async estimateBatchGas(count) {
        // Approximate gas per item in batch (more efficient than single calls)
        const gasPerItem = 45000n; // ~45k gas per item in batch
        const baseGas = 21000n;    // Base transaction cost

        const totalGas = baseGas + (gasPerItem * BigInt(count));
        const gasPrice = await this.getCurrentGasPrice();

        const costWei = totalGas * gasPrice.gasPrice;
        const costETH = parseFloat(ethers.formatEther(costWei));

        // Compare to single calls
        const singleCallGas = 65000n; // ~65k gas for single verifyTruth
        const singleTotalGas = singleCallGas * BigInt(count);
        const singleCostWei = singleTotalGas * gasPrice.gasPrice;
        const singleCostETH = parseFloat(ethers.formatEther(singleCostWei));

        const savings = ((singleCostETH - costETH) / singleCostETH * 100).toFixed(1);

        return {
            batchGasUnits: totalGas.toString(),
            batchCostETH: costETH.toFixed(8),
            singleCallsCostETH: singleCostETH.toFixed(8),
            gasSavingsPercent: savings + "%",
            recommendation: count >= 5 ? "✅ Use batch (saves gas)" : "Single calls OK for small batches"
        };
    }

    /**
     * Track a completed transaction
     */
    trackTransaction(txReceipt, type = "verify") {
        const gasUsed = txReceipt.gasUsed;
        const gasPrice = txReceipt.gasPrice || txReceipt.effectiveGasPrice;
        const costWei = gasUsed * gasPrice;
        const costETH = parseFloat(ethers.formatEther(costWei));

        const txData = {
            hash: txReceipt.hash,
            type,
            gasUsed: gasUsed.toString(),
            gasPriceGwei: ethers.formatUnits(gasPrice, "gwei"),
            costETH: costETH.toFixed(8),
            timestamp: new Date().toISOString()
        };

        this.transactions.push(txData);
        this.totalGasUsed += gasUsed;
        this.totalCostETH += costETH;

        return txData;
    }

    /**
     * Get summary of all tracked transactions
     */
    getSummary() {
        return {
            totalTransactions: this.transactions.length,
            totalGasUsed: this.totalGasUsed.toString(),
            totalCostETH: this.totalCostETH.toFixed(8),
            averageGasPerTx: this.transactions.length > 0
                ? (this.totalGasUsed / BigInt(this.transactions.length)).toString()
                : "0",
            transactions: this.transactions
        };
    }

    /**
     * Convert ETH to USD (approximate)
     */
    async ethToUSD(ethAmount) {
        // Using approximate ETH price - in production, use an oracle
        const ethPriceUSD = 2500; // Update this or fetch from API
        return (ethAmount * ethPriceUSD).toFixed(4);
    }

    /**
     * Display gas report
     */
    async printGasReport() {
        console.log("\n╔════════════════════════════════════════════════════════════╗");
        console.log("║           ⛽ ARBITRUM MAINNET GAS REPORT                    ║");
        console.log("╠════════════════════════════════════════════════════════════╣");

        const gasPrice = await this.getCurrentGasPrice();
        console.log(`║  Current Gas Price: ${gasPrice.gasPriceGwei} Gwei`);

        // Estimate costs for common operations
        const singleVerify = await this.estimateBatchGas(1);
        const batch10 = await this.estimateBatchGas(10);
        const batch50 = await this.estimateBatchGas(50);

        console.log("╠════════════════════════════════════════════════════════════╣");
        console.log("║  ESTIMATED COSTS (at current gas price):                   ║");
        console.log(`║  • Single verify:    ~${singleVerify.batchCostETH} ETH`);
        console.log(`║  • Batch 10 items:   ~${batch10.batchCostETH} ETH (${batch10.gasSavingsPercent} saved)`);
        console.log(`║  • Batch 50 items:   ~${batch50.batchCostETH} ETH (${batch50.gasSavingsPercent} saved)`);
        console.log("╠════════════════════════════════════════════════════════════╣");
        console.log("║  💡 TIP: Use batchVerify() for 5+ items to save gas!       ║");
        console.log("╚════════════════════════════════════════════════════════════╝\n");

        return { gasPrice, singleVerify, batch10, batch50 };
    }
}

// CLI usage
if (require.main === module) {
    const monitor = new GasMonitor();
    monitor.printGasReport().catch(console.error);
}

module.exports = { GasMonitor };
