export type CalcResult = { ok: true; value: string } | { ok: false; error: string };

function formatResult(value: number): string {
  if (!Number.isFinite(value)) return 'Error';
  const abs = Math.abs(value);
  if (abs !== 0 && (abs >= 1e12 || abs < 1e-9)) {
    return value.toExponential(6).replace(/\.?0+e/, 'e');
  }
  return String(Number(value.toPrecision(12)));
}

/** Evaluate + − × ÷, parentheses, and a trailing percent. Percent means “divide by 100”. */
export function evaluateExpression(raw: string): CalcResult {
  const src = raw.replace(/×/g, '*').replace(/÷/g, '/').replace(/−/g, '-').replace(/\s+/g, '');
  if (!src) return { ok: false, error: 'Enter a calculation' };
  if (src.length > 200) return { ok: false, error: 'Calculation is too long' };

  let i = 0;

  const parseExpr = (): number => {
    let left = parseTerm();
    while (src[i] === '+' || src[i] === '-') {
      const op = src[i++];
      const right = parseTerm();
      left = op === '+' ? left + right : left - right;
    }
    return left;
  };

  const parseTerm = (): number => {
    let left = parseUnary();
    while (src[i] === '*' || src[i] === '/') {
      const op = src[i++];
      const right = parseUnary();
      if (op === '/' && right === 0) throw new Error('Cannot divide by zero');
      left = op === '*' ? left * right : left / right;
    }
    return left;
  };

  const parseUnary = (): number => {
    if (src[i] === '-') {
      i += 1;
      return -parseUnary();
    }
    if (src[i] === '+') {
      i += 1;
      return parseUnary();
    }
    return parsePrimary();
  };

  const applyPercent = (value: number): number => {
    if (src[i] === '%') {
      i += 1;
      return value / 100;
    }
    return value;
  };

  const parsePrimary = (): number => {
    if (src[i] === '(') {
      i += 1;
      const value = parseExpr();
      if (src[i] !== ')') throw new Error('Missing )');
      i += 1;
      return applyPercent(value);
    }
    if (!src[i] || !/[0-9.]/.test(src[i])) throw new Error('Invalid calculation');
    const start = i;
    let dots = 0;
    while (i < src.length && /[0-9.]/.test(src[i])) {
      if (src[i] === '.') dots += 1;
      i += 1;
    }
    if (dots > 1) throw new Error('Invalid calculation');
    const value = Number(src.slice(start, i));
    if (!Number.isFinite(value)) throw new Error('Invalid calculation');
    return applyPercent(value);
  };

  try {
    const value = parseExpr();
    if (i !== src.length) return { ok: false, error: 'Invalid calculation' };
    if (!Number.isFinite(value)) return { ok: false, error: 'Cannot divide by zero' };
    return { ok: true, value: formatResult(value) };
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : 'Invalid calculation' };
  }
}
