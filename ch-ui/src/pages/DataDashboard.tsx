import { useState, useEffect } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { BarChart3, TrendingUp, Calendar, DollarSign, MapPin, Users } from "lucide-react";
import useAppStore from "@/store";
import { LineChart, Line, BarChart, Bar, PieChart, Pie, Cell, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts';

interface DashboardMetric {
  label: string;
  value: string;
  change?: string;
  icon: any;
}

interface ChartData {
  date: string;
  trips: number;
  revenue: number;
}

interface PeakHourData {
  hour: number;
  trips: number;
  avg_fare: number;
}

interface PaymentData {
  payment_type: string;
  trips: number;
  percentage: number;
}

export default function DataDashboard() {
  const { runQuery } = useAppStore();
  const [metrics, setMetrics] = useState<DashboardMetric[]>([]);
  const [chartData, setChartData] = useState<ChartData[]>([]);
  const [topLocations, setTopLocations] = useState<any[]>([]);
  const [peakHoursData, setPeakHoursData] = useState<PeakHourData[]>([]);
  const [paymentData, setPaymentData] = useState<PaymentData[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadDashboardData();
  }, []);

  const loadDashboardData = async () => {
    setLoading(true);
    try {
      // Get overall metrics - 1 MONTH ONLY (January 2023)
      const metricsQuery = `
        SELECT 
          count() as total_trips,
          sum(total_amount) as total_revenue,
          avg(total_amount) as avg_fare,
          avg(trip_distance) as avg_distance,
          31 as days_covered
        FROM nyc_taxi.trips
        WHERE tpep_pickup_datetime >= '2023-01-01' AND tpep_pickup_datetime < '2023-02-01'
      `;
      const metricsResult = await runQuery(metricsQuery);
      
      if (metricsResult && metricsResult.data && metricsResult.data.length > 0) {
        const data = metricsResult.data[0];
        setMetrics([
          {
            label: "Total Trips",
            value: Number(data.total_trips).toLocaleString(),
            icon: Users,
          },
          {
            label: "Total Revenue",
            value: `$${(Number(data.total_revenue) / 1000000).toFixed(2)}M`,
            icon: DollarSign,
          },
          {
            label: "Average Fare",
            value: `$${Number(data.avg_fare).toFixed(2)}`,
            icon: TrendingUp,
          },
          {
            label: "Average Distance",
            value: `${Number(data.avg_distance).toFixed(2)} mi`,
            icon: MapPin,
          },
          {
            label: "Days Covered",
            value: Number(data.days_covered).toLocaleString(),
            icon: Calendar,
          },
        ]);
      }

      // Get daily trends (January 2023 - 1 month only)
      const trendsQuery = `
        SELECT 
          toDate(tpep_pickup_datetime) as date,
          count() as trips,
          sum(total_amount) as revenue
        FROM nyc_taxi.trips
        WHERE tpep_pickup_datetime >= '2023-01-01' AND tpep_pickup_datetime < '2023-02-01'
        GROUP BY date
        ORDER BY date ASC
      `;
      const trendsResult = await runQuery(trendsQuery);
      if (trendsResult && trendsResult.data) {
        setChartData(trendsResult.data.map((row: any) => ({
          date: row.date,
          trips: Number(row.trips),
          revenue: Number(row.revenue)
        })));
      }

      // Get top pickup locations (January 2023 - 1 month only)
      const locationsQuery = `
        SELECT 
          PULocationID as location_id,
          count() as trips,
          round(avg(total_amount), 2) as avg_fare
        FROM nyc_taxi.trips
        WHERE tpep_pickup_datetime >= '2023-01-01' 
          AND tpep_pickup_datetime < '2023-02-01' 
          AND PULocationID > 0
        GROUP BY PULocationID
        ORDER BY trips DESC
        LIMIT 10
      `;
      const locationsResult = await runQuery(locationsQuery);
      if (locationsResult && locationsResult.data) {
        setTopLocations(locationsResult.data);
      }

      // Get peak hours data (January 2023 - 1 month only)
      const peakHoursQuery = `
        SELECT 
          toHour(tpep_pickup_datetime) as hour,
          count() as trips,
          round(avg(total_amount), 2) as avg_fare
        FROM nyc_taxi.trips
        WHERE tpep_pickup_datetime >= '2023-01-01' 
          AND tpep_pickup_datetime < '2023-02-01'
        GROUP BY hour
        ORDER BY hour ASC
      `;
      const peakHoursResult = await runQuery(peakHoursQuery);
      if (peakHoursResult && peakHoursResult.data) {
        setPeakHoursData(peakHoursResult.data);
      }

      // Get payment type distribution (January 2023 - 1 month only)
      const paymentQuery = `
        SELECT 
          multiIf(
            payment_type = 1, 'Credit Card',
            payment_type = 2, 'Cash',
            payment_type = 3, 'No Charge',
            payment_type = 4, 'Dispute',
            'Unknown'
          ) as payment_type,
          count() as trips,
          round(count() * 100.0 / sum(count()) OVER (), 1) as percentage
        FROM nyc_taxi.trips
        WHERE tpep_pickup_datetime >= '2023-01-01' 
          AND tpep_pickup_datetime < '2023-02-01'
        GROUP BY payment_type
        ORDER BY trips DESC
      `;
      const paymentResult = await runQuery(paymentQuery);
      if (paymentResult && paymentResult.data) {
        setPaymentData(paymentResult.data);
      }
    } catch (error) {
      console.error("Error loading dashboard data:", error);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex-1 overflow-auto p-8">
      <div className="max-w-7xl mx-auto space-y-8">
        {/* Header */}
        <div>
          <h1 className="text-4xl font-bold tracking-tight">Data Dashboard</h1>
          <p className="text-muted-foreground mt-2">
            Comprehensive overview of NYC Taxi trip data analytics
          </p>
        </div>

        {/* Metrics Grid */}
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-5">
          {loading ? (
            Array.from({ length: 5 }).map((_, i) => (
              <Card key={i}>
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <Skeleton className="h-4 w-24" />
                  <Skeleton className="h-4 w-4" />
                </CardHeader>
                <CardContent>
                  <Skeleton className="h-8 w-32" />
                </CardContent>
              </Card>
            ))
          ) : (
            metrics.map((metric, index) => (
              <Card key={index}>
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-sm font-medium">{metric.label}</CardTitle>
                  <metric.icon className="h-4 w-4 text-muted-foreground" />
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold">{metric.value}</div>
                  {metric.change && (
                    <p className="text-xs text-muted-foreground">{metric.change}</p>
                  )}
                </CardContent>
              </Card>
            ))
          )}
        </div>

        {/* Charts and Tables */}
        <Tabs defaultValue="trends" className="space-y-4">
          <TabsList>
            <TabsTrigger value="trends">
              <TrendingUp className="h-4 w-4 mr-2" />
              Trends
            </TabsTrigger>
            <TabsTrigger value="locations">
              <MapPin className="h-4 w-4 mr-2" />
              Top Locations
            </TabsTrigger>
            <TabsTrigger value="insights">
              <BarChart3 className="h-4 w-4 mr-2" />
              Insights
            </TabsTrigger>
          </TabsList>

          <TabsContent value="trends" className="space-y-4">
            <Card>
              <CardHeader>
                <CardTitle>Daily Trip Volume & Revenue (January 2023)</CardTitle>
                <CardDescription>
                  Daily trends showing trip counts and revenue over the month
                </CardDescription>
              </CardHeader>
              <CardContent>
                {loading ? (
                  <Skeleton className="h-96 w-full" />
                ) : chartData.length > 0 ? (
                  <>
                    {/* Line Chart for Trips */}
                    <div className="mb-8">
                      <h3 className="text-sm font-medium mb-4">Daily Trips</h3>
                      <ResponsiveContainer width="100%" height={250}>
                        <LineChart data={chartData}>
                          <CartesianGrid strokeDasharray="3 3" />
                          <XAxis dataKey="date" angle={-45} textAnchor="end" height={80} />
                          <YAxis />
                          <Tooltip />
                          <Legend />
                          <Line type="monotone" dataKey="trips" stroke="#8884d8" strokeWidth={2} name="Trips" />
                        </LineChart>
                      </ResponsiveContainer>
                    </div>

                    {/* Bar Chart for Revenue */}
                    <div>
                      <h3 className="text-sm font-medium mb-4">Daily Revenue</h3>
                      <ResponsiveContainer width="100%" height={250}>
                        <BarChart data={chartData}>
                          <CartesianGrid strokeDasharray="3 3" />
                          <XAxis dataKey="date" angle={-45} textAnchor="end" height={80} />
                          <YAxis />
                          <Tooltip formatter={(value) => `$${Number(value).toLocaleString()}`} />
                          <Legend />
                          <Bar dataKey="revenue" fill="#82ca9d" name="Revenue ($)" />
                        </BarChart>
                      </ResponsiveContainer>
                    </div>
                  </>
                ) : (
                  <div className="text-center text-muted-foreground py-8">
                    No data available
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="locations" className="space-y-4">
            <Card>
              <CardHeader>
                <CardTitle>Top Pickup Locations (January 2023)</CardTitle>
                <CardDescription>
                  Most popular pickup locations by trip volume
                </CardDescription>
              </CardHeader>
              <CardContent>
                {loading ? (
                  <Skeleton className="h-96 w-full" />
                ) : topLocations.length > 0 ? (
                  <>
                    {/* Bar Chart */}
                    <ResponsiveContainer width="100%" height={300}>
                      <BarChart data={topLocations} layout="vertical">
                        <CartesianGrid strokeDasharray="3 3" />
                        <XAxis type="number" />
                        <YAxis dataKey="location_id" type="category" width={80} />
                        <Tooltip />
                        <Legend />
                        <Bar dataKey="trips" fill="#8884d8" name="Total Trips" />
                      </BarChart>
                    </ResponsiveContainer>

                    {/* Table */}
                    <div className="mt-6 space-y-3">
                      {topLocations.map((location, index) => (
                        <div key={index} className="flex items-center justify-between p-3 border rounded-lg hover:bg-secondary/50">
                          <div className="flex items-center space-x-3">
                            <Badge variant="outline" className="w-8 justify-center">
                              {index + 1}
                            </Badge>
                            <div>
                              <div className="font-medium">Location ID: {location.location_id}</div>
                              <div className="text-sm text-muted-foreground">
                                {Number(location.trips).toLocaleString()} trips
                              </div>
                            </div>
                          </div>
                          <Badge variant="secondary">
                            Avg: ${Number(location.avg_fare).toFixed(2)}
                          </Badge>
                        </div>
                      ))}
                    </div>
                  </>
                ) : (
                  <div className="text-center text-muted-foreground py-8">
                    No data available
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="insights" className="space-y-4">
            <div className="grid gap-4 md:grid-cols-2">
              <Card>
                <CardHeader>
                  <CardTitle>Peak Hours Analysis (January 2023)</CardTitle>
                  <CardDescription>Hourly trip distribution throughout the day</CardDescription>
                </CardHeader>
                <CardContent>
                  {loading ? (
                    <Skeleton className="h-80 w-full" />
                  ) : peakHoursData.length > 0 ? (
                    <ResponsiveContainer width="100%" height={300}>
                      <BarChart data={peakHoursData}>
                        <CartesianGrid strokeDasharray="3 3" />
                        <XAxis dataKey="hour" label={{ value: 'Hour of Day', position: 'insideBottom', offset: -5 }} />
                        <YAxis label={{ value: 'Trip Count', angle: -90, position: 'insideLeft' }} />
                        <Tooltip formatter={(value: any) => Number(value).toLocaleString()} />
                        <Legend />
                        <Bar dataKey="trips" fill="#8884d8" name="Trips" />
                      </BarChart>
                    </ResponsiveContainer>
                  ) : (
                    <div className="text-center text-muted-foreground py-8">
                      No data available
                    </div>
                  )}
                </CardContent>
              </Card>
              <Card>
                <CardHeader>
                  <CardTitle>Payment Type Distribution (January 2023)</CardTitle>
                  <CardDescription>Breakdown of payment methods used</CardDescription>
                </CardHeader>
                <CardContent>
                  {loading ? (
                    <Skeleton className="h-80 w-full" />
                  ) : paymentData.length > 0 ? (
                    <>
                      <ResponsiveContainer width="100%" height={250}>
                        <PieChart>
                          <Pie
                            data={paymentData}
                            cx="50%"
                            cy="50%"
                            labelLine={false}
                            label={({payment_type, percentage}) => `${payment_type}: ${percentage}%`}
                            outerRadius={80}
                            fill="#8884d8"
                            dataKey="trips"
                          >
                            {paymentData.map((entry, index) => (
                              <Cell key={`cell-${index}`} fill={['#0088FE', '#00C49F', '#FFBB28', '#FF8042', '#8884D8'][index % 5]} />
                            ))}
                          </Pie>
                          <Tooltip formatter={(value: any) => Number(value).toLocaleString()} />
                        </PieChart>
                      </ResponsiveContainer>
                      <div className="mt-4 space-y-2">
                        {paymentData.map((item, index) => (
                          <div key={index} className="flex items-center justify-between text-sm">
                            <span>{item.payment_type}</span>
                            <span className="font-medium">{Number(item.trips).toLocaleString()} trips ({item.percentage}%)</span>
                          </div>
                        ))}
                      </div>
                    </>
                  ) : (
                    <div className="text-center text-muted-foreground py-8">
                      No data available
                    </div>
                  )}
                </CardContent>
              </Card>
            </div>
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
}
