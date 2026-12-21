export function stage(r, d) {
  return r.response
    ? "Response tabled"
    : r.presented
      ? "Presented"
      : r.deadline === d
        ? "Closing today"
        : r.deadline > d
          ? "Within signing dates"
          : "Closed";
}
export const delta = (r) =>
  r.history.length < 2 ? null : r.history.at(-1)[1] - r.history.at(-2)[1];
export function number(v) {
  return /^(e-)?[1-9][0-9]{0,8}$/i.test(v.trim())
    ? "e-" + v.trim().replace(/^e-/i, "")
    : "";
}

export function regionalTotals(r) {
  const subtotal = Object.values(r.regions).reduce((n, v) => n + v, 0);
  return { subtotal, difference: r.total - subtotal };
}

// Unreported regions sort below an explicitly reported zero.
export function regionalCount(r, region) {
  return Object.hasOwn(r.regions, region) ? r.regions[region] : null;
}

export function byRegion(region) {
  return (a, b) => (regionalCount(b, region) ?? -1) - (regionalCount(a, region) ?? -1);
}
