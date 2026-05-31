import {

  PieChart,
  Pie,
  Cell,
  Tooltip,
  ResponsiveContainer

} from "recharts";

function QualificationChart({

  qualified,
  others

}) {

  const data = [

    {
      name: "Qualified Zone",
      value: qualified
    },

    {
      name: "Outside Top 4",
      value: others
    }
  ];

  return (

    <div style={{
      width: "100%",
      height: "400px",
      background: "#1e293b",
      padding: "20px",
      borderRadius: "16px"
    }}>

      <ResponsiveContainer>

        <PieChart>

          <Pie

            data={data}

            dataKey="value"

            outerRadius={130}

            label
          >

            <Cell />

            <Cell />

          </Pie>

          <Tooltip />

        </PieChart>

      </ResponsiveContainer>

    </div>
  );
}

export default QualificationChart;