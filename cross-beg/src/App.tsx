import { useState, useEffect, useCallback } from 'react';
import { ethers } from 'ethers';
import { PushChain } from '@pushchain/core';
import { PushUniversalAccountButton, usePushWalletContext, usePushChainClient, PushUI } from '@pushchain/ui-kit';
import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { ThemeProvider } from "@/contexts/ThemeContext";
import Landing from "./pages/Landing";
import Dashboard from "./pages/Dashboard";
import NewRequest from "./pages/NewRequest";
import ViewRequests from "./pages/ViewRequestsLive";
import Inbox from "./pages/Inbox";
import ProfileSettings from "./pages/Settings";
import FaucetPage from "./pages/FaucetPage";
import NotFound from "./pages/NotFound";
import React from 'react';

// Universal Payment Request ABI - based on the contract in contracts folder
const UNIVERSAL_PAYMENT_REQUEST_ABI = [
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
    type: "function",
  },
  {
    inputs: [{ name: "_requestId", type: "uint256" }],
    name: "fulfillRequest",
    outputs: [],
    stateMutability: "payable",
    type: "function",
  },
  {
    inputs: [{ name: "", type: "uint256" }],
    name: "paymentRequests",
    outputs: [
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
    stateMutability: "view",
    type: "function",
  },
  {
    inputs: [{ name: "_user", type: "address" }],
    name: "getUserRequests",
    outputs: [{ name: "", type: "uint256[]" }],
    stateMutability: "view",
    type: "function",
  },
];

// Contract address from environment variable
const UNIVERSAL_PAYMENT_REQUEST_ADDRESS = (import.meta.env.VITE_UNIVERSAL_PAYMENT_REQUEST_CONTRACT || '0xa5fBcd968e655c701bE931869359929123e5dA17') as `0x${string}`;

// Protected Route Component
function ProtectedRoute({ children }: { children: React.ReactNode }) {
  const { connectionStatus } = usePushWalletContext();
  return connectionStatus === PushUI.CONSTANTS.CONNECTION.STATUS.CONNECTED ?
    <>{children}</> : <Navigate to="/" replace />;
}

// Public Route Component
function PublicRoute({ children }: { children: React.ReactNode }) {
  const { connectionStatus } = usePushWalletContext();
  return connectionStatus !== PushUI.CONSTANTS.CONNECTION.STATUS.CONNECTED ?
    <>{children}</> : <Navigate to="/dashboard" replace />;
}

interface PaymentRequest {
  id: number;
  amount: string;
  token: string;
  description: string;
  status: string;
}

function App() {
  const { connectionStatus } = usePushWalletContext();
  const { pushChainClient } = usePushChainClient();
  const [isLoading, setIsLoading] = useState(false);
  const [txHash, setTxHash] = useState('');
  const [userRequests, setUserRequests] = useState<PaymentRequest[]>([]);

  // Function to get user's payment requests
  const getUserRequests = useCallback(async () => {
    if (!pushChainClient) return;

    try {
      const userAddress = pushChainClient.universal.account;
      console.log('Fetching requests for address:', userAddress);

      // Create a read-only provider using Push Chain testnet RPC URL
      const provider = new ethers.JsonRpcProvider('https://evm.rpc-testnet-donut-node1.push.org/');

      // Create contract interface
      const contract = new ethers.Contract(UNIVERSAL_PAYMENT_REQUEST_ADDRESS, UNIVERSAL_PAYMENT_REQUEST_ABI, provider);

      try {
        // Get user's request IDs
        const requestIds = await contract.getUserRequests(userAddress);
        console.log('User request IDs:', requestIds);

        // Fetch details for each request
        const requests = await Promise.all(
          requestIds.map(async (id: bigint) => {
            const request = await contract.paymentRequests(id);
            return {
              id: request.id.toString(),
              requester: request.requester,
              payer: request.payer,
              amount: ethers.formatEther(request.amount),
              description: request.description,
              status: request.status,
              createdAt: new Date(Number(request.createdAt) * 1000).toLocaleDateString(),
              crossChain: request.crossChain
            };
          })
        );

        setUserRequests(requests);
      } catch (contractError) {
        console.warn('Contract method not available or contract not deployed. Using demo data.', contractError);
        // Set some demo data for now
        setUserRequests([]);
      }
    } catch (err) {
      console.error('Error fetching requests:', err);
      setUserRequests([]);
    }
  }, [pushChainClient]);

  // Function to create a new payment request
  const createPaymentRequest = async (
    payerAddress: string,
    amount: string,
    description: string,
    dueDate: number = 0
  ) => {
    if (!pushChainClient) return;

    try {
      setIsLoading(true);

      const amountWei = ethers.parseEther(amount);

      const data = PushChain.utils.helpers.encodeTxData({
        abi: UNIVERSAL_PAYMENT_REQUEST_ABI,
        functionName: 'createUniversalRequest',
        args: [
          payerAddress,
          '0x0000000000000000000000000000000000000000', // Native token
          amountWei,
          description,
          dueDate,
          'push_testnet' // Preferred payer chain
        ],
      }) as `0x${string}`;

      const tx = await pushChainClient.universal.sendTransaction({
        to: UNIVERSAL_PAYMENT_REQUEST_ADDRESS,
        value: BigInt(0),
        data: data,
      });

      setTxHash(tx.hash);
      await tx.wait();
      await getUserRequests(); // Refresh requests
      setIsLoading(false);
    } catch (err) {
      console.error('Create request error:', err);
      setIsLoading(false);
    }
  };

  // Fetch requests when connection status changes
  React.useEffect(() => {
    if (connectionStatus === PushUI.CONSTANTS.CONNECTION.STATUS.CONNECTED && pushChainClient) {
      console.log('Connection status changed to connected, fetching requests...');
      getUserRequests();
    } else {
      console.log('Not connected or no client, clearing requests');
      setUserRequests([]);
    }
  }, [connectionStatus, pushChainClient, getUserRequests]);

  return (
    <ThemeProvider>
      <TooltipProvider>
        <Toaster />
        <Sonner />
        <BrowserRouter>
          <Routes>
            <Route
              path="/"
              element={
                <PublicRoute>
                  <Landing />
                </PublicRoute>
              }
            />
            <Route
              path="/dashboard"
              element={
                <ProtectedRoute>
                  <Dashboard />
                </ProtectedRoute>
              }
            />
            <Route
              path="/request"
              element={
                <ProtectedRoute>
                  <NewRequest />
                </ProtectedRoute>
              }
            />
            <Route
              path="/send"
              element={
                <ProtectedRoute>
                  <NewRequest />
                </ProtectedRoute>
              }
            />
            <Route
              path="/requests"
              element={
                <ProtectedRoute>
                  <ViewRequests />
                </ProtectedRoute>
              }
            />
            <Route
              path="/inbox"
              element={
                <ProtectedRoute>
                  <Inbox />
                </ProtectedRoute>
              }
            />
            <Route
              path="/settings"
              element={
                <ProtectedRoute>
                  <ProfileSettings />
                </ProtectedRoute>
              }
            />
            <Route
              path="/faucet"
              element={
                <ProtectedRoute>
                  <FaucetPage />
                </ProtectedRoute>
              }
            />
            <Route path="*" element={<NotFound />} />
          </Routes>
        </BrowserRouter>
      </TooltipProvider>
    </ThemeProvider>
  );
}

export default App;
