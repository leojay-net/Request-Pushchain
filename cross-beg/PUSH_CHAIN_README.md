# Push Chain Universal Payment Requests

This project has been transformed from a Base Pay application to a Push Chain universal payment request system. It demonstrates the power of Push Chain's universal transactions and cross-chain capabilities.

## Features

### 🔗 Universal Transactions
- Send transactions from any supported chain to Push Chain
- Cross-chain payment requests and fulfillment
- Universal wallet integration with Push Chain UI Kit

### 🪙 Token Minting
- Mint ERC-20 tokens (MyToken - MT) on Push Chain testnet
- Demonstrates universal transaction encoding
- Real-time balance updates

### 💰 Payment Requests
- Create universal payment requests
- Support for cross-chain payments
- Native token and ERC-20 token support

## Architecture

### Smart Contracts
Located in `/contracts/` folder:
- `UniversalPaymentRequest.sol` - Main payment request contract
- Deployed on Push Chain testnet
- Supports cross-chain request creation and fulfillment

### Frontend
Built with React + TypeScript + Vite:
- Push Chain UI Kit integration
- Universal wallet connection
- Real-time blockchain interactions

## Key Components

### Push Chain Integration
- **PushUniversalAccountButton** - Wallet connection component
- **usePushWalletContext** - Connection status and management
- **usePushChainClient** - Blockchain interaction client
- **PushChain.utils.helpers.encodeTxData** - Transaction encoding

### Contract ABIs
The app includes ABIs for:
- Universal Payment Request contract
- MyToken ERC-20 contract
- Standard ERC-20 functions (mint, balanceOf)

## Pages

1. **Landing** - Introduction to Push Chain capabilities
2. **Dashboard** - Overview of user activity and stats
3. **Demo** - Interactive token minting and payment request demo
4. **Token Minter** - Dedicated token minting interface

## Getting Started

1. Install dependencies:
   ```bash
   npm install
   ```

2. Start the development server:
   ```bash
   npm run dev
   ```

3. Connect your Push Universal Wallet

4. Try the demo features:
   - Mint MyToken (MT) on Push Chain testnet
   - Create payment requests
   - View transaction history

## Contract Deployment

To deploy the contracts to Push Chain testnet:

1. Navigate to the contracts folder:
   ```bash
   cd contracts
   ```

2. Install dependencies:
   ```bash
   npm install
   ```

3. Set up your `.env` file with your private key

4. Deploy to Push Chain testnet:
   ```bash
   npx hardhat run scripts/UniversalPaymentRequest.s.sol --network push_testnet
   ```

## Configuration

### Push Chain Network
- **Testnet RPC**: `https://evm.rpc-testnet-donut-node1.push.org/`
- **Chain ID**: 42101
- **Explorer**: Available via Push Chain client

### Environment Variables
- No API keys required
- Push Universal Wallet handles authentication

## Universal Transaction Flow

1. **Encoding**: Use `PushChain.utils.helpers.encodeTxData()` to encode function calls
2. **Sending**: Use `pushChainClient.universal.sendTransaction()` to send transactions
3. **Confirmation**: Wait for transaction confirmation with `tx.wait()`
4. **Verification**: Check transaction on Push Chain explorer

## Cross-Chain Features

- **Request Creation**: Create payment requests from any chain
- **Fulfillment**: Pay requests from supported chains (Ethereum, Solana, Push Chain)
- **Token Support**: Native tokens and ERC-20 tokens
- **Chain Detection**: Automatic origin chain detection for UEA accounts

## Example Usage

### Mint Tokens
```typescript
const data = PushChain.utils.helpers.encodeTxData({
  abi: TOKEN_ABI,
  functionName: 'mint',
  args: [userAddress, amount],
});

const tx = await pushChainClient.universal.sendTransaction({
  to: TOKEN_CONTRACT_ADDRESS,
  value: BigInt(0),
  data: data,
});
```

### Create Payment Request
```typescript
const data = PushChain.utils.helpers.encodeTxData({
  abi: UNIVERSAL_PAYMENT_REQUEST_ABI,
  functionName: 'createUniversalRequest',
  args: [payerAddress, tokenAddress, amount, description, dueDate, preferredChain],
});

const tx = await pushChainClient.universal.sendTransaction({
  to: UNIVERSAL_REQUEST_ADDRESS,
  value: BigInt(0),
  data: data,
});
```

## Technologies Used

- **Frontend**: React, TypeScript, Vite, Tailwind CSS
- **Blockchain**: Push Chain, Ethereum, Solana
- **UI Kit**: @pushchain/ui-kit, @pushchain/core
- **Smart Contracts**: Solidity, Hardhat, OpenZeppelin
- **Wallet**: Push Universal Wallet

## Next Steps

1. Deploy the Universal Payment Request contract to Push Chain testnet
2. Update contract addresses in the frontend
3. Test cross-chain payment flows
4. Add more token standards (NFTs, etc.)
5. Implement notification system for payment updates

## Resources

- [Push Chain Documentation](https://push.org/docs)
- [Push Chain Testnet Faucet](https://faucet.push.org)
- [Universal Transactions Guide](https://push.org/docs/universal-transactions)
- [Push UI Kit Documentation](https://ui-kit.push.org)
