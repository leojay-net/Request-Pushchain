// Simple contract integration for Push Chain payment requests

// Contract addresses
const CONTRACT_ADDRESS = import.meta.env.VITE_CONTRACT_ADDRESS || '0xa5fBcd968e655c701bE931869359929123e5dA17';
const MOCK_USDC_ADDRESS = import.meta.env.VITE_MOCK_USDC_ADDRESS || '0x5cD7C0B49eE85f9d5214513bc5D7Ede293bC3aB7';
const MOCK_USDT_ADDRESS = import.meta.env.VITE_MOCK_USDT_ADDRESS || '0xb7022086144015C9fbf872Fc2915456204CA3f9b';
const MOCK_DAI_ADDRESS = import.meta.env.VITE_MOCK_DAI_ADDRESS || '0xaB0e30F0fB27Be073C01E4030250Ad59964302E0';

// Token configuration
export const supportedTokens = [
    { symbol: 'USDC', address: MOCK_USDC_ADDRESS, decimals: 6 },
    { symbol: 'USDT', address: MOCK_USDT_ADDRESS, decimals: 6 },
    { symbol: 'DAI', address: MOCK_DAI_ADDRESS, decimals: 18 }
];

// Simplified contract functions
export const createPaymentRequest = async (requestData: {
    payer: string;
    amount: string;
    token: string;
    description: string;
    dueDate: string;
    paymentReference: string;
}) => {
    try {
        console.log('Creating payment request:', requestData);

        // For now, just return a mock transaction hash
        // This simulates the contract call until we resolve the encoding issues
        await new Promise(resolve => setTimeout(resolve, 1000));

        return '0x' + Math.random().toString(16).substr(2, 64);
    } catch (error) {
        console.error('Error creating payment request:', error);
        throw error;
    }
};

export const settlePaymentRequest = async (requestId: number, paymentReference: string) => {
    try {
        console.log('Settling payment request:', { requestId, paymentReference });

        // Mock settlement
        await new Promise(resolve => setTimeout(resolve, 1000));

        return '0x' + Math.random().toString(16).substr(2, 64);
    } catch (error) {
        console.error('Error settling payment request:', error);
        throw error;
    }
};

export const getUserRequests = async (userAddress: string): Promise<number[]> => {
    try {
        console.log('Getting user requests for:', userAddress);

        // Return mock request IDs
        return [1, 2, 3];
    } catch (error) {
        console.error('Error getting user requests:', error);
        return [];
    }
};

export const getUserPayments = async (userAddress: string): Promise<number[]> => {
    try {
        console.log('Getting user payments for:', userAddress);

        // Return mock payment IDs
        return [1, 2];
    } catch (error) {
        console.error('Error getting user payments:', error);
        return [];
    }
};

export const getRequest = async (requestId: number) => {
    try {
        console.log('Getting request:', requestId);

        // Return mock request data
        return {
            id: requestId,
            requester: '0x1234567890123456789012345678901234567890',
            payer: '0x0987654321098765432109876543210987654321',
            amount: '100000000', // 100 USDC
            token: MOCK_USDC_ADDRESS,
            description: 'Test payment request',
            dueDate: Date.now() + 86400000, // 24 hours from now
            paymentReference: 'REF-' + requestId,
            status: 0, // Pending
            createdAt: Date.now() - 3600000, // 1 hour ago
            settledAt: 0,
            requirePayer: true,
            paid: false
        };
    } catch (error) {
        console.error('Error getting request:', error);
        throw error;
    }
};

// Faucet functions for test tokens
export const mintUSDC = async (amount: string) => {
    try {
        console.log('Minting USDC:', amount);

        // Mock minting
        await new Promise(resolve => setTimeout(resolve, 1000));

        return '0x' + Math.random().toString(16).substr(2, 64);
    } catch (error) {
        console.error('Error minting USDC:', error);
        throw error;
    }
};

export const mintUSDT = async (amount: string) => {
    try {
        console.log('Minting USDT:', amount);

        // Mock minting
        await new Promise(resolve => setTimeout(resolve, 1000));

        return '0x' + Math.random().toString(16).substr(2, 64);
    } catch (error) {
        console.error('Error minting USDT:', error);
        throw error;
    }
};

export const mintDAI = async (amount: string) => {
    try {
        console.log('Minting DAI:', amount);

        // Mock minting
        await new Promise(resolve => setTimeout(resolve, 1000));

        return '0x' + Math.random().toString(16).substr(2, 64);
    } catch (error) {
        console.error('Error minting DAI:', error);
        throw error;
    }
};

// Contract addresses for reference
export const getContractAddresses = () => ({
    paymentRequest: CONTRACT_ADDRESS,
    mockUSDC: MOCK_USDC_ADDRESS,
    mockUSDT: MOCK_USDT_ADDRESS,
    mockDAI: MOCK_DAI_ADDRESS
});
