import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/hooks/use-toast";
import { Loader2, CreditCard, DollarSign, ExternalLink, CheckCircle, Clock, XCircle } from "lucide-react";
import { format } from "date-fns";

interface PaymentTransaction {
  id: string;
  sessionId: string;
  userId: string;
  amount: string;
  currency: string;
  status: "pending" | "completed" | "failed";
  description: string;
  createdAt: string;
  processedAt?: string;
}

interface TherapistPayout {
  id: string;
  therapistUserId: string;
  paymentTransactionId: string;
  amount: string;
  currency: string;
  status: "pending" | "completed" | "failed";
  stripeTransferId?: string;
  createdAt: string;
  processedAt?: string;
}

export default function TherapistPaymentSettings() {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [isSettingUpAccount, setIsSettingUpAccount] = useState(false);

  // Fetch therapist payment transactions
  const { data: transactions = [], isLoading: loadingTransactions } = useQuery<PaymentTransaction[]>({
    queryKey: ["/api/payments/therapist-transactions"],
  });

  // Fetch therapist payouts
  const { data: payouts = [], isLoading: loadingPayouts } = useQuery<TherapistPayout[]>({
    queryKey: ["/api/payments/therapist-payouts"],
  });

  // Setup Stripe Connect account
  const setupAccountMutation = useMutation({
    mutationFn: async () => {
      const response = await apiRequest("POST", "/api/payments/setup-therapist-account", {});
      return response.json();
    },
    onSuccess: (data) => {
      // Redirect to Stripe Connect onboarding
      window.location.href = data.accountLinkUrl;
    },
    onError: (error: any) => {
      toast({
        title: "Setup Failed",
        description: error.message || "Failed to setup payment account",
        variant: "destructive",
      });
    },
  });

  const handleSetupAccount = async () => {
    setIsSettingUpAccount(true);
    try {
      await setupAccountMutation.mutateAsync();
    } finally {
      setIsSettingUpAccount(false);
    }
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case "completed":
        return <CheckCircle className="w-4 h-4 text-green-500" />;
      case "failed":
        return <XCircle className="w-4 h-4 text-red-500" />;
      case "pending":
        return <Clock className="w-4 h-4 text-yellow-500" />;
      default:
        return <Clock className="w-4 h-4 text-gray-500" />;
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case "completed":
        return "bg-green-100 text-green-800";
      case "failed":
        return "bg-red-100 text-red-800";
      case "pending":
        return "bg-yellow-100 text-yellow-800";
      default:
        return "bg-gray-100 text-gray-800";
    }
  };

  const totalEarnings = transactions
    .filter(t => t.status === "completed")
    .reduce((sum, t) => sum + parseFloat(t.amount), 0);

  const totalPayouts = payouts
    .filter(p => p.status === "completed")
    .reduce((sum, p) => sum + parseFloat(p.amount), 0);

  const pendingPayouts = payouts
    .filter(p => p.status === "pending")
    .reduce((sum, p) => sum + parseFloat(p.amount), 0);

  if (loadingTransactions || loadingPayouts) {
    return (
      <div className="container mx-auto py-8 px-4">
        <div className="flex items-center justify-center py-12">
          <Loader2 className="w-8 h-8 animate-spin" />
        </div>
      </div>
    );
  }

  return (
    <div className="container mx-auto py-8 px-4">
      <div className="mb-8">
        <h1 className="text-3xl font-bold mb-2">Payment Settings</h1>
        <p className="text-gray-600">
          Manage your payment account and view your earnings.
        </p>
      </div>

      {/* Account Setup */}
      <Card className="mb-8">
        <CardHeader>
          <CardTitle className="flex items-center">
            <CreditCard className="w-5 h-5 mr-2" />
            Payment Account
          </CardTitle>
          <CardDescription>
            Set up your Stripe Connect account to receive payments
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Button
            onClick={handleSetupAccount}
            disabled={isSettingUpAccount}
            data-testid="button-setup-account"
          >
            {isSettingUpAccount ? (
              <>
                <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                Setting up...
              </>
            ) : (
              <>
                <ExternalLink className="w-4 h-4 mr-2" />
                Setup Payment Account
              </>
            )}
          </Button>
          <p className="text-sm text-gray-500 mt-2">
            You'll be redirected to Stripe to complete your account setup
          </p>
        </CardContent>
      </Card>

      {/* Earnings Summary */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-medium text-gray-600">Total Earnings</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold" data-testid="text-total-earnings">
              ${totalEarnings.toFixed(2)}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-medium text-gray-600">Total Paid Out</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-green-600" data-testid="text-total-payouts">
              ${totalPayouts.toFixed(2)}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-medium text-gray-600">Pending Payouts</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-yellow-600" data-testid="text-pending-payouts">
              ${pendingPayouts.toFixed(2)}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Payouts History */}
      <Card className="mb-8">
        <CardHeader>
          <CardTitle>Payout History</CardTitle>
          <CardDescription>
            Your recent payouts and earnings
          </CardDescription>
        </CardHeader>
        <CardContent>
          {payouts.length === 0 ? (
            <div className="text-center py-8" data-testid="text-no-payouts">
              <DollarSign className="w-12 h-12 mx-auto text-gray-400 mb-4" />
              <p className="text-gray-500">No payouts found</p>
              <p className="text-sm text-gray-400">
                Your therapy session earnings will appear here
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              {payouts.map((payout) => (
                <div
                  key={payout.id}
                  className="flex items-center justify-between p-4 border rounded-lg"
                  data-testid={`payout-${payout.id}`}
                >
                  <div className="flex items-center space-x-4">
                    {getStatusIcon(payout.status)}
                    <div>
                      <p className="font-medium">Therapy Session Earnings</p>
                      <p className="text-sm text-gray-500">
                        {format(new Date(payout.createdAt), "MMM d, yyyy 'at' h:mm a")}
                      </p>
                      {payout.stripeTransferId && (
                        <p className="text-xs text-gray-400">
                          Transfer ID: {payout.stripeTransferId}
                        </p>
                      )}
                    </div>
                  </div>
                  <div className="text-right">
                    <p className="font-medium">
                      ${parseFloat(payout.amount).toFixed(2)} {payout.currency.toUpperCase()}
                    </p>
                    <Badge
                      variant="secondary"
                      className={getStatusColor(payout.status)}
                    >
                      {payout.status}
                    </Badge>
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Transaction History */}
      <Card>
        <CardHeader>
          <CardTitle>Session Payment History</CardTitle>
          <CardDescription>
            Payments received from your therapy sessions
          </CardDescription>
        </CardHeader>
        <CardContent>
          {transactions.length === 0 ? (
            <div className="text-center py-8" data-testid="text-no-transactions">
              <CreditCard className="w-12 h-12 mx-auto text-gray-400 mb-4" />
              <p className="text-gray-500">No transactions found</p>
              <p className="text-sm text-gray-400">
                Payments from your therapy sessions will appear here
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              {transactions.map((transaction) => (
                <div
                  key={transaction.id}
                  className="flex items-center justify-between p-4 border rounded-lg"
                  data-testid={`transaction-${transaction.id}`}
                >
                  <div className="flex items-center space-x-4">
                    {getStatusIcon(transaction.status)}
                    <div>
                      <p className="font-medium">{transaction.description}</p>
                      <p className="text-sm text-gray-500">
                        {format(new Date(transaction.createdAt), "MMM d, yyyy 'at' h:mm a")}
                      </p>
                      <p className="text-xs text-gray-400">
                        Session: {transaction.sessionId}
                      </p>
                    </div>
                  </div>
                  <div className="text-right">
                    <p className="font-medium">
                      ${parseFloat(transaction.amount).toFixed(2)} {transaction.currency.toUpperCase()}
                    </p>
                    <Badge
                      variant="secondary"
                      className={getStatusColor(transaction.status)}
                    >
                      {transaction.status}
                    </Badge>
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}