// Simple script to check wallet and save contract address to file
const hre = require("hardhat");
const fs = require("fs");

async function main() {
    const [signer] = await hre.ethers.getSigners();

    const balance = await hre.ethers.provider.getBalance(signer.address);
    const nonce = await hre.ethers.provider.getTransactionCount(signer.address);

    let output = "";
    output += "Wallet: " + signer.address + "\n";
    output += "Balance: " + hre.ethers.formatEther(balance) + " ETH\n";
    output += "Nonce: " + nonce + "\n";

    if (nonce > 0) {
        const contractAddress = hre.ethers.getCreateAddress({
            from: signer.address,
            nonce: nonce - 1
        });
        output += "CONTRACT_ADDRESS=" + contractAddress + "\n";

        // Write to file
        fs.writeFileSync("deployed_address.txt", output);
        console.log("Contract address written to deployed_address.txt");
        console.log(output);
    }
}

main().catch(console.error);
