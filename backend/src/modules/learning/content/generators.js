/**
 * Questions with new numbers every time. Each function returns
 * [question, right answer, [wrong answers], explanation].
 * Wrong answers are the results of common mistakes.
 */
const gcd = (a, b) => (b ? gcd(b, a % b) : Math.abs(a))
/** A number as it should be printed: no rounding noise, and a real minus sign. */
export const n = (value) => String(Number(value.toFixed(4))).replace('-', '−')
const frac = (a, b) => {
  const d = gcd(a, b) * (b < 0 ? -1 : 1)
  return b / d === 1 ? n(a / d) : `${n(a / d)}/${b / d}`
}
/** "+ 5" or "− 5" */
const plus = (value) => (value < 0 ? `− ${n(-value)}` : `+ ${n(value)}`)
const coef = (value) => (value === 1 ? '' : value === -1 ? '−' : n(value))
const sup = (value) => String(value).replace(/./g, (c) => ({ '-': '⁻' })[c] ?? '⁰¹²³⁴⁵⁶⁷⁸⁹'[c])
const birr = (value) => `${value.toLocaleString('en-US', { maximumFractionDigits: 2 })} birr`

export const grade6 = [
  function fractions(r) {
    const [b, d] = r.pick([[2, 3], [3, 4], [2, 5], [4, 5], [3, 5], [4, 6], [3, 8]])
    const a = r.int(1, b - 1); const c = r.int(1, d - 1)
    return [`What is ${a}/${b} + ${c}/${d}?`, frac(a * d + c * b, b * d), [`${a + c}/${b + d}`, frac(a * c, b * d), frac(a * d + c * b, b + d), frac(a + c, b * d)], `Use the common denominator ${b * d}: ${a * d}/${b * d} + ${c * b}/${b * d} = ${a * d + c * b}/${b * d}, then simplify if you can.`]
  },
  function percentOf(r) {
    const p = r.pick([5, 10, 15, 20, 25, 30, 40, 60, 75]); const t = r.int(2, 30) * 20
    const v = (p * t) / 100
    return [`What is ${p}% of ${t}?`, n(v), [n(v * 10), n(t - v), n(v + 10), n(t / p)], `${p}% means ${p}/100, and ${p}/100 × ${t} = ${n(v)}.`]
  },
  function lcm(r) {
    const [a, b] = r.pick([[4, 6], [6, 8], [8, 12], [10, 15], [6, 9], [9, 12], [12, 18], [15, 20]])
    const g = gcd(a, b); const l = (a * b) / g
    return [`What is the least common multiple (LCM) of ${a} and ${b}?`, n(l), [n(a * b), n(g), n(l * 3), n(a + b)], `The first number in both times tables is ${l}.`]
  },
  function ratio(r) {
    const a = r.int(1, 4); const b = a + r.int(1, 4); const k = r.int(4, 15)
    return [`${n((a + b) * k)} books are shared between two classes in the ratio ${a} : ${b}. How many books does the larger share have?`, n(b * k), [n(a * k), n(((a + b) * k) / 2), n(b * k + a), n(k)], `There are ${a + b} equal parts of ${k} books. The larger share is ${b} × ${k} = ${b * k}.`]
  },
  function equation(r) {
    const x = r.int(3, 15); const a = r.int(2, 9); const b = r.int(1, 20)
    return [`Solve: ${a}x + ${b} = ${a * x + b}`, `x = ${x}`, [`x = ${a * x}`, `x = ${x + b}`, `x = ${x + 1}`, `x = ${x - 1}`], `Take away ${b}: ${a}x = ${a * x}. Then divide by ${a}: x = ${x}.`]
  },
  function integers(r) {
    const a = r.int(2, 12); const b = a + r.int(1, 9); const c = r.int(2, 9)
    return [`Calculate: ${a} − ${b} − (−${c})`, n(a - b + c), [n(a - b - c), n(a + b + c), n(b - a + c), n(b - a - c - 1)], `Subtracting a negative is the same as adding: ${a} − ${b} + ${c} = ${n(a - b + c)}.`]
  },
  function triangleAngle(r) {
    const a = r.int(6, 15) * 5; const b = r.int(6, 15) * 5
    return [`Two angles of a triangle are ${a}° and ${b}°. What is the third angle?`, `${180 - a - b}°`, [`${360 - a - b}°`, `${a + b}°`, `${Math.abs(a - b) + 1}°`, `${180 - a}°`], `The angles of a triangle add up to 180°: 180 − ${a} − ${b} = ${180 - a - b}.`]
  },
  function area(r) {
    const b = r.int(3, 12) * 2; const h = r.int(4, 15)
    return [`A triangle has a base of ${b} cm and a height of ${h} cm. What is its area?`, `${(b * h) / 2} cm²`, [`${b * h} cm²`, `${b + h} cm²`, `${2 * (b + h)} cm²`, `${b * h * 2} cm²`], `Area = ½ × base × height = ½ × ${b} × ${h} = ${(b * h) / 2} cm².`]
  },
  function average(r) {
    const m = r.int(10, 30); const d = r.pick([[-3, 1, 2, 0], [-4, -1, 3, 2], [-5, 2, 2, 1], [-2, -2, 1, 3]])
    const v = d.map((x) => m + x)
    return [`What is the average (mean) of ${v.join(', ')}?`, n(m), [n(v.reduce((s, x) => s + x)), n(m + 1), n(m - 2), n(m + 3)], `Add them (${v.reduce((s, x) => s + x)}) and divide by 4.`]
  },
  function decimals(r) {
    const a = r.int(11, 89) / 10; const b = r.int(2, 9) / 10
    return [`Calculate: ${a} × ${b}`, n(a * b), [n(a * b * 10), n((a * b) / 10), n(a + b), n(a * b + 0.1)], `Multiply ${a * 10} × ${b * 10} = ${n(a * b * 100)}, then put back two decimal places.`]
  },
  function shopping(r) {
    const p = r.int(12, 45); const q = r.int(3, 8); const note = Math.ceil((p * q + 1) / 100) * 100
    return [`One kilo of onions costs ${p} birr. Sara buys ${q} kilos and pays with ${note} birr. How much change does she get?`, `${note - p * q} birr`, [`${p * q} birr`, `${note - p} birr`, `${note - p * q + 10} birr`, `${note - p * (q - 1)} birr`], `${q} × ${p} = ${p * q}, and ${note} − ${p * q} = ${note - p * q}.`]
  },
  function divisible(r) {
    const k = r.pick([3, 9]); const base = r.int(120, 900); const good = base - (base % k)
    return [`Which number can be divided by ${k} with no remainder?`, n(good), [n(good + 1), n(good + 2), n(good + k + 1), n(good - 2)], `A number is divisible by ${k} when the sum of its digits is divisible by ${k}.`]
  },
]

