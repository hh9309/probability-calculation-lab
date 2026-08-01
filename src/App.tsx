import { useState } from "react";
import { Sparkles, Activity, Sliders, Calculator, BrainCircuit, Heart, Cpu } from "lucide-react";
import ClassicalLab from "./components/ClassicalLab";
import ConditionalLab from "./components/ConditionalLab";
import RandomVariables from "./components/RandomVariables";
import CdfPdfCalculator from "./components/CdfPdfCalculator";
import AiInsightLab from "./components/AiInsightLab";
import { LabTab } from "./types";

export default function App() {
  const [currentTab, setCurrentTab] = useState<LabTab>("classical");

  return (
    <div className="flex flex-col min-h-screen bg-[#f8fafc] text-[#1e293b] font-sans overflow-x-hidden antialiased select-none">
      {/* Brand Header */}
      <header className="h-16 bg-[#0f172a] text-white flex items-center justify-between px-6 shrink-0 shadow-lg relative z-50">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 bg-indigo-500 rounded flex items-center justify-center font-bold italic text-white shadow-md shadow-indigo-500/20">P</div>
          <span className="text-lg font-bold tracking-tight">概率计算 <span className="text-indigo-400 font-light underline underline-offset-4 decoration-1">Laboratory</span></span>
        </div>

        {/* Global tab manager */}
        <nav className="hidden md:flex gap-6 text-xs font-semibold text-slate-300">
          <button
            onClick={() => setCurrentTab("classical")}
            className={`hover:text-white transition-all pb-1 ${
              currentTab === "classical" ? "text-indigo-400 border-b-2 border-indigo-400" : ""
            }`}
          >
            古典概型
          </button>
          <button
            onClick={() => setCurrentTab("conditional")}
            className={`hover:text-white transition-all pb-1 ${
              currentTab === "conditional" ? "text-indigo-400 border-b-2 border-indigo-400" : ""
            }`}
          >
            贝叶斯推断
          </button>
          <button
            onClick={() => setCurrentTab("distributions")}
            className={`hover:text-white transition-all pb-1 ${
              currentTab === "distributions" ? "text-indigo-400 border-b-2 border-indigo-400" : ""
            }`}
          >
            随机分布
          </button>
          <button
            onClick={() => setCurrentTab("cdfpdf")}
            className={`hover:text-white transition-all pb-1 ${
              currentTab === "cdfpdf" ? "text-indigo-400 border-b-2 border-indigo-400" : ""
            }`}
          >
            CDF区间计算
          </button>
          <button
            onClick={() => setCurrentTab("aiinsight")}
            className={`hover:text-white transition-all pb-1 ${
              currentTab === "aiinsight" ? "text-indigo-400 border-b-2 border-indigo-400" : ""
            }`}
          >
            AI概率洞察
          </button>
        </nav>

        {/* Status indicator badge */}
        <div className="flex items-center gap-3">
          <div className="hidden sm:flex items-center gap-1.5 px-3 py-1 bg-slate-800 rounded-full text-[10px] text-slate-300 border border-slate-700 font-mono">
            <Cpu className="h-3.5 w-3.5 text-indigo-400" />
            内核：本地双精度运算
          </div>
        </div>
      </header>

      {/* Subheader selector for Mobile layout */}
      <div className="md:hidden flex bg-[#1e293b] text-slate-300 justify-around text-[11px] py-2 border-t border-slate-800 shrink-0">
        <button
          onClick={() => setCurrentTab("classical")}
          className={`px-2 py-0.5 rounded ${currentTab === "classical" ? "bg-indigo-600 text-white" : ""}`}
        >
          古典
        </button>
        <button
          onClick={() => setCurrentTab("conditional")}
          className={`px-2 py-0.5 rounded ${currentTab === "conditional" ? "bg-indigo-600 text-white" : ""}`}
        >
          贝叶斯
        </button>
        <button
          onClick={() => setCurrentTab("distributions")}
          className={`px-2 py-0.5 rounded ${currentTab === "distributions" ? "bg-indigo-600 text-white" : ""}`}
        >
          分布
        </button>
        <button
          onClick={() => setCurrentTab("cdfpdf")}
          className={`px-2 py-0.5 rounded ${currentTab === "cdfpdf" ? "bg-indigo-600 text-white" : ""}`}
        >
          计算器
        </button>
        <button
          onClick={() => setCurrentTab("aiinsight")}
          className={`px-2 py-0.5 rounded ${currentTab === "aiinsight" ? "bg-indigo-600 text-white" : ""}`}
        >
          AI洞察
        </button>
      </div>

      {/* Interactive Hub content area */}
      <main className="flex-1 max-w-7xl w-full mx-auto p-4 md:p-8 flex flex-col justify-start">
        <div className="flex-1">
          {currentTab === "classical" && <ClassicalLab />}
          {currentTab === "conditional" && <ConditionalLab />}
          {currentTab === "distributions" && <RandomVariables />}
          {currentTab === "cdfpdf" && <CdfPdfCalculator />}
          {currentTab === "aiinsight" && <AiInsightLab />}
        </div>
      </main>

      {/* Academic footer bar */}
      <footer className="h-10 bg-slate-100 border-t border-slate-200/60 flex items-center px-6 text-[10px] text-slate-500 justify-between shrink-0">
        <div className="flex gap-4 font-mono">
          <span>Session: <span className="text-slate-700 font-semibold">829b-active</span></span>
          <span className="hidden sm:inline">Engine Kernel: <span className="text-slate-700 font-semibold">v3.5.2 (Probability API Ready)</span></span>
        </div>
        <div className="flex items-center gap-1.5 font-sans">
          <Heart className="h-3 w-3 text-red-500 animate-pulse fill-red-500" />
          <span>概率计算 统计大数物理微积分实验室</span>
        </div>
        <div className="flex items-center gap-2">
          <span className="w-2.5 h-2.5 bg-emerald-500 rounded-full animate-ping"></span>
          <span className="text-emerald-700 font-medium">数学计算引擎正常运行中</span>
        </div>
      </footer>
    </div>
  );
}
