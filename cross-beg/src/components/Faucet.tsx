import React, { useState, useEffect, useCallback } from 'react';
import { ethers } from 'ethers';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { useToast } from '@/hooks/use-toast';
import { useWallet } from '@/contexts/PushWalletContext';
import { getAllTokenBalances, callFaucetWithPushChain, getETHBalance, TOKEN_ADDRESSES, TokenInfo } from '@/lib/tokens';
import { Loader2, RefreshCw, Droplets } from 'lucide-react';

const Faucet: React.FC = () => {
    const { userAddress: account, isConnected, pushChainClient } = useWallet();
    const { toast } = useToast();
    const [tokens, setTokens] = useState<TokenInfo[]>([]);
    const [ethBalance, setEthBalance] = useState<string>('0');
    const [loading, setLoading] = useState<{ [key: string]: boolean }>({});
    const [refreshing, setRefreshing] = useState(false);

    const fetchBalances = useCallback(async () => {
        if (!account) return;

        setRefreshing(true);
        try {
            const [tokenBalances, ethBal] = await Promise.all([
                getAllTokenBalances(account),
                getETHBalance(account)
            ]);
            setTokens(tokenBalances);
            setEthBalance(ethBal);
        } catch (error) {
            console.error('Error fetching balances:', error);
            toast({
                title: "Error",
                description: "Failed to fetch token balances",
                variant: "destructive",
            });
        } finally {
            setRefreshing(false);
        }
    }, [account, toast]);

    useEffect(() => {
        if (isConnected && account) {
            fetchBalances();
        }
    }, [isConnected, account, fetchBalances]);

    const handleFaucet = async (tokenAddress: string, tokenSymbol: string) => {
        if (!pushChainClient || !account) {
            toast({
                title: "Wallet not connected",
                description: "Please connect your wallet first",
                variant: "destructive",
            });
            return;
        }

        setLoading(prev => ({ ...prev, [tokenSymbol]: true }));

        try {
            const txHash = await callFaucetWithPushChain(tokenAddress, pushChainClient);

            toast({
                title: "Success!",
                description: `1000 ${tokenSymbol} tokens claimed! Transaction: ${txHash.slice(0, 10)}...`,
            });

            // Refresh balances after a short delay
            setTimeout(fetchBalances, 2000);
        } catch (error) {
            console.error('Faucet error:', error);
            toast({
                title: "Faucet Failed",
                description: error instanceof Error ? error.message : `Failed to claim ${tokenSymbol} tokens`,
                variant: "destructive",
            });
        } finally {
            setLoading(prev => ({ ...prev, [tokenSymbol]: false }));
        }
    };

    if (!isConnected) {
        return (
            <Card className="w-full max-w-2xl mx-auto">
                <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                        <Droplets className="h-5 w-5" />
                        Test Token Faucet
                    </CardTitle>
                    <CardDescription>
                        Get test tokens for Push Chain testnet
                    </CardDescription>
                </CardHeader>
                <CardContent className="text-center py-8">
                    <p className="text-muted-foreground">
                        Please connect your wallet to access the faucet
                    </p>
                </CardContent>
            </Card>
        );
    }

    return (
        <Card className="w-full max-w-2xl mx-auto">
            <CardHeader>
                <div className="flex items-center justify-between">
                    <div>
                        <CardTitle className="flex items-center gap-2">
                            <Droplets className="h-5 w-5" />
                            Test Token Faucet
                        </CardTitle>
                        <CardDescription>
                            Get test tokens for Push Chain testnet
                        </CardDescription>
                    </div>
                    <Button
                        variant="outline"
                        size="sm"
                        onClick={fetchBalances}
                        disabled={refreshing}
                    >
                        <RefreshCw className={`h-4 w-4 ${refreshing ? 'animate-spin' : ''}`} />
                    </Button>
                </div>
            </CardHeader>
            <CardContent className="space-y-4">
                {/* ETH Balance */}
                <div className="flex items-center justify-between p-4 bg-muted rounded-lg">
                    <div>
                        <p className="font-medium">ETH (Native)</p>
                        <p className="text-sm text-muted-foreground">
                            Balance: {parseFloat(ethBalance).toFixed(4)} ETH
                        </p>
                    </div>
                    <div className="text-sm text-muted-foreground">
                        No faucet (use testnet faucet)
                    </div>
                </div>

                {/* Token Faucets */}
                {tokens.map((token) => (
                    <div key={token.symbol} className="flex items-center justify-between p-4 bg-muted rounded-lg">
                        <div>
                            <p className="font-medium">{token.name} ({token.symbol})</p>
                            <p className="text-sm text-muted-foreground">
                                Balance: {parseFloat(token.balance).toFixed(2)} {token.symbol}
                            </p>
                            <p className="text-xs text-muted-foreground font-mono">
                                {token.address.slice(0, 8)}...{token.address.slice(-6)}
                            </p>
                        </div>
                        <Button
                            onClick={() => handleFaucet(token.address, token.symbol)}
                            disabled={loading[token.symbol]}
                            size="sm"
                        >
                            {loading[token.symbol] ? (
                                <>
                                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                                    Claiming...
                                </>
                            ) : (
                                <>
                                    <Droplets className="mr-2 h-4 w-4" />
                                    Get 1000 {token.symbol}
                                </>
                            )}
                        </Button>
                    </div>
                ))}

                <div className="mt-6 p-4 bg-blue-50 dark:bg-blue-950/20 rounded-lg">
                    <h4 className="font-medium text-blue-900 dark:text-blue-100 mb-2">
                        How to use the faucet:
                    </h4>
                    <ul className="text-sm text-blue-800 dark:text-blue-200 space-y-1">
                        <li>• Each faucet call gives you 1000 tokens</li>
                        <li>• You can call the faucet multiple times</li>
                        <li>• Use these tokens to test payment requests</li>
                        <li>• All tokens are on Push Chain testnet</li>
                    </ul>
                </div>
            </CardContent>
        </Card>
    );
};

export default Faucet;
