# NFT Smart Contract Project

This project implements a secure and fully tested ERC-721 compatible Non-Fungible Token (NFT) smart contract using Solidity and Hardhat. The contract includes features like access control, pausable interactions, maximum supply enforcement, and token metadata management.

## Core Features
1. **ERC-721 Interface:** Full compatibility with standard wallets and marketplaces.
2. **Access Control:** `Ownable` pattern ensures only the administrator can mint tokens or alter configurations (like pausing or base URI).
3. **Pausable:** The contract state can be paused by the owner in case of an emergency, preventing all token transfers and minting.
4. **Capped Supply:** Ensures the total supply never exceeds `maxSupply`, enforced during the minting process.
5. **Robust Testing:** Tested thoroughly using Chai and Ethers.js, covering standard operations, revert scenarios, gas usage, and validations.

## Getting Started

### Prerequisites

- Node.js (v18 or v20+ recommended)
- Docker (optional, but requested for automated environment testing)

### Local Environment Setup

1. Install dependencies:
   ```bash
   npm install
   ```
2. Compile the smart contracts:
   ```bash
   npx hardhat compile
   ```
3. Run the automated test suite:
   ```bash
   npm test
   ```

### Dockerized Environment

You can run the entire test suite inside an isolated Docker container without needing Node.js or Hardhat installed locally.

1. Build the Docker image:
   ```bash
   docker build -t nft-contract .
   ```
2. Run the tests in the container:
   ```bash
   docker run nft-contract
   ```
The container will cleanly compile the contracts and output the test results exactly to standard output, verifying gas optimization constraints, revert behaviors, and edge cases.
