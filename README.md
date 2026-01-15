# Astraeus Truth Graph - Automated Truth Verification

Decentralized truth verification system using **The Graph Protocol** for indexing AI datasets with automated scoring.

## 🏗️ Architecture

```
┌─────────────────┐     ┌──────────────────────┐     ┌─────────────────┐
│   Your App/AI   │────▶│   Backend API        │────▶│  Smart Contract │
│   Training      │     │   (Auto Scoring)     │     │  (Arbitrum)     │
└─────────────────┘     └──────────────────────┘     └────────┬────────┘
                                                              │
                        ┌──────────────────────┐              ▼
                        │   The Graph          │◀─────  Events Emitted
                        │   Subgraph Indexer   │        (QueryTruthScore)
                        └──────────┬───────────┘
                                   │
                                   ▼
                        ┌──────────────────────┐
                        │   GraphQL API        │◀──── Consumers Query
                        │   (truthScores)      │
                        └──────────────────────┘
```

## 🚀 Quick Start

### 1. Start the Backend API

```bash
cd backend
npm install

# Configure environment
# Add your PRIVATE_KEY to .env for blockchain transactions

npm start
```

### 2. Verify Data (Automated Scoring)

```bash
curl -X POST http://localhost:3000/api/verify \
  -H 'Content-Type: application/json' \
  -d '{
    "dataHash": "0xYourDataHash",
    "metadata": {
      "source": "https://ethereum.org/data",
      "description": "Training data for AI model",
      "timestamp": "2026-01-14T00:00:00Z"
    }
  }'
```

**Response:**
```json
{
  "success": true,
  "dataHash": "0x...",
  "score": 85,
  "factors": {
    "hashIntegrity": 25,
    "contentAvailability": 15,
    "sourceReputation": 20,
    "crossReference": 7.5,
    "temporalValidity": 9,
    "aiAnalysis": 8.5
  },
  "txHash": "0x...",
  "graphQuery": "query { truthScores(where: {id: \"0x...\"}) { id score timestamp } }"
}
```

## 📊 Automated Scoring Factors

| Factor | Weight | Description |
|--------|--------|-------------|
| Hash Integrity | 25% | Valid bytes32 hash format |
| Content Availability | 20% | IPFS/URL content exists |
| Source Reputation | 20% | Trusted source domains |
| Cross-Reference | 15% | Multiple sources confirm |
| Temporal Validity | 10% | Data freshness |
| AI Analysis | 10% | Semantic quality check |

## 🔌 API Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/verify` | Calculate & submit score to blockchain |
| POST | `/api/calculate` | Calculate score without submitting |
| POST | `/api/batch-verify` | Batch verify multiple hashes |
| GET | `/api/score/:hash` | Query stored score |
| GET | `/api/verification/:hash` | Get full verification details |
| GET | `/health` | Service health check |

## 📁 Project Structure

```
the-graph demo/
├── backend/                 # Automated scoring backend
│   ├── server.js           # REST API server
│   ├── truthScoreService.js # AI score calculator
│   ├── watcher.js          # Event watcher service
│   └── test.js             # Test suite
├── contracts/
│   └── TruthVerification.sol # Enhanced smart contract
├── src/
│   └── mapping.ts          # Subgraph event handlers
├── abis/
│   └── TruthVerification.json
├── schema.graphql          # GraphQL schema
└── subgraph.yaml           # Subgraph manifest
```

## 🔗 Contract (Arbitrum One)

**Address:** `0x51cC02dB8052390645955CF39c1Ac55531131928`

### Functions
- `verifyTruth(bytes32 dataHash, uint256 score)` - Store verification
- `verifyTruthWithMetadata(...)` - With metadata
- `batchVerify(...)` - Batch operations
- `queryTruthScore(bytes32)` - Read score

## 📈 Query The Graph

```graphql
query {
  truthScores(first: 10, orderBy: timestamp, orderDirection: desc) {
    id
    score
    user
    timestamp
  }
  verifications(where: { score_gte: 80 }) {
    id
    queryHash
    score
    blockNumber
  }
}
```

**Endpoint:**
```
https://api.studio.thegraph.com/query/YOUR_ID/astraeus-truth-verification/version/latest
```

## 🛠️ Development

### Run Tests
```bash
cd backend
npm test
```

### Start Event Watcher
```bash
cd backend
npm run watcher
```

### Deploy New Contract
```bash
npx hardhat run script/deploy.js --network arbitrum
```

### Update Subgraph
```bash
graph codegen
graph build
graph deploy --studio astraeus-truth-verification
```

## 📜 License

MIT