export const grade8 = [
  function pythagoras(r) {
    const [a, b, c] = r.pick([[3, 4, 5], [5, 12, 13], [8, 15, 17], [6, 8, 10], [9, 12, 15], [7, 24, 25]]); const k = r.int(1, 3)
    return [`A right-angled triangle has shorter sides of ${a * k} cm and ${b * k} cm. How long is the hypotenuse?`, `${c * k} cm`, [`${(a + b) * k} cm`, `${(c + 1) * k} cm`, `${(b - a) * k} cm`, `${(c - 1) * k + 7} cm`], `${a * k}² + ${b * k}² = ${(c * k) ** 2}, and √${(c * k) ** 2} = ${c * k}.`]
  },
  function bothSides(r) {
    const x = r.int(2, 9); const c = r.int(1, 4); const a = c + r.int(1, 5); const b = r.int(1, 15)
    return [`Solve: ${a}x − ${b} = ${coef(c)}x ${plus((a - c) * x - b)}`, `x = ${x}`, [`x = ${n(-x)}`, `x = ${x + 1}`, `x = ${x + b}`, `x = ${x + 3}`], `Collect the x terms: ${coef(a - c)}x = ${(a - c) * x}, so x = ${x}.`]
  },
  function inequality(r) {
    const x = r.int(2, 10); const a = r.int(2, 6); const b = r.int(1, 12)
    return [`Solve the inequality: ${b} − ${a}x > ${n(b - a * x)}`, `x < ${x}`, [`x > ${x}`, `x < ${n(-x)}`, `x > ${n(-x)}`, `x < ${a * x}`], `−${a}x > ${n(-a * x)}. Dividing by a negative number turns the sign round: x < ${x}.`]
  },
  function interest(r) {
    const p = r.int(2, 20) * 1000; const i = r.pick([5, 6, 7, 8, 10, 12]); const t = r.int(2, 5); const v = (p * i * t) / 100
    return [`${birr(p)} is saved at ${i}% simple interest a year. How much interest is earned in ${t} years?`, birr(v), [birr(v / t), birr(p + v), birr(v * 10), birr(v + p / 100)], `I = P × R × T ÷ 100 = ${p} × ${i} × ${t} ÷ 100 = ${v}.`]
  },
  function circle(r) {
    const d = r.int(1, 6) * 14; const a = (22 / 7) * (d / 2) ** 2
    return [`A circle has a diameter of ${d} cm. What is its area? (Use π = 22/7.)`, `${n(a)} cm²`, [`${n(a * 4)} cm²`, `${n((22 / 7) * d)} cm²`, `${n(a * 2)} cm²`, `${n((22 / 7) * d * 2 + 1)} cm²`], `The radius is ${d / 2} cm. Area = πr² = 22/7 × ${d / 2}² = ${n(a)} cm².`]
  },
  function probability(r) {
    const a = r.int(2, 6); const b = r.int(2, 7); const c = r.int(1, 5); const t = a + b + c
    return [`A bag holds ${a} red, ${b} blue and ${c} green balls. One ball is taken without looking. What is the probability that it is not blue?`, frac(a + c, t), [frac(b, t), frac(a + c, b), frac(a, t), `1/${t + 1}`, '1/2'], `${a + c} of the ${t} balls are not blue.`]
  },
  function powers(r) {
    const b = r.pick([2, 3, 5]); const x = r.int(4, 8); const y = r.int(2, 5); const z = r.int(1, 3)
    return [`Simplify: (${b}${sup(x)} × ${b}${sup(y)}) ÷ ${b}${sup(z)}`, `${b}${sup(x + y - z)}`, [`${b}${sup(x * y - z)}`, `${b}${sup(x + y + z)}`, `${b}${sup(x + y)}`, `${b}${sup(Math.abs(x - y) + z + 20)}`], `Add the powers when multiplying, subtract when dividing: ${x} + ${y} − ${z} = ${x + y - z}.`]
  },
  function volume(r) {
    const l = r.int(4, 12); const w = r.int(2, 8); const h = r.int(2, 9)
    return [`A box is ${l} cm long, ${w} cm wide and ${h} cm high. What is its volume?`, `${l * w * h} cm³`, [`${2 * (l * w + w * h + l * h)} cm³`, `${l + w + h} cm³`, `${l * w * h * 2} cm³`, `${l * w + h} cm³`], `Volume = length × width × height = ${l} × ${w} × ${h}.`]
  },
  function percentChange(r) {
    const a = r.int(2, 12) * 100; const p = r.pick([10, 15, 20, 25, 30, 40]); const up = r.next() > 0.5; const b = (a * (100 + (up ? p : -p))) / 100
    return [`The price of a bag changes from ${a} birr to ${n(b)} birr. What is the percentage ${up ? 'increase' : 'decrease'}?`, `${p}%`, [`${p + 5}%`, `${100 - p}%`, `${p * 2}%`, `${Math.round((Math.abs(b - a) / b) * 100) + 1}%`], `The change is ${n(Math.abs(b - a))} birr. ${n(Math.abs(b - a))} ÷ ${a} × 100 = ${p}%.`]
  },
  function similar(r) {
    const a = r.int(3, 9); const k = r.int(2, 4); const b = a + r.int(1, 6)
    return [`Two triangles are similar. Sides of ${a} cm and ${b} cm in the first match sides of ${a * k} cm and x cm in the second. Find x.`, `${b * k} cm`, [`${b + a * k - a} cm`, `${b * k + k} cm`, `${a * k + b} cm`, `${b * (k + 1)} cm`], `The scale factor is ${a * k} ÷ ${a} = ${k}, so x = ${b} × ${k} = ${b * k}.`]
  },
  function expand(r) {
    const a = r.int(2, 9); const b = r.int(1, 9)
    return [`Expand: (x + ${a})(x − ${b + a})`, `x² − ${coef(b)}x − ${a * (a + b)}`, [`x² + ${coef(b)}x − ${a * (a + b)}`, `x² − ${a * (a + b)}`, `x² − ${2 * a + b}x − ${a * (a + b)}`, `x² − ${coef(b)}x + ${a * (a + b)}`], `Multiply each pair: x² − ${a + b}x + ${a}x − ${a * (a + b)}.`]
  },
  function work(r) {
    const a = r.pick([4, 6, 8, 9, 12]); const d = r.pick([10, 12, 15, 18]); const b = r.pick([2, 3].filter((x) => (a * d) % x === 0))
    return [`${a} workers build a wall in ${d} days. How long would ${b} workers take at the same speed?`, `${(a * d) / b} days`, [`${n((b * d) / a)} days`, `${d + a - b} days`, `${d} days`, `${(a * d) / b + 6} days`], `The job needs ${a} × ${d} = ${a * d} days of work, shared by ${b} people.`]
  },
]

