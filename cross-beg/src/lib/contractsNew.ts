import { ethers } from 'ethers';

// Complete contract ABIs
export const UNIVERSAL_PAYMENT_REQUEST_ABI = [
    {
        inputs: [
            { name: "_payer", type: "address" },
            { name: "_tokenAddress", type: "address" },
            { name: "_amount", type: "uint256" },
            { name: "_description", type: "string" },
            { name: "_dueDate", type: "uint256" },
            { name: "_preferredPayerChain", type: "string" }
        ],
        name: "createUniversalRequest",
        outputs: [{ name: "", type: "uint256" }],
        stateMutability: "nonpayable",
        type: "function"
    },
    {
        inputs: [
            { name: "_requestId", type: "uint256" },
            { name: "_paymentReference", type: "string" }
        ],
        name: "settlePayment",
        outputs: [],
        stateMutability: "payable",
        type: "function"
    },
    {
        inputs: [{ name: "_requestId", type: "uint256" }],
        name: "cancelRequest",
        outputs: [],
        stateMutability: "nonpayable",
        type: "function"
    },
    {
        inputs: [{ name: "_requestId", type: "uint256" }],
        name: "getPaymentRequest",
        outputs: [{
            components: [
                { name: "id", type: "uint256" },
                { name: "requester", type: "address" },
                { name: "requesterChain", type: "string" },
                { name: "payer", type: "address" },
                { name: "payerChain", type: "string" },
                { name: "tokenAddress", type: "address" },
                { name: "amount", type: "uint256" },
                { name: "description", type: "string" },
                { name: "createdAt", type: "uint256" },
                { name: "dueDate", type: "uint256" },
                { name: "status", type: "uint8" },
                { name: "paymentReference", type: "string" },
                { name: "crossChain", type: "bool" },
                { name: "exists", type: "bool" }
            ],
            name: "",
            type: "tuple"
        }],
        stateMutability: "view",
        type: "function"
    },
    {
        inputs: [{ name: "_user", type: "address" }],
        name: "getUserRequests",
        outputs: [{ name: "", type: "uint256[]" }],
        stateMutability: "view",
        type: "function"
    },
    {
        inputs: [{ name: "_user", type: "address" }],
        name: "getUserPayments",
        outputs: [{ name: "", type: "uint256[]" }],
        stateMutability: "view",
        type: "function"
    }
];

export const ERC20_ABI = [
    {
        inputs: [{ name: "spender", type: "address" }, { name: "amount", type: "uint256" }],
        name: "approve",
        outputs: [{ name: "", type: "bool" }],
        stateMutability: "nonpayable",
        type: "function"
    },
    {
        inputs: [{ name: "account", type: "address" }],
        name: "balanceOf",
        outputs: [{ name: "", type: "uint256" }],
        stateMutability: "view",
        type: "function"
    }
];

// Contract addresses
export const CONTRACT_ADDRESS = import.meta.env.VITE_CONTRACT_ADDRESS;
export const TOKEN_ADDRESSES = {
    USDC: import.meta.env.VITE_MOCK_USDC_ADDRESS,
    USDT: import.meta.env.VITE_MOCK_USDT_ADDRESS,
    DAI: import.meta.env.VITE_MOCK_DAI_ADDRESS,
};

export const PUSH_CHAIN_RPC = import.meta.env.VITE_RPC_URL || 'https://evm.rpc-testnet-donut-node1.push.org/';

// Status enum mapping
export enum RequestStatus {
    Pending = 0,
    Paid = 1,
    Cancelled = 2,
    Expired = 3
}

export interface PaymentRequest {
    id: number;
    requester: string;
    requesterChain: string;
    payer: string;
    payerChain: string;
    tokenAddress: string;
    amount: string;
    description: string;
    createdAt: number;
    dueDate: number;
    status: RequestStatus;
    paymentReference: string;
    crossChain: boolean;
    exists: boolean;
}

/**
 * Create a new payment request using Push Chain
 */
export async function createPaymentRequest(
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    pushChainClient: any, // Push Chain client types not properly exported
    payer: string,
    tokenAddress: string,
    amount: string,
    description: string,
    dueDate: number,
    preferredPayerChain: string = "Push Chain Testnet"
): Promise<string> {
    try {
        const iface = new ethers.Interface(UNIVERSAL_PAYMENT_REQUEST_ABI);
        const data = iface.encodeFunctionData('createUniversalRequest', [
            payer,
            tokenAddress,
            ethers.parseEther(amount),
            description,
            dueDate,
            preferredPayerChain
        ]);

        const result = await pushChainClient.universal.send({
            to: CONTRACT_ADDRESS,
            data: data,
            value: '0',
        });

        return result.hash || result.transactionHash || 'Transaction sent';
    } catch (error) {
        console.error('Error creating payment request:', error);
        throw error;
    }
}

/**
 * Settle a payment request using Push Chain
 */
