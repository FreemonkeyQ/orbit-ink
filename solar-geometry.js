(() => {
  'use strict';

  const {AU, waypoints, activeLeg} = globalThis.OrbitRules;
  const radians = Math.PI / 180;
  const centuries = (2461378.5 - 2451545) / 36525; // 2026-12-04 00:00 TDB
  const tilt = 23.43928 * radians; // J2000 equatorial to ecliptic
  const cosTilt = Math.cos(tilt), sinTilt = Math.sin(tilt);

  // The physical directions are preserved. Only heliocentric radius is compressed.
  // Distances outside the Oort meeting point stop at the edge of this solar chart.
  const auKnots = [0, .39, .72, 1, 1.52, 2.6, 5.2, 9.54, 19.2, 30.1, 45, 122, 2000];
  const mapKnots = [0, .19, .30, .40, .51, .59, .70, .81, .91, 1, 1.10, 1.17, 1.25];
  function projectAU(x, y, z) {
    const radius = Math.hypot(x, y, z);
    if (radius === 0) return {x:0, y:0, z:0};
    const end = auKnots.findIndex(edge => edge >= radius);
    let mapped = mapKnots[mapKnots.length - 1];
    if (end > 0) {
      const t = (radius - auKnots[end - 1]) / (auKnots[end] - auKnots[end - 1]);
      mapped = mapKnots[end - 1] + t * (mapKnots[end] - mapKnots[end - 1]);
    }
    const factor = mapped / radius;
    return {x:x * factor, y:y * factor, z:z * factor};
  }

  // rules.js supplies the same fixed heliocentric ICRF positions used by the
  // flight server. A chart node and a ship go through exactly the same transform.
  // The live catalog holds exactly the Sun, planets, Moon and Pluto.
  const solarEndIndex = globalThis.OrbitRules.solarChartEnd ?? waypoints.length - 1;
  const eclipticAU = waypoints.slice(0, solarEndIndex + 1).map(({x,y,z}) => ({
    x:x / AU,
    y:(y * cosTilt + z * sinTilt) / AU,
    z:(z * cosTilt - y * sinTilt) / AU
  }));
  const nodes = eclipticAU.map(({x,y,z}, id) => ({
    id, ...projectAU(x, y, z), rAU:Math.hypot(x, y, z)
  }));
  // Human-made probes sit between the solar chart and the deep sky. They are
  // charted in the star-position lens, where their real directions stay meaningful.
  const probeEnd = globalThis.OrbitRules.solarTourEnd ?? waypoints.length - 1;
  const probeNodes = waypoints.slice(solarEndIndex + 1, probeEnd + 1).map((p, offset) => {
    const x = p.x / AU, y = (p.y * cosTilt + p.z * sinTilt) / AU, z = (p.z * cosTilt - p.y * sinTilt) / AU;
    return {id:solarEndIndex + 1 + offset, ...projectAU(x, y, z), rAU:Math.hypot(x, y, z)};
  });
  function sampleBetween(from,to,fraction=0) {
    if(!Number.isInteger(from)||!Number.isInteger(to)||!Number.isFinite(fraction))return null;
    const a=eclipticAU[from],b=eclipticAU[to];
    if(!a||!b)return null;
    if (fraction <= 0) return projectAU(a.x, a.y, a.z);
    if (fraction >= 1) return projectAU(b.x, b.y, b.z);
    return projectAU(a.x + (b.x - a.x) * fraction,
      a.y + (b.y - a.y) * fraction, a.z + (b.z - a.z) * fraction);
  }

  function sampleLeg(index,fraction=0) {return sampleBetween(index,index+1,fraction);}
  function sampleFlight(pilot) {
    const leg=activeLeg(pilot);
    if(!leg)return null;
    return sampleBetween(leg.from,leg.to,pilot.progress??0);
  }

  // NASA/JPL Solar System Dynamics, "Approximate Positions of the Planets",
  // Table 1 (1800–2050): https://ssd.jpl.nasa.gov/planets/approx_pos.html
  // Each row holds the J2000 elements [a (AU), e, I, longitude of perihelion,
  // longitude of ascending node (angles in degrees)] and their rates per Julian
  // century. Mean longitude fixes a phase and is unnecessary for a full orbit.
  // JPL's Earth curve is for the Earth–Moon barycenter; its icon is Earth's center.
  const elements = [
    ['水星', [.38709927,.20563593,7.00497902,77.45779628,48.33076593],
        [.00000037,.00001906,-.00594749,.16047689,-.12534081]],
    ['金星', [.72333566,.00677672,3.39467605,131.60246718,76.67984255],
        [.00000390,-.00004107,-.00078890,.00268329,-.27769418]],
    ['地球', [1.00000261,.01671123,-.00001531,102.93768193,0],
        [.00000562,-.00004392,-.01294668,.32327364,0]],
    ['火星', [1.52371034,.09339410,1.84969142,-23.94362959,49.55953891],
        [.00001847,.00007882,-.00813131,.44441088,-.29257343]],
    ['木星', [5.20288700,.04838624,1.30439695,14.72847983,100.47390909],
        [-.00011607,-.00013253,-.00183714,.21252668,.20469106]],
    ['土星',[9.53667594,.05386179,2.48599187,92.59887831,113.66242448],
        [-.00125060,-.00050991,.00193609,-.41897216,-.28867794]],
    ['天王星',[19.18916464,.04725744,.77263783,170.95427630,74.01692503],
        [-.00196176,-.00004397,-.00242939,.40805281,.04240589]],
    ['海王星',[30.06992276,.00859048,1.77004347,44.96476227,131.78422574],
        [.00026291,.00005105,.00035372,-.32241464,-.00508664]]
  ];
  const orbits = elements.map(([name, initial, rates]) => {
    const id=waypoints.findIndex(point=>point.name===name);
    const [a, e, inclination, perihelion, ascending] =
      initial.map((value, i) => value + rates[i] * centuries);
    const minor = a * Math.sqrt(1 - e * e);
    const node = ascending * radians, inc = inclination * radians;
    const peri = (perihelion - ascending) * radians;
    const cn = Math.cos(node), sn = Math.sin(node), ci = Math.cos(inc), si = Math.sin(inc);
    const cp = Math.cos(peri), sp = Math.sin(peri);
    const points = [];
    for (let sample = 0; sample < 360; sample++) {
      const anomaly = sample * radians;
      const inPlaneX = a * (Math.cos(anomaly) - e);
      const inPlaneY = minor * Math.sin(anomaly);
      const alongNode = cp * inPlaneX - sp * inPlaneY;
      const acrossNode = sp * inPlaneX + cp * inPlaneY;
      points.push(projectAU(cn * alongNode - sn * ci * acrossNode,
        sn * alongNode + cn * ci * acrossNode, si * acrossNode));
    }
    points.push(points[0]);
    return {id, points};
  });

  globalThis.SolarGeometry = {nodes, probeNodes, orbits, projectAU, sampleLeg, sampleBetween, sampleFlight, solarEndIndex};
})();
