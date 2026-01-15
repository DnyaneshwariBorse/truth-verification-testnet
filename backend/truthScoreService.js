/**
 * TruthScoreCalculator - Automated AI Truth Score Service
 * Calculates truth scores based on multiple verification factors
 */

const { ethers } = require("ethers");

// Contract ABI (matching enhanced TruthVerification.sol)
const CONTRACT_ABI = [
  "event QueryTruthScore(bytes32 indexed queryHash, uint256 score)",
  "event TruthVerified(bytes32 indexed dataHash, uint256 score, address indexed verifier, uint256 timestamp, string metadata)",
  "function verifyTruth(bytes32 dataHash, uint256 score) external",
  "function verifyTruthWithMetadata(bytes32 dataHash, uint256 score, string calldata metadata) external",
  "function batchVerify(bytes32[] calldata dataHashes, uint256[] calldata scores) external",
  "function queryTruthScore(bytes32 eventHash) external view returns (uint256)",
  "function getVerification(bytes32 dataHash) external view returns (uint256 score, uint256 timestamp, address verifier, string memory metadata)"
];

class TruthScoreCalculator {
  constructor(config = {}) {
    this.providerUrl = config.providerUrl || process.env.RPC_URL;
    this.contractAddress = config.contractAddress || process.env.CONTRACT_ADDRESS;
    this.privateKey = config.privateKey || process.env.PRIVATE_KEY;
    
    // Initialize provider and wallet
    this.provider = new ethers.JsonRpcProvider(this.providerUrl);
    
    if (this.privateKey) {
      this.wallet = new ethers.Wallet(this.privateKey, this.provider);
      this.contract = new ethers.Contract(this.contractAddress, CONTRACT_ABI, this.wallet);
    }
    
    this.readContract = new ethers.Contract(this.contractAddress, CONTRACT_ABI, this.provider);
    
    // Scoring weights (configurable)
    this.weights = {
      contentAvailability: 20,    // IPFS/content exists
      hashIntegrity: 25,          // Hash format valid
      sourceReputation: 20,       // Known trusted source
      crossReference: 15,         // Multiple sources confirm
      temporalValidity: 10,       // Recent/timely data
      aiAnalysis: 10              // AI semantic check
    };
    
    // Trusted sources registry
    this.trustedSources = new Set([
      "ethereum.org",
      "arbitrum.io",
      "thegraph.com",
      "ipfs.io",
      "chainlink.com"
    ]);
  }

  /**
   * MAIN: Calculate automated truth score
   * @param {string} dataHash - The data hash to verify
   * @param {object} metadata - Additional context for verification
   * @returns {number} Score from 0-100
   */
  async calculateScore(dataHash, metadata = {}) {
    console.log(`🔍 Calculating score for: ${dataHash}`);
    
    let score = 0;
    const factors = {};
    
    // Factor 1: Hash Integrity (is it a valid hash?)
    const hashScore = this.checkHashIntegrity(dataHash);
    factors.hashIntegrity = hashScore;
    score += hashScore;
    
    // Factor 2: Content Availability (check IPFS/source)
    const contentScore = await this.checkContentAvailability(dataHash, metadata);
    factors.contentAvailability = contentScore;
    score += contentScore;
    
    // Factor 3: Source Reputation
    const reputationScore = this.checkSourceReputation(metadata.source);
    factors.sourceReputation = reputationScore;
    score += reputationScore;
    
    // Factor 4: Cross-Reference Validation
    const crossRefScore = await this.crossReferenceCheck(dataHash, metadata);
    factors.crossReference = crossRefScore;
    score += crossRefScore;
    
    // Factor 5: Temporal Validity
    const temporalScore = this.checkTemporalValidity(metadata.timestamp);
    factors.temporalValidity = temporalScore;
    score += temporalScore;
    
    // Factor 6: AI Semantic Analysis
    const aiScore = await this.aiSemanticAnalysis(dataHash, metadata);
    factors.aiAnalysis = aiScore;
    score += aiScore;
    
    // Ensure score is within bounds
    const finalScore = Math.min(100, Math.max(0, Math.round(score)));
    
    console.log(`✅ Final Score: ${finalScore}/100`);
    console.log(`📊 Factors:`, factors);
    
    return { score: finalScore, factors };
  }

