import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import './index.css';
import App from './App.tsx';
import { PushUniversalWalletProvider, PushUI } from '@pushchain/ui-kit';
import { WalletProvider } from './contexts/PushWalletContext';

const walletConfig = {
    network: PushUI.CONSTANTS.PUSH_NETWORK.TESTNET,
};

createRoot(document.getElementById('root')!).render(
    <StrictMode>
        <PushUniversalWalletProvider config={walletConfig}>
            <WalletProvider>
                <App />
            </WalletProvider>
        </PushUniversalWalletProvider>
    </StrictMode>
);
