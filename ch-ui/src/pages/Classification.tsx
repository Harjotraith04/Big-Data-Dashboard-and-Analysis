import { useState, useEffect } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Button } from "@/components/ui/button";
import { Clock, DollarSign, MapPin, CreditCard, Calendar, Filter } from "lucide-react";
import useAppStore from "@/store";
import { PieChart, Pie, Cell, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts';

interface ClassificationData {
  category: string;
  count: number;
  percentage: number;
  avg_fare: number;
}

const COLORS = ['#0088FE', '#00C49F', '#FFBB28', '#FF8042', '#8884D8', '#82ca9d'];

export default function Classification() {
  const { runQuery } = useAppStore();
  const [timeOfDayData, setTimeOfDayData] = useState<ClassificationData[]>([]);
  const [fareRangeData, setFareRangeData] = useState<ClassificationData[]>([]);
  const [distanceRangeData, setDistanceRangeData] = useState<ClassificationData[]>([]);
  const [paymentTypeData, setPaymentTypeData] = useState<ClassificationData[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadClassificationData();
  }, []);

  const loadClassificationData = async () => {
    setLoading(true);
    try {
      // Time of Day Classification - 1 MONTH ONLY (January 2023)
      const timeQuery = `
        SELECT 
          multiIf(
            toHour(tpep_pickup_datetime) BETWEEN 0 AND 5, 'Night (12AM-6AM)',
            toHour(tpep_pickup_datetime) BETWEEN 6 AND 11, 'Morning (6AM-12PM)',
            toHour(tpep_pickup_datetime) BETWEEN 12 AND 17, 'Afternoon (12PM-6PM)',
            'Evening (6PM-12AM)'
          ) as category,
          count() as count,
          round(count() * 100.0 / sum(count()) OVER (), 2) as percentage,
          round(avg(total_amount), 2) as avg_fare
        FROM nyc_taxi.trips
        WHERE total_amount > 0 
          AND tpep_pickup_datetime >= '2023-01-01' 
          AND tpep_pickup_datetime < '2023-02-01'
        GROUP BY category
        ORDER BY count DESC
      `;
      const timeResult = await runQuery(timeQuery);
      if (timeResult && timeResult.data) setTimeOfDayData(timeResult.data);

      // Fare Range Classification - 1 MONTH ONLY (January 2023)
      const fareQuery = `
        SELECT 
          multiIf(
            total_amount < 10, 'Budget ($0-$10)',
            total_amount < 20, 'Standard ($10-$20)',
            total_amount < 40, 'Premium ($20-$40)',
            total_amount < 100, 'Luxury ($40-$100)',
            'Ultra Premium ($100+)'
          ) as category,
          count() as count,
          round(count() * 100.0 / sum(count()) OVER (), 2) as percentage,
          round(avg(total_amount), 2) as avg_fare
        FROM nyc_taxi.trips
        WHERE total_amount > 0 
          AND tpep_pickup_datetime >= '2023-01-01' 
          AND tpep_pickup_datetime < '2023-02-01'
        GROUP BY category
        ORDER BY count DESC
      `;
      const fareResult = await runQuery(fareQuery);
      if (fareResult && fareResult.data) setFareRangeData(fareResult.data);

      // Distance Range Classification - 1 MONTH ONLY (January 2023)
      const distanceQuery = `
        SELECT 
          multiIf(
            trip_distance < 1, 'Very Short (<1 mi)',
            trip_distance < 3, 'Short (1-3 mi)',
            trip_distance < 10, 'Medium (3-10 mi)',
            trip_distance < 20, 'Long (10-20 mi)',
            'Very Long (20+ mi)'
          ) as category,
          count() as count,
          round(count() * 100.0 / sum(count()) OVER (), 2) as percentage,
          round(avg(total_amount), 2) as avg_fare
        FROM nyc_taxi.trips
        WHERE trip_distance > 0 
          AND tpep_pickup_datetime >= '2023-01-01' 
          AND tpep_pickup_datetime < '2023-02-01'
        GROUP BY category
        ORDER BY count DESC
      `;
      const distanceResult = await runQuery(distanceQuery);
      if (distanceResult && distanceResult.data) setDistanceRangeData(distanceResult.data);

      // Payment Type Classification - 1 MONTH ONLY (January 2023)
      const paymentQuery = `
        SELECT 
          multiIf(
            payment_type = 1, 'Credit Card',
            payment_type = 2, 'Cash',
            payment_type = 3, 'No Charge',
            payment_type = 4, 'Dispute',
            'Unknown'
          ) as category,
          count() as count,
          round(count() * 100.0 / sum(count()) OVER (), 2) as percentage,
          round(avg(total_amount), 2) as avg_fare
        FROM nyc_taxi.trips
        WHERE tpep_pickup_datetime >= '2023-01-01' 
          AND tpep_pickup_datetime < '2023-02-01'
        GROUP BY category
        ORDER BY count DESC
      `;
      const paymentResult = await runQuery(paymentQuery);
      if (paymentResult && paymentResult.data) setPaymentTypeData(paymentResult.data);

    } catch (error) {
      console.error("Error loading classification data:", error);
    } finally {
      setLoading(false);
    }
  };

  const ClassificationCard = ({ 
    title, 
    description, 
    data, 
    icon: Icon 
  }: { 
    title: string; 
    description: string; 
    data: ClassificationData[]; 
    icon: any 
  }) => (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center space-x-2">
          <Icon className="h-5 w-5" />
          <span>{title}</span>
        </CardTitle>
        <CardDescription>{description} - January 2023</CardDescription>
      </CardHeader>
      <CardContent>
        {loading ? (
          <div className="space-y-3">
            {Array.from({ length: 4 }).map((_, i) => (
              <Skeleton key={i} className="h-16 w-full" />
            ))}
          </div>
        ) : (
          <>
            {/* Pie Chart */}
            <div className="mb-6">
              <ResponsiveContainer width="100%" height={300}>
                <PieChart>
                  <Pie
                    data={data}
                    cx="50%"
                    cy="50%"
                    labelLine={false}
                    label={({category, percentage}) => `${category}: ${percentage}%`}
                    outerRadius={80}
                    fill="#8884d8"
                    dataKey="count"
                  >
                    {data.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip />
                </PieChart>
              </ResponsiveContainer>
            </div>

            {/* Bar Chart */}
            <div className="mb-6">
              <ResponsiveContainer width="100%" height={250}>
                <BarChart data={data}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="category" angle={-45} textAnchor="end" height={100} />
                  <YAxis />
                  <Tooltip />
                  <Legend />
                  <Bar dataKey="count" fill="#8884d8" name="Trip Count" />
                </BarChart>
              </ResponsiveContainer>
            </div>

            {/* Data Table */}
            <div className="space-y-3">
              {data.map((item, index) => (
                <div
                  key={index}
                  className="flex items-center justify-between p-4 border rounded-lg hover:bg-secondary/50 transition-colors"
                >
                  <div className="flex-1">
                    <div className="flex items-center space-x-3">
                      <Badge variant="outline" className="w-10 justify-center">
                        {index + 1}
                      </Badge>
                      <div>
                        <div className="font-medium">{item.category}</div>
                        <div className="text-sm text-muted-foreground">
                          {Number(item.count).toLocaleString()} trips
                        </div>
                      </div>
                    </div>
                  </div>
                  <div className="text-right space-y-1">
                    <div className="text-sm font-medium">{item.percentage}%</div>
                    <div className="text-xs text-muted-foreground">
                    ${Number(item.avg_fare).toFixed(2)} avg
                  </div>
                </div>
                <div className="ml-4 w-24 bg-secondary rounded-full h-2">
                  <div
                    className="bg-primary h-2 rounded-full transition-all"
                    style={{ width: `${Math.min(item.percentage, 100)}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
          </>
        )}
      </CardContent>
    </Card>
  );

  return (
    <div className="flex-1 overflow-auto p-8">
      <div className="max-w-7xl mx-auto space-y-8">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-4xl font-bold tracking-tight">Classification</h1>
            <p className="text-muted-foreground mt-2">
              Categorize and analyze taxi trip patterns by multiple dimensions
            </p>
          </div>
          <Button variant="outline" onClick={loadClassificationData}>
            <Filter className="h-4 w-4 mr-2" />
            Refresh Data
          </Button>
        </div>

        {/* Classification Tabs */}
        <Tabs defaultValue="time" className="space-y-4">
          <TabsList className="grid w-full grid-cols-4">
            <TabsTrigger value="time">
              <Clock className="h-4 w-4 mr-2" />
              Time of Day
            </TabsTrigger>
            <TabsTrigger value="fare">
              <DollarSign className="h-4 w-4 mr-2" />
              Fare Range
            </TabsTrigger>
            <TabsTrigger value="distance">
              <MapPin className="h-4 w-4 mr-2" />
              Distance
            </TabsTrigger>
            <TabsTrigger value="payment">
              <CreditCard className="h-4 w-4 mr-2" />
              Payment Type
            </TabsTrigger>
          </TabsList>

          <TabsContent value="time">
            <ClassificationCard
              title="Time of Day Distribution"
              description="Trip classification based on pickup time"
              data={timeOfDayData}
              icon={Clock}
            />
          </TabsContent>

          <TabsContent value="fare">
            <ClassificationCard
              title="Fare Range Distribution"
              description="Trip classification based on total fare amount"
              data={fareRangeData}
              icon={DollarSign}
            />
          </TabsContent>

          <TabsContent value="distance">
            <ClassificationCard
              title="Distance Range Distribution"
              description="Trip classification based on distance traveled"
              data={distanceRangeData}
              icon={MapPin}
            />
          </TabsContent>

          <TabsContent value="payment">
            <ClassificationCard
              title="Payment Type Distribution"
              description="Trip classification based on payment method"
              data={paymentTypeData}
              icon={CreditCard}
            />
          </TabsContent>
        </Tabs>

        {/* Summary Insights */}
        <Card>
          <CardHeader>
            <CardTitle>Classification Insights</CardTitle>
            <CardDescription>Key findings from trip categorization</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
              <div className="p-4 border rounded-lg space-y-2">
                <div className="text-sm text-muted-foreground">Most Popular Time</div>
                <div className="text-xl font-bold">
                  {timeOfDayData.length > 0 ? timeOfDayData[0].category : 'Loading...'}
                </div>
              </div>
              <div className="p-4 border rounded-lg space-y-2">
                <div className="text-sm text-muted-foreground">Most Common Fare Range</div>
                <div className="text-xl font-bold">
                  {fareRangeData.length > 0 ? fareRangeData[0].category : 'Loading...'}
                </div>
              </div>
              <div className="p-4 border rounded-lg space-y-2">
                <div className="text-sm text-muted-foreground">Most Common Distance</div>
                <div className="text-xl font-bold">
                  {distanceRangeData.length > 0 ? distanceRangeData[0].category : 'Loading...'}
                </div>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
