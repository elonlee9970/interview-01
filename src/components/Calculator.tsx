"use client";

import { useCallback, useEffect, useMemo, useState } from "react";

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

/** 焦点在可编辑区域时不拦截按键，避免影响页面其它输入框 */
function isTypingContext(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  if (target.isContentEditable) return true;
  return Boolean(target.closest("input, textarea, select"));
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
      gap: "6px",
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

  /** 全局键盘：主键盘 + 小键盘；在输入类元素内不响应 */
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.defaultPrevented) return;
      if (isTypingContext(e.target)) return;
      if (e.ctrlKey || e.metaKey || e.altKey) return;

      const { key, code } = e;

      if (key >= "0" && key <= "9" && key.length === 1) {
        e.preventDefault();
        inputDigit(key);
        return;
      }

      if (key === "." || code === "NumpadDecimal") {
        e.preventDefault();
        inputDecimal();
        return;
      }

      if (key === "+" || code === "NumpadAdd") {
        e.preventDefault();
        inputOperator("+");
        return;
      }
      if (key === "-" || code === "NumpadSubtract") {
        e.preventDefault();
        inputOperator("-");
        return;
      }
      if (key === "*" || code === "NumpadMultiply") {
        e.preventDefault();
        inputOperator("*");
        return;
      }
      if (key === "/" || code === "NumpadDivide") {
        e.preventDefault();
        inputOperator("/");
        return;
      }

      if (key === "Enter" || code === "NumpadEnter" || key === "=") {
        e.preventDefault();
        equals();
        return;
      }

      if (key === "Escape") {
        e.preventDefault();
        resetAll();
        return;
      }

      if (key === "Backspace" || key === "Delete") {
        e.preventDefault();
        deleteLast();
        return;
      }

      if (key === "c" || key === "C") {
        e.preventDefault();
        resetAll();
      }
    };

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [deleteLast, equals, inputDecimal, inputDigit, inputOperator, resetAll]);

  /** 普通键：中性浅底；焦点环用中性色，避免与等号蓝抢色 */
  const baseBtn =
    "flex items-center justify-center min-h-[2.75rem] rounded-xl border-0 text-lg font-semibold cursor-pointer select-none bg-zinc-200 text-zinc-900 shadow-sm transition-[transform,box-shadow,background-color] duration-150 hover:bg-white hover:shadow-md active:scale-[0.97] active:shadow-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-zinc-400 focus-visible:ring-offset-2 focus-visible:ring-offset-neutral-950";

  /**
   * 等号键：双行占位 + 蓝色扁平主色，无渐变、无外发光/内高光等装饰性光影
   */
  const equalsBtn =
    "relative z-[1] flex min-h-[2.75rem] items-center justify-center rounded-xl border border-sky-800 bg-sky-600 text-3xl font-black leading-none tracking-tight text-white transition-[transform,background-color,border-color] duration-150 hover:bg-sky-500 hover:border-sky-700 active:scale-[0.97] active:bg-sky-700 active:border-sky-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400 focus-visible:ring-offset-2 focus-visible:ring-offset-neutral-950";

  return (
    <div
      className="w-full max-w-[300px] rounded-2xl bg-neutral-950 p-2 font-sans shadow-2xl ring-1 ring-white/10"
      role="application"
      aria-label="计算器"
      data-calculator-root
    >
      {/* 屏显：白底、右对齐，与键盘区层次区分 */}
      <div
        className="mb-2 min-h-[3.25rem] rounded-xl bg-white px-3 py-2.5 text-right text-2xl font-semibold tabular-nums text-zinc-900 leading-8 shadow-inner ring-1 ring-black/5 break-all"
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

        <button type="button" className={equalsBtn} style={{ gridArea: "eq" }} onClick={equals} aria-label="等于">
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
