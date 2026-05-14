"use client";

import { useCallback, useMemo, useState } from "react";

/** 支持的运算符（内部用 ASCII，界面展示 ÷×） */
type Operator = "+" | "-" | "*" | "/";

/** 计算器内部状态：当前屏显、暂存左操作数、待运算符号、是否刚完成一次输入切换（下一位数字替换屏显） */
interface CalcState {
  display: string;
  stored: number | null;
  pendingOp: Operator | null;
  /** 为 true 时，下一次输入数字/小数点会替换整块屏显（例如刚按过运算符或等号） */
  freshInput: boolean;
}

const INITIAL: CalcState = {
  display: "0",
  stored: null,
  pendingOp: null,
  freshInput: false,
};

function isErrorDisplay(display: string): boolean {
  return display === "错误";
}

function applyOperator(a: number, b: number, op: Operator): number {
  switch (op) {
    case "+":
      return a + b;
    case "-":
      return a - b;
    case "*":
      return a * b;
    case "/":
      return a / b;
    default: {
      const _exhaustive: never = op;
      return _exhaustive;
    }
  }
}

/** 将计算结果格式化为易读字符串，避免过长小数；溢出或非数统一为「错误」 */
function formatResult(value: number): string {
  if (!Number.isFinite(value)) return "错误";
  // 消除浮点误差：先取合理精度；避免 value * 1e12 溢出成 Infinity 导致屏显 "Infinity"
  const scaled = value * 1e12;
  if (!Number.isFinite(scaled)) return "错误";
  const rounded = Math.round(scaled) / 1e12;
  if (!Number.isFinite(rounded)) return "错误";
  return String(rounded);
}

/**
 * 主计算器：Function Component + hooks。
 * 布局为 4×5 网格：第 4 列「=」跨两行，「0」跨两列，与题目示意图一致。
 */
