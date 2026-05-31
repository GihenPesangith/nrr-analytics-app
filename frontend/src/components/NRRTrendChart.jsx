import {

  ResponsiveContainer,
  LineChart,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  Area

} from "recharts";

function NRRTrendChart({

  data

}) {

  return (

    <div style={{
      width: "100%",
      height: "400px",
      background: "#1e293b",
      padding: "20px",
      borderRadius: "16px"
    }}>

      <ResponsiveContainer>

        <LineChart
          data={data}
        >

          <CartesianGrid
            strokeDasharray="3 3"
          />

          <XAxis
            dataKey="match_number"
          />

          <YAxis />

          <Tooltip />

          <Area
            type="monotone"
            dataKey="nrr"
            fillOpacity={0.2}
          />

          <Line
            type="monotone"
            dataKey="nrr"
            strokeWidth={3}
            dot={{ r: 5 }}
          />

        </LineChart>

      </ResponsiveContainer>

    </div>
  );
}

export default NRRTrendChart;