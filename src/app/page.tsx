import Calculator from "@/components/Calculator";

/**
 * 项目主页：展示基于 React + TypeScript 的计算器组件。
 */
export default function Home() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-black px-4 py-8">
      <Calculator />
    </div>
  );
}