export default function Calculator() {
  const [state, setState] = useState<CalcState>(INITIAL);

  /** 网格区域命名，便于与示意图行列严格对应 */
  const gridStyle = useMemo<React.CSSProperties>(
    () => ({
      display: "grid",
      gridTemplateColumns: "repeat(4, minmax(0, 1fr))",
      gridTemplateRows: "repeat(5, minmax(2.75rem, 1fr))",
      gridTemplateAreas: `
        "c del div mul"
        "n7 n8 n9 sub"
        "n4 n5 n6 add"
        "n1 n2 n3 eq"
        "n0 n0 dot eq"
      `,
      gap: "4px",
    }),
    [],
  );

  const resetAll = useCallback(() => {
    setState(INITIAL);
  }, []);

  const deleteLast = useCallback(() => {
    setState((prev) => {
      if (isErrorDisplay(prev.display)) return INITIAL;
      if (prev.freshInput) return prev;
      if (prev.display.length <= 1) {
        return { ...prev, display: "0" };
      }
      const next = prev.display.slice(0, -1);
      return { ...prev, display: next === "" || next === "-" ? "0" : next };
    });
  }, []);

  const inputDigit = useCallback((digit: string) => {
    setState((prev) => {
      if (isErrorDisplay(prev.display)) {
        return { ...INITIAL, display: digit === "0" ? "0" : digit, freshInput: false };
      }
      if (prev.freshInput) {
        return {
          ...prev,
          display: digit === "0" ? "0" : digit,
          freshInput: false,
        };
      }
      if (prev.display === "0" && digit !== "0") {
        return { ...prev, display: digit };
      }
      if (prev.display === "0" && digit === "0") {
        return prev;
      }
      if (prev.display === "-0") {
        return { ...prev, display: digit === "0" ? "-0" : `-${digit}` };
      }
      return { ...prev, display: prev.display + digit };
    });
  }, []);

  const inputDecimal = useCallback(() => {
    setState((prev) => {
      if (isErrorDisplay(prev.display)) {
        return { ...INITIAL, display: "0.", freshInput: false };
      }
      if (prev.freshInput) {
        return { ...prev, display: "0.", freshInput: false };
      }
      if (prev.display.includes(".")) return prev;
      return { ...prev, display: `${prev.display}.` };
    });
  }, []);

  /** 按下二元运算符：必要时先完成上一段运算（连续运算） */
  const inputOperator = useCallback((op: Operator) => {
    setState((prev) => {
      if (isErrorDisplay(prev.display)) return INITIAL;
      const current = parseFloat(prev.display);
      if (Number.isNaN(current)) {
        return INITIAL;
      }

      if (prev.stored !== null && prev.pendingOp !== null && !prev.freshInput) {
        const nextVal = applyOperator(prev.stored, current, prev.pendingOp);
        if (!Number.isFinite(nextVal)) {
          return { ...INITIAL, display: "错误" };
        }
        const display = formatResult(nextVal);
        if (display === "错误") {
          return { ...INITIAL, display: "错误" };
        }
        const storedNext = parseFloat(display);
        if (Number.isNaN(storedNext)) {
          return { ...INITIAL, display: "错误" };
        }
        return {
          display,
          stored: storedNext,
          pendingOp: op,
          freshInput: true,
        };
      }

      return {
        ...prev,
        stored: current,
        pendingOp: op,
        freshInput: true,
      };
    });
  }, []);

  const equals = useCallback(() => {
    setState((prev) => {
      if (isErrorDisplay(prev.display)) return INITIAL;
      if (prev.stored === null || prev.pendingOp === null) {
        return { ...prev, freshInput: true };
      }
      const current = parseFloat(prev.display);
      if (Number.isNaN(current)) return INITIAL;

      if (prev.pendingOp === "/" && current === 0) {
        return { ...INITIAL, display: "错误" };
      }

      const result = applyOperator(prev.stored, current, prev.pendingOp);
      if (!Number.isFinite(result)) {
        return { ...INITIAL, display: "错误" };
      }
      const display = formatResult(result);
      if (display === "错误") {
        return { ...INITIAL, display: "错误" };
      }
      return {
        display,
        stored: null,
        pendingOp: null,
        freshInput: true,
      };
    });
  }, []);

  const baseBtn =
    "flex items-center justify-center min-h-[2.75rem] border-0 text-lg font-medium cursor-pointer select-none bg-white text-black active:opacity-90";

  return (
    <div
      className="w-full max-w-[280px] rounded-sm bg-black p-1 font-sans"
      role="application"
      aria-label="计算器"
    >
      {/* 屏显：白底、右对齐 */}
      <div
        className="mb-1 min-h-[3rem] bg-white px-3 py-2 text-right text-2xl font-medium tabular-nums text-black leading-8 break-all"
        aria-live="polite"
        aria-atomic="true"
      >
        {state.display}
      </div>

      <div style={gridStyle}>
        <button type="button" className={baseBtn} style={{ gridArea: "c" }} onClick={resetAll}>
          C
        </button>
        <button type="button" className={baseBtn} style={{ gridArea: "del" }} onClick={deleteLast}>
          DEL
        </button>
        <button type="button" className={baseBtn} style={{ gridArea: "div" }} onClick={() => inputOperator("/")}>
          ÷
        </button>
        <button type="button" className={baseBtn} style={{ gridArea: "mul" }} onClick={() => inputOperator("*")}>
          ×
        </button>

        {(["7", "8", "9"] as const).map((d, i) => (
          <button
            key={d}
            type="button"
            className={baseBtn}
            style={{ gridArea: ["n7", "n8", "n9"][i] }}
            onClick={() => inputDigit(d)}
          >
            {d}
          </button>
        ))}
        <button type="button" className={baseBtn} style={{ gridArea: "sub" }} onClick={() => inputOperator("-")}>
          -
        </button>

        {(["4", "5", "6"] as const).map((d, i) => (
          <button
            key={d}
            type="button"
            className={baseBtn}
            style={{ gridArea: ["n4", "n5", "n6"][i] }}
            onClick={() => inputDigit(d)}
          >
            {d}
          </button>
        ))}
        <button type="button" className={baseBtn} style={{ gridArea: "add" }} onClick={() => inputOperator("+")}>
          +
        </button>

        {(["1", "2", "3"] as const).map((d, i) => (
          <button
            key={d}
            type="button"
            className={baseBtn}
            style={{ gridArea: ["n1", "n2", "n3"][i] }}
            onClick={() => inputDigit(d)}
          >
            {d}
          </button>
        ))}

        <button
          type="button"
          className={`${baseBtn} bg-orange-500 text-black`}
          style={{ gridArea: "eq" }}
          onClick={equals}
        >
          =
        </button>

        <button type="button" className={baseBtn} style={{ gridArea: "n0" }} onClick={() => inputDigit("0")}>
          0
        </button>
        <button type="button" className={baseBtn} style={{ gridArea: "dot" }} onClick={inputDecimal}>
          .
        </button>
      </div>
    </div>
  );
}