const derivative = (r) => {
  const a = r.int(2, 6); const p = r.int(2, 5); const b = r.int(1, 9); const c = r.int(1, 9)
  return [`If f(x) = ${a}x${sup(p)} − ${coef(b)}x + ${c}, what is f′(x)?`, `${a * p}x${p === 2 ? '' : sup(p - 1)} − ${b}`, [`${a * p}x${sup(p)} − ${b}`, `${a}x${p === 2 ? '' : sup(p - 1)} − ${b}`, `${a * p}x${p === 2 ? '' : sup(p - 1)} − ${b} + ${c}`, `${a * p}x${p === 2 ? '' : sup(p - 1)}`], 'Multiply by the power and lower it by one. A constant has derivative zero.']
}
const arithmetic = (r) => {
  const a = r.int(2, 15); const d = r.int(2, 9); const k = r.int(12, 40)
  return [`An arithmetic sequence begins ${a}, ${a + d}, ${a + 2 * d}, … What is term number ${k}?`, n(a + (k - 1) * d), [n(a + k * d), n(k * d), n(a + (k - 2) * d), n(a * d + k)], `aₙ = a₁ + (n − 1)d = ${a} + ${k - 1} × ${d}.`]
}
const geometric = (r) => {
  const a = r.int(1, 5); const q = r.pick([2, 3]); const k = r.int(4, 7); const s = (a * (q ** k - 1)) / (q - 1)
  return [`What is the sum of the first ${k} terms of the geometric sequence ${a}, ${a * q}, ${a * q * q}, …?`, n(s), [n(a * q ** k), n(a * q ** (k - 1)), n(s - a), n(s + a * q ** k)], `S = a(rⁿ − 1)/(r − 1) = ${a}(${q}${sup(k)} − 1)/${q - 1} = ${s}.`]
}
const logs = (r) => {
  const b = r.pick([2, 3, 5]); const k = r.int(2, 4); const c = r.int(1, 9)
  return [`Solve: log${'₀₁₂₃₄₅₆₇₈₉'[b]}(x − ${c}) = ${k}`, `x = ${b ** k + c}`, [`x = ${b * k + c}`, `x = ${b ** k}`, `x = ${n(b ** k - c)}`, `x = ${k ** b + c + 1}`], `x − ${c} = ${b}${sup(k)} = ${b ** k}, so x = ${b ** k + c}.`]
}
const determinant = (r) => {
  const [a, b, c, d] = [r.int(1, 7), r.int(-5, 6), r.int(-4, 7), r.int(1, 8)]
  return [`What is the determinant of the matrix with first row (${n(a)}, ${n(b)}) and second row (${n(c)}, ${n(d)})?`, n(a * d - b * c), [n(a * d + b * c), n(a * b - c * d), n(b * c - a * d), n(a * d - b * c + 3), n(a + d)], `ad − bc = ${a} × ${d} − (${n(b)}) × (${n(c)}) = ${n(a * d - b * c)}.`]
}
const committee = (r) => {
  const k = r.int(6, 10); const c = r.pick([2, 3]); const v = c === 2 ? (k * (k - 1)) / 2 : (k * (k - 1) * (k - 2)) / 6
  return [`In how many ways can a committee of ${c} be chosen from ${k} people?`, n(v), [n(c === 2 ? k * (k - 1) : k * (k - 1) * (k - 2)), n(k * c), n(k ** c), n(v + k)], `Order does not matter, so use combinations: C(${k}, ${c}) = ${v}.`]
}
const twoDice = (r) => {
  const s = r.int(4, 10); const ways = s <= 7 ? s - 1 : 13 - s
  return [`Two fair dice are thrown. What is the probability that the total is ${s}?`, frac(ways, 36), [frac(ways + 1, 36), '1/11', `${s}/36`.replace(/^(\d+)\/36$/, (_, a) => frac(Number(a), 36)), frac(ways, 12)], `${ways} of the 36 equally likely results add up to ${s}.`]
}
const compound = (r) => {
  const p = r.int(2, 9) * 10_000; const i = r.pick([5, 10, 20]); const v = Math.round(p * (1 + i / 100) ** 2)
  return [`${birr(p)} is invested at ${i}% a year, compounded yearly. What is it worth after 2 years?`, birr(v), [birr(p * (1 + (2 * i) / 100)), birr(v - p), birr(p * (1 + i / 100)), birr(p * (1 + i / 100) ** 3)], `${p} × ${n(1 + i / 100)}² = ${v}.`]
}
const spread = (r) => {
  const m = r.int(10, 40); const k = r.int(1, 5)
  return [`What is the variance of ${m - 2 * k}, ${m - k}, ${m}, ${m + k} and ${m + 2 * k}? (Treat them as a whole population.)`, n(2 * k * k), [n(10 * k * k), n(2 * k), n(k), n(2 * k * k + m)], `The mean is ${m}. The squared differences add up to ${10 * k * k}, and ${10 * k * k} ÷ 5 = ${2 * k * k}.`]
}
const inverse = (r) => {
  const a = r.int(2, 7); const b = r.int(1, 9)
  return [`If f(x) = ${a}x − ${b}, what is f⁻¹(x)?`, `(x + ${b})/${a}`, [`(x − ${b})/${a}`, `x/${a} + ${b}`, `${a}x + ${b}`, `1/(${a}x − ${b})`], `Write y = ${a}x − ${b}, then make x the subject: x = (y + ${b})/${a}.`]
}

