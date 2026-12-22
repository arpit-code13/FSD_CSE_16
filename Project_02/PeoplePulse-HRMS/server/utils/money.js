// Money is stored as Number rounded to 2 decimals. round2 avoids float drift (0.1 + 0.2).
exports.round2 = (n) => Math.round((Number(n || 0) + Number.EPSILON) * 100) / 100;
