import { useState, useEffect, useRef } from "react";
import { Sliders, Sparkles, TrendingUp, Info, BookOpen, GraduationCap, Compass, FileText } from "lucide-react";
import { motion } from "motion/react";
import katex from "katex";
import "katex/dist/katex.min.css";

interface KatexProps {
  math: string;
  block?: boolean;
  className?: string;
}

function Katex({ math, block = false, className }: KatexProps) {
  const containerRef = useRef<HTMLElement>(null);

  useEffect(() => {
    if (containerRef.current) {
      try {
        katex.render(math, containerRef.current, {
          displayMode: block,
          throwOnError: false,
        });
      } catch (err) {
        console.error("KaTeX rendering error:", err);
      }
    }
  }, [math, block]);

  if (block) {
    return (
      <div
        ref={containerRef as React.RefObject<HTMLDivElement>}
        className={className || "overflow-x-auto w-full flex justify-center py-1 bg-slate-50/50 rounded-lg p-1.5 border border-slate-100"}
      />
    );
  }

  return (
    <span
      ref={containerRef as React.RefObject<HTMLSpanElement>}
      className={className || "inline-block"}
    />
  );
}

interface ParamInfo {
  name: string;
  label: string;
  min: number;
  max: number;
  step: number;
  val: number;
}