export const grade12natural = [
  derivative, arithmetic, geometric, logs, determinant, committee, twoDice, spread, inverse,
  function limit(r) {
    const a = r.int(2, 12)
    return [`What is the limit of (x² − ${a * a})/(x − ${a}) as x approaches ${a}?`, n(2 * a), [n(a), '0', 'It does not exist', n(a * a)], `Factorise: (x − ${a})(x + ${a})/(x − ${a}) = x + ${a}, which approaches ${2 * a}.`]
  },
  function integral(r) {
    const b = r.int(2, 5); const a = r.int(1, 4)
    return [`Evaluate the definite integral of (${2 * a}x + 1) from x = 0 to x = ${b}.`, n(a * b * b + b), [n(2 * a * b + 1), n(a * b * b), n(2 * a * b * b + b), n(a * b * b + 1)], `The antiderivative is ${coef(a)}x² + x. At ${b} it is ${a * b * b + b}, and at 0 it is 0.`]
  },
  function maximum(r) {
    const h = r.int(1, 7); const k = r.int(2, 20)
    return [`What is the maximum value of f(x) = −x² + ${2 * h}x + ${k}?`, n(h * h + k), [n(h), n(k), n(k - h * h), n(3 * h * h + k)], `f′(x) = −2x + ${2 * h} is zero at x = ${h}, and f(${h}) = ${h * h + k}.`]
  },
  function trig(r) {
    const [f, a, v, w] = r.pick([['sin', 30, '1/2', ['√3/2', '√2/2', '1']], ['cos', 60, '1/2', ['√3/2', '√2/2', '0']], ['tan', 45, '1', ['√3', '√3/3', '0']], ['sin', 60, '√3/2', ['1/2', '√2/2', '√3']], ['cos', 120, '−1/2', ['1/2', '−√3/2', '√3/2']], ['sin', 150, '1/2', ['−1/2', '√3/2', '−√3/2']], ['tan', 135, '−1', ['1', '−√3', '√3/3']]])
    return [`What is the exact value of ${f} ${a}°?`, v, w, a > 90 ? `The reference angle is ${180 - a}°. In the second quadrant only sine is positive.` : 'This is one of the special angles worth learning by heart.']
  },
  function circleEquation(r) {
    const [a, b, c] = [r.int(1, 8), r.int(1, 8), r.int(2, 9)]
    return [`What are the centre and radius of the circle (x − ${a})² + (y + ${b})² = ${c * c}?`, `(${a}, −${b}) and ${c}`, [`(−${a}, ${b}) and ${c}`, `(${a}, −${b}) and ${c * c}`, `(${a}, ${b}) and ${c}`, `(−${a}, ${b}) and ${c * c}`], 'Compare with (x − h)² + (y − k)² = r². The signs change and the radius is the square root.']
  },
  function complex(r) {
    const [a, b, c, d] = [r.int(1, 5), r.int(1, 5), r.int(1, 5), r.int(1, 5)]
    const show = (x, y) => (y === 0 ? n(x) : `${x === 0 ? '' : n(x)}${x === 0 ? (y < 0 ? '−' : '') : y < 0 ? ' − ' : ' + '}${Math.abs(y) === 1 ? '' : Math.abs(y)}i`)
    return [`Multiply: (${show(a, b)})(${show(c, d)})`, show(a * c - b * d, a * d + b * c), [show(a * c + b * d, a * d + b * c), show(a * c, b * d), show(a + c, b + d), show(a * c - b * d, a * d - b * c - 1)], 'Expand the brackets and replace i² with −1.']
  },
]

