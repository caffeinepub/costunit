import React, { useState, useCallback } from 'react';

interface CalcButton {
  label: string;
  value: string;
  type: 'digit' | 'operator' | 'function' | 'constant' | 'memory' | 'action' | 'equals';
  wide?: boolean;
}

const BUTTONS: CalcButton[][] = [
  [
    { label: 'MC', value: 'MC', type: 'memory' },
    { label: 'MR', value: 'MR', type: 'memory' },
    { label: 'MS', value: 'MS', type: 'memory' },
    { label: 'M+', value: 'M+', type: 'memory' },
    { label: 'M-', value: 'M-', type: 'memory' },
  ],
  [
    { label: 'sin', value: 'sin(', type: 'function' },
    { label: 'cos', value: 'cos(', type: 'function' },
    { label: 'tan', value: 'tan(', type: 'function' },
    { label: 'asin', value: 'asin(', type: 'function' },
    { label: 'acos', value: 'acos(', type: 'function' },
  ],
  [
    { label: 'atan', value: 'atan(', type: 'function' },
    { label: 'log', value: 'log(', type: 'function' },
    { label: 'ln', value: 'ln(', type: 'function' },
    { label: '√', value: 'sqrt(', type: 'function' },
    { label: 'x²', value: '^2', type: 'function' },
  ],
  [
    { label: 'xⁿ', value: '^', type: 'operator' },
    { label: '|x|', value: 'abs(', type: 'function' },
    { label: 'π', value: 'π', type: 'constant' },
    { label: 'e', value: 'e', type: 'constant' },
    { label: '!', value: '!', type: 'function' },
  ],
  [
    { label: '(', value: '(', type: 'operator' },
    { label: ')', value: ')', type: 'operator' },
    { label: '%', value: '%', type: 'operator' },
    { label: 'DEL', value: 'DEL', type: 'action' },
    { label: 'AC', value: 'AC', type: 'action' },
  ],
  [
    { label: '7', value: '7', type: 'digit' },
    { label: '8', value: '8', type: 'digit' },
    { label: '9', value: '9', type: 'digit' },
    { label: '÷', value: '/', type: 'operator' },
    { label: '×', value: '*', type: 'operator' },
  ],
  [
    { label: '4', value: '4', type: 'digit' },
    { label: '5', value: '5', type: 'digit' },
    { label: '6', value: '6', type: 'digit' },
    { label: '-', value: '-', type: 'operator' },
    { label: '+', value: '+', type: 'operator' },
  ],
  [
    { label: '1', value: '1', type: 'digit' },
    { label: '2', value: '2', type: 'digit' },
    { label: '3', value: '3', type: 'digit' },
    { label: '.', value: '.', type: 'digit' },
    { label: '±', value: '±', type: 'action' },
  ],
  [
    { label: '0', value: '0', type: 'digit', wide: true },
    { label: '=', value: '=', type: 'equals', wide: true },
  ],
];

function factorial(n: number): number {
  if (n < 0) throw new Error('Factorial of negative number');
  if (!Number.isInteger(n)) throw new Error('Factorial requires integer');
  if (n > 170) throw new Error('Number too large for factorial');
  if (n === 0 || n === 1) return 1;
  let result = 1;
  for (let i = 2; i <= n; i++) result *= i;
  return result;
}