  /**
   * Check if hash format is valid
   */
  checkHashIntegrity(dataHash) {
    // Valid bytes32 format
    if (/^0x[a-fA-F0-9]{64}$/.test(dataHash)) {
      return this.weights.hashIntegrity;
    }
    // Valid shorter hash (will be padded)
    if (/^0x[a-fA-F0-9]+$/.test(dataHash) && dataHash.length <= 66) {
      return this.weights.hashIntegrity * 0.8;
    }
    return 0;
  }

  /**
   * Check if content is available (IPFS, URL, etc.)
   */
  async checkContentAvailability(dataHash, metadata = {}) {
    try {
      // If IPFS CID provided in metadata
      if (metadata.ipfsCid) {
        const ipfsUrl = `${process.env.IPFS_GATEWAY || 'https://ipfs.io/ipfs/'}${metadata.ipfsCid}`;
        const response = await fetch(ipfsUrl, { method: 'HEAD', timeout: 5000 });
        if (response.ok) {
          return this.weights.contentAvailability;
        }
      }
      
      // If direct URL provided
      if (metadata.sourceUrl) {
        const response = await fetch(metadata.sourceUrl, { method: 'HEAD', timeout: 5000 });
        if (response.ok) {
          return this.weights.contentAvailability;
        }
      }
      
      // No content verification possible - partial score
      return this.weights.contentAvailability * 0.5;
    } catch (error) {
      console.warn(`⚠️ Content check failed: ${error.message}`);
      return this.weights.contentAvailability * 0.3;
    }
  }

