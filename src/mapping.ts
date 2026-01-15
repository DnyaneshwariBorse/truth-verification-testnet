import { BigInt, Bytes } from "@graphprotocol/graph-ts"
import { QueryTruthScore } from "../generated/TruthVerification/TruthVerification"
import { TruthScore, Verification } from "../generated/schema"

export function handleQueryTruthScore(event: QueryTruthScore): void {
  // Create TruthScore entity
  let truthScore = new TruthScore(event.params.queryHash.toHex());
  
  // SIMPLE AI SIMULATION - Use the score from contract event
  // In production, this would be calculated by backend before calling contract
  let finalScore = event.params.score;
  
  // Ensure score is between 0-100
  if (finalScore.lt(BigInt.fromI32(0))) {
    finalScore = BigInt.fromI32(0);
  }
  if (finalScore.gt(BigInt.fromI32(100))) {
    finalScore = BigInt.fromI32(100);
  }
  
  truthScore.score = finalScore;
  truthScore.user = event.transaction.from;
  truthScore.timestamp = event.block.timestamp;
  truthScore.save();
  
  // Create Verification entity
  let verification = new Verification(
    event.transaction.hash.toHex() + "-" + event.logIndex.toString()
  );
  verification.queryHash = event.params.queryHash;
  verification.score = finalScore;
  verification.blockNumber = event.block.number;
  verification.save();
}