function evaluateExpression(expr: string): number {
  let processed = expr
    .replace(/π/g, String(Math.PI))
    .replace(/\be\b/g, String(Math.E));

  processed = processed.replace(/(\d+(?:\.\d+)?)\s*!/g, (_, num) => {
    return String(factorial(Number(num)));
  });

  processed = processed
    .replace(/\bsin\(/g, 'Math.sin(')
    .replace(/\bcos\(/g, 'Math.cos(')
    .replace(/\btan\(/g, 'Math.tan(')
    .replace(/\basin\(/g, 'Math.asin(')
    .replace(/\bacos\(/g, 'Math.acos(')
    .replace(/\batan\(/g, 'Math.atan(')
    .replace(/\bsqrt\(/g, 'Math.sqrt(')
    .replace(/\babs\(/g, 'Math.abs(')
    .replace(/\bln\(/g, 'Math.log(')
    .replace(/\blog\(/g, 'Math.log10(');

  processed = processed.replace(/(\([^)]+\)|[\d.]+)\^([\d.]+)/g, (_, base, exp) => {
    return `Math.pow(${base},${exp})`;
  });

  processed = processed.replace(/(\d+(?:\.\d+)?)%/g, (_, num) => {
    return String(Number(num) / 100);
  });

  // eslint-disable-next-line no-new-func
  const result = new Function(`"use strict"; return (${processed})`)();
  if (typeof result !== 'number' || isNaN(result)) throw new Error('Invalid expression');
  return result;
}

function getButtonClasses(btn: CalcButton): string {
  const base = 'calc-btn rounded h-11 border transition-all duration-100';

  switch (btn.type) {
    case 'digit':
      return `${base} bg-[oklch(0.20_0.07_255)] border-[oklch(0.32_0.10_255)] text-[oklch(0.93_0.03_90)] hover:bg-[oklch(0.26_0.09_255)] hover:border-[oklch(0.88_0.20_90/0.5)] active:bg-[oklch(0.18_0.06_255)]`;
    case 'operator':
      return `${base} bg-[oklch(0.22_0.10_255)] border-[oklch(0.38_0.14_255)] text-[oklch(0.88_0.20_90)] hover:bg-[oklch(0.28_0.12_255)] hover:border-[oklch(0.88_0.20_90/0.7)] active:bg-[oklch(0.18_0.08_255)]`;
    case 'function':
      return `${base} bg-[oklch(0.18_0.08_255)] border-[oklch(0.30_0.12_255)] text-[oklch(0.75_0.18_90)] hover:bg-[oklch(0.24_0.10_255)] hover:text-[oklch(0.88_0.20_90)] hover:border-[oklch(0.88_0.20_90/0.5)] active:bg-[oklch(0.15_0.06_255)]`;
    case 'constant':
      return `${base} bg-[oklch(0.18_0.08_255)] border-[oklch(0.30_0.12_255)] text-[oklch(0.80_0.16_60)] hover:bg-[oklch(0.24_0.10_255)] hover:border-[oklch(0.80_0.16_60/0.6)] active:bg-[oklch(0.15_0.06_255)]`;
    case 'memory':
      return `${base} bg-[oklch(0.16_0.06_255)] border-[oklch(0.28_0.10_255)] text-[oklch(0.65_0.14_255)] hover:bg-[oklch(0.22_0.08_255)] hover:text-[oklch(0.75_0.18_255)] hover:border-[oklch(0.60_0.22_255/0.5)] active:bg-[oklch(0.14_0.05_255)]`;
    case 'action':
      if (btn.value === 'AC') {
        return `${base} bg-[oklch(0.55_0.20_25)] border-[oklch(0.65_0.22_25)] text-[oklch(0.95_0.02_90)] hover:bg-[oklch(0.62_0.22_25)] active:bg-[oklch(0.48_0.18_25)]`;
      }
      return `${base} bg-[oklch(0.22_0.10_255)] border-[oklch(0.35_0.14_255)] text-[oklch(0.88_0.20_90)] hover:bg-[oklch(0.28_0.12_255)] hover:border-[oklch(0.88_0.20_90/0.6)] active:bg-[oklch(0.18_0.08_255)]`;
    case 'equals':
      return `${base} bg-[oklch(0.82_0.20_90)] border-[oklch(0.88_0.20_90)] text-[oklch(0.12_0.05_255)] font-bold hover:bg-[oklch(0.88_0.20_90)] active:bg-[oklch(0.76_0.18_90)] shadow-[0_0_12px_oklch(0.88_0.20_90/0.5)]`;
    default:
      return `${base} bg-[oklch(0.20_0.07_255)] border-[oklch(0.32_0.10_255)] text-[oklch(0.93_0.03_90)] hover:bg-[oklch(0.26_0.09_255)]`;
  }
}

export function ScientificCalculator() {
  const [expression, setExpression] = useState('');
  const [result, setResult] = useState<string>('');
  const [error, setError] = useState<string>('');
  const [memory, setMemory] = useState<number>(0);
  const [justEvaluated, setJustEvaluated] = useState(false);

  const handleButton = useCallback((btn: CalcButton) => {
    setError('');

    if (btn.value === 'AC') {
      setExpression('');
      setResult('');
      setJustEvaluated(false);
      return;
    }

    if (btn.value === 'DEL') {
      setExpression(prev => prev.slice(0, -1));
      setJustEvaluated(false);
      return;
    }

    if (btn.value === '=') {
      if (!expression) return;
      try {
        const val = evaluateExpression(expression);
        if (!isFinite(val)) {
          setError('Division by zero');
          return;
        }
        const formatted = Number.isInteger(val) ? String(val) : parseFloat(val.toPrecision(12)).toString();
        setResult(formatted);
        setJustEvaluated(true);
      } catch {
        setError('Invalid expression');
      }
      return;
    }

    if (btn.value === '±') {
      setExpression(prev => {
        if (!prev) return '-';
        if (prev.startsWith('-')) return prev.slice(1);
        return '-' + prev;
      });
      return;
    }

    // Memory operations
    if (btn.value === 'MC') { setMemory(0); return; }
    if (btn.value === 'MR') {
      const memStr = Number.isInteger(memory) ? String(memory) : memory.toString();
      setExpression(prev => justEvaluated ? memStr : prev + memStr);
      setJustEvaluated(false);
      return;
    }
    if (btn.value === 'MS') {
      if (result) setMemory(parseFloat(result));
      return;
    }
    if (btn.value === 'M+') {
      if (result) setMemory(m => m + parseFloat(result));
      return;
    }
    if (btn.value === 'M-') {
      if (result) setMemory(m => m - parseFloat(result));
      return;
    }

    // If just evaluated, start fresh for digits/constants, append for operators
    if (justEvaluated) {
      const isOperatorContinue = btn.type === 'operator' || btn.value === '^';
      if (isOperatorContinue) {
        setExpression(result + btn.value);
      } else {
        setExpression(btn.value);
      }
      setJustEvaluated(false);
      return;
    }

    setExpression(prev => prev + btn.value);
  }, [expression, result, memory, justEvaluated]);

  return (
    <div className="rounded border border-[oklch(0.32_0.10_255)] bg-[oklch(0.14_0.05_255)] shadow-[0_0_24px_oklch(0.88_0.20_90/0.15)] overflow-hidden">
      {/* Display */}
      <div className="px-4 pt-4 pb-3 bg-[oklch(0.11_0.04_255)] border-b border-[oklch(0.28_0.10_255)]">
        {/* Memory indicator */}
        <div className="flex justify-between items-center mb-1">
          <span className="text-[10px] font-mono text-[oklch(0.55_0.14_255)] uppercase tracking-widest">
            {memory !== 0 ? `M: ${memory}` : 'M: 0'}
          </span>
          <span className="text-[10px] font-mono text-[oklch(0.55_0.14_255)] uppercase tracking-widest">
            MEGACALC
          </span>
        </div>

        {/* Expression */}
        <div className="min-h-[1.5rem] text-right font-mono text-sm text-[oklch(0.65_0.14_255)] truncate">
          {expression || <span className="opacity-30">0</span>}
        </div>

        {/* Result / Error */}
        <div className="min-h-[2.5rem] text-right mt-1">
          {error ? (
            <span className="font-mono text-lg text-[oklch(0.65_0.22_25)]">{error}</span>
          ) : (
            <span className={`font-mono text-2xl font-bold ${result ? 'text-[oklch(0.88_0.20_90)]' : 'text-[oklch(0.40_0.08_255)]'}`}
              style={{ textShadow: result ? '0 0 12px oklch(0.88 0.20 90 / 0.5)' : 'none' }}>
              {result || '0'}
            </span>
          )}
        </div>
      </div>

      {/* Buttons */}
      <div className="p-3 space-y-1.5">
        {BUTTONS.map((row, rowIdx) => (
          <div key={rowIdx} className="grid gap-1.5" style={{ gridTemplateColumns: `repeat(5, 1fr)` }}>
            {row.map((btn) => (
              <button
                key={btn.value}
                onClick={() => handleButton(btn)}
                className={`${getButtonClasses(btn)} ${btn.wide ? 'col-span-2' : ''}`}
                style={btn.wide ? { gridColumn: btn.value === '0' ? 'span 2' : 'span 2' } : {}}
              >
                {btn.label}
              </button>
            ))}
          </div>
        ))}
      </div>
    </div>
  );
}
