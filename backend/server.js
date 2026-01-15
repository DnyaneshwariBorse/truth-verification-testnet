/**
 * Truth Score API Server
 * REST API for automated truth verification
 */

require("dotenv").config();
const express = require("express");
const cors = require("cors");
const { TruthScoreCalculator } = require("./truthScoreService");

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware
app.use(cors());
app.use(express.json());

// Initialize calculator
let calculator;
try {
    calculator = new TruthScoreCalculator();
    console.log("✅ TruthScoreCalculator initialized");
} catch (error) {
    console.error("❌ Failed to initialize calculator:", error.message);
}

// Health check
app.get("/health", (req, res) => {
    res.json({
        status: "ok",
        service: "Truth Score API",
        contract: process.env.CONTRACT_ADDRESS,
        timestamp: new Date().toISOString()
    });
});

/**
 * POST /api/verify
 * Calculate and submit truth score to blockchain
 * 
 * Body: {
 *   dataHash: "0x...",
 *   metadata: { source, ipfsCid, description, etc. }
 * }
 */
app.post("/api/verify", async (req, res) => {
    try {
        const { dataHash, metadata } = req.body;

        if (!dataHash) {
            return res.status(400).json({ error: "dataHash is required" });
        }

        console.log(`\n🔍 Verification request: ${dataHash}`);

        const result = await calculator.verifyAndSubmit(dataHash, metadata || {});

        res.json({
            success: true,
            message: "Truth verified and indexed!",
            ...result,
            graphQuery: `query { truthScores(where: {id: "${result.dataHash}"}) { id score timestamp } }`
        });
    } catch (error) {
        console.error("❌ Verification error:", error.message);
        res.status(500).json({
            success: false,
            error: error.message
        });
    }
});

/**
 * POST /api/calculate
 * Calculate score WITHOUT submitting to blockchain
 */
app.post("/api/calculate", async (req, res) => {
    try {
        const { dataHash, metadata } = req.body;

        if (!dataHash) {
            return res.status(400).json({ error: "dataHash is required" });
        }

        const result = await calculator.calculateScore(dataHash, metadata || {});

        res.json({
            success: true,
            dataHash,
            ...result
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            error: error.message
        });
    }
});

/**
 * POST /api/batch-verify
 * Batch verify multiple data hashes
 * 
 * Body: {
 *   items: [
 *     { dataHash: "0x...", metadata: {} },
 *     { dataHash: "0x...", metadata: {} }
 *   ]
 * }
 */
app.post("/api/batch-verify", async (req, res) => {
    try {
        const { items } = req.body;

        if (!items || !Array.isArray(items) || items.length === 0) {
            return res.status(400).json({ error: "items array is required" });
        }

        if (items.length > 50) {
            return res.status(400).json({ error: "Maximum 50 items per batch" });
        }

        console.log(`\n📦 Batch verification: ${items.length} items`);

        const result = await calculator.batchVerifyAndSubmit(items);

        res.json({
            success: true,
            message: `Batch verified ${result.count} items!`,
            ...result
        });
    } catch (error) {
        console.error("❌ Batch verification error:", error.message);
        res.status(500).json({
            success: false,
            error: error.message
        });
    }
});

/**
 * GET /api/score/:dataHash
 * Query existing score from contract
 */
app.get("/api/score/:dataHash", async (req, res) => {
    try {
        const { dataHash } = req.params;
        const score = await calculator.getScore(dataHash);

        res.json({
            success: true,
            dataHash,
            score,
            verified: score > 0
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            error: error.message
        });
    }
});

/**
 * GET /api/verification/:dataHash
 * Get full verification details
 */
app.get("/api/verification/:dataHash", async (req, res) => {
    try {
        const { dataHash } = req.params;
        const verification = await calculator.getVerification(dataHash);

        res.json({
            success: true,
            ...verification
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            error: error.message
        });
    }
});

// Error handler
app.use((err, req, res, next) => {
    console.error("Server error:", err);
    res.status(500).json({ error: "Internal server error" });
});

// Start server
app.listen(PORT, () => {
    console.log(`
╔════════════════════════════════════════════╗
║     🔍 Truth Score API Server              ║
╠════════════════════════════════════════════╣
║  Port: ${PORT}                                ║
║  Contract: ${(process.env.CONTRACT_ADDRESS || "Not configured").slice(0, 20)}...  ║
╚════════════════════════════════════════════╝

Endpoints:
  POST /api/verify       - Calculate & submit score
  POST /api/calculate    - Calculate score only
  POST /api/batch-verify - Batch verification
  GET  /api/score/:hash  - Query stored score
  GET  /api/verification/:hash - Full details
  GET  /health           - Health check
`);
});

module.exports = app;
