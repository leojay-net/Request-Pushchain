import { ethers } from 'ethers';

// ERC20 Mock Token ABI (includes faucet function)
const MOCK_TOKEN_ABI = [
    {
        inputs: [],
        name: "faucet",
        outputs: [],
        stateMutability: "nonpayable",
        type: "function"
    },
    {
        inputs: [{ name: "account", type: "address" }],
        name: "balanceOf",
        outputs: [{ name: "", type: "uint256" }],
        stateMutability: "view",
        type: "function"
    },
    {
        inputs: [],
        name: "decimals",
        outputs: [{ name: "", type: "uint8" }],
        stateMutability: "view",
        type: "function"
    },
    {
        inputs: [],
        name: "name",
        outputs: [{ name: "", type: "string" }],
        stateMutability: "view",
        type: "function"
    },
    {
        inputs: [],
        name: "symbol",
        outputs: [{ name: "", type: "string" }],
        stateMutability: "view",
        type: "function"
    }
];

export const TOKEN_ADDRESSES = {
    USDC: import.meta.env.VITE_MOCK_USDC_ADDRESS || '0x5cD7C0B49eE85f9d5214513bc5D7Ede293bC3aB7',
    USDT: import.meta.env.VITE_MOCK_USDT_ADDRESS || '0xb7022086144015C9fbf872Fc2915456204CA3f9b',
    DAI: import.meta.env.VITE_MOCK_DAI_ADDRESS || '0xaB0e30F0fB27Be073C01E4030250Ad59964302E0'
};

export const PUSH_CHAIN_RPC = import.meta.env.VITE_RPC_URL || 'https://evm.rpc-testnet-donut-node1.push.org/';

export interface TokenInfo {
    name: string;
    symbol: string;
    address: string;
    decimals: number;
    balance: string;
}

/**
 * Get token information including balance for a user
 */
export async function getTokenInfo(tokenAddress: string, userAddress: string): Promise<TokenInfo> {
    const provider = new ethers.JsonRpcProvider(PUSH_CHAIN_RPC);
    const contract = new ethers.Contract(tokenAddress, MOCK_TOKEN_ABI, provider);

    try {
        const [name, symbol, decimals, balance] = await Promise.all([
            contract.name(),
            contract.symbol(),
            contract.decimals(),
            contract.balanceOf(userAddress)
        ]);

        return {
            name,
            symbol,
            address: tokenAddress,
            decimals: Number(decimals),
            balance: ethers.formatUnits(balance, decimals)
        };
    } catch (error) {
        console.error('Error fetching token info:', error);
        throw error;
    }
}

/**
 * Get all token balances for a user
 */
export async function getAllTokenBalances(userAddress: string): Promise<TokenInfo[]> {
    const tokens = await Promise.all([
        getTokenInfo(TOKEN_ADDRESSES.USDC, userAddress),
        getTokenInfo(TOKEN_ADDRESSES.USDT, userAddress),
        getTokenInfo(TOKEN_ADDRESSES.DAI, userAddress)
    ]);

    return tokens;
}

/**
 * Call faucet function to get test tokens using Push Chain client
 */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export async function callFaucetWithPushChain(tokenAddress: string, pushChainClient: any): Promise<string> {
    try {
        // Create the contract interface to encode the function call
        const iface = new ethers.Interface(MOCK_TOKEN_ABI);
        const data = iface.encodeFunctionData('faucet', []);

        const result = await pushChainClient.universal.sendTransaction({
            to: tokenAddress,
            data: data,
            value: BigInt(0),
        });

        // Wait for transaction to be mined
        await result.wait();

        return result.hash || result.transactionHash || 'Transaction sent';
    } catch (error) {
        console.error('Error calling faucet with Push Chain:', error);
        throw error;
    }
}

/**
 * Call faucet function to get test tokens
 */
export async function callFaucet(tokenAddress: string, signer: ethers.Signer): Promise<string> {
    try {
        const contract = new ethers.Contract(tokenAddress, MOCK_TOKEN_ABI, signer);
        const tx = await contract.faucet();
        await tx.wait();
        return tx.hash;
    } catch (error) {
        console.error('Error calling faucet:', error);
        throw error;
    }
}

/**
 * Get native ETH balance
 */
export async function getETHBalance(userAddress: string): Promise<string> {
    const provider = new ethers.JsonRpcProvider(PUSH_CHAIN_RPC);
    const balance = await provider.getBalance(userAddress);
    return ethers.formatEther(balance);
}

export { MOCK_TOKEN_ABI };