export const grade12social = [
  arithmetic, geometric, compound, determinant, committee, twoDice, spread, inverse, derivative, logs,
  function breakEven(r) {
    const f = r.int(2, 9) * 1000; const v = r.int(2, 6) * 10; const m = r.pick([20, 40, 50])
    return [`A maker has fixed costs of ${birr(f)} and spends ${v} birr on each item. Items sell for ${v + m} birr. How many must be sold to break even?`, n(f / m), [n(Math.round(f / (v + m))), n(f / m + 50), n(Math.round(f / v)), n((f / m) * 2)], `Each item earns ${m} birr towards fixed costs: ${f} ÷ ${m} = ${f / m}.`]
  },
  function optimum(r) {
    const a = r.int(2, 6); const b = r.int(2, 6); const s = r.int(6, 12); const m = r.int(2, 5)
    const best = Math.max(a * s, a * m + b * (s - m), 0)
    const corner = a * s >= a * m + b * (s - m) ? [s, 0] : [m, s - m]
    return [`The feasible region has corners (${m}, 0), (${s}, 0) and (${m}, ${s - m}). What is the maximum of P = ${a}x + ${b}y?`, n(best), [n(a * m), n(best + a), n((a + b) * s), n(Math.min(a * s, a * m + b * (s - m)) - 1)], `Test the corners. The largest value is at (${corner.join(', ')}).`]
  },
  function median(r) {
    const s = [r.int(1, 9), r.int(10, 19), r.int(20, 29), r.int(30, 39), r.int(40, 49)]
    return [`What is the median of ${r.shuffle(s).join(', ')}?`, n(s[2]), [n(s[1]), n(s[3]), n(s[4] - s[0]), n(Math.round(s.reduce((x, y) => x + y) / 5) + 1)], `In order they are ${s.join(', ')}. The middle one is ${s[2]}.`]
  },
]

