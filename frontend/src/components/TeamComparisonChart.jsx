import {

  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid

} from "recharts";

function TeamComparisonChart({

  data

}) {

  return (

    <div style={{
      width: "100%",
      height: "450px",
      background: "#1e293b",
      padding: "20px",
      borderRadius: "16px"
    }}>

      <ResponsiveContainer>

        <BarChart
          data={data}
        >

          <CartesianGrid
            strokeDasharray="3 3"
          />

          <XAxis
            dataKey="team_name"
          />

          <YAxis />

          <Tooltip />

          <Bar
            dataKey="nrr"
          />

        </BarChart>

      </ResponsiveContainer>

    </div>
  );
}

export default TeamComparisonChart;