  /**
   * Check source reputation
   */
  checkSourceReputation(source) {
    if (!source) return this.weights.sourceReputation * 0.5;
    
    // Check against trusted sources
    const domain = source.toLowerCase().replace(/^https?:\/\//, '').split('/')[0];
    
    if (this.trustedSources.has(domain)) {
      return this.weights.sourceReputation;
    }
    
    // Partial score for unknown but formatted sources
    if (domain.includes('.')) {
      return this.weights.sourceReputation * 0.6;
    }
    
    return this.weights.sourceReputation * 0.3;
  }

  /**
   * Cross-reference against multiple sources
   */
  async crossReferenceCheck(dataHash, metadata = {}) {
    // Simulate cross-reference checking
    // In production, this would query multiple oracles/sources
    
    const referenceCount = metadata.references?.length || 0;
    
    if (referenceCount >= 3) return this.weights.crossReference;
    if (referenceCount >= 2) return this.weights.crossReference * 0.8;
    if (referenceCount >= 1) return this.weights.crossReference * 0.6;
    
    // Default: base cross-reference score
    return this.weights.crossReference * 0.5;
  }

  /**
   * Check temporal validity (freshness of data)
   */
  checkTemporalValidity(timestamp) {
    if (!timestamp) return this.weights.temporalValidity * 0.5;
    
    const now = Date.now();
    const dataTime = new Date(timestamp).getTime();
    const ageHours = (now - dataTime) / (1000 * 60 * 60);
    
    // Fresh data (< 1 hour)
    if (ageHours < 1) return this.weights.temporalValidity;
    // Recent (< 24 hours)
    if (ageHours < 24) return this.weights.temporalValidity * 0.9;
    // Within a week
    if (ageHours < 168) return this.weights.temporalValidity * 0.7;
    // Within a month
    if (ageHours < 720) return this.weights.temporalValidity * 0.5;
    
    // Older data
    return this.weights.temporalValidity * 0.3;
  }

  /**
   * AI semantic analysis (placeholder for LLM integration)
   */
  async aiSemanticAnalysis(dataHash, metadata = {}) {
    // In production, integrate with OpenAI or local LLM
    // For now, use deterministic scoring based on metadata quality
    
    let aiScore = this.weights.aiAnalysis * 0.5; // Base score
    
    if (metadata.description && metadata.description.length > 50) {
      aiScore += this.weights.aiAnalysis * 0.2;
    }
    
    if (metadata.category) {
      aiScore += this.weights.aiAnalysis * 0.15;
    }
    
    if (metadata.tags?.length > 0) {
      aiScore += this.weights.aiAnalysis * 0.15;
    }
    
    return Math.min(this.weights.aiAnalysis, aiScore);
  }

  /**
   * Calculate score and submit to blockchain
   */
  async verifyAndSubmit(dataHash, metadata = {}) {
    if (!this.wallet) {
      throw new Error("Wallet not configured - cannot submit transactions");
    }
    
    // Ensure proper bytes32 format
    const formattedHash = this.formatToBytes32(dataHash);
    
    // Calculate automated score
    const { score, factors } = await this.calculateScore(dataHash, metadata);
    
    console.log(`📝 Submitting to blockchain: ${formattedHash} → ${score}`);
    
    try {
      let tx;
      if (metadata && Object.keys(metadata).length > 0) {
        const metadataStr = JSON.stringify(metadata);
        tx = await this.contract.verifyTruthWithMetadata(formattedHash, score, metadataStr);
      } else {
        tx = await this.contract.verifyTruth(formattedHash, score);
      }
      
      const receipt = await tx.wait();
      
      console.log(`✅ Transaction confirmed: ${receipt.hash}`);
      
      return {
        success: true,
        dataHash: formattedHash,
        score,
        factors,
        txHash: receipt.hash,
        blockNumber: receipt.blockNumber,
        gasUsed: receipt.gasUsed.toString()
      };
    } catch (error) {
      console.error(`❌ Transaction failed: ${error.message}`);
      throw error;
    }
  }

  /**
   * Batch verify multiple hashes
   */
  async batchVerifyAndSubmit(items) {
    if (!this.wallet) {
      throw new Error("Wallet not configured");
    }
    
    const hashes = [];
    const scores = [];
    const results = [];
    
    for (const item of items) {
      const formattedHash = this.formatToBytes32(item.dataHash);
      const { score, factors } = await this.calculateScore(item.dataHash, item.metadata);
      
      hashes.push(formattedHash);
      scores.push(score);
      results.push({ dataHash: formattedHash, score, factors });
    }
    
    console.log(`📝 Batch submitting ${hashes.length} verifications...`);
    
    const tx = await this.contract.batchVerify(hashes, scores);
    const receipt = await tx.wait();
    
    console.log(`✅ Batch transaction confirmed: ${receipt.hash}`);
    
    return {
      success: true,
      count: hashes.length,
      results,
      txHash: receipt.hash,
      blockNumber: receipt.blockNumber
    };
  }

  /**
   * Query existing score from contract
   */
  async getScore(dataHash) {
    const formattedHash = this.formatToBytes32(dataHash);
    const score = await this.readContract.queryTruthScore(formattedHash);
    return Number(score);
  }

  /**
   * Get full verification details
   */
  async getVerification(dataHash) {
    const formattedHash = this.formatToBytes32(dataHash);
    const [score, timestamp, verifier, metadata] = await this.readContract.getVerification(formattedHash);
    
    return {
      dataHash: formattedHash,
      score: Number(score),
      timestamp: Number(timestamp),
      verifier,
      metadata: metadata || null
    };
  }

  /**
   * Format hash to bytes32
   */
  formatToBytes32(hash) {
    if (/^0x[a-fA-F0-9]{64}$/.test(hash)) {
      return hash;
    }
    // Pad shorter hashes
    return ethers.zeroPadValue(ethers.toBeHex(hash), 32);
  }
}

module.exports = { TruthScoreCalculator, CONTRACT_ABI };