export const physics = [
  function acceleration(r) {
    const a = r.int(2, 6); const t = r.int(3, 9); const u = r.int(0, 8)
    return [`A car speeds up from ${u} m/s to ${u + a * t} m/s in ${t} s. What is its acceleration?`, `${a} m/s²`, [`${a + 1} m/s²`, `${a * t} m/s²`, `${n((u + a * t) / t + (u ? 0 : 2))} m/s²`, `${a * 2 + 3} m/s²`], `a = (v − u)/t = ${a * t}/${t}.`]
  },
  function force(r) {
    const m = r.int(2, 20); const a = r.int(2, 9)
    return [`What net force gives an object of mass ${m} kg an acceleration of ${a} m/s²?`, `${m * a} N`, [`${m + a} N`, `${n(m / a)} N`, `${m * a * 10} N`, `${m * a + m} N`], `F = ma = ${m} × ${a}.`]
  },
  function ohm(r) {
    const i = r.int(2, 9); const R = r.int(3, 15)
    return [`A current of ${i} A flows through a ${R} Ω resistor. What is the voltage across it?`, `${i * R} V`, [`${n(R / i)} V`, `${i + R} V`, `${i * i * R} V`, `${i * R + R} V`], `V = IR = ${i} × ${R}.`]
  },
  function parallel(r) {
    const [a, b] = r.pick([[3, 6], [4, 12], [6, 12], [10, 15], [20, 30], [5, 20], [6, 3], [12, 4]])
    return [`Resistors of ${a} Ω and ${b} Ω are connected in parallel. What is the total resistance?`, `${(a * b) / (a + b)} Ω`, [`${a + b} Ω`, `${(a + b) / 2} Ω`, `${a * b} Ω`, `${n(1 / a + 1 / b)} Ω`], `R = (${a} × ${b})/(${a} + ${b}) = ${(a * b) / (a + b)} Ω. It is less than the smaller resistor.`]
  },
  function kinetic(r) {
    const m = r.int(1, 10) * 2; const v = r.int(2, 12)
    return [`What is the kinetic energy of an object of mass ${m} kg moving at ${v} m/s?`, `${(m * v * v) / 2} J`, [`${m * v * v} J`, `${m * v} J`, `${(m * v) / 2 + 1} J`, `${(m * m * v) / 2 + 3} J`], `½mv² = ½ × ${m} × ${v}².`]
  },
  function fall(r) {
    const t = r.int(2, 8)
    return [`A stone is dropped from rest. Ignoring air resistance, how far does it fall in ${t} s? (g = 10 m/s²)`, `${5 * t * t} m`, [`${10 * t} m`, `${10 * t * t} m`, `${5 * t} m`, `${5 * t * t + 10} m`], `s = ½gt² = 5 × ${t}².`]
  },
  function wave(r) {
    const f = r.int(2, 20) * 10; const l = r.pick([0.5, 2, 3, 4, 5])
    return [`A wave has a frequency of ${f} Hz and a wavelength of ${l} m. What is its speed?`, `${n(f * l)} m/s`, [`${n(f / l + 1)} m/s`, `${n(f + l)} m/s`, `${n(f * l * 2)} m/s`, `${n(f * l + 10)} m/s`], `v = fλ = ${f} × ${l}.`]
  },
  function power(r) {
    const p = r.int(2, 9) * 50; const t = r.int(2, 9)
    return [`A machine does ${p * t} J of work in ${t} s. What is its power?`, `${p} W`, [`${p * t * t} W`, `${p * 2} W`, `${p + t} W`, `${p * t} W`], `P = W/t = ${p * t}/${t}.`]
  },
  function momentum(r) {
    const m = r.int(2, 9); const M = r.int(1, 6); const v = (m + M) * r.int(1, 3)
    return [`A trolley of mass ${m} kg moving at ${v} m/s hits a trolley of mass ${M} kg at rest and they stick together. What is their speed afterwards?`, `${(m * v) / (m + M)} m/s`, [`${v} m/s`, `${n(v / 2 + 0.3)} m/s`, `${m * v} m/s`, `${n((m * v) / M + 0.1)} m/s`], `Momentum is conserved: ${m} × ${v} = ${m + M} × v.`]
  },
]

export const aptitude = [
  function series(r) {
    const a = r.int(1, 9); const d = r.int(2, 7); const s = [0, 1, 2, 3, 4].map((i) => a + d * i + i * (i - 1) / 2 * 2)
    return [`What number comes next? ${s.slice(0, 4).join(', ')}, …`, n(s[4]), [n(s[3] + d), n(s[4] + 2), n(s[4] - 3), n(s[3] + s[2])], `The gaps grow by 2 each time: ${d}, ${d + 2}, ${d + 4}, then ${d + 6}.`]
  },
  function doubling(r) {
    const a = r.int(2, 6); const c = r.int(1, 3); const s = [a]; for (let i = 0; i < 4; i += 1) s.push(s[i] * 2 + c)
    return [`What number comes next? ${s.slice(0, 4).join(', ')}, …`, n(s[4]), [n(s[3] * 2), n(s[4] + 2), n(s[3] + s[2]), n(s[4] - 4)], `Double the number and add ${c}.`]
  },
  function ages(r) {
    const c = r.int(6, 10); const k = r.int(4, 5); const y = r.int(3, 8)
    return [`Today Hana is ${k} times as old as her son, who is ${c}. How old will Hana be in ${y} years?`, n(k * c + y), [n(k * (c + y)), n(k * c), n(c + y), n(k * c + y + k)], `Hana is ${k} × ${c} = ${k * c} now.`]
  },
  function travel(r) {
    const v = r.int(4, 9) * 10; const h = r.int(2, 5); const s = v - 20
    return [`A bus covers ${v * h} km at ${v} km/h. How much longer would the trip take at ${s} km/h?`, `${n(Math.round(((v * h) / s - h) * 60))} minutes`, [`${Math.round(((v * h) / s) * 60)} minutes`, `${Math.round(((v * h) / s - h) * 60) + 15} minutes`, '20 minutes', `${Math.round(((v * h) / s - h) * 60) + 32} minutes`], `At ${v} km/h it takes ${h} hours. At ${s} km/h it takes ${n(Number(((v * h) / s).toFixed(2)))} hours.`]
  },
  function discount(r) {
    const p = r.int(2, 20) * 100; const a = r.pick([10, 20, 25, 50])
    const v = p * (1 - a / 100) * 0.9
    return [`A ${birr(p)} coat is reduced by ${a}%, and then by another 10% at the till. What is the final price?`, birr(v), [birr(p * (1 - (a + 10) / 100)), birr(p * (1 - a / 100)), birr(v + 10), birr(p - v)], `${p} × ${n(1 - a / 100)} × 0.9 = ${n(v)}. The second cut applies to the reduced price.`]
  },
  function handshakes(r) {
    const k = r.int(5, 12)
    return [`${k} people meet and each shakes hands once with every other person. How many handshakes are there?`, n((k * (k - 1)) / 2), [n(k * (k - 1)), n(k * k), n(2 * k + 1), n((k * (k + 1)) / 2)], `Each of ${k} people shakes ${k - 1} hands, and every handshake is counted twice.`]
  },
]

