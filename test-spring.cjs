// Independent fourth-order integration for every setting in the museum.
const assert = require('node:assert/strict');
const response = require('./assets/spring.js');
let count = 0;
for (let d = 5; d <= 24; d++) {
  for (let p = 4; p <= 18; p++) {
    const zeta = d / 20, period = p / 20;
    const model = response(zeta, period);
    const step = period / 2400;
    const omega = 2 * Math.PI / period;
    const acc = (x, v) => omega * omega * (1 - x) - 2 * omega * zeta * v;
    let x = 0, v = 0, peak = 1, last = 0;
    for (let i = 0; i <= 6 * 2400; i++) {
      const t = i * step;
      if (i % 12 === 0) assert.ok(Math.abs(x - model.at(t)) < 1e-8);
      if (Math.abs(1 - x) > .02) last = t;
      if (t > model.stop) assert.ok(Math.abs(1 - x) <= .00040001);
      peak = Math.max(peak, x);
      // A maximum displacement of 1 uses 68% of the available rail.
      assert.ok(x >= -1e-8 && x * .68 <= 1);
      const a = acc(x, v);
      const v2 = v + a * step / 2, a2 = acc(x + v * step / 2, v2);
      const v3 = v + a2 * step / 2, a3 = acc(x + v2 * step / 2, v3);
      const v4 = v + a3 * step, a4 = acc(x + v3 * step, v4);
      x += step * (v + 2 * v2 + 2 * v3 + v4) / 6;
      v += step * (a + 2 * a2 + 2 * a3 + a4) / 6;
    }
    assert.ok(Math.abs(peak - 1 - model.overshoot) < 1e-6);
    assert.ok(Math.abs(last - model.settled) < step + 1e-9);
    assert.ok(Math.abs(Math.abs(1 - model.at(model.settled)) - .02) < 1e-9);
    assert.ok(model.settled < 2.4);
    count++;
  }
}
assert.throws(() => response(0, .4), RangeError);
assert.throws(() => response(.8, 0), RangeError);
console.log(count + ' spring settings agree with RK4, 2% settling time and rail bounds OK');
