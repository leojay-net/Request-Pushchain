# Push Chain Deployment Guide

## Pre-Deployment Checklist

### 1. Environment Setup
- [ ] Foundry is installed (`curl -L https://foundry.paradigm.xyz | bash && foundryup`)
- [ ] Copy `.env.pushchain` to `.env` and fill in your private key
- [ ] Ensure you have Push Chain testnet ETH for gas fees

### 2. Get Push Chain Testnet ETH
- Visit Push Chain testnet faucet (check Push Chain documentation)
- Add Push Chain testnet to your wallet:
  - Network Name: Push Chain Testnet
  - RPC URL: `https://evm.rpc-testnet-donut-node1.push.org/`
  - Chain ID: `42101`
  - Currency Symbol: `ETH`
  - Block Explorer: `https://explorer.testnet.push.org`

### 3. Verify Contract Compilation
```bash
cd contracts
forge build
```

## Deployment Steps

### Step 1: Deploy All Contracts
```bash
# Deploy UniversalPaymentRequest + Mock Tokens
forge script script/DeployAll.s.sol:DeployAllScript \
  --rpc-url $PUSH_TESTNET_RPC_URL \
  --private-key $PRIVATE_KEY \
  --broadcast \
  --verify \
  -vvvv
```

### Step 2: Update Environment Variables
After deployment, copy the contract addresses from the output and update your `.env` file:
```bash
CONTRACT_ADDRESS=<UniversalPaymentRequest_address>
USDC_ADDRESS=<MockUSDC_address>
USDT_ADDRESS=<MockUSDT_address>
DAI_ADDRESS=<MockDAI_address>
```

### Step 3: Get Test Tokens
```bash
# Use the faucet to get test tokens
forge script script/DeployAll.s.sol:TokenFaucetScript \
  --rpc-url $PUSH_TESTNET_RPC_URL \
  --broadcast \
  -vvvv
```

### Step 4: Update Frontend
Update your frontend contract addresses in:
- `src/App.tsx` - Update `UNIVERSAL_PAYMENT_REQUEST_ADDRESS`
- `src/pages/NewRequest.tsx` - Update token addresses in `getTokenAddress` function

## Post-Deployment Verification

### Verify Contract Deployment
```bash
# Check contract status
forge script script/UniversalPaymentRequest.s.sol:VerifyScript \
  --rpc-url $PUSH_TESTNET_RPC_URL \
  -vvvv
```

### Test Token Functions
```bash
# Test creating a payment request
forge script script/InteractWithContract.s.sol:CreateRequestScript \
  --rpc-url $PUSH_TESTNET_RPC_URL \
  --broadcast \
  -vvvv
```

## Contract Addresses to Update in Frontend

After deployment, update these addresses in your frontend:

1. **App.tsx**: Update `UNIVERSAL_PAYMENT_REQUEST_ADDRESS`
2. **NewRequest.tsx**: Update `getTokenAddress()` function with:
   - USDC: `<MockUSDC_address>`
   - USDT: `<MockUSDT_address>`
   - DAI: `<MockDAI_address>`
3. **PushChainDemo.tsx**: Update `UNIVERSAL_PAYMENT_REQUEST_ADDRESS`

## Testing Your Deployment

### 1. Frontend Testing
- Start your frontend: `npm run dev`
- Connect Push Chain wallet
- Try creating payment requests with different tokens
- Use mock token faucets to get test tokens

### 2. Contract Testing
- Create payment requests
- Test token transfers
- Verify cross-chain functionality

## Common Issues & Solutions

### Issue: "Insufficient funds for gas"
**Solution**: Get more Push Chain testnet ETH from the faucet

### Issue: "Contract verification failed"
**Solution**: Remove `--verify` flag and verify manually on block explorer

### Issue: "Invalid signature"
**Solution**: Ensure your private key is correct and has ETH balance

### Issue: "Token transfer failed"
**Solution**: Use faucet functions to get test tokens first

## Useful Commands

```bash
# Check balances
cast balance <your_address> --rpc-url $PUSH_TESTNET_RPC_URL

# Check token balance
cast call <token_address> "balanceOf(address)" <your_address> --rpc-url $PUSH_TESTNET_RPC_URL

# Call faucet function
cast send <token_address> "faucet()" --private-key $PRIVATE_KEY --rpc-url $PUSH_TESTNET_RPC_URL

# Check contract owner
cast call <contract_address> "owner()" --rpc-url $PUSH_TESTNET_RPC_URL
```

## Security Notes

- ⚠️ **Never commit your private key to git**
- ⚠️ **Use testnet only for development**
- ⚠️ **Mock tokens are for testing only**
- ⚠️ **Always verify contract addresses before use**
