// Unit step from rest. T is the undamped period in seconds, not an animation duration.
function springResponse(zeta, period) {
  if (!Number.isFinite(zeta) || zeta <= 0 || !Number.isFinite(period) || period <= 0) {
    throw new RangeError("Damping ratio and period must be finite and positive");
  }

  const omega = 2 * Math.PI / period;
  let error, halfCycle, overshoot = 0;
  // Solve for y = 1 - x in dimensionless time s = omega * t.
  if (zeta < 1) {
    const q = Math.sqrt(1 - zeta * zeta);
    halfCycle = Math.PI / q;
    overshoot = Math.exp(-zeta * halfCycle);
    error = s => Math.exp(-zeta * s) * (Math.cos(q * s) + zeta / q * Math.sin(q * s));
  } else if (zeta === 1) {
    error = s => (1 + s) * Math.exp(-s);
  } else {
    const q = Math.sqrt(zeta * zeta - 1);
    const fast = -zeta - q;
    const slow = 1 / fast;
    error = s => (slow * Math.exp(fast * s) - fast * Math.exp(slow * s)) / (slow - fast);
  }

  function settle(tolerance) {
    // Peaks occur at n*pi/q. Find the last peak strictly outside the band,
    // then bisect the monotone segment up to the following extremum.
    const n = halfCycle ? Math.max(0, Math.ceil(-Math.log(tolerance) / (zeta * halfCycle)) - 1) : 0;
    const sign = n % 2 ? -1 : 1;
    let low = n * (halfCycle || 0);
    let high = halfCycle ? low + halfCycle : 1;
    while (!halfCycle && error(high) > tolerance) high *= 2;
    for (let i = 0; i < 55; i++) {
      const mid = (low + high) / 2;
      if (sign * error(mid) > tolerance) low = mid;
      else high = mid;
    }
    return high / omega;
  }
  return {
    at: seconds => 1 - error(omega * Math.max(0, seconds)),
    overshoot,
    settled: settle(.02),
    stop: settle(.0004)
  };
}

if (typeof module === "object" && module.exports) module.exports = springResponse;
