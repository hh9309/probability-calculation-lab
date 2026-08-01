import { useState, useEffect, useRef } from "react";
import { Calculator, Sparkles, TrendingUp, HelpCircle, BookOpen, GraduationCap, Compass, FileText, RotateCcw } from "lucide-react";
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
        className={className || "overflow-x-auto w-full flex justify-center py-1.5 bg-slate-50/50 rounded-lg p-1 border border-slate-100 text-xs md:text-[11.5px]"}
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

export default function CdfPdfCalculator() {
  // Distribution profile
  const [mean, setMean] = useState<number>(0);
  const [std, setStd] = useState<number>(1);

  // Interval bounds [lower, upper]
  const [a, setA] = useState<number>(-1.0);
  const [b, setB] = useState<number>(1.0);
  const [showOverlay, setShowOverlay] = useState<boolean>(false);

  // --- SVG drag & click interactive states & listeners ---
  const svgRef = useRef<SVGSVGElement | null>(null);
  const [dragging, setDragging] = useState<"a" | "b" | null>(null);

  // Reverse mapping from SVG coordinates to mathematical model domains [-4, 4]
  const unmapX = (svgX: number) => {
    const minX = -4;
    const maxX = 4;
    const range = width - paddingX * 2;
    const ratio = (svgX - paddingX) / range;
    const cx = minX + ratio * (maxX - minX);
    // Keep standard bound range matches between [-3.5, 3.5]
    return Math.min(3.5, Math.max(-3.5, cx));
  };

  useEffect(() => {
    if (!dragging) return;

    const handlePointerMove = (e: PointerEvent) => {
      if (!svgRef.current) return;
      const rect = svgRef.current.getBoundingClientRect();
      const clientX = e.clientX - rect.left;
      // Map window clientX to internal reference viewBox width (600)
      const svgX = (clientX / rect.width) * 600;
      const cx = unmapX(svgX);

      if (dragging === "a") {
        setA(Number(Math.min(b - 0.05, cx).toFixed(2)));
      } else if (dragging === "b") {
        setB(Number(Math.max(a + 0.05, cx).toFixed(2)));
      }
    };

    const handlePointerUp = () => {
      setDragging(null);
    };

    window.addEventListener("pointermove", handlePointerMove);
    window.addEventListener("pointerup", handlePointerUp, { once: true });

    return () => {
      window.removeEventListener("pointermove", handlePointerMove);
      window.removeEventListener("pointerup", handlePointerUp);
    };
  }, [dragging, a, b]);

  const handleSvgClick = (e: React.MouseEvent<SVGSVGElement>) => {
    if (dragging) return;
    if (!svgRef.current) return;
    
    const rect = svgRef.current.getBoundingClientRect();
    const clientX = e.clientX - rect.left;
    const svgX = (clientX / rect.width) * 600;
    const cx = unmapX(svgX);

    const distToA = Math.abs(cx - a);
    const distToB = Math.abs(cx - b);

    if (distToA < distToB) {
      setA(Number(Math.min(b - 0.05, cx).toFixed(2)));
    } else {
      setB(Number(Math.max(a + 0.05, cx).toFixed(2)));
    }
  };

  // Abramowitz & Stegun erf formula 7.1.26 for highly precise Normal CDF computation
  const erf = (x: number): number => {
    const a1 =  0.254829592;
    const a2 = -0.284496736;
    const a3 =  1.421413741;
    const a4 = -1.453152027;
    const a5 =  1.061405429;
    const p  =  0.3275911;

    const sign = x < 0 ? -1 : 1;
    const absX = Math.abs(x);

    const t = 1.0 / (1.0 + p * absX);
    const y = 1.0 - (((((a5 * t + a4) * t) + a3) * t + a2) * t + a1) * t * Math.exp(-absX * absX);

    return sign * y;
  };

  const cdfValue = (x: number): number => {
    return 0.5 * (1.0 + erf((x - mean) / (std * Math.sqrt(2))));
  };

  const pdfValue = (x: number): number => {
    return (1 / (std * Math.sqrt(2 * Math.PI))) * Math.exp(-0.5 * Math.pow((x - mean) / std, 2));
  };

  // Numerical calculations
  const Fa = cdfValue(a);
  const Fb = cdfValue(b);
  const intervalProb = Math.max(0, Fb - Fa);

  // Render variables mapping
  const width = 600;
  const height = 180;
  const paddingX = 40;
  const paddingY = 20;

  const mapX = (cx: number) => {
    const minX = -4;
    const maxX = 4;
    return paddingX + ((cx - minX) / (maxX - minX)) * (width - paddingX * 2);
  };

  const mapY_PDF = (cy: number) => {
    // Max PDF height scaled so that peak under std=0.5 fits
    const maxY = 0.85;
    return height - paddingY - (cy / maxY) * (height - paddingY * 2);
  };

  const mapY_CDF = (cy: number) => {
    return height - paddingY - cy * (height - paddingY * 2);
  };

  // Generate path points
  const pdfPoints: { x: number; y: number; cx: number }[] = [];
  const cdfPoints: { x: number; y: number; cx: number }[] = [];

  const minVal = -4;
  const maxVal = 4;
  const stepCount = 120;
  for (let i = 0; i <= stepCount; i++) {
    const cx = minVal + (i / stepCount) * (maxVal - minVal);
    pdfPoints.push({ x: mapX(cx), y: mapY_PDF(pdfValue(cx)), cx });
    cdfPoints.push({ x: mapX(cx), y: mapY_CDF(cdfValue(cx)), cx });
  }

  // Generate dynamic path strings
  const pdfPathD = `M ${pdfPoints[0].x} ${pdfPoints[0].y} ` + pdfPoints.slice(1).map(p => `L ${p.x} ${p.y}`).join(" ");
  const cdfPathD = `M ${cdfPoints[0].x} ${cdfPoints[0].y} ` + cdfPoints.slice(1).map(p => `L ${p.x} ${p.y}`).join(" ");

  // Shaded area points for [a, b] with a fixed number of segments for perfect Framer Motion path-morphing transitions
  const shadedPointsList: { x: number; y: number }[] = [];
  const shadedStepCount = 60;
  for (let i = 0; i <= shadedStepCount; i++) {
    const cx = a + (i / shadedStepCount) * (b - a);
    shadedPointsList.push({ x: mapX(cx), y: mapY_PDF(pdfValue(cx)) });
  }
  const startX = mapX(a);
  const startY = height - paddingY;
  const endX = mapX(b);
  const endY = height - paddingY;

  const shadedPathD = `M ${startX} ${startY} ` +
                      shadedPointsList.map(p => `L ${p.x} ${p.y}`).join(" ") +
                      ` L ${endX} ${endY} Z`;

  return (
    <div id="calculator-container" className="grid grid-cols-1 lg:grid-cols-12 gap-8 h-full">
      {/* Parameters Controls */}
      <aside id="calculator-sidebar" className="lg:col-span-4 bg-white/70 border border-slate-100 rounded-2xl p-6 shadow-sm flex flex-col justify-between">
        <div>
          <h2 className="text-xl font-sans font-medium text-slate-800 tracking-tight flex items-center gap-2 mb-4">
            <Calculator className="h-5 w-5 text-indigo-500" />
            CDF / PDF 概率定位器
          </h2>
          <p className="text-xs text-slate-500 leading-relaxed mb-6">
            任意连续随机变量概率的严密求解皆依赖于<strong>累积分布函数 F(x)</strong>（简称 CDF 视角）。这里我们将直接通过区间减法实现：
          </p>

          <div className="space-y-5">
            {/* Bound sliders */}
            <div>
              <div className="flex justify-between text-xs mb-1 bg-slate-50/50 p-2 rounded-lg border border-slate-100">
                <span className="text-slate-600 font-bold block">积分下限 (a)</span>
                <span className="text-indigo-600 font-mono font-bold">{a.toFixed(2)}</span>
              </div>
              <input
                type="range"
                min="-3.5"
                max={Math.min(3.5, b - 0.05)}
                step="0.05"
                value={a}
                onChange={(e) => setA(Number(e.target.value))}
                className="w-full h-1.5 bg-slate-200 rounded-lg appearance-none cursor-pointer accent-indigo-500"
              />
            </div>

            <div>
              <div className="flex justify-between text-xs mb-1 bg-slate-50/50 p-2 rounded-lg border border-slate-100">
                <span className="text-slate-600 font-bold block">积分上限 (b)</span>
                <span className="text-indigo-600 font-mono font-bold">{b.toFixed(2)}</span>
              </div>
              <input
                type="range"
                min={Math.max(-3.5, a + 0.05)}
                max="3.5"
                step="0.05"
                value={b}
                onChange={(e) => setB(Number(e.target.value))}
                className="w-full h-1.5 bg-slate-200 rounded-lg appearance-none cursor-pointer accent-indigo-500"
              />
            </div>

            <div className="border-t border-slate-100 pt-4">
              <h4 className="text-xs font-bold uppercase tracking-widest text-slate-400 mb-3">高斯参数微变设定</h4>
              <div className="grid grid-cols-2 gap-3">
                <div className="p-3 bg-slate-50 border border-slate-100 rounded-xl relative">
                  <span className="text-[10px] text-slate-400 block">均值 (μ)</span>
                  <input
                    type="number"
                    min="-2"
                    max="2"
                    step="0.1"
                    value={mean}
                    onChange={(e) => setMean(Number(e.target.value))}
                    className="w-full bg-transparent font-semibold font-mono text-slate-800 text-sm mt-1 focus:outline-none"
                  />
                </div>
                <div className="p-3 bg-slate-50 border border-slate-100 rounded-xl relative">
                  <span className="text-[10px] text-slate-400 block">标准差 (σ)</span>
                  <input
                    type="number"
                    min="0.4"
                    max="2.5"
                    step="0.1"
                    value={std}
                    onChange={(e) => setStd(Math.max(0.2, Number(e.target.value)))}
                    className="w-full bg-transparent font-semibold font-mono text-slate-800 text-sm mt-1 focus:outline-none"
                  />
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Math equation card */}
        <div className="bg-indigo-50/60 border border-indigo-100 rounded-xl p-3 mt-4">
          <div className="text-[10px] font-mono text-indigo-700 font-bold mb-1.5 uppercase tracking-wide">区间概率公式预览</div>
          <div className="text-[9px] text-indigo-900 leading-normal space-y-0.5 font-medium">
            <div className="overflow-x-auto overflow-y-hidden py-0.5 whitespace-nowrap scrollbar-none">
              <Katex math={`P(${a.toFixed(2)} < X < ${b.toFixed(2)}) = F(${b.toFixed(2)}) - F(${a.toFixed(2)})`} block={false} className="text-[9px] inline-block font-medium" />
            </div>
            <div className="overflow-x-auto overflow-y-hidden py-0.5 whitespace-nowrap scrollbar-none flex flex-wrap items-center gap-1">
              <Katex math={`= ${Fb.toFixed(4)} - ${Fa.toFixed(4)}`} block={false} className="text-[9px] inline-block font-medium" />
              <span className="font-sans font-black text-indigo-700 text-[9.5px]">= {(intervalProb * 100).toFixed(2)}%</span>
            </div>
          </div>
        </div>
      </aside>

      {/* Main visualization output */}
      <section id="calculator-visualization" className="lg:col-span-8 flex flex-col gap-6">
        {/* Dynamic header */}
        <div className="flex bg-white shadow-xl/5 border border-slate-100 rounded-2xl p-6 items-center gap-6">
          <div className="flex-1">
            <div className="flex items-center justify-between gap-3 mb-1">
              <span className="text-[10px] font-mono text-indigo-600 bg-indigo-100/50 font-bold px-2 py-0.5 rounded-md uppercase tracking-wider">
                Cumulative Area Statistics
              </span>
              <button
                id="btn-reset-range"
                onClick={() => {
                  setA(-1.0);
                  setB(1.0);
                }}
                className="flex items-center gap-1.5 text-[11px] font-sans font-medium text-slate-500 hover:text-indigo-600 hover:border-indigo-200 hover:bg-indigo-50/50 border border-slate-200 px-2.5 py-1 rounded-lg transition-all duration-300 cursor-pointer shadow-3xs"
                title="将积分区间重置为默认的 [-1.0, 1.0]"
              >
                <RotateCcw className="h-3 w-3" />
                重置区间 [-1, 1]
              </button>
            </div>
            <h3 className="text-3xl font-bold font-mono text-indigo-600 tabular-nums mt-1">{intervalProb.toFixed(5)}</h3>
            <p className="text-xs text-slate-500 mt-1 max-w-sm">
              即高斯曲线在区间 <span className="font-bold">[{a.toFixed(2)}, {b.toFixed(2)}]</span> 的阴影覆盖面积（概率积分）
            </p>
            <div className="w-full bg-slate-100 h-1.5 rounded-full mt-3 overflow-hidden">
              <motion.div
                initial={{ width: 0 }}
                animate={{ width: `${intervalProb * 100}%` }}
                className="h-full bg-indigo-500 rounded-full"
              />
            </div>
          </div>

          <div className="bg-slate-900 text-slate-300 p-4 rounded-xl shadow-md w-52 shrink-0">
            <span className="text-[10px] text-slate-500 font-bold block uppercase mb-1">分点概率函数高低</span>
            <div className="text-[11px] font-mono space-y-1">
              <div className="flex justify-between">
                <span>F(b = {b.toFixed(1)}) = </span>
                <span className="text-white font-bold">{Fb.toFixed(4)}</span>
              </div>
              <div className="flex justify-between border-b border-slate-800 pb-1 mb-1">
                <span>F(a = {a.toFixed(1)}) = </span>
                <span className="text-white font-bold">{Fa.toFixed(4)}</span>
              </div>
              <div className="flex justify-between text-indigo-400">
                <span>ΔF = 差距概率:</span>
                <span className="font-bold">{intervalProb.toFixed(4)}</span>
              </div>
            </div>
          </div>
        </div>

        {/* Dual coordinate graphs (PDF & CDF) */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {/* PDF Bell-curve Board */}
          <div className="bg-white border border-slate-100 rounded-2xl p-4 shadow-sm flex flex-col justify-between">
            <div className="flex items-start justify-between gap-4 mb-2">
              <div>
                <span className="text-[10px] font-mono font-bold text-slate-400 block uppercase text-left">
                  1. 概率密度几何投影 (PDF 面积视角)
                </span>
                <span className="text-xs text-slate-500 block text-left"><Katex math="P(a < X < b)" /> 表现为曲线下的几何积分面积</span>
              </div>
              <button
                id="btn-toggle-overlay"
                onClick={() => setShowOverlay(!showOverlay)}
                className={`flex items-center gap-1.2 text-[9.5px] font-sans font-medium px-2 py-0.5 rounded-md transition-all duration-300 shrink-0 border cursor-pointer ${
                  showOverlay
                    ? "bg-indigo-600 border-indigo-600 text-white shadow-xs hover:bg-indigo-700"
                    : "bg-slate-50 border-slate-200 text-slate-500 hover:text-indigo-600 hover:border-indigo-100 hover:bg-indigo-50/50"
                }`}
                title="叠加显示均值、中位数、众数参考线"
              >
                <Sparkles className={`h-2.5 w-2.5 ${showOverlay ? "animate-pulse text-yellow-300" : ""}`} />
                {showOverlay ? "隐藏叠加线" : "显示叠加线 (Overlay)"}
              </button>
            </div>

            <div className="h-44 relative bg-slate-50/50 rounded-xl overflow-hidden border border-slate-100/50 p-2">
              <svg
                ref={svgRef}
                viewBox="0 0 600 180"
                className="w-full h-full text-slate-400 font-mono text-[10px] select-none"
                onClick={handleSvgClick}
              >
                {/* Clickable background capture area to pick/snap boundaries */}
                <rect x="40" y="10" width="520" height="150" fill="transparent" className="cursor-pointer" />

                {/* Horizontal reference baseline */}
                <line x1="40" y1={height - paddingY} x2="560" y2={height - paddingY} stroke="#e2e8f0" strokeWidth="1" />

                {/* Shaded dynamic bound */}
                {shadedPathD && (
                  <motion.path
                    id="calculator-visualization"
                    d={shadedPathD}
                    fill={dragging ? "#4f46e5" : "#6366f1"}
                    fillOpacity={dragging ? 0.35 : 0.15}
                    className="pointer-events-auto cursor-pointer transition-colors transition-opacity duration-300"
                    whileHover={{ fillOpacity: 0.3, fill: "#4f46e5" }}
                    animate={{
                      d: shadedPathD,
                      fillOpacity: dragging ? 0.35 : 0.15,
                      fill: dragging ? "#4f46e5" : "#6366f1"
                    }}
                    transition={{
                      type: "spring",
                      stiffness: 250,
                      damping: 24,
                      mass: 0.5
                    }}
                  />
                )}

                {/* Real-time numerical area value displayed dynamically inside the shaded region */}
                {shadedPathD && (
                  <motion.g
                    className="pointer-events-none"
                    animate={{
                      opacity: (b - a) >= 0.15 ? 1 : 0,
                      scale: (b - a) >= 0.15 ? 1 : 0.5
                    }}
                    transition={{ type: "spring", stiffness: 300, damping: 25 }}
                  >
                    {/* A polished dark pill-badge overlapping the shaded integration space */}
                    <motion.rect
                      animate={{
                        x: mapX((a + b) / 2) - 34,
                        y: (mapY_PDF(pdfValue((a + b) / 2)) + (height - paddingY)) / 2 - 9,
                      }}
                      transition={{ type: "spring", stiffness: 250, damping: 24, mass: 0.5 }}
                      width="68"
                      height="18"
                      rx="9"
                      fill="#1e1b4b"
                      fillOpacity="0.85"
                    />
                    <motion.text
                      animate={{
                        x: mapX((a + b) / 2),
                        y: (mapY_PDF(pdfValue((a + b) / 2)) + (height - paddingY)) / 2 + 3,
                      }}
                      transition={{ type: "spring", stiffness: 250, damping: 24, mass: 0.5 }}
                      textAnchor="middle"
                      className="fill-white font-sans font-black text-[9px] select-none tracking-wide"
                    >
                      {intervalProb.toFixed(4)}
                    </motion.text>
                  </motion.g>
                )}

                {/* Dynamic Reference Line / Overlay for Mean, Median, Mode */}
                {!showOverlay ? (
                  <g className="pointer-events-none">
                    <motion.line
                      animate={{
                        x1: mapX(mean),
                        x2: mapX(mean)
                      }}
                      transition={{ type: "spring", stiffness: 300, damping: 25 }}
                      y1={15}
                      y2={height - paddingY}
                      stroke="#4f46e5"
                      strokeWidth="1.5"
                      strokeDasharray="3 3"
                      className="opacity-60"
                    />
                    <motion.circle
                      animate={{
                        cx: mapX(mean)
                      }}
                      transition={{ type: "spring", stiffness: 300, damping: 25 }}
                      cy={15}
                      r="3.5"
                      fill="#4f46e5"
                      className="opacity-70"
                    />
                    <motion.text
                      animate={{
                        x: mapX(mean)
                      }}
                      transition={{ type: "spring", stiffness: 300, damping: 25 }}
                      y={10}
                      textAnchor="middle"
                      className="fill-indigo-600 font-sans font-extrabold text-[8px] select-none"
                    >
                      μ = {mean.toFixed(2)}
                    </motion.text>
                  </g>
                ) : (
                  <g className="pointer-events-none">
                    {/* Mode Line (Solid Emerald) at the peak */}
                    <motion.line
                      initial={{ scaleY: 0 }}
                      animate={{
                        x1: mapX(mean),
                        x2: mapX(mean),
                        scaleY: 1
                      }}
                      transition={{ type: "spring", stiffness: 280, damping: 22 }}
                      y1={mapY_PDF(pdfValue(mean))}
                      y2={height - paddingY}
                      stroke="#10b981"
                      strokeWidth="2"
                      style={{ transformOrigin: `0 ${height - paddingY}px` }}
                    />
                    {/* Median Line (Dashed Pink/Fuchsia) in middle */}
                    <motion.line
                      initial={{ scaleY: 0 }}
                      animate={{
                        x1: mapX(mean),
                        x2: mapX(mean),
                        scaleY: 1
                      }}
                      transition={{ type: "spring", stiffness: 260, damping: 24, delay: 0.08 }}
                      y1={(mapY_PDF(pdfValue(mean)) + 15) / 2}
                      y2={height - paddingY}
                      stroke="#ec4899"
                      strokeWidth="1.8"
                      strokeDasharray="4 2"
                      style={{ transformOrigin: `0 ${height - paddingY}px` }}
                    />
                    {/* Mean Line (Dash-dot Indigo) at full height */}
                    <motion.line
                      initial={{ scaleY: 0 }}
                      animate={{
                        x1: mapX(mean),
                        x2: mapX(mean),
                        scaleY: 1
                      }}
                      transition={{ type: "spring", stiffness: 240, damping: 26, delay: 0.16 }}
                      y1={15}
                      y2={height - paddingY}
                      stroke="#6366f1"
                      strokeWidth="1.5"
                      strokeDasharray="6 2 2 2"
                      style={{ transformOrigin: `0 ${height - paddingY}px` }}
                    />

                    {/* Mode (众数) Indicator circle & Label at the peak */}
                    <g>
                      <motion.circle
                        animate={{ cx: mapX(mean) }}
                        cy={mapY_PDF(pdfValue(mean))}
                        r="3.5"
                        fill="#10b981"
                      />
                      <motion.text
                        animate={{ x: mapX(mean) + 8 }}
                        y={mapY_PDF(pdfValue(mean)) + 3}
                        textAnchor="start"
                        className="fill-emerald-600 font-sans font-bold text-[8.5px] select-none shadow-3xs"
                      >
                        众数 (Mode) = {mean.toFixed(2)}
                      </motion.text>
                    </g>

                    {/* Median (中位数) Indicator circle & Label in middle */}
                    <g>
                      <motion.circle
                        animate={{ cx: mapX(mean) }}
                        cy={(mapY_PDF(pdfValue(mean)) + 15) / 2}
                        r="3.5"
                        fill="#ec4899"
                      />
                      <motion.text
                        animate={{ x: mapX(mean) - 8 }}
                        y={(mapY_PDF(pdfValue(mean)) + 15) / 2 + 3}
                        textAnchor="end"
                        className="fill-pink-600 font-sans font-bold text-[8.5px] select-none shadow-3xs"
                      >
                        中位数 (Median) = {mean.toFixed(2)}
                      </motion.text>
                    </g>

                    {/* Mean (均值) Indicator circle & Label at the top */}
                    <g>
                      <motion.circle
                        animate={{ cx: mapX(mean) }}
                        cy={15}
                        r="3.5"
                        fill="#6366f1"
                      />
                      <motion.text
                        animate={{ x: mapX(mean) + 8 }}
                        y={18}
                        textAnchor="start"
                        className="fill-indigo-600 font-sans font-bold text-[8.5px] select-none shadow-3xs"
                      >
                        均值 (Mean) = {mean.toFixed(2)}
                      </motion.text>
                    </g>
                  </g>
                )}

                {/* Main continuous path curve */}
                {pdfPathD && (
                  <path d={pdfPathD} fill="none" stroke="#6366f1" strokeWidth="2.5" className="pointer-events-none" />
                )}

                {/* Interactive Drag Handle 'a' */}
                <g
                  className="cursor-ew-resize group select-none"
                  onPointerDown={(e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    setDragging("a");
                  }}
                >
                  {/* Glowing background line trace */}
                  <line
                    x1={mapX(a)}
                    y1={height - paddingY}
                    x2={mapX(a)}
                    y2={mapY_PDF(pdfValue(a))}
                    stroke="#ef4444"
                    strokeWidth="4"
                    strokeOpacity="0.25"
                    className="opacity-0 group-hover:opacity-100 transition-opacity"
                  />
                  {/* Dotted indicator line */}
                  <line
                    x1={mapX(a)}
                    y1={height - paddingY}
                    x2={mapX(a)}
                    y2={mapY_PDF(pdfValue(a))}
                    stroke="#ef4444"
                    strokeWidth="1.5"
                    strokeDasharray="2"
                  />
                  {/* Wide mouse event capture padding */}
                  <rect
                    x={mapX(a) - 16}
                    y={Math.min(mapY_PDF(pdfValue(a)), height - paddingY) - 10}
                    width="32"
                    height={Math.max(30, (height - paddingY) - mapY_PDF(pdfValue(a)) + 20)}
                    fill="transparent"
                  />
                  {/* Tactile indicator handle knob */}
                  <circle
                    cx={mapX(a)}
                    cy={mapY_PDF(pdfValue(a))}
                    r={dragging === "a" ? "7.5" : "5.5"}
                    fill="#ef4444"
                    stroke="#ffffff"
                    strokeWidth="2"
                    className="transition-all group-hover:fill-rose-600 shadow-xs"
                  />
                  {/* Pop up coordinate label */}
                  <text
                    x={mapX(a)}
                    y={mapY_PDF(pdfValue(a)) - 10}
                    textAnchor="middle"
                    className="fill-rose-600 font-sans font-bold text-[9px] pointer-events-none drop-shadow-xs"
                  >
                    a = {a.toFixed(2)}
                  </text>
                </g>

                {/* Interactive Drag Handle 'b' */}
                <g
                  className="cursor-ew-resize group select-none"
                  onPointerDown={(e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    setDragging("b");
                  }}
                >
                  {/* Glowing background line trace */}
                  <line
                    x1={mapX(b)}
                    y1={height - paddingY}
                    x2={mapX(b)}
                    y2={mapY_PDF(pdfValue(b))}
                    stroke="#10b981"
                    strokeWidth="4"
                    strokeOpacity="0.25"
                    className="opacity-0 group-hover:opacity-100 transition-opacity"
                  />
                  {/* Dotted indicator line */}
                  <line
                    x1={mapX(b)}
                    y1={height - paddingY}
                    x2={mapX(b)}
                    y2={mapY_PDF(pdfValue(b))}
                    stroke="#10b981"
                    strokeWidth="1.5"
                    strokeDasharray="2"
                  />
                  {/* Wide mouse event capture padding */}
                  <rect
                    x={mapX(b) - 16}
                    y={Math.min(mapY_PDF(pdfValue(b)), height - paddingY) - 10}
                    width="32"
                    height={Math.max(30, (height - paddingY) - mapY_PDF(pdfValue(b)) + 20)}
                    fill="transparent"
                  />
                  {/* Tactile indicator handle knob */}
                  <circle
                    cx={mapX(b)}
                    cy={mapY_PDF(pdfValue(b))}
                    r={dragging === "b" ? "7.5" : "5.5"}
                    fill="#10b981"
                    stroke="#ffffff"
                    strokeWidth="2"
                    className="transition-all group-hover:fill-emerald-600 shadow-xs"
                  />
                  {/* Pop up coordinate label */}
                  <text
                    x={mapX(b)}
                    y={mapY_PDF(pdfValue(b)) - 10}
                    textAnchor="middle"
                    className="fill-emerald-600 font-sans font-bold text-[9px] pointer-events-none drop-shadow-xs"
                  >
                    b = {b.toFixed(2)}
                  </text>
                </g>

                {/* Horizontal Baseline Static Labels */}
                <text x={mapX(a)} y={height - 5} textAnchor="middle" className="fill-red-500 font-bold select-none">a</text>
                <text x={mapX(b)} y={height - 5} textAnchor="middle" className="fill-red-500 font-bold select-none">b</text>
              </svg>
            </div>
          </div>

          {/* CDF S-curve Board */}
          <div className="bg-white border border-slate-100 rounded-2xl p-4 shadow-sm flex flex-col justify-between">
            <div>
              <span className="text-[10px] font-mono font-bold text-slate-400 block uppercase">
                2. 累积分布跨度差距 (CDF 高度视角)
              </span>
              <span className="text-xs text-slate-500 block mb-2"><Katex math="P(a < X < b)" /> 对应为 <Katex math="F(b)" /> 与 <Katex math="F(a)" /> 瞬时高度落差</span>
            </div>

            <div className="h-44 relative bg-slate-50/50 rounded-xl overflow-hidden border border-slate-100/50 p-2">
              <svg viewBox="0 0 600 180" className="w-full h-full text-slate-400 font-mono text-[10px]">
                {/* References */}
                <line x1="40" y1={height - paddingY} x2="560" y2={height - paddingY} stroke="#e2e8f0" strokeWidth="1" />
                <line x1="40" y1={paddingY} x2="560" y2={paddingY} stroke="#f1f5f9" strokeWidth="1" strokeDasharray="4" />

                {/* Dynamic Reference Line for Mean (μ) */}
                <g className="pointer-events-none">
                  <motion.line
                    animate={{
                      x1: mapX(mean),
                      x2: mapX(mean)
                    }}
                    transition={{ type: "spring", stiffness: 300, damping: 25 }}
                    y1={15}
                    y2={height - paddingY}
                    stroke="#4f46e5"
                    strokeWidth="1.5"
                    strokeDasharray="3 3"
                    className="opacity-40"
                  />
                  <motion.circle
                    animate={{
                      cx: mapX(mean),
                      cy: mapY_CDF(0.5)
                    }}
                    transition={{ type: "spring", stiffness: 300, damping: 25 }}
                    r="3.5"
                    fill="#4f46e5"
                    className="opacity-60"
                  />
                  <motion.text
                    animate={{
                      x: mapX(mean)
                    }}
                    transition={{ type: "spring", stiffness: 300, damping: 25 }}
                    y={10}
                    textAnchor="middle"
                    className="fill-indigo-600 font-sans font-extrabold text-[8px] select-none"
                  >
                    μ = {mean.toFixed(2)}
                  </motion.text>
                </g>

                {/* S curve path */}
                {cdfPathD && (
                   <path d={cdfPathD} fill="none" stroke="#6366f1" strokeWidth="2.5" />
                )}

                {/* Indicators of high value */}
                <line x1={mapX(a)} y1={height - paddingY} x2={mapX(a)} y2={mapY_CDF(Fa)} stroke="#a1a1aa" strokeWidth="1" strokeDasharray="3" />
                <line x1={mapX(b)} y1={height - paddingY} x2={mapX(b)} y2={mapY_CDF(Fb)} stroke="#a1a1aa" strokeWidth="1" strokeDasharray="3" />

                {/* Draw brackets for delta */}
                <path
                  d={`M ${mapX(b) + 8} ${mapY_CDF(Fb)} L ${mapX(b) + 16} ${mapY_CDF(Fb)} L ${mapX(b) + 16} ${mapY_CDF(Fa)} L ${mapX(b) + 8} ${mapY_CDF(Fa)}`}
                  fill="none"
                  stroke="#ef4444"
                  strokeWidth="1.5"
                />

                <text x={mapX(b) + 24} y={(mapY_CDF(Fb) + mapY_CDF(Fa)) / 2 + 3} textAnchor="start" className="fill-red-500 font-bold">ΔF</text>
              </svg>
            </div>
          </div>
        </div>

        {/* Dynamic Balance & Proportion Dashboard */}
        <motion.div
          initial={{ opacity: 0, y: 15 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4 }}
          className="bg-white border border-slate-200/80 rounded-2xl p-6 shadow-sm flex flex-col gap-6"
        >
          {/* Section Header */}
          <div className="flex items-center justify-between border-b border-slate-100 pb-4">
            <div className="flex items-center gap-2">
              <span className="p-2 bg-indigo-50 text-indigo-600 rounded-xl">
                <TrendingUp className="h-5 w-5" />
              </span>
              <div>
                <h3 className="text-sm font-bold text-slate-800">
                  ⚖️ 区间对称天平与比例分配仪表盘
                </h3>
                <p className="text-[11px] text-slate-400">
                  联动高斯对称性校验：双尾对称力学天平、三分比例积分圈与高维置信区间比测
                </p>
              </div>
            </div>
            
            {/* Realtime symmetry banner */}
            <div className="flex items-center gap-1.5 font-sans">
              {Math.abs(Fa - (1 - Fb)) < 0.015 ? (
                <span className="text-[10px] font-bold text-emerald-700 bg-emerald-50 border border-emerald-100 rounded-md px-2 py-0.5 flex items-center gap-1 shadow-3xs">
                  ✨ 完美对称 (Symmetric)
                </span>
              ) : (
                <span className="text-[10px] font-bold text-slate-500 bg-slate-50 border border-slate-100 rounded-md px-2 py-0.5">
                  左右尾偏离度: {Math.abs(Fa - (1 - Fb)).toFixed(3)}
                </span>
              )}
            </div>
          </div>

          {/* Three-column Dashboard Grid */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            
            {/* Unit 1: Donut Chart / Proportion breakdown */}
            <div className="bg-slate-50/50 rounded-xl p-4 border border-slate-100 flex flex-col items-center justify-between min-h-[190px]">
              <div className="w-full text-center">
                <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">
                  1. 三分概率累积圈 (Donut Partition)
                </span>
              </div>

              {/* Advanced SVG radial rings */}
              <div className="relative w-28 h-28 flex items-center justify-center my-2">
                <svg viewBox="0 0 100 100" className="w-full h-full transform -rotate-90">
                  {/* Gray background track */}
                  <circle
                    cx="50"
                    cy="50"
                    r="40"
                    fill="transparent"
                    stroke="#f1f5f9"
                    strokeWidth="8"
                  />
                  {/* Left tail loop (red-500) */}
                  <motion.circle
                    cx="50"
                    cy="50"
                    r="40"
                    fill="transparent"
                    stroke="#ef4444"
                    strokeWidth="8"
                    strokeDasharray="251.327"
                    animate={{
                      strokeDashoffset: 251.327 * (1 - Fa)
                    }}
                    transition={{ type: "spring", stiffness: 80, damping: 20 }}
                  />
                  {/* Mid active interval path (indigo-500) */}
                  <motion.circle
                    cx="50"
                    cy="50"
                    r="40"
                    fill="transparent"
                    stroke="#6366f1"
                    strokeWidth="8"
                    strokeDasharray="251.327"
                    animate={{
                      strokeDashoffset: 251.327 * (1 - intervalProb),
                      transform: `rotate(${Fa * 360}deg)`
                    }}
                    style={{ transformOrigin: "50px 50px" }}
                    transition={{ type: "spring", stiffness: 80, damping: 20 }}
                  />
                  {/* Right tail loop (emerald-500) */}
                  <motion.circle
                    cx="50"
                    cy="50"
                    r="40"
                    fill="transparent"
                    stroke="#10b981"
                    strokeWidth="8"
                    strokeDasharray="251.327"
                    animate={{
                      strokeDashoffset: 251.327 * (1 - Math.max(0, 1 - Fb)),
                      transform: `rotate(${Fb * 360}deg)`
                    }}
                    style={{ transformOrigin: "50px 50px" }}
                    transition={{ type: "spring", stiffness: 80, damping: 20 }}
                  />
                </svg>

                {/* Inner score label */}
                <div className="absolute text-center flex flex-col items-center">
                  <span className="text-lg font-black font-mono text-indigo-600 leading-none">
                    {(intervalProb * 100).toFixed(1)}%
                  </span>
                  <span className="text-[8px] text-slate-400 mt-0.5 font-sans">当前区间</span>
                </div>
              </div>

              {/* Quick mini indicators */}
              <div className="w-full grid grid-cols-3 text-center gap-1 font-mono text-[9px] text-slate-500 pt-1 border-t border-slate-100/50">
                <div className="text-rose-500">
                  <span className="block font-sans text-[8px] text-slate-400"><Katex math="P(X < a)" /></span>
                  <strong>{(Fa * 100).toFixed(1)}%</strong>
                </div>
                <div className="text-indigo-600 border-x border-slate-100">
                  <span className="block font-sans text-[8px] text-slate-400"><Katex math="P(a \sim b)" /></span>
                  <strong>{(intervalProb * 100).toFixed(1)}%</strong>
                </div>
                <div className="text-emerald-500">
                  <span className="block font-sans text-[8px] text-slate-400"><Katex math="P(X > b)" /></span>
                  <strong>{(Math.max(0, 1 - Fb) * 100).toFixed(1)}%</strong>
                </div>
              </div>
            </div>

            {/* Unit 2: Interactive SVG Balance Scales */}
            <div className="bg-slate-50/50 rounded-xl p-4 border border-slate-100 flex flex-col items-center justify-between min-h-[190px]">
              <div className="w-full text-center">
                <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">
                  2. 双尾对称力学天平 (Tail Balance)
                </span>
              </div>

              {/* Dynamic Interactive SVG balance */}
              <div className="w-full h-24 relative flex items-center justify-center my-1 select-none">
                <svg viewBox="0 0 200 100" className="w-full h-full overflow-visible">
                  {/* Central Pillar Base (triangle) */}
                  <polygon points="100,50 92,90 108,90" fill="#475569" />
                  <circle cx="100" cy="50" r="4.5" fill="#1e293b" />

                  {/* Tilting main beam scale bar */}
                  <motion.g
                    animate={{ rotate: Math.min(28, Math.max(-28, (Fa - (1 - Fb)) * 60)) }}
                    transition={{ type: "spring", stiffness: 120, damping: 14 }}
                    style={{ transformOrigin: "100px 50px" }}
                  >
                    {/* The horizontal bar */}
                    <line x1="30" y1="50" x2="170" y2="50" stroke="#4a5568" strokeWidth="3" />
                    
                    {/* Hanging Ring notches */}
                    <circle cx="30" cy="50" r="2.5" fill="#718096" />
                    <circle cx="170" cy="50" r="2.5" fill="#718096" />

                    {/* Hangers and dishes that remain VERTICAL (by counter-rotating by -tiltAngle) */}
                    {/* Left Hanger and Pan */}
                    <motion.g
                      animate={{
                        x: 30,
                        y: 50,
                        rotate: -Math.min(28, Math.max(-28, (Fa - (1 - Fb)) * 60))
                      }}
                      transition={{ type: "spring", stiffness: 120, damping: 14 }}
                      style={{ transformOrigin: "0px 0px" }}
                    >
                      {/* Left strings */}
                      <line x1="0" y1="0" x2="-12" y2="28" stroke="#cbd5e1" strokeWidth="1" />
                      <line x1="0" y1="0" x2="12" y2="28" stroke="#cbd5e1" strokeWidth="1" />
                      {/* Left Cup plate */}
                      <path d="M -15 28 L 15 28 C 12 38 -12 38 -15 28 Z" fill="#ef4444" fillOpacity="0.8" />
                      <circle cx="0" cy="33" r="3" fill="#ffffff" className="opacity-40" />
                    </motion.g>

                    {/* Right Hanger and Pan */}
                    <motion.g
                      animate={{
                        x: 170,
                        y: 50,
                        rotate: -Math.min(28, Math.max(-28, (Fa - (1 - Fb)) * 60))
                      }}
                      transition={{ type: "spring", stiffness: 120, damping: 14 }}
                      style={{ transformOrigin: "0px 0px" }}
                    >
                      {/* Right strings */}
                      <line x1="0" y1="0" x2="-12" y2="28" stroke="#cbd5e1" strokeWidth="1" />
                      <line x1="0" y1="0" x2="12" y2="28" stroke="#cbd5e1" strokeWidth="1" />
                      {/* Right Cup plate */}
                      <path d="M -15 28 L 15 28 C 12 38 -12 38 -15 28 Z" fill="#10b981" fillOpacity="0.8" />
                      <circle cx="0" cy="33" r="3" fill="#ffffff" className="opacity-40" />
                    </motion.g>
                  </motion.g>
                </svg>
              </div>

              {/* Status footer for balance */}
              <div className="text-center font-sans text-[10px] text-slate-500">
                {Math.abs(Fa - (1 - Fb)) < 0.02 ? (
                  <span className="text-emerald-600 font-bold block">⚖️ 双侧尾部概率质量完美平衡</span>
                ) : Fa > (1 - Fb) ? (
                  <span className="text-rose-600 font-bold block">↙️ 区间偏右：左尾重达 {(Fa * 100).toFixed(1)}%</span>
                ) : (
                  <span className="text-emerald-600 font-semibold block">↘️ 区间偏左：右尾重达 {((1 - Fb) * 100).toFixed(1)}%</span>
                )}
              </div>
            </div>

            {/* Unit 3: Three Sigma Calibration Range checklist */}
            <div className="bg-slate-50/50 rounded-xl p-4 border border-slate-100 flex flex-col justify-between min-h-[190px]">
              <div className="w-full text-center mb-1">
                <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">
                  3. 经典高斯三倍标准差法则
                </span>
              </div>

              {/* Rows matching standard bounds */}
              <div className="flex-1 flex flex-col justify-center gap-1.5">
                
                {/* 1 Sigma */}
                <div className={`p-1.5 rounded-lg border text-[10px] transition-all flex items-center justify-between ${
                  (Math.abs(a - (mean - std)) < 0.15 && Math.abs(b - (mean + std)) < 0.15)
                    ? "bg-indigo-50 border-indigo-200 text-indigo-900 font-bold" 
                    : (Math.abs(a - (mean - std)) < 0.4 && Math.abs(b - (mean + std)) < 0.4)
                      ? "bg-amber-50/70 border-amber-100 text-amber-900" 
                      : "bg-white border-transparent text-slate-600"
                }`}>
                  <div className="flex flex-col">
                    <span className="font-semibold text-[10.5px]">1σ 校验置信</span>
                    <span className="text-[8.5px] text-slate-400 font-mono">
                      [{ (mean - std).toFixed(1) }, { (mean + std).toFixed(1) }] (≈68.3%)
                    </span>
                  </div>
                  <div>
                    {(Math.abs(a - (mean - std)) < 0.15 && Math.abs(b - (mean + std)) < 0.15) ? (
                      <span className="text-[8px] bg-indigo-600 text-white rounded px-1.5 py-0.5">完美定盘</span>
                    ) : (Math.abs(a - (mean - std)) < 0.4 && Math.abs(b - (mean + std)) < 0.4) ? (
                      <span className="text-[8px] bg-amber-500 text-white rounded px-1 py-0.5 animate-pulse">正在逼近</span>
                    ) : (
                      <span className="text-[8px] bg-slate-100 text-slate-400 rounded px-1 py-0.5">未触发</span>
                    )}
                  </div>
                </div>

                {/* 2 Sigma */}
                <div className={`p-1.5 rounded-lg border text-[10px] transition-all flex items-center justify-between ${
                  (Math.abs(a - (mean - 2*std)) < 0.15 && Math.abs(b - (mean + 2*std)) < 0.15)
                    ? "bg-indigo-50 border-indigo-200 text-indigo-900 font-bold"
                    : (Math.abs(a - (mean - 2*std)) < 0.4 && Math.abs(b - (mean + 2*std)) < 0.4)
                      ? "bg-amber-50/70 border-amber-100 text-amber-900" 
                      : "bg-white border-transparent text-slate-600"
                }`}>
                  <div className="flex flex-col">
                    <span className="font-semibold text-[10.5px]">2σ 试验置信</span>
                    <span className="text-[8.5px] text-slate-400 font-mono">
                      [{ (mean - 2*std).toFixed(1) }, { (mean + 2*std).toFixed(1) }] (≈95.5%)
                    </span>
                  </div>
                  <div>
                    {(Math.abs(a - (mean - 2*std)) < 0.15 && Math.abs(b - (mean + 2*std)) < 0.15) ? (
                      <span className="text-[8px] bg-indigo-600 text-white rounded px-1.5 py-0.5">完美定盘</span>
                    ) : (Math.abs(a - (mean - 2*std)) < 0.4 && Math.abs(b - (mean + 2*std)) < 0.4) ? (
                      <span className="text-[8px] bg-amber-500 text-white rounded px-1 py-0.5 animate-pulse">正在逼近</span>
                    ) : (
                      <span className="text-[8px] bg-slate-100 text-slate-400 rounded px-1 py-0.5">未触发</span>
                    )}
                  </div>
                </div>

                {/* 3 Sigma */}
                <div className={`p-1.5 rounded-lg border text-[10px] transition-all flex items-center justify-between ${
                  (Math.abs(a - (mean - 3*std)) < 0.15 && Math.abs(b - (mean + 3*std)) < 0.15)
                    ? "bg-indigo-50 border-indigo-200 text-indigo-900 font-bold" 
                    : (Math.abs(a - (mean - 3*std)) < 0.4 && Math.abs(b - (mean + 3*std)) < 0.4)
                      ? "bg-amber-50/70 border-amber-100 text-amber-900" 
                      : "bg-white border-transparent text-slate-600"
                }`}>
                  <div className="flex flex-col">
                    <span className="font-semibold text-[10.5px]">3σ 极限置信</span>
                    <span className="text-[8.5px] text-slate-400 font-mono">
                      [{ (mean - 3*std).toFixed(1) }, { (mean + 3*std).toFixed(1) }] (≈99.7%)
                    </span>
                  </div>
                  <div>
                    {(Math.abs(a - (mean - 3*std)) < 0.15 && Math.abs(b - (mean + 3*std)) < 0.15) ? (
                      <span className="text-[8px] bg-indigo-600 text-white rounded px-1.5 py-0.5">完美定盘</span>
                    ) : (Math.abs(a - (mean - 3*std)) < 0.4 && Math.abs(b - (mean + 3*std)) < 0.4) ? (
                      <span className="text-[8px] bg-amber-500 text-white rounded px-1 py-0.5 animate-pulse">正在逼近</span>
                    ) : (
                      <span className="text-[8px] bg-slate-100 text-slate-400 rounded px-1 py-0.5">未触发</span>
                    )}
                  </div>
                </div>

              </div>
              
              {/* Active match status description */}
              <div className="text-center text-[9px] text-slate-400 font-sans border-t border-slate-100/50 pt-1">
                {(Math.abs(a - (mean - std)) < 0.15 && Math.abs(b - (mean + std)) < 0.15) || 
                 (Math.abs(a - (mean - 2*std)) < 0.15 && Math.abs(b - (mean + 2*std)) < 0.15) || 
                 (Math.abs(a - (mean - 3*std)) < 0.15 && Math.abs(b - (mean + 3*std)) < 0.15) ? (
                  <span className="text-indigo-600 font-semibold animation-pulse">🎯 指标精确契合正态标准差极限！</span>
                ) : (
                  <span>📊 调整下限 a 或上限 b 激活波动校验</span>
                )}
              </div>
            </div>

          </div>

          {/* Three-segment high contrast partition percentage progress bar */}
          <div className="flex flex-col gap-1 w-full bg-slate-50 border border-slate-100 rounded-xl p-3">
            <span className="text-[9px] font-mono font-bold text-slate-400 uppercase tracking-widest block">
              整体概率空间分配率 (100% Split Progress)
            </span>
            <div className="w-full bg-slate-200 h-3 rounded-full overflow-hidden flex shadow-2xs">
              {/* Left tail */}
              <motion.div
                animate={{ width: `${Fa * 100}%` }}
                className="bg-rose-500 h-full relative group transition-all"
                title={`左尾覆盖: ${(Fa * 100).toFixed(2)}%`}
              />
              {/* Mid slider interval */}
              <motion.div
                animate={{ width: `${intervalProb * 100}%` }}
                className="bg-indigo-500 h-full relative group transition-all"
                title={`区间覆盖: ${(intervalProb * 100).toFixed(2)}%`}
              />
              {/* Right tail */}
              <motion.div
                animate={{ width: `${Math.max(0, 1 - Fb) * 100}%` }}
                className="bg-emerald-500 h-full relative group transition-all"
                title={`右尾覆盖: ${(Math.max(0, 1 - Fb) * 100).toFixed(2)}%`}
              />
            </div>
            <div className="flex justify-between text-[9px] font-sans text-slate-400 mt-1 uppercase">
              <span className="text-rose-600 font-bold">左尾: {(Fa * 100).toFixed(1)}%</span>
              <span className="text-indigo-600 font-black">当前指定计算区间: {(intervalProb * 100).toFixed(1)}%</span>
              <span className="text-emerald-600 font-bold">右尾: {((Math.max(0, 1 - Fb)) * 100).toFixed(1)}%</span>
            </div>
          </div>
        </motion.div>

        {/* 知识导引 Knowledge Guide Module */}
        <motion.div
          layout
          initial={{ opacity: 0, y: 15 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4 }}
          className="bg-gradient-to-br from-indigo-50/20 via-slate-50/50 to-indigo-50/15 border border-slate-200/90 rounded-2xl p-6 shadow-sm"
        >
          {/* Header */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-5 border-b border-slate-200/50 pb-4">
            <div className="flex items-center gap-2">
              <span className="p-2 bg-indigo-50/80 rounded-lg text-indigo-600 border border-indigo-100/50">
                <BookOpen className="h-5 w-5" />
              </span>
              <div>
                <h3 className="text-base font-semibold text-slate-800">
                  概率积分与累积分布知识导引
                </h3>
                <p className="text-xs text-slate-400 mt-0.5">
                  深度解析 PDF 曲线面积积分与 CDF 高度差的数理底蕴
                </p>
              </div>
            </div>
            <div className="flex items-center gap-1.5 text-xs font-medium text-indigo-700 bg-indigo-50 px-3 py-1.5 rounded-lg border border-indigo-100/60 font-sans shadow-xs">
              <GraduationCap className="h-4 w-4 text-indigo-500" />
              高斯连续积分计算理论机制
            </div>
          </div>

          {/* Grid Layout */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            
            {/* Left Column: Equations */}
            <div className="lg:col-span-5 space-y-4">
              <div className="bg-white border border-slate-100 rounded-xl p-4 shadow-2xs">
                <span className="text-[10px] font-bold text-indigo-600 uppercase tracking-widest block mb-1 flex items-center gap-1">
                  <FileText className="h-3.5 w-3.5 text-slate-400" />
                  概率密度函数 (PDF)
                </span>
                <Katex math="f(x) = \frac{1}{\sigma\sqrt{2\pi}} e^{-\frac{(x-\mu)^2}{2\sigma^2}}" block className="overflow-x-auto w-full flex justify-center py-1 bg-slate-50/50 rounded-lg p-1 border border-slate-100 text-[10.5px]" />
                <p className="text-[10px] text-slate-400 mt-1.5 leading-normal">
                  代表点旁边的概率密集程度，曲线下的总面积严格等于 1。
                </p>
              </div>

              <div className="bg-white border border-slate-100 rounded-xl p-4 shadow-2xs">
                <span className="text-[10px] font-bold text-indigo-600 uppercase tracking-widest block mb-1 flex items-center gap-1">
                  <Compass className="h-3.5 w-3.5 text-slate-400" />
                  累积分布函数 (CDF)
                </span>
                <Katex math="F(x) = P(X \le x) = \int_{-\infty}^{x} f(t) \,dt" block className="overflow-x-auto w-full flex justify-center py-1 bg-slate-50/50 rounded-lg p-1 border border-slate-100 text-[10.5px]" />
                <p className="text-[10px] text-slate-400 mt-1.5 leading-normal">
                  代表随机变量小于或等于当前点时累积的总概率，其值域为 [0, 1]。
                </p>
              </div>

              <div className="bg-white border border-slate-100 rounded-xl p-4 shadow-2xs">
                <span className="text-[10px] font-bold text-indigo-600 uppercase tracking-widest block mb-1 flex items-center gap-1">
                  <Calculator className="h-3.5 w-3.5 text-slate-400" />
                  区间概率关系 (牛顿-莱布尼茨公式)
                </span>
                <Katex math="P(a < X < b) = \int_{a}^{b} f(x) \,dx = F(b) - F(a)" block className="overflow-x-auto w-full flex justify-center py-1 bg-slate-50/50 rounded-lg p-1 border border-slate-100 text-[10.5px]" />
              </div>
            </div>

            {/* Right Column: Concepts and Scenarios */}
            <div className="lg:col-span-7 space-y-4">
              
              {/* Core explanation */}
              <div className="bg-slate-50/60 border border-slate-100 px-4 py-3 rounded-xl text-[13px] text-slate-600 leading-relaxed">
                <span className="font-semibold text-indigo-900 block mb-1">
                  🤔 PDF 积分面积 ＝ CDF 高度落差？
                </span>
                在观察左侧图表时，你可以看到<strong>红色区间阴影的几何投影面积</strong>（图1）与<strong>CDF函数的瞬时向上跳跃高度</strong>（图2中的 ΔF）在数学上完全一致。
                这是因为累积概率本质上就是概率密度在轴上的连续累积积分。因此，通过已经预先积分好的 CDF 函数，我们仅需要简单的减法 <code className="bg-slate-100 px-1 py-0.5 rounded font-mono text-indigo-600 font-bold">F(b) - F(a)</code>，就免去了当场解算复杂连续微积分的代数折磨。
              </div>

              {/* Dynamic Applied Parameters */}
              <div className="space-y-2">
                <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">
                  当前微变参数对积分状态的影响
                </span>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  <div className="bg-white border border-slate-100 px-3 py-2 rounded-lg text-xs shadow-3xs">
                    <div className="flex justify-between items-center mb-1">
                      <span className="font-bold text-slate-700">均值 μ = {mean}</span>
                    </div>
                    <span className="text-slate-400 text-[10px] block leading-relaxed">
                      将整条对称的高斯密度的波峰往{mean >= 0 ? "右" : "左"}平移。若均值极大（或极小），则原有积分区间将移至极端死角。
                    </span>
                  </div>
                  <div className="bg-white border border-slate-100 px-3 py-2 rounded-lg text-xs shadow-3xs">
                    <div className="flex justify-between items-center mb-1">
                      <span className="font-bold text-slate-700">标准差 σ = {std}</span>
                    </div>
                    <span className="text-slate-400 text-[10px] block leading-relaxed">
                      决定分布的胖瘦。{std < 1 ? "σ 较小时曲线极度尖锐，这导致中间区间稍微变动时会导致积分面积产生剧烈突跳。" : "σ 较大时则趋于平坦匀称。"}
                    </span>
                  </div>
                </div>
              </div>

              {/* Real World Applications */}
              <div className="space-y-2">
                <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">
                  典型的区间概率应用场景
                </span>
                <div className="space-y-1.5 text-xs">
                  <div className="bg-white border border-slate-100 p-2.5 rounded-lg leading-normal flex items-start gap-2">
                    <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-indigo-50 text-indigo-700 font-sans shrink-0 mt-0.5">
                      量化风险 VaR
                    </span>
                    <span className="text-slate-600">
                      通过设定的最大亏损分位点上限，代入高斯 CDF 函数推断在特定高置信水平（如 95% 或 99%）下该资产正常交易日的极限暴露值。
                    </span>
                  </div>
                  <div className="bg-white border border-slate-100 p-2.5 rounded-lg leading-normal flex items-start gap-2">
                    <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-indigo-50 text-indigo-700 font-sans shrink-0 mt-0.5">
                      工业制造公差
                    </span>
                    <span className="text-slate-600">
                      生产特定直径不等的工业轴承时，外切直径合格公差区间处于 <code className="bg-slate-50 border border-slate-100 rounded px-1 text-slate-500 font-mono">[a, b]</code> 的轴承占比即代表着该机器能够维持正常运转的整机综合合格率。
                    </span>
                  </div>
                </div>
              </div>

            </div>

          </div>
        </motion.div>
      </section>
    </div>
  );
}