export async function settlePaymentRequest(
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    pushChainClient: any, // Push Chain client types not properly exported
    requestId: number,
    tokenAddress: string,
    amount: string,
    paymentReference: string
): Promise<string> {
    try {
        const iface = new ethers.Interface(UNIVERSAL_PAYMENT_REQUEST_ABI);

        // If it's a native token payment
        if (tokenAddress === ethers.ZeroAddress) {
            const data = iface.encodeFunctionData('settlePayment', [
                requestId,
                paymentReference
            ]);

            const result = await pushChainClient.universal.send({
                to: CONTRACT_ADDRESS,
                data: data,
                value: ethers.parseEther(amount).toString(),
            });

            return result.hash || result.transactionHash || 'Transaction sent';
        } else {
            // For ERC20 tokens, need to approve first, then settle
            const approveIface = new ethers.Interface(ERC20_ABI);
            const approveData = approveIface.encodeFunctionData('approve', [
                CONTRACT_ADDRESS,
                ethers.parseEther(amount)
            ]);

            await pushChainClient.universal.send({
                to: tokenAddress,
                data: approveData,
                value: '0',
            });

            // Wait a bit for approval to be mined
            await new Promise(resolve => setTimeout(resolve, 3000));

            // Then settle the payment
            const settleData = iface.encodeFunctionData('settlePayment', [
                requestId,
                paymentReference
            ]);

            const result = await pushChainClient.universal.send({
                to: CONTRACT_ADDRESS,
                data: settleData,
                value: '0',
            });

            return result.hash || result.transactionHash || 'Transaction sent';
        }
    } catch (error) {
        console.error('Error settling payment request:', error);
        throw error;
    }
}

/**
 * Get payment request details
 */
export async function getPaymentRequest(requestId: number): Promise<PaymentRequest> {
    try {
        const provider = new ethers.JsonRpcProvider(PUSH_CHAIN_RPC);
        const contract = new ethers.Contract(CONTRACT_ADDRESS, UNIVERSAL_PAYMENT_REQUEST_ABI, provider);

        const result = await contract.getPaymentRequest(requestId);

        return {
            id: Number(result.id),
            requester: result.requester,
            requesterChain: result.requesterChain,
            payer: result.payer,
            payerChain: result.payerChain,
            tokenAddress: result.tokenAddress,
            amount: ethers.formatEther(result.amount),
            description: result.description,
            createdAt: Number(result.createdAt),
            dueDate: Number(result.dueDate),
            status: Number(result.status) as RequestStatus,
            paymentReference: result.paymentReference,
            crossChain: result.crossChain,
            exists: result.exists
        };
    } catch (error) {
        console.error('Error getting payment request:', error);
        throw error;
    }
}

/**
 * Get user's created requests
 */
export async function getUserRequests(userAddress: string): Promise<PaymentRequest[]> {
    try {
        const provider = new ethers.JsonRpcProvider(PUSH_CHAIN_RPC);
        const contract = new ethers.Contract(CONTRACT_ADDRESS, UNIVERSAL_PAYMENT_REQUEST_ABI, provider);

        const requestIds = await contract.getUserRequests(userAddress);

        const requests = await Promise.all(
            requestIds.map(async (id: bigint) => {
                try {
                    return await getPaymentRequest(Number(id));
                } catch (error) {
                    console.warn(`Failed to fetch request ${id}:`, error);
                    return null;
                }
            })
        );

        return requests.filter(req => req !== null) as PaymentRequest[];
    } catch (error) {
        console.error('Error getting user requests:', error);
        return [];
    }
}

/**
 * Get user's payment requests (requests they need to pay)
 */
export async function getUserPayments(userAddress: string): Promise<PaymentRequest[]> {
    try {
        const provider = new ethers.JsonRpcProvider(PUSH_CHAIN_RPC);
        const contract = new ethers.Contract(CONTRACT_ADDRESS, UNIVERSAL_PAYMENT_REQUEST_ABI, provider);

        const requestIds = await contract.getUserPayments(userAddress);

        const requests = await Promise.all(
            requestIds.map(async (id: bigint) => {
                try {
                    return await getPaymentRequest(Number(id));
                } catch (error) {
                    console.warn(`Failed to fetch payment request ${id}:`, error);
                    return null;
                }
            })
        );

        return requests.filter(req => req !== null) as PaymentRequest[];
    } catch (error) {
        console.error('Error getting user payments:', error);
        return [];
    }
}

/**
 * Get token symbol by address
 */
export function getTokenSymbol(tokenAddress: string): string {
    if (tokenAddress === ethers.ZeroAddress) return 'ETH';
    if (tokenAddress === TOKEN_ADDRESSES.USDC) return 'USDC';
    if (tokenAddress === TOKEN_ADDRESSES.USDT) return 'USDT';
    if (tokenAddress === TOKEN_ADDRESSES.DAI) return 'DAI';
    return 'UNKNOWN';
}

/**
 * Get token address by symbol
 */
export function getTokenAddress(symbol: string): string {
    switch (symbol.toUpperCase()) {
        case 'ETH': return ethers.ZeroAddress;
        case 'USDC': return TOKEN_ADDRESSES.USDC;
        case 'USDT': return TOKEN_ADDRESSES.USDT;
        case 'DAI': return TOKEN_ADDRESSES.DAI;
        default: return ethers.ZeroAddress;
    }
}
