import station from '../assets/workshop-station.jpg';

export default function WorkshopWheel() {
  return <header className="forge-stage">
    <img className="station-plate" src={station} alt="" fetchPriority="high" />
    <div className="forge-intro">
      <p className="destination-kicker">Orbital Forge</p>
      <h1 id="workshop-title">Work<em>shops</em></h1>
      <p>Hands-on sessions at IIT Mandi. Explore the workshops below and reserve your seat.</p>
    </div>
  </header>;
}
