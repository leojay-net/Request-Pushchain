import React, { createContext, useContext } from "react";
import { usePushWalletContext, usePushChainClient, PushUI } from '@pushchain/ui-kit';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type PushChainClient = any; // Push Chain client types are not properly exported

interface PushWalletContextType {
    isConnected: boolean;
    userAddress: string | null;
    chainId: number;
    connectWallet: () => void;
    disconnectWallet: () => void;
    isLoading: boolean;
    pushChainClient: PushChainClient | null;
}

const PushWalletContext = createContext<PushWalletContextType | undefined>(undefined);

export function WalletProvider({ children }: { children: React.ReactNode }) {
    const walletContext = usePushWalletContext();
    const { pushChainClient } = usePushChainClient();

    const isConnected = walletContext.connectionStatus === PushUI.CONSTANTS.CONNECTION.STATUS.CONNECTED;
    const userAddress = pushChainClient?.universal?.account || null;
    const chainId = 42101; // Push Chain testnet chain ID

    const connectWallet = () => {
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        (walletContext as any).connect?.();
    };

    const disconnectWallet = () => {
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        (walletContext as any).disconnect?.();
    };

    return (
        <PushWalletContext.Provider
            value={{
                isConnected,
                userAddress,
                chainId,
                connectWallet,
                disconnectWallet,
                isLoading: walletContext.connectionStatus === PushUI.CONSTANTS.CONNECTION.STATUS.CONNECTING,
                pushChainClient,
            }}
        >
            {children}
        </PushWalletContext.Provider>
    );
}

export function useWallet() {
    const context = useContext(PushWalletContext);
    if (context === undefined) {
        throw new Error("useWallet must be used within a WalletProvider");
    }
    return context;
}
