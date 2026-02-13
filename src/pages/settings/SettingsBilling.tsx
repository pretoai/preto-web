import { useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Check } from 'lucide-react';

type PlanType = 'free' | 'pro' | 'business';

export default function SettingsBilling() {
  const [currentPlan] = useState<PlanType>('free');

  return (
    <div className="space-y-6">
      {/* Current Plan */}
      <Card className="border-border">
        <CardHeader>
          <CardTitle>Current Plan</CardTitle>
          <CardDescription>Your subscription details</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="flex items-center justify-between">
            <div>
              <div className="flex items-center space-x-2 mb-2">
                <h3 className="text-2xl font-bold">Free Plan</h3>
                <Badge variant="secondary">Active</Badge>
              </div>
              <p className="text-muted-foreground mb-4">
                10,000 requests per month • 1 user • 7-day retention
              </p>
              <div className="space-y-2">
                <div>
                  <div className="flex items-center justify-between text-sm mb-1">
                    <span className="text-muted-foreground">Requests this month</span>
                    <span className="font-medium">2,450 / 10,000</span>
                  </div>
                  <div className="bg-muted rounded-full h-2">
                    <div className="bg-primary h-2 rounded-full" style={{ width: '24.5%' }} />
                  </div>
                </div>
              </div>
            </div>
            <Button>Upgrade Plan</Button>
          </div>
        </CardContent>
      </Card>

      {/* Plan Comparison */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {/* Free Plan */}
        <Card className={`border-border ${currentPlan === 'free' ? 'ring-2 ring-primary' : ''}`}>
          <CardHeader>
            <div className="flex items-center justify-between mb-2">
              <CardTitle>Free</CardTitle>
              {currentPlan === 'free' && <Badge>Current</Badge>}
            </div>
            <div className="mb-4">
              <span className="text-4xl font-bold">$0</span>
              <span className="text-muted-foreground">/month</span>
            </div>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <div className="flex items-start space-x-2">
                <Check className="w-4 h-4 text-success mt-0.5" />
                <span className="text-sm">10,000 requests/month</span>
              </div>
              <div className="flex items-start space-x-2">
                <Check className="w-4 h-4 text-success mt-0.5" />
                <span className="text-sm">1 user</span>
              </div>
              <div className="flex items-start space-x-2">
                <Check className="w-4 h-4 text-success mt-0.5" />
                <span className="text-sm">7-day data retention</span>
              </div>
              <div className="flex items-start space-x-2">
                <Check className="w-4 h-4 text-success mt-0.5" />
                <span className="text-sm">Email alerts</span>
              </div>
              <div className="flex items-start space-x-2">
                <Check className="w-4 h-4 text-success mt-0.5" />
                <span className="text-sm">Basic recommendations</span>
              </div>
            </div>
            {currentPlan !== 'free' && (
              <Button variant="outline" className="w-full">
                Downgrade
              </Button>
            )}
          </CardContent>
        </Card>

        {/* Pro Plan */}
        <Card className={`border-border ${currentPlan === 'pro' ? 'ring-2 ring-primary' : ''}`}>
          <CardHeader>
            <div className="flex items-center justify-between mb-2">
              <CardTitle>Pro</CardTitle>
              {currentPlan === 'pro' && <Badge>Current</Badge>}
            </div>
            <div className="mb-4">
              <span className="text-4xl font-bold">$49</span>
              <span className="text-muted-foreground">/month</span>
            </div>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <div className="flex items-start space-x-2">
                <Check className="w-4 h-4 text-success mt-0.5" />
                <span className="text-sm">250,000 requests/month</span>
              </div>
              <div className="flex items-start space-x-2">
                <Check className="w-4 h-4 text-success mt-0.5" />
                <span className="text-sm">5 users</span>
              </div>
              <div className="flex items-start space-x-2">
                <Check className="w-4 h-4 text-success mt-0.5" />
                <span className="text-sm">90-day data retention</span>
              </div>
              <div className="flex items-start space-x-2">
                <Check className="w-4 h-4 text-success mt-0.5" />
                <span className="text-sm">Email & Slack alerts</span>
              </div>
              <div className="flex items-start space-x-2">
                <Check className="w-4 h-4 text-success mt-0.5" />
                <span className="text-sm">Advanced recommendations</span>
              </div>
              <div className="flex items-start space-x-2">
                <Check className="w-4 h-4 text-success mt-0.5" />
                <span className="text-sm">Priority support</span>
              </div>
            </div>
            <Button className="w-full">
              {currentPlan === 'free' ? 'Upgrade to Pro' : 'Switch to Pro'}
            </Button>
          </CardContent>
        </Card>

        {/* Business Plan */}
        <Card className={`border-border ${currentPlan === 'business' ? 'ring-2 ring-primary' : ''}`}>
          <CardHeader>
            <div className="flex items-center justify-between mb-2">
              <CardTitle>Business</CardTitle>
              {currentPlan === 'business' && <Badge>Current</Badge>}
            </div>
            <div className="mb-4">
              <span className="text-4xl font-bold">$199</span>
              <span className="text-muted-foreground">/month</span>
            </div>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <div className="flex items-start space-x-2">
                <Check className="w-4 h-4 text-success mt-0.5" />
                <span className="text-sm">2,000,000 requests/month</span>
              </div>
              <div className="flex items-start space-x-2">
                <Check className="w-4 h-4 text-success mt-0.5" />
                <span className="text-sm">Unlimited users</span>
              </div>
              <div className="flex items-start space-x-2">
                <Check className="w-4 h-4 text-success mt-0.5" />
                <span className="text-sm">1-year data retention</span>
              </div>
              <div className="flex items-start space-x-2">
                <Check className="w-4 h-4 text-success mt-0.5" />
                <span className="text-sm">Email, Slack & Webhook alerts</span>
              </div>
              <div className="flex items-start space-x-2">
                <Check className="w-4 h-4 text-success mt-0.5" />
                <span className="text-sm">Custom recommendations</span>
              </div>
              <div className="flex items-start space-x-2">
                <Check className="w-4 h-4 text-success mt-0.5" />
                <span className="text-sm">SSO support</span>
              </div>
              <div className="flex items-start space-x-2">
                <Check className="w-4 h-4 text-success mt-0.5" />
                <span className="text-sm">CSV export</span>
              </div>
              <div className="flex items-start space-x-2">
                <Check className="w-4 h-4 text-success mt-0.5" />
                <span className="text-sm">Dedicated support</span>
              </div>
            </div>
            <Button className="w-full">
              {currentPlan === 'free' || currentPlan === 'pro' ? 'Upgrade to Business' : 'Switch to Business'}
            </Button>
          </CardContent>
        </Card>
      </div>

      {/* Payment Method */}
      <Card className="border-border">
        <CardHeader>
          <CardTitle>Payment Method</CardTitle>
          <CardDescription>Manage your billing information</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="text-center py-8 text-muted-foreground">
            <p>No payment method on file</p>
            <p className="text-sm mt-1">Add a payment method to upgrade your plan</p>
            <Button variant="outline" className="mt-4">
              Add Payment Method
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Invoices */}
      <Card className="border-border">
        <CardHeader>
          <CardTitle>Invoices</CardTitle>
          <CardDescription>Download your billing history</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="text-center py-8 text-muted-foreground">
            <p>No invoices yet</p>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
