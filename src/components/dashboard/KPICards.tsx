import { memo } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { DollarSign, Activity, Zap, Lightbulb, TrendingUp, TrendingDown } from 'lucide-react';
import { motion } from 'framer-motion';
import { staggerContainerVariants, staggerItemVariants } from '@/lib/animations';
import type { KPIData } from '@/types';

interface KPICardsProps {
  data: KPIData;
}

const KPICards = memo(function KPICards({ data }: KPICardsProps) {
  const hasPricingData = data.total_spend > 0 || data.avg_cost_per_request > 0;

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
      minimumFractionDigits: 2,
      maximumFractionDigits: 4,
    }).format(amount);
  };

  const formatNumber = (num: number) => {
    return new Intl.NumberFormat('en-US').format(num);
  };

  const formatPercentage = (num: number | null | undefined) => {
    if (num === null || num === undefined) return '+0.0%';
    const sign = num >= 0 ? '+' : '';
    return `${sign}${num.toFixed(1)}%`;
  };

  const cards = [
    {
      title: 'Total Requests',
      value: formatNumber(data.total_requests),
      change: data.requests_change,
      icon: Activity,
      isIncreaseBad: false,
      highlight: !hasPricingData,
    },
    {
      title: 'Total Spend',
      value: hasPricingData ? formatCurrency(data.total_spend) : 'Pending',
      subtitle: !hasPricingData ? 'Pricing data coming soon' : undefined,
      change: data.spend_change,
      icon: DollarSign,
      isIncreaseBad: true,
      hideChange: !hasPricingData,
    },
    {
      title: 'Avg Cost/Request',
      value: hasPricingData ? formatCurrency(data.avg_cost_per_request) : 'Pending',
      subtitle: !hasPricingData ? 'Requires pricing data' : undefined,
      change: data.avg_cost_change,
      icon: Zap,
      isIncreaseBad: true,
      hideChange: !hasPricingData,
    },
    {
      title: 'Available Savings',
      value: hasPricingData ? formatCurrency(data.available_savings) : '—',
      subtitle: !hasPricingData ? 'Implement recommendations to save' : undefined,
      change: 0,
      icon: Lightbulb,
      isIncreaseBad: false,
      hideChange: true,
    },
  ];

  return (
    <motion.div
      className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4"
      variants={staggerContainerVariants}
      initial="hidden"
      animate="visible"
    >
      {cards.map((card, index) => {
        const Icon = card.icon;
        const isNegative = card.isIncreaseBad ? card.change >= 0 : card.change < 0;

        return (
          <motion.div key={card.title} variants={staggerItemVariants}>
            <Card className={`h-full ${card.highlight ? 'border-brand-primary/50 bg-brand-primary/5' : 'border-border'}`}>
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground">
                {card.title}
              </CardTitle>
              <div className={`w-8 h-8 rounded-full flex items-center justify-center ${card.highlight ? 'bg-brand-primary/10' : 'bg-muted'}`}>
                <Icon className={`w-4 h-4 ${card.highlight ? 'text-brand-primary' : 'text-muted-foreground'}`} />
              </div>
            </CardHeader>
            <CardContent>
              <div className={`text-2xl font-bold tabular-nums ${card.value === 'Pending' || card.value === '—' ? 'text-muted-foreground' : 'text-foreground'}`}>{card.value}</div>
              {card.subtitle && (
                <p className="text-xs text-muted-foreground mt-1">{card.subtitle}</p>
              )}
              {!card.hideChange && (
                <div className="flex items-center mt-1 text-xs">
                  {card.change >= 0 ? (
                    <TrendingUp className={`w-3 h-3 mr-1 ${isNegative ? 'text-danger' : 'text-success'}`} />
                  ) : (
                    <TrendingDown className={`w-3 h-3 mr-1 ${isNegative ? 'text-danger' : 'text-success'}`} />
                  )}
                  <span className={isNegative ? 'text-danger' : 'text-success'}>
                    {formatPercentage(card.change)}
                  </span>
                  <span className="text-muted-foreground ml-1">vs last period</span>
                </div>
              )}
            </CardContent>
          </Card>
          </motion.div>
        );
      })}
    </motion.div>
  );
});

export default KPICards;