export default function RandomVariables() {
  const [distType, setDistType] = useState<"normal" | "binomial" | "poisson" | "exponential" | "uniform">("normal");

  // Parameters
  const [mu, setMu] = useState<number>(0);         // Normal mean
  const [sigma, setSigma] = useState<number>(1);   // Normal stddev (0.5 to 4)
  const [n, setN] = useState<number>(20);          // Binomial trials
  const [p, setP] = useState<number>(0.5);         // Binomial success prob
  const [lambda, setLambda] = useState<number>(3); // Poisson rate (1 to 15)
  const [decay, setDecay] = useState<number>(1);   // Exponential decay rate λ
  const [uniA, setUniA] = useState<number>(-2);    // Uniform lower bound
  const [uniB, setUniB] = useState<number>(2);     // Uniform upper bound

  // Math helper functions
  const normalPDF = (x: number, mean: number, s: number) => {
    return (1 / (s * Math.sqrt(2 * Math.PI))) * Math.exp(-0.5 * Math.pow((x - mean) / s, 2));
  };

  const factorial = (num: number): number => {
    if (num <= 1) return 1;
    let result = 1;
    for (let i = 2; i <= num; i++) result *= i;
    return result;
  };

  const binomialPMF = (k: number, trials: number, prob: number) => {
    if (k < 0 || k > trials) return 0;
    // C(n, k) * p^k * (1-p)^(n-k)
    const coeff = factorial(trials) / (factorial(k) * factorial(trials - k));
    return coeff * Math.pow(prob, k) * Math.pow(1 - prob, trials - k);
  };

  const poissonPMF = (k: number, lam: number) => {
    if (k < 0) return 0;
    return (Math.pow(lam, k) * Math.exp(-lam)) / factorial(k);
  };

  const exponentialPDF = (x: number, lam: number) => {
    return x >= 0 ? lam * Math.exp(-lam * x) : 0;
  };

  // Generate SVG path coordinate points
  const getChartData = () => {
    const points: { x: number; y: number }[] = [];
    const width = 600;
    const height = 240;
    const padding = 40;

    const chartW = width - padding * 2;
    const chartH = height - padding * 2;

    if (distType === "normal") {
      const minX = -6;
      const maxX = 6;
      for (let px = 0; px <= chartW; px++) {
        const cx = minX + (px / chartW) * (maxX - minX);
        const cy = normalPDF(cx, mu, sigma);
        // Map to SVG coordinates
        const svgX = padding + px;
        // Max value of Normal PDF at center when sigma=0.5 is ~0.8. Scale accordingly (max 0.8 is full height)
        const svgY = height - padding - (cy / 0.8) * chartH;
        points.push({ x: svgX, y: Math.max(padding, Math.min(height - padding, svgY)) });
      }
    } else if (distType === "exponential") {
      const minX = 0;
      const maxX = 8;
      for (let px = 0; px <= chartW; px++) {
        const cx = minX + (px / chartW) * (maxX - minX);
        const cy = exponentialPDF(cx, decay);
        const svgX = padding + px;
        // Max rate can be 3, so peak is at 3. Scale accordingly
        const svgY = height - padding - (cy / 3.0) * chartH;
        points.push({ x: svgX, y: Math.max(padding, Math.min(height - padding, svgY)) });
      }
    } else if (distType === "uniform") {
      const minX = -5;
      const maxX = 5;
      const val = 1 / (uniB - uniA);
      for (let px = 0; px <= chartW; px++) {
        const cx = minX + (px / chartW) * (maxX - minX);
        const cy = cx >= uniA && cx <= uniB ? val : 0;
        const svgX = padding + px;
        // Max value is when interval is small (e.g. 1, height is 1.0). scale 1.0 to height
        const svgY = height - padding - (cy / 1.0) * chartH;
        points.push({ x: svgX, y: Math.max(padding, Math.min(height - padding, svgY)) });
      }
    }
    return points;
  };

  const points = getChartData();
  const pathD = points.length > 0 ? `M ${points[0].x} ${points[0].y} ` + points.slice(1).map(p => `L ${p.x} ${p.y}`).join(" ") : "";

  // Discrete bars output generator
  const getDiscreteBars = () => {
    const bars: { label: string; heightPercent: number; empirical: number }[] = [];
    if (distType === "binomial") {
      const maxVal = 0.5; // for normal scaling helper
      for (let k = 0; k <= n; k++) {
        const prob = binomialPMF(k, n, p);
        bars.push({
          label: k.toString(),
          heightPercent: (prob / maxVal) * 100,
          empirical: prob
        });
      }
    } else if (distType === "poisson") {
      const maxVal = 0.4;
      // Show up to lambda * 2.2
      const limit = Math.max(12, Math.floor(lambda * 2.2));
      for (let k = 0; k <= limit; k++) {
        const prob = poissonPMF(k, lambda);
        bars.push({
          label: k.toString(),
          heightPercent: (prob / maxVal) * 100,
          empirical: prob
        });
      }
    }
    return bars;
  };

  const discreteBars = getDiscreteBars();

  return (
    <div id="variables-container" className="grid grid-cols-1 lg:grid-cols-12 gap-8 h-full">
      {/* Parameter Control Sidebar */}
      <aside id="variables-sidebar" className="lg:col-span-4 bg-white/75 border border-slate-200/50 rounded-2xl p-6 shadow-sm flex flex-col justify-between">
        <div>
          <h2 className="text-xl font-sans font-medium text-slate-800 tracking-tight flex items-center gap-2 mb-4">
            <Sliders className="h-5 w-5 text-indigo-500" />
            随机变量分布可视化
          </h2>
          <p className="text-sm text-slate-500 leading-relaxed mb-6">
            调整各常见概率模型（概率密度函数 PDF / 概率质量函数 PMF）的相关核心参数，实时观察统计波形与数学公式。
          </p>

          {/* Tab Selector */}
          <div className="flex flex-col gap-1.5 mb-6">
            <span className="text-xs font-bold uppercase tracking-widest text-slate-400 mb-2">选择概率分布类型</span>
            {[
              { id: "normal", name: "📈 正（高斯）态分布 - N(μ, σ²)", subtitle: "物理测量、社会学典型分布" },
              { id: "binomial", name: "📊 二项分布 - B(n, p)", subtitle: "n次独立重复伯努利硬币试验" },
              { id: "poisson", name: "⏱️ 泊松分布 - P(λ)", subtitle: "特定时间内随机事件发生频次" },
              { id: "exponential", name: "📉 指数分布 - Exp(λ)", subtitle: "独立事件发生的等待间隔时长" },
              { id: "uniform", name: "⬜ 均匀分布 - U(a, b)", subtitle: "等可能性连续特征模型" }
            ].map((item) => (
              <button
                key={item.id}
                onClick={() => setDistType(item.id as any)}
                className={`w-full p-2.5 rounded-xl text-left transition-all border ${
                  distType === item.id
                    ? "bg-indigo-50 border-indigo-200 text-indigo-900 shadow-sm"
                    : "bg-white border-transparent text-slate-600 hover:bg-slate-50 hover:border-slate-200"
                }`}
              >
                <div className="text-sm font-medium">{item.name}</div>
                <div className="text-[10px] text-slate-400 mt-0.5">{item.subtitle}</div>
              </button>
            ))}
          </div>

          {/* Parameter Sliders depending on active selection */}
          <div className="space-y-5 border-t border-slate-100 pt-5">
            <h4 className="text-xs font-bold uppercase tracking-widest text-slate-400 mb-2">模型参数拟合器</h4>

            {distType === "normal" && (
              <>
                <div>
                  <div className="flex justify-between text-xs mb-1.5">
                    <span className="text-slate-600 font-medium">均值 Mean (μ)</span>
                    <span className="text-indigo-600 font-mono font-bold">{mu.toFixed(2)}</span>
                  </div>
                  <input
                    type="range"
                    min="-3"
                    max="3"
                    step="0.1"
                    value={mu}
                    onChange={(e) => setMu(Number(e.target.value))}
                    className="w-full h-1.5 bg-slate-200 rounded-lg appearance-none cursor-pointer accent-indigo-600"
                  />
                  <p className="text-[10px] text-slate-400 mt-1">控制概率对称中心即分布的期望位置</p>
                </div>
                <div>
                  <div className="flex justify-between text-xs mb-1.5">
                    <span className="text-slate-600 font-medium">标准差 Std Dev (σ)</span>
                    <span className="text-indigo-600 font-mono font-bold">{sigma.toFixed(2)}</span>
                  </div>
                  <input
                    type="range"
                    min="0.5"
                    max="3.0"
                    step="0.1"
                    value={sigma}
                    onChange={(e) => setSigma(Number(e.target.value))}
                    className="w-full h-1.5 bg-slate-200 rounded-lg appearance-none cursor-pointer accent-indigo-600"
                  />
                  <p className="text-[10px] text-slate-400 mt-1">控制宽屏“胖瘦”，值越小峰值超高且越陡峭越集中</p>
                </div>
              </>
            )}

            {distType === "binomial" && (
              <>
                <div>
                  <div className="flex justify-between text-xs mb-1.5">
                    <span className="text-slate-600 font-medium">试验总数 Trials (n)</span>
                    <span className="text-indigo-600 font-mono font-bold">{n} 次</span>
                  </div>
                  <input
                    type="range"
                    min="5"
                    max="45"
                    step="1"
                    value={n}
                    onChange={(e) => setN(Number(e.target.value))}
                    className="w-full h-1.5 bg-slate-200 rounded-lg appearance-none cursor-pointer accent-indigo-600"
                  />
                </div>
                <div>
                  <div className="flex justify-between text-xs mb-1.5">
                    <span className="text-slate-600 font-medium">成功概率 Prob (p)</span>
                    <span className="text-indigo-600 font-mono font-bold">{(p * 100).toFixed(0)}%</span>
                  </div>
                  <input
                    type="range"
                    min="0.05"
                    max="0.95"
                    step="0.05"
                    value={p}
                    onChange={(e) => setP(Number(e.target.value))}
                    className="w-full h-1.5 bg-slate-200 rounded-lg appearance-none cursor-pointer accent-indigo-600"
                  />
                </div>
              </>
            )}

            {distType === "poisson" && (
              <div>
                <div className="flex justify-between text-xs mb-1.5">
                  <span className="text-slate-600 font-medium">常态发生期望值 Rate (λ)</span>
                  <span className="text-indigo-600 font-mono font-bold">{lambda} 次</span>
                </div>
                <input
                  type="range"
                  min="1"
                  max="15"
                  step="1"
                  value={lambda}
                  onChange={(e) => setLambda(Number(e.target.value))}
                  className="w-full h-1.5 bg-slate-200 rounded-lg appearance-none cursor-pointer accent-indigo-600"
                />
                <p className="text-[10px] text-slate-400 mt-1">λ 既是该泊松分布的期望，也是它的方差</p>
              </div>
            )}

            {distType === "exponential" && (
              <div>
                <div className="flex justify-between text-xs mb-1.5">
                  <span className="text-slate-600 font-medium">衰减频数因子 lambda (λ)</span>
                  <span className="text-indigo-600 font-mono font-bold">{decay.toFixed(1)}</span>
                </div>
                <input
                  type="range"
                  min="0.5"
                  max="3.0"
                  step="0.1"
                  value={decay}
                  onChange={(e) => setDecay(Number(e.target.value))}
                  className="w-full h-1.5 bg-slate-200 rounded-lg appearance-none cursor-pointer accent-indigo-600"
                />
                <p className="text-[10px] text-slate-400 mt-1">λ越大衰减越快，事件平均等待时间 1/λ 将越短</p>
              </div>
            )}

            {distType === "uniform" && (
              <>
                <div>
                  <div className="flex justify-between text-xs mb-1.5">
                    <span className="text-slate-600 font-medium">下界 Bound (a)</span>
                    <span className="text-indigo-600 font-mono font-bold">{uniA.toFixed(1)}</span>
                  </div>
                  <input
                    type="range"
                    min="-4.0"
                    max="0.0"
                    step="0.2"
                    value={uniA}
                    onChange={(e) => setUniA(Math.min(uniB - 0.5, Number(e.target.value)))}
                    className="w-full h-1.5 bg-slate-200 rounded-lg appearance-none cursor-pointer accent-indigo-600"
                  />
                </div>
                <div>
                  <div className="flex justify-between text-xs mb-1.5">
                    <span className="text-slate-600 font-medium">上界 Bound (b)</span>
                    <span className="text-indigo-600 font-mono font-bold">{uniB.toFixed(1)}</span>
                  </div>
                  <input
                    type="range"
                    min="0.5"
                    max="4.0"
                    step="0.2"
                    value={uniB}
                    onChange={(e) => setUniB(Math.max(uniA + 0.5, Number(e.target.value)))}
                    className="w-full h-1.5 bg-slate-200 rounded-lg appearance-none cursor-pointer accent-indigo-600"
                  />
                </div>
              </>
            )}
          </div>
        </div>

        {/* Formula display helper */}
        <div className="bg-indigo-50 border border-indigo-100/50 rounded-xl p-4 mt-6">
          <span className="text-[10px] font-bold text-indigo-600 uppercase tracking-wider block mb-1">概率表达式 (PDF/PMF Formula)</span>
          <div className="text-sm text-indigo-900 mt-2">
            {distType === "normal" && <Katex math="f(x) = \frac{1}{\sigma\sqrt{2\pi}} e^{-\frac{(x-\mu)^2}{2\sigma^2}}" block />}
            {distType === "binomial" && <Katex math="P(X = k) = \binom{n}{k} p^k (1-p)^{n-k}" block />}
            {distType === "poisson" && <Katex math="P(X = k) = \frac{\lambda^k e^{-\lambda}}{k!}" block />}
            {distType === "exponential" && <Katex math="f(x) = \lambda e^{-\lambda x} \quad (x \ge 0)" block />}
            {distType === "uniform" && <Katex math="f(x) = \frac{1}{b - a} \quad (a \le x \le b)" block />}
          </div>
        </div>
      </aside>

      {/* Main visualization output viewport */}
      <section id="variables-visualization" className="lg:col-span-8 flex flex-col gap-6">
        <div id="visual-header" className="flex items-center justify-between">
          <h2 className="text-xl font-semibold text-slate-800 tracking-tight">几何曲线实时动力模拟器</h2>
          <div className="flex items-center gap-1.5 text-xs text-slate-400 bg-slate-50 border border-slate-100 py-1.5 px-3 rounded-full">
            <TrendingUp className="h-4 w-4 text-emerald-500 animate-pulse" />
            渲染计算帧率稳定
          </div>
        </div>

        {/* Dynamic Graphic Board */}
        <div className="bg-white border border-slate-100 rounded-2xl shadow-sm p-6 relative flex flex-col items-center justify-center min-h-[340px]">
          {["normal", "exponential", "uniform"].includes(distType) ? (
            /* Continuous distributions (SVG Paths) */
            <svg viewBox="0 0 600 240" className="w-full h-full text-slate-400 font-mono text-[10px] min-h-[220px]">
              {/* Grid Background lines */}
              <line x1="40" y1="200" x2="560" y2="200" stroke="#e2e8f0" strokeWidth="1" />
              <line x1="300" y1="40" x2="300" y2="200" stroke="#f1f5f9" strokeWidth="1" strokeDasharray="4" />

              {/* Guide arrows */}
              <path d="M 555 203 L 560 200 L 555 197 Z" fill="#94a3b8" />
              <path d="M 37 45 L 40 40 L 43 45 Z" fill="#94a3b8" />

              {/* Calculated dynamic path curve */}
              {pathD && (
                <motion.path
                  initial={{ pathLength: 0 }}
                  animate={{ pathLength: 1 }}
                  transition={{ duration: 0.5 }}
                  d={pathD}
                  fill="none"
                  stroke="#6366f1"
                  strokeWidth="3.5"
                />
              )}

              {/* Uniform shade details or peaks indicator */}
              {distType === "uniform" && (
                <rect
                  x={40 + ((uniA - -5) / 10) * 520}
                  y={200 - (1 / (uniB - uniA) / 1.0) * 160}
                  width={((uniB - uniA) / 10) * 520}
                  height={(1 / (uniB - uniA) / 1.0) * 160}
                  fill="#6366f1"
                  fillOpacity="0.08"
                  stroke="#6366f1"
                  strokeWidth="1"
                  strokeDasharray="2"
                />
              )}

              {/* Axis Labels */}
              {distType === "normal" && (
                <>
                  <text x="300" y="218" textAnchor="middle" className="fill-slate-600 font-bold">对称轴 μ = {mu.toFixed(1)}</text>
                  <text x="300" y="30" textAnchor="middle" className="fill-indigo-600">Peak = {(normalPDF(mu, mu, sigma)).toFixed(2)}</text>
                  <text x="550" y="215" textAnchor="end">x</text>
                  <text x="50" y="35" textAnchor="start">f(x)</text>
                </>
              )}

              {distType === "exponential" && (
                <>
                  <text x="300" y="218" textAnchor="middle" className="fill-slate-600 font-mono">期望值 E(X) = 1/λ = {(1/decay).toFixed(2)}</text>
                  <text x="40" y="30" textAnchor="start" className="fill-indigo-600">Peak(0) = {decay.toFixed(1)}</text>
                  <text x="550" y="215" textAnchor="end">x</text>
                </>
              )}

              {distType === "uniform" && (
                <>
                  <text x={40 + ((uniA - -5) / 10) * 520} y="218" textAnchor="middle" className="fill-indigo-600 font-semibold">a = {uniA}</text>
                  <text x={40 + ((uniB - -5) / 10) * 520} y="218" textAnchor="middle" className="fill-indigo-600 font-semibold">b = {uniB}</text>
                  <text x="300" y="30" textAnchor="middle" className="fill-indigo-700">高度 f(x) = {uniB !== uniA ? (1 / (uniB - uniA)).toFixed(3) : "inf"}</text>
                </>
              )}
            </svg>
          ) : (
            /* Discrete distributions (Interactive Bars) */
            <div className="w-full flex flex-col justify-between h-full min-h-[220px]">
              <div className="flex gap-1 items-end justify-center h-48 border-b border-slate-100 pb-1 mb-3">
                {discreteBars.map((bar, idx) => (
                  <div key={idx} className="flex-1 flex flex-col items-center justify-end h-full group select-none">
                    <span className="text-[9px] font-mono text-indigo-600 hidden group-hover:block transition-all mb-1 bg-indigo-50/80 px-1 rounded">
                      {(bar.empirical * 100).toFixed(1)}%
                    </span>
                    <div className="w-full bg-slate-50 rounded-t-sm hover:bg-slate-100 h-36 flex items-end">
                      <motion.div
                        animate={{ height: `${Math.min(100, bar.heightPercent)}%` }}
                        transition={{ type: "spring", stiffness: 100, damping: 15 }}
                        className="w-full bg-indigo-500 rounded-t-sm brightness-105"
                      />
                    </div>
                    <span className="text-[10px] text-slate-400 font-mono mt-1.5">{bar.label}</span>
                  </div>
                ))}
              </div>
              <p className="text-center text-xs text-slate-400 leading-normal font-sans">
                💡 指尖悬停至上方立柱，直观预览单点发生概率 $P(X=k)$
              </p>
            </div>
          )}
        </div>

        {/* Extra Information about selected Distribution */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="bg-white border border-slate-100 rounded-xl p-4 shadow-sm">
            <h4 className="text-xs font-bold text-slate-400 mb-2 uppercase">数学期望 E(X)</h4>
            <div className="text-2xl font-bold font-mono text-slate-800">
              {distType === "normal" && mu.toFixed(2)}
              {distType === "binomial" && (n * p).toFixed(2)}
              {distType === "poisson" && lambda.toFixed(2)}
              {distType === "exponential" && (1 / decay).toFixed(2)}
              {distType === "uniform" && ((uniA + uniB) / 2).toFixed(2)}
            </div>
            <div className="text-[10px] text-slate-400 mt-1">分布的均值位置（物理重心）</div>
          </div>

          <div className="bg-white border border-slate-100 rounded-xl p-4 shadow-sm">
            <h4 className="text-xs font-bold text-slate-400 mb-2 uppercase">数学方差 Var(X)</h4>
            <div className="text-2xl font-bold font-mono text-slate-800 font-semibold text-slate-800">
              {distType === "normal" && (sigma * sigma).toFixed(2)}
              {distType === "binomial" && (n * p * (1 - p)).toFixed(2)}
              {distType === "poisson" && lambda.toFixed(2)}
              {distType === "exponential" && (1 / (decay * decay)).toFixed(2)}
              {distType === "uniform" && (Math.pow(uniB - uniA, 2) / 12).toFixed(3)}
            </div>
            <div className="text-[10px] text-slate-400 mt-1">反映随机变量对于均值的离散情况</div>
          </div>

          <div className="bg-white border border-slate-100 rounded-xl p-4 shadow-sm">
            <h4 className="text-xs font-bold text-slate-400 mb-2 uppercase">典型适用领域</h4>
            <div className="text-sm font-sans font-medium text-indigo-600 truncate mt-1">
              {distType === "normal" && "高尔顿钉板、人类身高测量"}
              {distType === "binomial" && "合格率检测、选举民意调查"}
              {distType === "poisson" && "呼叫中心排队、交通十字路口"}
              {distType === "exponential" && "放射性粒子蜕变、机器寿限"}
              {distType === "uniform" && "抽签序号、计算机随机源数据"}
            </div>
            <div className="text-[10px] text-slate-400 mt-1.5">连接随机现象与现实生产力</div>
          </div>
        </div>

        {/* 知识导引 Knowledge Guide Module */}
        {(() => {
          const guide = (() => {
            switch (distType) {
              case "normal":
                return {
                  title: "正（高斯）态分布 - Normal Distribution",
                  formula: "f(x) = \\frac{1}{\\sigma\\sqrt{2\\pi}} e^{-\\frac{(x-\\mu)^2}{2\\sigma^2}}",
                  cumulative: "F(x) = \\frac{1}{2}\\left[1 + \\operatorname{erf}\\left(\\frac{x-\\mu}{\\sigma\\sqrt{2}}\\right)\\right]",
                  desc: "正态分布是概率论中最核心的连续随机分布。其概率密度曲线呈现经典的左右对称、中间单峰的钟形波。数学期望 μ 决定整个对称位置，标准差 σ 决定曲线的分散与陡峭态势。",
                  parameters: [
                    { label: "均值 μ", val: mu.toFixed(1), desc: "图形中心对称轴，此处概率密度最大且微积分一阶导数为零" },
                    { label: "标准差 σ", val: sigma.toFixed(1), desc: "控制分布的纵深胖瘦，σ越小则极端值概率越低，群体极度集中" }
                  ],
                  scenes: [
                    { title: "物理测量", value: "工业制造精度零件的随机误差、气象环境测力等自然指标误差值" },
                    { title: "数理学说", value: "均值漂移（Galton Board 钉板落球）、标准测试分数分布" },
                    { title: "极限纽带", value: "数万个微弱独立随机因子的叠加效用最终收敛于此（中心极限定理）" }
                  ],
                  keyPoint: "「3σ 黄金置信区」：处于 [μ-σ, μ+σ] 的事件占比 ~68.3%，处于 [μ-2σ, μ+2σ] 达到 ~95.4%，若超出 [μ-3σ, μ+3σ]（即仅 0.27% 发生概率）则称为典型极端偏群事件。"
                };
              case "binomial":
                return {
                  title: "二项分布 - Binomial Distribution",
                  formula: "P(X = k) = \\binom{n}{k} p^k (1-p)^{n-k}",
                  cumulative: "P(X \\le k) = \\sum_{i=0}^{k} \\binom{n}{i} p^i (1-p)^{n-i}",
                  desc: "二项分布是典型的离散分布，适用于度量“试验相互独立、单次唯有成功与失败两类出口、事件概率不随时空变迁”的典型多次随机投掷情况，是重复多次伯努利试验的累积概率分布。",
                  parameters: [
                    { label: "试验次数 n", val: n.toString(), desc: "彼此完全隔离、互不影响的前后试次上限，此参数定义了条形图柱数" },
                    { label: "成功概率 p", val: `${(p * 100).toFixed(0)}%`, desc: "单次判定抛掷成功的比例。p=0.5时具有完美左右对称，否则向单边倾斜" }
                  ],
                  scenes: [
                    { title: "质量监控", value: "随机抽取生产线上 100 件成品，恰有 2 件不合格的精密理论概率" },
                    { title: "医学实验", value: "为数十位患者提供特定疗效药剂，实际康复痊愈总人数的概率预测" },
                    { title: "线上投放", value: "推算投放的 1000 次广告轮播中，恰好触发点击数达到目标的成交推演" }
                  ],
                  keyPoint: "「大数逼近」：当试验总数 n 较大，且 p 均无极值（np、n(1-p) 均不小于 5）时，此波形可用均值为 np、方差为 np(1-p) 的高斯分布进行高效连续化逼近。"
                };
              case "poisson":
                return {
                  title: "泊松分布 - Poisson (Rare Event) Distribution",
                  formula: "P(X = k) = \\frac{\\lambda^k e^{-\\lambda}}{k!} \\quad (k = 0, 1, 2, \\dots)",
                  cumulative: "P(X \\le k) = e^{-\\lambda} \\sum_{i=0}^{k} \\frac{\\lambda^i}{i!}",
                  desc: "泊松分布主要刻画“极其孤立、各自独立的微小事件”在特定的时间流、特定的面积跨度或者容量基准内发生的「稀有发生总频次」。其核心特征是其均值和方差由于指数构造完全恒等。",
                  parameters: [
                    { label: "期望均值 λ", val: lambda.toString(), desc: "在该固定物理单位测算下的常规平均发生流，既是数学期望也是数理方差" }
                  ],
                  scenes: [
                    { title: "客流分析", value: "地铁服务网门在周一清晨 8:00 至 8:01 涌入总进站负荷客流量" },
                    { title: "通讯排队", value: "互联网高吞吐集群中，特定微秒级别内接受到瞬间请求并发频次" },
                    { title: "安全灾变", value: "某个繁忙的交通安全十字路口，每个年度随机经历的交通事故起数" }
                  ],
                  keyPoint: "「泊松定理」：泊松分布代表二项分布的极限特征（当试验数 n 非常巨大趋向无穷，且概率 p 极其趋向零，而 np = λ 不变时），故堪称大容量低概率测点的神器。"
                };
              case "exponential":
                return {
                  title: "指数分布 - Exponential Distribution",
                  formula: "f(x) = \\lambda e^{-\\lambda x} \\quad (x \\ge 0)",
                  cumulative: "F(x) = 1 - e^{-\\lambda x} \\quad (x \\ge 0)",
                  desc: "指数分布是刻画「等待间隔时长」的主流连续随机模型。常用于表现两个连续泊松过程事件发生的相距空位。其图形自零点最高值以负指数指数级地迅速下挫，呈现长尾结构。",
                  parameters: [
                    { label: "事件频次 λ", val: decay.toFixed(1), desc: "单位常数区间内的通常平均发生频次，λ 越高代表事件发生的越密集，等待间隔自然越短" }
                  ],
                  scenes: [
                    { title: "寿命测算", value: "某种新型高分子 LED 光学材料，在没有任何老化损耗下的天然生存总时数" },
                    { title: "业务等待", value: "高速收费站闸机通道前，相邻两辆进站货车驶入的时间相差秒数" },
                    { title: "原子衰变", value: "物理热室里的某种不饱和放射性同位素颗粒衰释出下一个高能光子的物理时长" }
                  ],
                  keyPoint: "「无记忆物理奇迹 (Memoryless)」：P(T > s+t | T > s) = P(T > t)。如果一盏灯泡的正常故障寿命符合指数分布，那么哪怕它顺利使用了 100 天，它在下一刻出故障的概率，仍然和它刚出厂的第一刻一模一样！"
                };
              default:
                return {
                  title: "均匀分布 - Continuous Uniform Distribution",
                  formula: "f(x) = \\frac{1}{b - a} \\quad (a \\le x \\le b)",
                  cumulative: "F(x) = \\begin{cases} 0 & x < a \\\\ \\frac{x-a}{b-a} & a \\le x \\le b \\\\ 1 & x > b \\end{cases}",
                  desc: "均匀分布代表在一个完全均质、没有任何倾向特例的有限区间上连续取值。在这条固定边界上的每一点其发生的概率密度全部高度一致，其外面发生的密度全部为零。",
                  parameters: [
                    { label: "区间下限 a", val: uniA.toFixed(1), desc: "均匀分布的区间左起点" },
                    { label: "区间上限 b", val: uniB.toFixed(1), desc: "均匀分布的区间满足终点。宽度 (b - a) 越宽，概率密度高度越平扁" }
                  ],
                  scenes: [
                    { title: "密码学真随机", value: "计算机算术逻辑单元（ALU）内部硬中断寄存器产生 0 至 1 的等概率精确伪随机源" },
                    { title: "信号转换量化", value: "连续模拟电子信号转为 8-Bit 离散数字时产生的舍入差，高度均匀分布" },
                    { title: "几何概型", value: "在一串长度固定为 L 的均匀管缆中，产生漏水破损点的物理长度分布" }
                  ],
                  keyPoint: "「混沌最大熵」：在给定上下限 [a, b] 限制条件下的所有连续随机变量分布中，均匀分布天然拥有最高的「信息熵 Entropy」，代表着最为极致的无倾向均等混沌状态。"
                };
            }
          })();

          return (
            <motion.div
              layout
              initial={{ opacity: 0, y: 15 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.4 }}
              className="bg-gradient-to-br from-indigo-50/20 via-slate-50/50 to-indigo-50/15 border border-slate-200/90 rounded-2xl p-6 shadow-sm mt-2"
            >
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-5 border-b border-slate-200/50 pb-4">
                <div className="flex items-center gap-2">
                  <span className="p-2 bg-indigo-50/80 rounded-lg text-indigo-600 border border-indigo-100/50">
                    <BookOpen className="h-5 w-5" />
                  </span>
                  <div>
                    <h3 className="text-base font-semibold text-slate-800">
                      学术知识导引
                    </h3>
                    <p className="text-xs text-slate-400 mt-0.5">
                      系统剖析正在演示的模型的深层数理骨架与现实映射
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-1.5 text-xs font-medium text-indigo-700 bg-indigo-50 px-3 py-1.5 rounded-lg border border-indigo-100/60 font-sans shadow-xs">
                  <GraduationCap className="h-4 w-4 text-indigo-500" />
                  {guide.title}
                </div>
              </div>

              {/* Grid block */}
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                
                {/* Formulas Left column */}
                <div className="lg:col-span-5 space-y-4">
                  <div className="bg-white border border-slate-100 rounded-xl p-4 shadow-2xs">
                    <span className="text-[10px] font-bold text-indigo-600 uppercase tracking-widest block mb-2 flex items-center gap-1">
                      <GraduationCap className="h-3.5 w-3.5 text-slate-400" />
                      概率公式 (PDF / PMF)
                    </span>
                    <Katex math={guide.formula} block />
                  </div>

                  <div className="bg-white border border-slate-100 rounded-xl p-4 shadow-2xs">
                    <span className="text-[10px] font-bold text-indigo-600 uppercase tracking-widest block mb-2 flex items-center gap-1">
                      <Compass className="h-3.5 w-3.5 text-slate-400" />
                      累积分布函数 (CDF)
                    </span>
                    <Katex math={guide.cumulative} block />
                  </div>
                </div>

                {/* Explanations and applications Right column */}
                <div className="lg:col-span-7 space-y-4">
                  
                  {/* General Concept Description */}
                  <div className="bg-slate-50/60 border border-slate-100 px-4 py-3 rounded-xl text-[13px] text-slate-600 leading-relaxed">
                    <span className="font-semibold text-indigo-900 block mb-1 flex items-center gap-1">
                      <FileText className="h-3.5 w-3.5 text-slate-400" />
                      分布概述
                    </span>
                    {guide.desc}
                  </div>

                  {/* Parameter Substituted values */}
                  <div className="space-y-2">
                    <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">
                      实时代入参数及意义
                    </span>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      {guide.parameters.map((p, pIdx) => (
                        <div key={pIdx} className="bg-white border border-slate-100 px-3 py-2 rounded-lg text-xs shadow-3xs">
                          <div className="flex justify-between items-center mb-1">
                            <span className="font-bold text-slate-700">{p.label}</span>
                            <span className="font-mono text-indigo-600 font-bold bg-indigo-50/80 px-1.5 py-0.5 rounded border border-indigo-100/50">
                              {p.val}
                            </span>
                          </div>
                          <span className="text-slate-400 text-[10px] leading-relaxed block">{p.desc}</span>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Applicability settings */}
                  <div className="space-y-2">
                    <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">
                      现实应用场景特征
                    </span>
                    <div className="space-y-1.5">
                      {guide.scenes.map((s, sIdx) => (
                        <div key={sIdx} className="bg-white/80 hover:bg-white border border-slate-100/80 p-2.5 rounded-lg text-xs leading-normal flex items-start gap-2 transition-all transition-colors">
                          <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-indigo-50 text-indigo-700 font-sans shrink-0 mt-0.5">
                            {s.title}
                          </span>
                          <span className="text-slate-600">{s.value}</span>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Key Point theorem info */}
                  <div className="bg-amber-50/50 border border-amber-100/40 px-4 py-3 rounded-xl text-[11px] text-amber-800 leading-relaxed font-sans shadow-2xs">
                    💡 <strong className="text-amber-900 font-bold">核心定律：</strong>
                    {guide.keyPoint}
                  </div>

                </div>

              </div>
            </motion.div>
          );
        })()}
      </section>

    </div>
  );
}
