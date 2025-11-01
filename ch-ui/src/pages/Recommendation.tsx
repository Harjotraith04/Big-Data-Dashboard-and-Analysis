import { useState, useEffect } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Button } from "@/components/ui/button";
import { 
  Lightbulb, 
  TrendingUp, 
  TrendingDown, 
  AlertTriangle, 
  CheckCircle2, 
  Clock,
  DollarSign,
  MapPin,
  Users,
  Calendar,
  RefreshCw
} from "lucide-react";
import useAppStore from "@/store";

interface Recommendation {
  id: string;
  title: string;
  description: string;
  type: 'success' | 'warning' | 'info' | 'trend';
  icon: any;
  metrics?: {
    label: string;
    value: string;
  }[];
}

export default function Recommendation() {
  const { runQuery } = useAppStore();
  const [recommendations, setRecommendations] = useState<Recommendation[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    generateRecommendations();
  }, []);

  const generateRecommendations = async () => {
    setLoading(true);
    try {
      const recs: Recommendation[] = [];

      // Analyze peak hours - 1 MONTH ONLY (January 2023)
      const peakHoursQuery = `
        SELECT 
          toHour(tpep_pickup_datetime) as hour,
          count() as trips,
          round(avg(total_amount), 2) as avg_fare
        FROM nyc_taxi.trips
        WHERE tpep_pickup_datetime >= '2023-01-01' 
          AND tpep_pickup_datetime < '2023-02-01'
        GROUP BY hour
        ORDER BY trips DESC
        LIMIT 3
      `;
      const peakHours = await runQuery(peakHoursQuery);
      if (peakHours && peakHours.data && peakHours.data.length > 0) {
        const data = peakHours.data;
        recs.push({
          id: 'peak-hours',
          title: 'Peak Hour Optimization',
          description: `Highest trip volumes occur at ${data[0].hour}:00, ${data[1]?.hour}:00, and ${data[2]?.hour}:00. Consider increasing driver availability during these hours to maximize revenue.`,
          type: 'trend',
          icon: TrendingUp,
          metrics: [
            { label: 'Peak Hour', value: `${data[0].hour}:00` },
            { label: 'Peak Trips', value: Number(data[0].trips).toLocaleString() },
            { label: 'Avg Fare', value: `$${Number(data[0].avg_fare).toFixed(2)}` },
          ],
        });
      }

      // Analyze low-performing hours - 1 MONTH ONLY (January 2023)
      const lowHoursQuery = `
        SELECT 
          toHour(tpep_pickup_datetime) as hour,
          count() as trips,
          round(avg(total_amount), 2) as avg_fare
        FROM nyc_taxi.trips
        WHERE tpep_pickup_datetime >= '2023-01-01' 
          AND tpep_pickup_datetime < '2023-02-01'
        GROUP BY hour
        ORDER BY trips ASC
        LIMIT 3
      `;
      const lowHours = await runQuery(lowHoursQuery);
      if (lowHours && lowHours.data && lowHours.data.length > 0) {
        const data = lowHours.data;
        recs.push({
          id: 'low-hours',
          title: 'Off-Peak Strategy',
          description: `Lowest activity occurs at ${data[0].hour}:00, ${data[1]?.hour}:00, and ${data[2]?.hour}:00. Consider offering promotions or reducing driver shifts during these hours to optimize costs.`,
          type: 'info',
          icon: TrendingDown,
          metrics: [
            { label: 'Slowest Hour', value: `${data[0].hour}:00` },
            { label: 'Trips', value: Number(data[0].trips).toLocaleString() },
          ],
        });
      }

      // High-value locations - 1 MONTH ONLY (January 2023)
      const topLocationsQuery = `
        SELECT 
          PULocationID as location,
          count() as trips,
          round(avg(total_amount), 2) as avg_fare,
          sum(total_amount) as total_revenue
        FROM nyc_taxi.trips
        WHERE tpep_pickup_datetime >= '2023-01-01' 
          AND tpep_pickup_datetime < '2023-02-01'
          AND PULocationID > 0
        GROUP BY location
        ORDER BY total_revenue DESC
        LIMIT 5
      `;
      const topLocations = await runQuery(topLocationsQuery);
      if (topLocations && topLocations.data && topLocations.data.length > 0) {
        const data = topLocations.data;
        recs.push({
          id: 'high-value-locations',
          title: 'High-Value Pickup Zones',
          description: `Location ${data[0].location} generates the highest revenue with ${Number(data[0].trips).toLocaleString()} trips. Focus driver placement in these high-value zones.`,
          type: 'success',
          icon: MapPin,
          metrics: [
            { label: 'Top Location', value: `ID ${data[0].location}` },
            { label: 'Total Revenue', value: `$${Number(data[0].total_revenue).toLocaleString()}` },
            { label: 'Avg Fare', value: `$${Number(data[0].avg_fare).toFixed(2)}` },
          ],
        });
      }

      // Payment method insights - 1 MONTH ONLY (January 2023)
      const paymentQuery = `
        SELECT 
          multiIf(
            payment_type = 1, 'Credit Card',
            payment_type = 2, 'Cash',
            'Other'
          ) as method,
          count() as trips,
          round(avg(total_amount), 2) as avg_fare
        FROM nyc_taxi.trips
        WHERE payment_type IN (1, 2) 
          AND tpep_pickup_datetime >= '2023-01-01' 
          AND tpep_pickup_datetime < '2023-02-01'
        GROUP BY method
        ORDER BY trips DESC
      `;
      const paymentData = await runQuery(paymentQuery);
      if (paymentData && paymentData.data && paymentData.data.length > 0) {
        const creditCard = paymentData.data.find((p: any) => p.method === 'Credit Card');
        const cash = paymentData.data.find((p: any) => p.method === 'Cash');
        if (creditCard && cash) {
          const diff = ((Number(creditCard.avg_fare) - Number(cash.avg_fare)) / Number(cash.avg_fare) * 100).toFixed(1);
          recs.push({
            id: 'payment-insights',
            title: 'Payment Method Impact',
            description: `Credit card payments average ${diff}% ${Number(diff) > 0 ? 'higher' : 'lower'} fares than cash. Encourage cashless payments to potentially increase average transaction value.`,
            type: 'info',
            icon: DollarSign,
            metrics: [
              { label: 'Credit Card Avg', value: `$${Number(creditCard.avg_fare).toFixed(2)}` },
              { label: 'Cash Avg', value: `$${Number(cash.avg_fare).toFixed(2)}` },
              { label: 'Difference', value: `${diff}%` },
            ],
          });
        }
      }

      // Distance-based pricing insights - 1 MONTH ONLY (January 2023)
      const distanceQuery = `
        SELECT 
          round(avg(total_amount / nullIf(trip_distance, 0)), 2) as price_per_mile,
          count() as total_trips
        FROM nyc_taxi.trips
        WHERE trip_distance > 0 AND total_amount > 0 
          AND tpep_pickup_datetime >= '2023-01-01' 
          AND tpep_pickup_datetime < '2023-02-01'
      `;
      const distanceData = await runQuery(distanceQuery);
      if (distanceData && distanceData.data && distanceData.data.length > 0) {
        recs.push({
          id: 'pricing-efficiency',
          title: 'Pricing Efficiency',
          description: `Average price per mile is $${Number(distanceData.data[0].price_per_mile).toFixed(2)}. Monitor this metric to ensure competitive pricing while maintaining profitability.`,
          type: 'success',
          icon: CheckCircle2,
          metrics: [
            { label: 'Price/Mile', value: `$${Number(distanceData.data[0].price_per_mile).toFixed(2)}` },
            { label: 'Total Trips', value: Number(distanceData.data[0].total_trips).toLocaleString() },
          ],
        });
      }

      // Day of week patterns - 1 MONTH ONLY (January 2023)
      const dayOfWeekQuery = `
        SELECT 
          toDayOfWeek(tpep_pickup_datetime) as dow,
          count() as trips,
          round(avg(total_amount), 2) as avg_fare
        FROM nyc_taxi.trips
        WHERE tpep_pickup_datetime >= '2023-01-01' 
          AND tpep_pickup_datetime < '2023-02-01'
        GROUP BY dow
        ORDER BY trips DESC
        LIMIT 1
      `;
      const dayData = await runQuery(dayOfWeekQuery);
      if (dayData && dayData.data && dayData.data.length > 0) {
        const days = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
        const busiest = days[dayData.data[0].dow - 1] || 'Weekday';
        recs.push({
          id: 'weekly-pattern',
          title: 'Weekly Pattern Insight',
          description: `${busiest} shows the highest trip volume. Plan staffing and maintenance schedules around this pattern to maximize operational efficiency.`,
          type: 'info',
          icon: Calendar,
          metrics: [
            { label: 'Busiest Day', value: busiest },
            { label: 'Trips', value: Number(dayData.data[0].trips).toLocaleString() },
          ],
        });
      }

      setRecommendations(recs);
    } catch (error) {
      console.error("Error generating recommendations:", error);
    } finally {
      setLoading(false);
    }
  };

  const getIconColor = (type: string) => {
    switch (type) {
      case 'success': return 'text-green-500';
      case 'warning': return 'text-yellow-500';
      case 'trend': return 'text-blue-500';
      default: return 'text-muted-foreground';
    }
  };

  const getBorderColor = (type: string) => {
    switch (type) {
      case 'success': return 'border-green-500/20 hover:border-green-500/40';
      case 'warning': return 'border-yellow-500/20 hover:border-yellow-500/40';
      case 'trend': return 'border-blue-500/20 hover:border-blue-500/40';
      default: return 'hover:border-primary/40';
    }
  };

  return (
    <div className="flex-1 overflow-auto p-8">
      <div className="max-w-7xl mx-auto space-y-8">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-4xl font-bold tracking-tight flex items-center space-x-3">
              <Lightbulb className="h-10 w-10 text-yellow-500" />
              <span>Recommendations</span>
            </h1>
            <p className="text-muted-foreground mt-2">
              AI-powered insights and actionable recommendations based on your taxi trip data
            </p>
          </div>
          <Button onClick={generateRecommendations} disabled={loading}>
            <RefreshCw className={`h-4 w-4 mr-2 ${loading ? 'animate-spin' : ''}`} />
            Regenerate
          </Button>
        </div>

        {/* Recommendations Grid */}
        <div className="grid gap-6 md:grid-cols-2">
          {loading ? (
            Array.from({ length: 6 }).map((_, i) => (
              <Card key={i}>
                <CardHeader>
                  <Skeleton className="h-6 w-48" />
                  <Skeleton className="h-4 w-full mt-2" />
                </CardHeader>
                <CardContent>
                  <Skeleton className="h-20 w-full" />
                </CardContent>
              </Card>
            ))
          ) : (
            recommendations.map((rec) => (
              <Card
                key={rec.id}
                className={`transition-all border-2 ${getBorderColor(rec.type)}`}
              >
                <CardHeader>
                  <CardTitle className="flex items-center space-x-2">
                    <rec.icon className={`h-5 w-5 ${getIconColor(rec.type)}`} />
                    <span>{rec.title}</span>
                  </CardTitle>
                  <CardDescription className="text-base">{rec.description}</CardDescription>
                </CardHeader>
                {rec.metrics && rec.metrics.length > 0 && (
                  <CardContent>
                    <div className="grid grid-cols-3 gap-4">
                      {rec.metrics.map((metric, index) => (
                        <div key={index} className="space-y-1">
                          <div className="text-xs text-muted-foreground">{metric.label}</div>
                          <div className="text-lg font-bold">{metric.value}</div>
                        </div>
                      ))}
                    </div>
                  </CardContent>
                )}
              </Card>
            ))
          )}
        </div>

        {/* Action Items Summary */}
        <Card>
          <CardHeader>
            <CardTitle>Action Items Summary</CardTitle>
            <CardDescription>Quick wins based on data analysis</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              <div className="flex items-center space-x-3 p-3 border rounded-lg">
                <CheckCircle2 className="h-5 w-5 text-green-500" />
                <span>Optimize driver placement during peak hours to capture maximum demand</span>
              </div>
              <div className="flex items-center space-x-3 p-3 border rounded-lg">
                <CheckCircle2 className="h-5 w-5 text-green-500" />
                <span>Focus on high-revenue pickup zones for strategic positioning</span>
              </div>
              <div className="flex items-center space-x-3 p-3 border rounded-lg">
                <CheckCircle2 className="h-5 w-5 text-green-500" />
                <span>Promote cashless payments to potentially increase average fares</span>
              </div>
              <div className="flex items-center space-x-3 p-3 border rounded-lg">
                <AlertTriangle className="h-5 w-5 text-yellow-500" />
                <span>Review off-peak hour strategies to optimize operational costs</span>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
