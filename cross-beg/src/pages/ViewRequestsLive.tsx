import { useState, useEffect, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import { useWallet } from "@/contexts/PushWalletContext";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { ThemeToggle } from "@/components/ThemeToggle";
import { Jazzicon } from "@/components/Jazzicon";
import { useToast } from "@/hooks/use-toast";
import {
    ArrowLeft,
    Clock,
    CheckCircle,
    XCircle,
    Settings,
    LogOut,
    Loader2,
    Eye,
    DollarSign,
} from "lucide-react";
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from "@/components/ui/dialog";
import {
    getUserRequests,
    getUserPayments,
    settlePaymentRequest,
    getTokenSymbol,
    RequestStatus,
    PaymentRequest
} from "@/lib/contracts";

interface PaymentModalProps {
    request: PaymentRequest | null;
    isOpen: boolean;
    onClose: () => void;
    onConfirm: () => void;
    isLoading: boolean;
}

function PaymentModal({ request, isOpen, onClose, onConfirm, isLoading }: PaymentModalProps) {
    if (!request) return null;

    const tokenSymbol = getTokenSymbol(request.tokenAddress);
    const dueDate = request.dueDate > 0 ? new Date(request.dueDate * 1000).toLocaleDateString() : 'No due date';

    return (
        <Dialog open={isOpen} onOpenChange={onClose}>
            <DialogContent className="sm:max-w-md">
                <DialogHeader>
                    <DialogTitle>Confirm Payment</DialogTitle>
                    <DialogDescription>
                        You're about to pay this request. This action cannot be undone.
                    </DialogDescription>
                </DialogHeader>

                <div className="space-y-4 py-4">
                    <div className="flex justify-between">
                        <span className="text-muted-foreground">Amount:</span>
                        <span className="font-medium">{request.amount} {tokenSymbol}</span>
                    </div>
                    <div className="flex justify-between">
                        <span className="text-muted-foreground">To:</span>
                        <span className="font-mono text-sm">{request.requester.slice(0, 8)}...{request.requester.slice(-6)}</span>
                    </div>
                    <div className="flex justify-between">
                        <span className="text-muted-foreground">Description:</span>
                        <span className="text-right max-w-48 truncate">{request.description}</span>
                    </div>
                    <div className="flex justify-between">
                        <span className="text-muted-foreground">Due Date:</span>
                        <span>{dueDate}</span>
                    </div>
                </div>

                <DialogFooter className="gap-2">
                    <Button variant="outline" onClick={onClose} disabled={isLoading}>
                        Cancel
                    </Button>
                    <Button onClick={onConfirm} disabled={isLoading}>
                        {isLoading ? (
                            <>
                                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                                Processing...
                            </>
                        ) : (
                            <>
                                <DollarSign className="mr-2 h-4 w-4" />
                                Pay Now
                            </>
                        )}
                    </Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
}

export default function ViewRequests() {
    const navigate = useNavigate();
    const { userAddress, disconnectWallet, pushChainClient } = useWallet();
    const { toast } = useToast();

    const [sentRequests, setSentRequests] = useState<PaymentRequest[]>([]);
    const [receivedRequests, setReceivedRequests] = useState<PaymentRequest[]>([]);
    const [loading, setLoading] = useState(true);
    const [selectedRequest, setSelectedRequest] = useState<PaymentRequest | null>(null);
    const [showPaymentModal, setShowPaymentModal] = useState(false);
    const [processingPayment, setProcessingPayment] = useState(false);

    const handleDisconnect = () => {
        disconnectWallet();
        navigate("/");
    };

    const getStatusIcon = (status: RequestStatus) => {
        switch (status) {
            case RequestStatus.Pending:
                return <Clock className="w-3 sm:w-4 h-3 sm:h-4 text-yellow-600" />;
            case RequestStatus.Paid:
                return <CheckCircle className="w-3 sm:w-4 h-3 sm:h-4 text-green-600" />;
            case RequestStatus.Cancelled:
                return <XCircle className="w-3 sm:w-4 h-3 sm:h-4 text-red-600" />;
            case RequestStatus.Expired:
                return <XCircle className="w-3 sm:w-4 h-3 sm:h-4 text-gray-600" />;
            default:
                return <Clock className="w-3 sm:w-4 h-3 sm:h-4 text-gray-600" />;
        }
    };

    const getStatusColor = (status: RequestStatus) => {
        switch (status) {
            case RequestStatus.Pending:
                return "bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-300";
            case RequestStatus.Paid:
                return "bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-300";
            case RequestStatus.Cancelled:
                return "bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-300";
            case RequestStatus.Expired:
                return "bg-gray-100 text-gray-800 dark:bg-gray-900 dark:text-gray-300";
            default:
                return "bg-gray-100 text-gray-800 dark:bg-gray-900 dark:text-gray-300";
        }
    };

    const getStatusText = (status: RequestStatus) => {
        switch (status) {
            case RequestStatus.Pending: return 'Pending';
            case RequestStatus.Paid: return 'Paid';
            case RequestStatus.Cancelled: return 'Cancelled';
            case RequestStatus.Expired: return 'Expired';
            default: return 'Unknown';
        }
    };

    const fetchRequests = useCallback(async () => {
        if (!userAddress) return;

        setLoading(true);
        try {
            const [sent, received] = await Promise.all([
                getUserRequests(userAddress),
                getUserPayments(userAddress)
            ]);

            setSentRequests(sent);
            setReceivedRequests(received);
        } catch (error) {
            console.error('Error fetching requests:', error);
            toast({
                title: "Error",
                description: "Failed to fetch payment requests",
                variant: "destructive",
            });
        } finally {
            setLoading(false);
        }
    }, [userAddress, toast]);

    const handlePayRequest = (request: PaymentRequest) => {
        setSelectedRequest(request);
        setShowPaymentModal(true);
    };

    const confirmPayment = async () => {
        if (!selectedRequest || !pushChainClient) return;

        setProcessingPayment(true);
        try {
            const paymentReference = `Payment for request #${selectedRequest.id} - ${Date.now()}`;
            const tokenSymbol = getTokenSymbol(selectedRequest.tokenAddress);

            const txHash = await settlePaymentRequest(
                pushChainClient,
                selectedRequest.id,
                selectedRequest.tokenAddress,
                selectedRequest.amount,
                paymentReference
            );

            toast({
                title: "Payment Successful!",
                description: `Payment sent! Transaction: ${txHash.slice(0, 10)}...`,
            });

            setShowPaymentModal(false);
            setSelectedRequest(null);

            // Refresh requests after a delay
            setTimeout(fetchRequests, 3000);
        } catch (error) {
            console.error('Payment error:', error);
            toast({
                title: "Payment Failed",
                description: error instanceof Error ? error.message : "Failed to process payment. Please try again.",
                variant: "destructive",
            });
        } finally {
            setProcessingPayment(false);
        }
    };

    useEffect(() => {
        if (userAddress) {
            fetchRequests();
        }
    }, [userAddress, fetchRequests]);

    const renderRequestCard = (request: PaymentRequest, type: 'sent' | 'received') => {
        const tokenSymbol = getTokenSymbol(request.tokenAddress);
        const createdDate = new Date(request.createdAt * 1000).toLocaleDateString();
        const dueDate = request.dueDate > 0 ? new Date(request.dueDate * 1000).toLocaleDateString() : 'No due date';

        return (
            <Card key={request.id} className="mb-4">
                <CardContent className="p-4">
                    <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3">
                        <div className="flex-1 min-w-0">
                            <div className="flex items-center gap-2 mb-2">
                                <span className="font-medium text-sm sm:text-base">
                                    {request.amount} {tokenSymbol}
                                </span>
                                <Badge variant="secondary" className={getStatusColor(request.status)}>
                                    {getStatusIcon(request.status)}
                                    <span className="ml-1 text-xs">{getStatusText(request.status)}</span>
                                </Badge>
                            </div>

                            <p className="text-muted-foreground text-xs sm:text-sm mb-1">
                                {request.description}
                            </p>

                            <div className="text-xs text-muted-foreground">
                                <div className="flex items-center gap-1 mb-1">
                                    <span>{type === 'sent' ? 'To:' : 'From:'}</span>
                                    <Jazzicon
                                        address={type === 'sent' ? request.payer : request.requester}
                                        size={14}
                                    />
                                    <span className="font-mono">
                                        {(type === 'sent' ? request.payer : request.requester).slice(0, 8)}...
                                        {(type === 'sent' ? request.payer : request.requester).slice(-6)}
                                    </span>
                                </div>
                                <div>Created: {createdDate} • Due: {dueDate}</div>
                            </div>
                        </div>

                        <div className="flex gap-2 w-full sm:w-auto">
                            {type === 'received' && request.status === RequestStatus.Pending && (
                                <Button
                                    size="sm"
                                    onClick={() => handlePayRequest(request)}
                                    className="flex-1 sm:flex-none"
                                >
                                    <DollarSign className="w-3 h-3 mr-1" />
                                    Pay
                                </Button>
                            )}
                            <Button
                                variant="outline"
                                size="sm"
                                className="flex-1 sm:flex-none"
                            >
                                <Eye className="w-3 h-3 mr-1" />
                                View
                            </Button>
                        </div>
                    </div>
                </CardContent>
            </Card>
        );
    };

    return (
        <div className="min-h-screen bg-background">
            {/* Header */}
            <header className="border-b bg-card">
                <div className="max-w-4xl mx-auto px-4 sm:px-6 py-3 sm:py-4 flex items-center justify-between">
                    <div className="flex items-center gap-3">
                        <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => navigate("/dashboard")}
                            className="p-2"
                        >
                            <ArrowLeft className="w-4 h-4" />
                        </Button>
                        <h1 className="text-lg sm:text-xl font-semibold">Payment Requests</h1>
                    </div>

                    <div className="flex items-center gap-2">
                        <ThemeToggle />
                        {userAddress && (
                            <div className="flex items-center gap-2">
                                <Jazzicon address={userAddress} size={24} />
                                <Button
                                    variant="ghost"
                                    size="sm"
                                    onClick={() => navigate("/settings")}
                                    className="hidden sm:flex p-2"
                                >
                                    <Settings className="w-4 h-4" />
                                </Button>
                                <Button
                                    variant="ghost"
                                    size="sm"
                                    onClick={handleDisconnect}
                                    className="hidden sm:flex p-2"
                                >
                                    <LogOut className="w-4 h-4" />
                                </Button>
                            </div>
                        )}
                    </div>
                </div>
            </header>

            {/* Content */}
            <div className="max-w-4xl mx-auto p-4 sm:p-6">
                <Tabs defaultValue="received" className="w-full">
                    <TabsList className="grid w-full grid-cols-2">
                        <TabsTrigger value="received">
                            Received ({receivedRequests.length})
                        </TabsTrigger>
                        <TabsTrigger value="sent">
                            Sent ({sentRequests.length})
                        </TabsTrigger>
                    </TabsList>

                    <TabsContent value="received" className="mt-6">
                        {loading ? (
                            <div className="flex justify-center py-8">
                                <Loader2 className="h-6 w-6 animate-spin" />
                            </div>
                        ) : receivedRequests.length === 0 ? (
                            <Card>
                                <CardContent className="p-8 text-center">
                                    <div className="text-muted-foreground">
                                        <DollarSign className="w-12 h-12 mx-auto mb-4 opacity-50" />
                                        <p>No payment requests received yet.</p>
                                        <p className="text-sm mt-2">
                                            Share your address to receive payment requests.
                                        </p>
                                    </div>
                                </CardContent>
                            </Card>
                        ) : (
                            <div>
                                {receivedRequests.map(request => renderRequestCard(request, 'received'))}
                            </div>
                        )}
                    </TabsContent>

                    <TabsContent value="sent" className="mt-6">
                        {loading ? (
                            <div className="flex justify-center py-8">
                                <Loader2 className="h-6 w-6 animate-spin" />
                            </div>
                        ) : sentRequests.length === 0 ? (
                            <Card>
                                <CardContent className="p-8 text-center">
                                    <div className="text-muted-foreground">
                                        <DollarSign className="w-12 h-12 mx-auto mb-4 opacity-50" />
                                        <p>No payment requests sent yet.</p>
                                        <Button
                                            onClick={() => navigate("/request")}
                                            className="mt-4"
                                        >
                                            Create Your First Request
                                        </Button>
                                    </div>
                                </CardContent>
                            </Card>
                        ) : (
                            <div>
                                {sentRequests.map(request => renderRequestCard(request, 'sent'))}
                            </div>
                        )}
                    </TabsContent>
                </Tabs>
            </div>

            {/* Payment Modal */}
            <PaymentModal
                request={selectedRequest}
                isOpen={showPaymentModal}
                onClose={() => {
                    setShowPaymentModal(false);
                    setSelectedRequest(null);
                }}
                onConfirm={confirmPayment}
                isLoading={processingPayment}
            />
        </div>
    );
}
