import React from 'react';
import { useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { ArrowLeft } from 'lucide-react';
import Faucet from '@/components/Faucet';

const FaucetPage: React.FC = () => {
    const navigate = useNavigate();

    return (
        <div className="min-h-screen bg-background">
            <div className="max-w-4xl mx-auto p-6">
                {/* Header */}
                <div className="flex items-center justify-between mb-8">
                    <div className="flex items-center gap-4">
                        <Button
                            variant="outline"
                            size="sm"
                            onClick={() => navigate(-1)}
                            className="flex items-center gap-2"
                        >
                            <ArrowLeft className="h-4 w-4" />
                            Back
                        </Button>
                        <div>
                            <h1 className="text-3xl font-bold">Token Faucet</h1>
                            <p className="text-muted-foreground">
                                Get test tokens for Push Chain testnet
                            </p>
                        </div>
                    </div>
                </div>

                {/* Faucet Component */}
                <Faucet />
            </div>
        </div>
    );
};

export default FaucetPage;
