import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { usePushWalletContext, usePushChainClient, PushUniversalAccountButton, PushUI } from '@pushchain/ui-kit';
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import { ThemeToggle } from "@/components/ThemeToggle";
import { Jazzicon } from "@/components/Jazzicon";
import {
  Plus,
  Eye,
  MessageCircle,
  Settings,
  LogOut,
  Clock,
  CheckCircle,
  XCircle,
  User,
  TrendingUp,
  ArrowUpRight,
  ArrowDownLeft,
  UserPlus,
  Heart,
  MessageSquare,
  Share,
  DollarSign,
  Star,
  Send,
  Wallet,
  Sparkles,
  Droplets,
} from "lucide-react";

// Sample payment requests activity for Push Chain
const dummyActivity = [
  {
    id: 1,
    type: "request_created",
    requester: "alice.push",
    payer: "bob.push",
    amount: "0.5 ETH",
    description: "Freelance design work",
    status: "pending",
    time: "30 mins ago",
    avatar: "0x1234567890123456789012345678901234567890",
    crossChain: false,
  },
  {
    id: 2,
    type: "request_received",
    from: "charlie.push",
    amount: "100 USDC",
    reason: "Monthly subscription",
    time: "1 hour ago",
    avatar: "0x2345678901234567890123456789012345678901",
    crossChain: true,
    fromChain: "Ethereum",
  },
  {
    id: 3,
    type: "payment_fulfilled",
    from: "dave.push",
    amount: "0.1 ETH",
    reason: "Code review payment",
    time: "2 hours ago",
    avatar: "0x3456789012345678901234567890123456789012",
    txHash: "0xabcd1234567890",
  },
  {
    id: 4,
    type: "request_created",
    to: "alice.push",
    amount: "0.25 ETH",
    reason: "Monthly rent payment",
    time: "3 hours ago",
    avatar: "0x4567890123456789012345678901234567890123",
  },
];

