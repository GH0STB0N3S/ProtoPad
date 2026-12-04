/**
 * formulas.js — ProtoPad
 * Spreadsheet formula evaluation engine.
 * Sandboxed — no eval(), no Function(), no DOM access.
 * Supports: SUM, AVERAGE, MIN, MAX, COUNT, cell refs (A1), ranges (A1:B3).
 * Detects circular references. All errors are returned as strings prefixed with #.
 *
 * Depends on: nothing
 * May be imported by: sheet view only
 */

const formulas = (() => {
  // ── Cell address parsing ─────────────────────────────────────────────────────
  /**
   * parseCellAddress(ref) → { col, row } (0-indexed) | null
   */
  function parseCellAddress(ref) {
    const match = /^([A-Z]+)(\d+)$/.exec(ref.toUpperCase().trim());
    if (!match) return null;
    const col = match[1].split('').reduce((acc, ch) => acc * 26 + ch.charCodeAt(0) - 64, 0) - 1;
    const row = parseInt(match[2], 10) - 1;
    return { col, row };
  }

  /**
   * parseRange(ref) → [{ col, row }, ...] | null
   * Expands a range like A1:C3 into individual cell addresses.
   */
  function parseRange(ref) {
    const parts = ref.split(':');
    if (parts.length !== 2) return null;
    const start = parseCellAddress(parts[0]);
    const end   = parseCellAddress(parts[1]);
    if (!start || !end) return null;

    const cells = [];
    for (let r = Math.min(start.row, end.row); r <= Math.max(start.row, end.row); r++) {
      for (let c = Math.min(start.col, end.col); c <= Math.max(start.col, end.col); c++) {
        cells.push({ col: c, row: r });
      }
    }
    return cells;
  }

  // ── Cell value resolution ────────────────────────────────────────────────────
  /**
   * getCellValue(grid, col, row) → number | string | ''
   * grid is a 2D array: grid[row][col]
   */
  function getCellValue(grid, col, row) {
    const rowData = grid[row];
    if (!rowData) return '';
    const cell = rowData[col];
    if (cell === undefined || cell === null) return '';
    return cell;
  }

  /**
   * toNumber(value) → number | null
   * Converts a cell value to number, or null if not numeric.
   */
  function toNumber(value) {
    if (value === '' || value === null || value === undefined) return null;
    const num = Number(value);
    return isNaN(num) ? null : num;
  }

  // ── Argument parsing (resolves refs + ranges in arg list) ───────────────────
  function resolveArgs(args, grid, visiting) {
    const values = [];
    for (const arg of args) {
      const trimmed = arg.trim();
      if (trimmed.includes(':')) {
        const cells = parseRange(trimmed);
        if (cells) {
          for (const { col, row } of cells) {
            values.push(getCellValue(grid, col, row));
          }
        }
      } else {
        const addr = parseCellAddress(trimmed);
        if (addr) {
          const key = `${addr.col},${addr.row}`;
          if (visiting.has(key)) return '#CIRCULAR';
          values.push(getCellValue(grid, addr.col, addr.row));
        } else {
          // Literal number or string
          values.push(trimmed.replace(/^["']|["']$/g, ''));
        }
      }
    }
    return values;
  }

  // ── Function implementations ─────────────────────────────────────────────────
  const FUNCTIONS = {
    SUM(values) {
      const nums = values.map(toNumber).filter(n => n !== null);
      return nums.reduce((a, b) => a + b, 0);
    },
    AVERAGE(values) {
      const nums = values.map(toNumber).filter(n => n !== null);
      if (!nums.length) return '#DIV/0!';
      return nums.reduce((a, b) => a + b, 0) / nums.length;
    },
    MIN(values) {
      const nums = values.map(toNumber).filter(n => n !== null);
      if (!nums.length) return 0;
      return Math.min(...nums);
    },
    MAX(values) {
      const nums = values.map(toNumber).filter(n => n !== null);
      if (!nums.length) return 0;
      return Math.max(...nums);
    },
    COUNT(values) {
      return values.map(toNumber).filter(n => n !== null).length;
    },
  };

  // ── Main evaluator ───────────────────────────────────────────────────────────
  /**
   * evaluate(formula, grid, visitingSet?) → number | string
   * formula: string starting with '='
   * grid: 2D array of raw cell values
   * visitingSet: Set of 'col,row' strings for circular detection
   */
  function evaluate(formula, grid, visitingSet = new Set()) {
    if (typeof formula !== 'string' || formula[0] !== '=') {
      return formula;
    }

    const expr = formula.slice(1).trim();

    // Function call: NAME(args)
    const fnMatch = /^([A-Z]+)\((.*)}\)$/s.exec(expr) || /^([A-Z]+)\((.*)\)$/.exec(expr);
    if (fnMatch) {
      const fnName = fnMatch[1];
      const rawArgs = fnMatch[2].split(',');
      const fn = FUNCTIONS[fnName];
      if (!fn) return `#NAME? ${fnName}`;

      const values = resolveArgs(rawArgs, grid, visitingSet);
      if (values === '#CIRCULAR') return '#CIRCULAR';
      return fn(values);
    }

    // Single cell ref
    const addr = parseCellAddress(expr);
    if (addr) {
      const key = `${addr.col},${addr.row}`;
      if (visitingSet.has(key)) return '#CIRCULAR';
      const val = getCellValue(grid, addr.col, addr.row);
      if (typeof val === 'string' && val[0] === '=') {
        visitingSet.add(key);
        const result = evaluate(val, grid, visitingSet);
        visitingSet.delete(key);
        return result;
      }
      return val;
    }

    // Literal number
    const num = Number(expr);
    if (!isNaN(num)) return num;

    return '#VALUE!';
  }

  return Object.freeze({ evaluate, parseCellAddress, parseRange });
})();
