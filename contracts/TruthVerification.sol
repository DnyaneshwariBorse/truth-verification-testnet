// SPDX-License-Identifier: MIT
pragma solidity ^0.8.19;

/**
 * @title TruthVerification
 * @dev Automated truth score verification for AI datasets on The Graph
 * @notice Stores and emits truth scores for indexing by The Graph subgraph
 */
contract TruthVerification {
    // Storage
    mapping(bytes32 => uint256) public truthScores;
    mapping(bytes32 => uint256) public timestamps;
    mapping(bytes32 => address) public verifiers;
    mapping(bytes32 => string) public metadata;
    
    // Events for The Graph indexing
    event QueryTruthScore(bytes32 indexed queryHash, uint256 score);
    event TruthVerified(
        bytes32 indexed dataHash, 
        uint256 score, 
        address indexed verifier,
        uint256 timestamp,
        string metadata
    );
    event ScoreUpdated(bytes32 indexed dataHash, uint256 oldScore, uint256 newScore);
    
    // Modifiers
    modifier validScore(uint256 score) {
        require(score <= 100, "Score must be 0-100");
        _;
    }
    
    /**
     * @dev Verify truth and store score (called by automated backend)
     * @param dataHash The hash of the data being verified
     * @param score The calculated truth score (0-100)
     */
    function verifyTruth(bytes32 dataHash, uint256 score) external validScore(score) {
        uint256 oldScore = truthScores[dataHash];
        
        truthScores[dataHash] = score;
        timestamps[dataHash] = block.timestamp;
        verifiers[dataHash] = msg.sender;
        
        emit QueryTruthScore(dataHash, score);
        emit TruthVerified(dataHash, score, msg.sender, block.timestamp, "");
        
        if (oldScore > 0) {
            emit ScoreUpdated(dataHash, oldScore, score);
        }
    }
    
    /**
     * @dev Verify truth with metadata
     * @param dataHash The hash of the data being verified
     * @param score The calculated truth score (0-100)
     * @param _metadata Additional context about the verification
     */
    function verifyTruthWithMetadata(
        bytes32 dataHash, 
        uint256 score,
        string calldata _metadata
    ) external validScore(score) {
        truthScores[dataHash] = score;
        timestamps[dataHash] = block.timestamp;
        verifiers[dataHash] = msg.sender;
        metadata[dataHash] = _metadata;
        
        emit QueryTruthScore(dataHash, score);
        emit TruthVerified(dataHash, score, msg.sender, block.timestamp, _metadata);
    }
    
    /**
     * @dev Batch verify multiple data hashes (gas efficient)
     * @param dataHashes Array of data hashes
     * @param scores Array of corresponding scores
     */
    function batchVerify(
        bytes32[] calldata dataHashes,
        uint256[] calldata scores
    ) external {
        require(dataHashes.length == scores.length, "Arrays must match");
        require(dataHashes.length <= 50, "Max 50 per batch");
        
        for (uint256 i = 0; i < dataHashes.length; i++) {
            require(scores[i] <= 100, "Score must be 0-100");
            
            truthScores[dataHashes[i]] = scores[i];
            timestamps[dataHashes[i]] = block.timestamp;
            verifiers[dataHashes[i]] = msg.sender;
            
            emit QueryTruthScore(dataHashes[i], scores[i]);
            emit TruthVerified(dataHashes[i], scores[i], msg.sender, block.timestamp, "");
        }
    }
    
    /**
     * @dev Query stored truth score
     * @param eventHash The hash to query
     * @return score The stored truth score
     */
    function queryTruthScore(bytes32 eventHash) external view returns (uint256) {
        return truthScores[eventHash];
    }
    
    /**
     * @dev Get full verification details
     * @param dataHash The hash to query
     */
    function getVerification(bytes32 dataHash) external view returns (
        uint256 score,
        uint256 timestamp,
        address verifier,
        string memory _metadata
    ) {
        return (
            truthScores[dataHash],
            timestamps[dataHash],
            verifiers[dataHash],
            metadata[dataHash]
        );
    }
}
