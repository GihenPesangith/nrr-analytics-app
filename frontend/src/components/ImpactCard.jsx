function ImpactCard({

  team,
  before,
  after

}) {

  const change =
    (
      after - before
    ).toFixed(2);

  return (

    <div style={{
      background: "#1e293b",
      padding: "20px",
      borderRadius: "16px",
      marginBottom: "20px"
    }}>

      <h3>

        {team}

      </h3>

      <p>

        {before}
        {" → "}
        {after}

      </p>

      <h2>

        {
          change > 0
          ? "+"
          : ""
        }

        {change}

      </h2>

    </div>
  );
}

export default ImpactCard;