export default function Dashboard() {
  const navigate = useNavigate();
  const { connectionStatus } = usePushWalletContext();
  const { pushChainClient } = usePushChainClient();

  // Get user address from pushChainClient
  const userAddress = pushChainClient?.universal?.account || null;

  const formatAddress = (address: string) => {
    return `${address.slice(0, 6)}...${address.slice(-4)}`;
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case "pending":
        return <Clock className="w-4 h-4 text-yellow-500" />;
      case "fulfilled":
        return <CheckCircle className="w-4 h-4 text-green-500" />;
      case "cancelled":
        return <XCircle className="w-4 h-4 text-red-500" />;
      default:
        return null;
    }
  };

  interface ActivityItem {
    id: string | number;
    type: string;
    amount?: string;
    token?: string;
    from?: string;
    to?: string;
    timestamp?: number;
    avatar?: string;
    requester?: string;
    payer?: string;
    crossChain?: boolean;
    time?: string;
    status?: string;
    description?: string;
    fromChain?: string;
    reason?: string;
    txHash?: string;
  }

  const renderActivityItem = (item: ActivityItem) => {
    switch (item.type) {
      case "request_created":
        return (
          <div key={item.id} className="p-3 sm:p-4 border rounded-lg bg-blue-50 dark:bg-blue-950/20">
            <div className="flex items-start gap-2 sm:gap-3 mb-3">
              <Jazzicon
                address={item.avatar}
                size={32}
                className="sm:w-10 sm:h-10"
              />
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 mb-1">
                  <span className="font-semibold text-sm sm:text-base truncate">
                    {item.requester}
                  </span>
                  <Send className="w-4 h-4 text-blue-500" />
                  <span className="text-sm text-muted-foreground">→ {item.payer}</span>
                  {item.crossChain && (
                    <Badge variant="outline" className="text-xs bg-purple-100 text-purple-700">
                      Cross-chain
                    </Badge>
                  )}
                </div>
                <p className="text-xs text-muted-foreground">{item.time}</p>
              </div>
              <div className="text-right">
                <p className="font-bold text-sm sm:text-lg text-blue-600">
                  {item.amount}
                </p>
                {getStatusIcon(item.status)}
              </div>
            </div>
            <div className="bg-white dark:bg-gray-800 p-3 rounded-lg">
              <h4 className="font-medium text-sm mb-1">Payment Request</h4>
              <p className="text-sm text-muted-foreground mb-2">
                {item.description}
              </p>
            </div>
          </div>
        );

      case "request_received":
        return (
          <div key={item.id} className="p-3 sm:p-4 border rounded-lg bg-green-50 dark:bg-green-950/20">
            <div className="flex items-start gap-2 sm:gap-3 mb-3">
              <Jazzicon
                address={item.avatar}
                size={32}
                className="sm:w-10 sm:h-10"
              />
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 mb-1">
                  <span className="font-semibold text-sm sm:text-base truncate">
                    {item.from}
                  </span>
                  <ArrowDownLeft className="w-4 h-4 text-green-500" />
                  {item.crossChain && (
                    <Badge variant="outline" className="text-xs bg-purple-100 text-purple-700">
                      from {item.fromChain}
                    </Badge>
                  )}
                </div>
                <p className="text-xs text-muted-foreground">{item.time}</p>
              </div>
              <div className="text-right">
                <p className="font-bold text-sm sm:text-lg text-green-600">
                  {item.amount}
                </p>
              </div>
            </div>
            <div className="bg-white dark:bg-gray-800 p-3 rounded-lg">
              <p className="text-sm font-medium">Payment Request Received</p>
              <p className="text-xs text-muted-foreground">{item.reason}</p>
            </div>
          </div>
        );

      case "payment_fulfilled":
        return (
          <div key={item.id} className="p-3 sm:p-4 border rounded-lg bg-green-50 dark:bg-green-950/20">
            <div className="flex items-start gap-2 sm:gap-3 mb-3">
              <Jazzicon
                address={item.avatar}
                size={32}
                className="sm:w-10 sm:h-10"
              />
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 mb-1">
                  <span className="font-semibold text-sm sm:text-base truncate">
                    {item.from}
                  </span>
                  <CheckCircle className="w-4 h-4 text-green-500" />
                </div>
                <p className="text-xs text-muted-foreground">{item.time}</p>
              </div>
              <div className="text-right">
                <p className="font-bold text-sm sm:text-lg text-green-600">
                  {item.amount}
                </p>
              </div>
            </div>
            <div className="bg-white dark:bg-gray-800 p-3 rounded-lg">
              <p className="text-sm font-medium">Payment Fulfilled</p>
              <p className="text-xs text-muted-foreground">{item.reason}</p>
              {item.txHash && (
                <p className="text-xs text-blue-600 truncate">
                  Tx: {item.txHash}
                </p>
              )}
            </div>
          </div>
        );

      default:
        return null;
    }
  };

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="flex items-center justify-between p-4 sm:p-6 border-b bg-card/50 backdrop-blur-sm sticky top-0 z-50">
        <div className="flex items-center gap-2">
          <h1 className="text-xl sm:text-2xl font-bold text-primary">
            Push Chain Dashboard
          </h1>
        </div>
        <div className="flex items-center gap-2 sm:gap-3">
          <PushUniversalAccountButton />
          <ThemeToggle />
        </div>
      </header>

      <div className="p-4 sm:p-6 max-w-7xl mx-auto">
        {/* Welcome Section */}
        <div className="mb-6">
          <div className="flex items-center gap-3 mb-4">
            <div className="p-2 bg-purple-100 dark:bg-purple-900 rounded-lg">
              <Wallet className="w-6 h-6 text-purple-600" />
            </div>
            <div>
              <h2 className="text-xl sm:text-2xl font-bold">
                Welcome to Push Chain
              </h2>
              {userAddress && (
                <p className="text-sm text-muted-foreground">
                  Connected: {formatAddress(userAddress)}
                </p>
              )}
            </div>
          </div>

          {/* Demo Button */}
          <div className="mb-4">
            <Button
              onClick={() => navigate("/demo")}
              className="bg-gradient-to-r from-purple-600 to-blue-600 hover:from-purple-700 hover:to-blue-700 text-white"
            >
              <Sparkles className="w-4 h-4 mr-2" />
              Try Push Chain Demo
            </Button>
          </div>
        </div>

        {/* Stats Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium flex items-center gap-2">
                <ArrowUpRight className="w-4 h-4 text-blue-500" />
                Requests Sent
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">12</div>
              <p className="text-xs text-muted-foreground">+2 this week</p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium flex items-center gap-2">
                <ArrowDownLeft className="w-4 h-4 text-green-500" />
                Requests Received
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">8</div>
              <p className="text-xs text-muted-foreground">+1 this week</p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium flex items-center gap-2">
                <DollarSign className="w-4 h-4 text-purple-500" />
                Total Volume
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">$2.4K</div>
              <p className="text-xs text-muted-foreground">+12% this month</p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium flex items-center gap-2">
                <Clock className="w-4 h-4 text-orange-500" />
                Pending Requests
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">7</div>
              <p className="text-xs text-muted-foreground">awaiting payment</p>
            </CardContent>
          </Card>
        </div>

        {/* Main Content */}
        <Tabs defaultValue="activity" className="space-y-4">
          <TabsList className="grid w-full grid-cols-3">
            <TabsTrigger value="activity">Activity</TabsTrigger>
            <TabsTrigger value="requests">Requests</TabsTrigger>
            <TabsTrigger value="settings">Settings</TabsTrigger>
          </TabsList>

          <TabsContent value="activity" className="space-y-4">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <TrendingUp className="w-5 h-5" />
                  Recent Activity
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  {dummyActivity.map(renderActivityItem)}
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="requests" className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <Card>
                <CardHeader>
                  <CardTitle>Quick Actions</CardTitle>
                </CardHeader>
                <CardContent className="space-y-3">
                  <Button
                    onClick={() => navigate("/request")}
                    className="w-full justify-start"
                    variant="outline"
                  >
                    <Plus className="w-4 h-4 mr-2" />
                    Create Payment Request
                  </Button>
                  <Button
                    onClick={() => navigate("/requests")}
                    className="w-full justify-start"
                    variant="outline"
                  >
                    <Eye className="w-4 h-4 mr-2" />
                    View All Requests
                  </Button>
                  <Button
                    onClick={() => navigate("/inbox")}
                    className="w-full justify-start"
                    variant="outline"
                  >
                    <MessageCircle className="w-4 h-4 mr-2" />
                    Check Inbox
                  </Button>
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle>Request Status</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-3">
                    <div className="flex items-center justify-between">
                      <span className="text-sm flex items-center gap-2">
                        <Clock className="w-4 h-4 text-yellow-500" />
                        Pending
                      </span>
                      <Badge variant="secondary">3</Badge>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-sm flex items-center gap-2">
                        <CheckCircle className="w-4 h-4 text-green-500" />
                        Fulfilled
                      </span>
                      <Badge variant="secondary">12</Badge>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-sm flex items-center gap-2">
                        <XCircle className="w-4 h-4 text-red-500" />
                        Cancelled
                      </span>
                      <Badge variant="secondary">1</Badge>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </div>
          </TabsContent>

          <TabsContent value="settings" className="space-y-4">
            <Card>
              <CardHeader>
                <CardTitle>Settings</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  <Button
                    onClick={() => navigate("/faucet")}
                    className="w-full justify-start"
                    variant="outline"
                  >
                    <Droplets className="w-4 h-4 mr-2" />
                    Test Token Faucet
                  </Button>
                  <Button
                    onClick={() => navigate("/settings")}
                    className="w-full justify-start"
                    variant="outline"
                  >
                    <Settings className="w-4 h-4 mr-2" />
                    Profile Settings
                  </Button>
                  <Button
                    onClick={() => navigate("/")}
                    className="w-full justify-start"
                    variant="outline"
                  >
                    <LogOut className="w-4 h-4 mr-2" />
                    Disconnect Wallet
                  </Button>
                </div>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
}