export const sat = [
  function linear(r) {
    const a = r.int(3, 9); const b = r.int(2, 12); const x = r.int(2, 9); const k = r.int(2, 5)
    return [`If ${a}x + ${b} = ${a * x + b}, what is the value of ${k}x − 1?`, n(k * x - 1), [n(x), n(k * x), n(k * x + 1), n(x - 1), n(k + x - 1)], `x = ${x}, so ${k}x − 1 = ${k * x - 1}. Always check what the question asks for.`]
  },
  function slope(r) {
    const m = r.pick([-3, -2, 2, 3, 4]); const x = r.int(-3, 2); const y = r.int(-5, 6); const d = r.int(2, 4)
    return [`A line in the xy-plane passes through (${n(x)}, ${n(y)}) and (${n(x + d)}, ${n(y + m * d)}). What is its slope?`, n(m), [n(-m), frac(1, m), n(m * d), n(m + 1)], `Slope = change in y ÷ change in x = ${n(m * d)} ÷ ${d}.`]
  },
  function system(r) {
    const x = r.int(1, 8); const y = r.int(1, 8)
    return [`If x + y = ${x + y} and x − y = ${n(x - y)}, what is the value of xy?`, n(x * y), [n(x), n(x + y + x * y), n(x * y + 2), n((x + y) * 2 + x * y)], `Add the equations: 2x = ${2 * x}, so x = ${x} and y = ${y}.`]
  },
  function quadratic(r) {
    const a = r.int(1, 7); const b = a + r.int(1, 6)
    return [`What is the sum of the solutions of x² − ${a + b}x + ${a * b} = 0?`, n(a + b), [n(a * b), n(-(a + b)), n(b - a), n(a + b + 1)], `It factors as (x − ${a})(x − ${b}). The sum is ${a + b}, the opposite of the x coefficient.`]
  },
  function vertex(r) {
    const h = r.int(1, 6); const k = r.int(-9, 9) || 4
    return [`The graph of y = (x − ${h})² ${plus(k)} is a parabola. What is its vertex?`, `(${h}, ${n(k)})`, [`(−${h}, ${n(k)})`, `(${h}, ${n(-k)})`, `(${n(k)}, ${h})`, `(−${h}, ${n(-k)})`], 'In the form y = (x − h)² + k, the vertex is (h, k).']
  },
  function exponential(r) {
    const p = r.int(2, 9) * 100; const g = r.pick([3, 5, 8, 12])
    return [`A town of ${p} people grows by ${g}% a year. Which expression gives the population after t years?`, `${p}(1.${String(g).padStart(2, '0')})ᵗ`, [`${p}(0.${String(g).padStart(2, '0')})ᵗ`, `${p} + ${n(g / 100)}t`, `${p}(${g})ᵗ`, `${p}(1.${String(g).padStart(2, '0')})t`], `Each year the population is multiplied by 1 + ${n(g / 100)}.`]
  },
  function unitRate(r) {
    const v = r.int(3, 9); const t = r.int(3, 9); const q = r.int(10, 20)
    return [`A printer prints ${v * t} pages in ${t} minutes. At this rate, how many pages does it print in ${q} minutes?`, n(v * q), [n(v * t + q), n(t * q), n(v * q + v), n(v * t * 2 + 1)], `${v} pages a minute × ${q} minutes.`]
  },
  function fn(r) {
    const a = r.int(2, 5); const b = r.int(1, 9); const c = r.int(2, 5)
    return [`If f(x) = ${a}x² − ${b}, what is f(−${c})?`, n(a * c * c - b), [n(-a * c * c - b), n(a * c * c + b), n((a * c) ** 2 - b), n(-2 * a * c - b)], `(−${c})² = ${c * c}, so f(−${c}) = ${a} × ${c * c} − ${b}.`]
  },
  function percentReverse(r) {
    const o = r.int(2, 15) * 20; const p = r.pick([10, 20, 25, 30]); const s = o * (1 - p / 100)
    return [`After a ${p}% discount, a jacket costs $${n(s)}. What was the original price?`, `$${o}`, [`$${n(s * (1 + p / 100))}`, `$${n(s + p)}`, `$${n(s * 2)}`, `$${n(o + 15)}`], `${n(s)} is ${100 - p}% of the original: ${n(s)} ÷ ${n(1 - p / 100)} = ${o}.`]
  },
  function similarArea(r) {
    const k = r.int(2, 5); const a = r.int(3, 12)
    return [`Each side of a square is multiplied by ${k}. If the original area is ${a * a}, what is the new area?`, n(a * a * k * k), [n(a * a * k), n(a * k), n(a * a + k * k), n(a * a * k * 2 + 1)], `Areas scale by the square of the factor: ${a * a} × ${k * k}.`]
  },
  function cylinder(r) {
    const d = r.int(2, 5) * 2; const h = r.int(3, 12)
    return [`A cylinder has a diameter of ${d} and a height of ${h}. What is its volume?`, `${(d / 2) ** 2 * h}π`, [`${d * d * h}π`, `${d * h}π`, `${(d / 2) * h}π`, `${(d / 2) ** 2 * h * 2 + 1}π`], `V = πr²h with r = ${d / 2}.`]
  },
  function rightTriangle(r) {
    const [a, b, c] = r.pick([[3, 4, 5], [5, 12, 13], [8, 15, 17], [7, 24, 25]])
    return [`In right triangle ABC, angle C is 90°, BC = ${a} and AC = ${b}. What is sin A?`, `${a}/${c}`, [`${b}/${c}`, `${a}/${b}`, `${c}/${a}`, `${b}/${a}`], `The hypotenuse is ${c}. BC is opposite angle A, so sin A = ${a}/${c}.`]
  },
  function meanChange(r) {
    const k = r.int(4, 8); const m = r.int(10, 30); const x = m + (k + 1) * r.int(1, 4)
    return [`The mean of ${k} numbers is ${m}. When another number is added, the mean becomes ${m + (x - m) / (k + 1)}. What number was added?`, n(x), [n(m + (x - m) / (k + 1)), n(x + k), n(m), n(x - k)], `New total − old total = ${(k + 1) * (m + (x - m) / (k + 1))} − ${k * m} = ${x}.`]
  },
  function noSolution(r) {
    const a = r.int(2, 9); const b = r.int(1, 9)
    return [`For what value of k does ${a}x + ${b} = kx + ${b + 3} have no solution?`, n(a), [n(-a), n(b), n(b + 3), '0'], `The x terms must match while the constants differ, so k = ${a}.`]
  },
  function exponentRule(r) {
    const a = r.int(2, 5); const b = r.int(2, 4); const c = r.int(1, 4)
    return [`Which expression is equivalent to (x${sup(a)})${sup(b)} · x${sup(c)}?`, `x${sup(a * b + c)}`, [`x${sup(a + b + c)}`, `x${sup(a * b * c + 1)}`, `x${sup(a * (b + c) + 1)}`, `x${sup(a * b + c + 2)}`, `x${sup(a * b)}`, `x${sup(a * b + c + 1)}`], `Multiply powers of powers, then add: ${a} × ${b} + ${c} = ${a * b + c}.`]
  },
  function intercept(r) {
    const a = r.int(2, 6); const b = r.int(2, 6); const k = a * b * r.int(1, 3)
    return [`Where does the graph of ${a}x + ${b}y = ${k} cross the x-axis?`, `(${k / a}, 0)`, [`(0, ${k / b})`, `(${k}, 0)`, `(−${k / a}, 0)`, `(0, ${k / a + 1})`], `On the x-axis y = 0, so ${a}x = ${k}.`]
  },
]
/** Used for the second, harder maths module. */
export const satHard = [
  ...sat.slice(2),
  function discriminant(r) {
    const k = r.int(2, 9)
    return [`For what positive value of b does x² + bx + ${k * k} = 0 have exactly one real solution?`, n(2 * k), [n(k), n(k * k), n(4 * k), n(2 * k + 1)], `The discriminant b² − 4(${k * k}) must be zero, so b = ${2 * k}.`]
  },
  function radians(r) {
    const [d, t] = r.pick([[30, 'π/6'], [45, 'π/4'], [60, 'π/3'], [120, '2π/3'], [135, '3π/4'], [150, '5π/6']]); const q = r.pick([['π/12', '4π/3', '5π/4'], ['π/8', '7π/6', '5π/3']])
    return [`What is ${d}° in radians?`, t, q, `Multiply by π/180: ${d}π/180 = ${t}.`]
  },
  function circleSat(r) {
    const h = r.int(1, 5); const k = r.int(1, 5); const R = r.int(6, 9); const c = R * R - h * h - k * k
    return [`The equation x² + y² − ${2 * h}x + ${2 * k}y = ${c} is a circle. What is its radius?`, n(R), [n(R * R), n(c), n(h + k), n(R + 1)], `Complete the square: (x − ${h})² + (y + ${k})² = ${R * R}.`]
  },
  derivativeFree,
]
function derivativeFree(r) {
  const a = r.int(2, 5); const b = r.int(1, 6); const c = r.int(1, 6)
  return [`If f(x) = ${a}x + ${b} and g(x) = x² − ${c}, what is f(g(3))?`, n(a * (9 - c) + b), [n((3 * a + b) ** 2 - c), n(9 - c), n(a * 9 - c + b + 1), n(a * (9 - c))], `g(3) = ${9 - c}, then f(${9 - c}) = ${a * (9 - c) + b}.`]
}
