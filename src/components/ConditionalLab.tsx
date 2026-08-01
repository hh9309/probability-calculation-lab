import { useState, useEffect, useRef } from "react";
import { Info, HelpCircle, Activity, Sparkles, AlertCircle } from "lucide-react";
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
        className={className || "overflow-x-auto w-full flex justify-center py-1.5"}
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

export default function ConditionalLab() {
  const [activeScenario, setActiveScenario] = useState<"medical" | "spam">("medical");

  // Medical scenario sliders in percent
  const [prevalence, setPrevalence] = useState<number>(1.2); // P(Disease) %
  const [sensitivity, setSensitivity] = useState<number>(98.0); // P(+ | Disease) %
  const [falsePositive, setFalsePositive] = useState<number>(5.0); // P(+ | Healthy) %

  // Spam scenario sliders
  const [spamPrior, setSpamPrior] = useState<number>(40.0); // P(Spam) %
  const [freqInSpam, setFreqInSpam] = useState<number>(85.0); // P("FREE" | Spam) %
  const [freqInHam, setFreqInHam] = useState<number>(12.0); // P("FREE" | Ham) %

  // Medical math outputs
  const prior = prevalence / 100;
  const sens = sensitivity / 100;
  const fp = falsePositive / 100;
  const priorHealthy = 1 - prior;

  // Total Positive test P(+)
  // P(+) = P(+|Disease)*P(Disease) + P(+|Healthy)*P(Healthy)
  const pPositive = (sens * prior) + (fp * priorHealthy);

  // Posterior P(Disease | +)
  // P(D|+) = P(+|D)*P(D) / P(+)
  const posteriorDisease = pPositive > 0 ? (sens * prior) / pPositive : 0;

  // Spam math outputs
  const pSpam = spamPrior / 100;
  const pHam = 1 - pSpam;
  const pWordSpam = freqInSpam / 100;
  const pWordHam = freqInHam / 100;

  // Total P("FREE")
  const pWord = (pWordSpam * pSpam) + (pWordHam * pHam);

  // Posterior P(Spam | "FREE") = P("FREE" | Spam)*P(Spam) / P("FREE")
  const posteriorSpam = pWord > 0 ? (pWordSpam * pSpam) / pWord : 0;

  return (
    <div id="conditional-container" className="grid grid-cols-1 lg:grid-cols-12 gap-8 h-full">
      {/* Parameters panel */}
      <div id="conditional-parameters" className="lg:col-span-4 bg-white/75 border border-slate-100 rounded-2xl p-6 shadow-sm flex flex-col justify-between">
        <div>
          <h2 className="text-xl font-sans font-medium text-slate-800 tracking-tight flex items-center gap-2 mb-4">
            <Activity className="h-5 w-5 text-indigo-500" />
            前验与贝叶斯推断
          </h2>
          <p className="text-sm text-slate-500 leading-relaxed mb-4">
            在已知某结果发生的条件下，推断其各种原因概率。贝叶斯定理是 AI 修正不确定性信念的核心骨架。
          </p>

          {/* Bayes Formula Card */}
          <div className="bg-gradient-to-br from-indigo-50/50 to-slate-50/70 border border-indigo-100/30 rounded-xl p-3.5 mb-5">
            <span className="text-[10px] font-bold text-indigo-600 font-mono tracking-wider block mb-1.5">
              THEORETICAL FORMULA / 贝叶斯核心公式
            </span>
            <div className="bg-white rounded-lg border border-slate-100 py-1 px-3 shadow-xs">
              <Katex math="P(A \mid B) = \frac{P(B \mid A)P(A)}{P(B)}" block />
            </div>
            <div className="text-[10px] text-slate-500 mt-2 space-y-1.5 leading-normal">
              <div className="flex items-center gap-2">
                <span className="font-semibold text-indigo-700 min-w-[50px]"><Katex math="P(A \mid B)" /></span>
                <span>• 在发生 B 时发生 A 的<strong>后验概率</strong></span>
              </div>
              <div className="flex items-center gap-2">
                <span className="font-semibold text-indigo-700 min-w-[50px]"><Katex math="P(B \mid A)" /></span>
                <span>• 在发生 A 时发生 B 的<strong>似然概率</strong> (Likelihood)</span>
              </div>
              <div className="flex items-center gap-2">
                <span className="font-semibold text-indigo-700 min-w-[50px]"><Katex math="P(A)" /></span>
                <span>• 没有任何背景信息时的<strong>先验概率</strong></span>
              </div>
            </div>
          </div>

          {/* Scenario Selector */}
          <div className="flex bg-slate-50 p-1 rounded-xl mb-6 border border-slate-100">
            <button
              onClick={() => setActiveScenario("medical")}
              className={`flex-1 py-2 text-xs font-semibold rounded-lg transition-all ${
                activeScenario === "medical"
                  ? "bg-white text-indigo-600 shadow-sm"
                  : "text-slate-500 hover:text-slate-700"
              }`}
            >
              🩺 罕见病医学筛查
            </button>
            <button
              onClick={() => setActiveScenario("spam")}
              className={`flex-1 py-2 text-xs font-semibold rounded-lg transition-all ${
                activeScenario === "spam"
                  ? "bg-white text-indigo-600 shadow-sm"
                  : "text-slate-500 hover:text-slate-700"
              }`}
            >
              📧 关键词垃圾邮件过滤
            </button>
          </div>

          {activeScenario === "medical" ? (
            <div className="flex flex-col gap-5">
              {/* S1. Disease Prevalence */}
              <div>
                <div className="flex justify-between items-center mb-1.5">
                  <span className="text-xs font-medium text-slate-600">人群患病率 P(患病)</span>
                  <span className="text-xs font-mono font-semibold bg-indigo-50 text-indigo-600 px-2 py-0.5 rounded-md">
                    {prevalence.toFixed(1)}%
                  </span>
                </div>
                <input
                  type="range"
                  min="0.1"
                  max="10.0"
                  step="0.1"
                  value={prevalence}
                  onChange={(e) => setPrevalence(Number(e.target.value))}
                  className="w-full accent-indigo-500 cursor-pointer"
                />
                <span className="text-[10px] text-slate-400 block mt-1">这对应着先验概率(Prior Probability)</span>
              </div>

              {/* S2. Sensitivity */}
              <div>
                <div className="flex justify-between items-center mb-1.5">
                  <span className="text-xs font-medium text-slate-600">检出敏感度 P(阳性 | 患病)</span>
                  <span className="text-xs font-mono font-semibold bg-indigo-50 text-indigo-600 px-2 py-0.5 rounded-md">
                    {sensitivity.toFixed(1)}%
                  </span>
                </div>
                <input
                  type="range"
                  min="70.0"
                  max="100.0"
                  step="0.5"
                  value={sensitivity}
                  onChange={(e) => setSensitivity(Number(e.target.value))}
                  className="w-full accent-indigo-500 cursor-pointer"
                />
                <span className="text-[10px] text-slate-400 block mt-1">即患病被检测出阳性的极似然(Likelihood)</span>
              </div>

              {/* S3. False Positive */}
              <div>
                <div className="flex justify-between items-center mb-1.5">
                  <span className="text-xs font-medium text-slate-600">误诊谎报率 P(阳性 | 健康)</span>
                  <span className="text-xs font-mono font-semibold bg-red-50 text-red-600 px-2 py-0.5 rounded-md">
                    {falsePositive.toFixed(1)}%
                  </span>
                </div>
                <input
                  type="range"
                  min="1.0"
                  max="25.0"
                  step="0.5"
                  value={falsePositive}
                  onChange={(e) => setFalsePositive(Number(e.target.value))}
                  className="w-full accent-indigo-500 cursor-pointer"
                />
                <span className="text-[10px] text-slate-400 block mt-1">即健康人出现假阳性的概率</span>
              </div>
            </div>
          ) : (
            <div className="flex flex-col gap-5">
              {/* Spam scenario parameters */}
              <div>
                <div className="flex justify-between items-center mb-1.5">
                  <span className="text-xs font-medium text-slate-600">垃圾邮件先验 P(垃圾)</span>
                  <span className="text-xs font-mono font-semibold bg-indigo-50 text-indigo-600 px-2 py-0.5 rounded-md">
                    {spamPrior.toFixed(1)}%
                  </span>
                </div>
                <input
                  type="range"
                  min="5.0"
                  max="90.0"
                  step="1.0"
                  value={spamPrior}
                  onChange={(e) => setSpamPrior(Number(e.target.value))}
                  className="w-full accent-indigo-500 cursor-pointer"
                />
              </div>

              <div>
                <div className="flex justify-between items-center mb-1.5">
                  <span className="text-xs font-medium text-slate-600">P("中奖/免费" | 垃圾)</span>
                  <span className="text-xs font-mono font-semibold bg-indigo-50 text-indigo-600 px-2 py-0.5 rounded-md">
                    {freqInSpam.toFixed(1)}%
                  </span>
                </div>
                <input
                  type="range"
                  min="40.0"
                  max="100.0"
                  step="1.0"
                  value={freqInSpam}
                  onChange={(e) => setFreqInSpam(Number(e.target.value))}
                  className="w-full accent-indigo-500 cursor-pointer"
                />
              </div>

              <div>
                <div className="flex justify-between items-center mb-1.5">
                  <span className="text-xs font-medium text-slate-600">P("中奖/免费" | 正常)</span>
                  <span className="text-xs font-mono font-semibold bg-red-50 text-red-600 px-2 py-0.5 rounded-md">
                    {freqInHam.toFixed(1)}%
                  </span>
                </div>
                <input
                  type="range"
                  min="1.0"
                  max="30.0"
                  step="1.0"
                  value={freqInHam}
                  onChange={(e) => setFreqInHam(Number(e.target.value))}
                  className="w-full accent-indigo-500 cursor-pointer"
                />
              </div>
            </div>
          )}
        </div>

        {/* Informative advice footer */}
        <div className="mt-6 bg-amber-50 rounded-xl p-3 border border-amber-200/50 flex gap-2">
          <AlertCircle className="h-5 w-5 text-amber-500 shrink-0 mt-0.5" />
          <div className="text-[10px] text-amber-800 leading-normal">
            <strong>贝叶斯悖论现象:</strong> 虽然诊断率极高，但是因为正常人群分母基数极大，最后的阳性患者真正得病的概率可能惊人得低。请拖动滑块仔细观察！
          </div>
        </div>
      </div>

      {/* Graphical outputs panel */}
      <div id="conditional-visuals" className="lg:col-span-8 flex flex-col gap-6">
        {/* Gauge card */}
        <div className="bg-white border border-slate-100 rounded-2xl p-6 shadow-sm flex flex-col md:flex-row gap-6 items-center">
          <div className="flex-1 text-center md:text-left h-full flex flex-col justify-between">
            <div>
              <span className="text-[10px] font-mono text-indigo-500 bg-indigo-50 font-semibold px-2 py-0.5 rounded-md uppercase tracking-wider">
                Bayesian Inference Result
              </span>
              <h3 className="text-2xl font-semibold text-slate-800 tracking-tight mt-2 mb-2">
                {activeScenario === "medical" ? "后验概率 P(患病 | 检测阳性)" : "后验概率 P(垃圾 | 发现关键词)"}
              </h3>
              <p className="text-xs text-slate-400 leading-relaxed max-w-sm mb-4">
                {activeScenario === "medical"
                  ? "在得知某人确实得到了阳性报告时，由于基准普遍率有限，其真实患病的可能结果如下："
                  : "当前检测邮件包含设定的“中奖/免费”敏感词时，由过滤器判定该邮件属于垃圾类别概率："}
              </p>
            </div>

            <div className="bg-slate-50 border border-slate-100 rounded-xl p-4 text-xs text-slate-500 leading-relaxed w-full">
              <span className="text-[10px] text-slate-400 block mb-1.5 font-semibold tracking-wide uppercase">
                {activeScenario === "medical" ? "实时后验概率公式代入" : "实时敏感词判定代入"}
              </span>
              <div className="bg-white rounded-lg border border-slate-100 p-2 shadow-xs">
                <Katex
                  math={
                    activeScenario === "medical"
                      ? `P(\\text{患病} \\mid +) = \\frac{${sens.toFixed(2)} \\times ${prior.toFixed(4)}}{${sens.toFixed(2)} \\times ${prior.toFixed(4)} + ${fp.toFixed(3)} \\times ${priorHealthy.toFixed(4)}} \\approx ${posteriorDisease.toFixed(4)}`
                      : `P(\\text{垃圾} \\mid \\text{"免费"}) = \\frac{${pWordSpam.toFixed(2)} \\times ${pSpam.toFixed(2)}}{${pWordSpam.toFixed(2)} \\times ${pSpam.toFixed(2)} + ${pWordHam.toFixed(2)} \\times ${pHam.toFixed(2)}} \\approx ${posteriorSpam.toFixed(4)}`
                  }
                  block
                />
              </div>
            </div>
          </div>

          <div className="w-56 h-56 shrink-0 relative flex items-center justify-center">
            {/* SVG circle gauge */}
            <svg className="w-full h-full transform -rotate-90">
              <circle
                cx="112"
                cy="112"
                r="80"
                className="stroke-slate-100"
                strokeWidth="12"
                fill="transparent"
              />
              <motion.circle
                cx="112"
                cy="112"
                r="80"
                className="stroke-indigo-500"
                strokeWidth="12"
                fill="transparent"
                strokeDasharray={2 * Math.PI * 80}
                animate={{
                  strokeDashoffset:
                    2 * Math.PI * 80 * (1 - (activeScenario === "medical" ? posteriorDisease : posteriorSpam))
                }}
                transition={{ type: "tween", duration: 0.5 }}
                strokeLinecap="round"
              />
            </svg>
            <div className="absolute text-center">
              <span className="text-4xl font-mono font-bold text-slate-800">
                {((activeScenario === "medical" ? posteriorDisease : posteriorSpam) * 100).toFixed(1)}%
              </span>
              <span className="text-[10px] text-slate-400 block mt-1">后验概率 P(A|B)</span>
            </div>
          </div>
        </div>

        {/* Populations/Venn Dot grid presentation of raw figures */}
        <div className="bg-white border border-slate-100 rounded-2xl p-6 shadow-sm">
          <h3 className="text-base font-semibold text-slate-800 mb-4">
            等比例微缩极其精准的 1,000 人群概率矩阵图 (Deterministic Grid)
          </h3>

          <div
            className="grid gap-1 mb-6 max-h-48 overflow-y-auto pr-1"
            style={{ gridTemplateColumns: "repeat(auto-fill, minmax(8px, 1fr))" }}
          >
            {(() => {
              // Precalculate deterministic counts out of 1000 dots
              const numPrior = activeScenario === "medical" ? prior : pSpam;
              const numSens = activeScenario === "medical" ? sens : pWordSpam;
              const numFp = activeScenario === "medical" ? fp : pWordHam;

              const totalDiseaseDots = Math.round(1000 * numPrior);
              const truePositives = Math.round(totalDiseaseDots * numSens);
              const falseNegatives = totalDiseaseDots - truePositives;

              const totalHealthyDots = 1000 - totalDiseaseDots;
              const falsePositives = Math.round(totalHealthyDots * numFp);
              const trueNegatives = totalHealthyDots - falsePositives;

              const dots: { type: "tp" | "fn" | "fp" | "tn" }[] = [];
              // Fill true positives (emerald)
              for (let i = 0; i < truePositives; i++) dots.push({ type: "tp" });
              // Fill false negatives (red)
              for (let i = 0; i < falseNegatives; i++) dots.push({ type: "fn" });
              // Fill false positives (amber)
              for (let i = 0; i < falsePositives; i++) dots.push({ type: "fp" });
              // Fill true negatives (grey)
              for (let i = 0; i < trueNegatives; i++) dots.push({ type: "tn" });

              return dots.map((dot, idx) => {
                let colorClass = "bg-slate-100";
                let titleText = "";
                if (dot.type === "tp") {
                  colorClass = "bg-emerald-500 shadow-[0_0_4px_rgba(16,185,129,0.4)]";
                  titleText = activeScenario === "medical" ? "真阳性得病者 (True Positive)" : "正常拦截的垃圾邮件 (True Positive)";
                } else if (dot.type === "fn") {
                  colorClass = "bg-rose-500 shadow-[0_0_4px_rgba(244,63,94,0.4)]";
                  titleText = activeScenario === "medical" ? "漏诊患者 (False Negative)" : "漏过的垃圾邮件 (False Negative)";
                } else if (dot.type === "fp") {
                  colorClass = "bg-amber-400 shadow-[0_0_4px_rgba(251,191,36,0.4)]";
                  titleText = activeScenario === "medical" ? "假阳性健康者 (False Positive)" : "被误杀的正常邮件 (False Positive)";
                } else {
                  colorClass = "bg-slate-200/60";
                  titleText = activeScenario === "medical" ? "健康常态 (True Negative)" : "安全着陆的正常邮件 (True Negative)";
                }

                return (
                  <motion.div
                    key={idx}
                    layoutId={`dot-${idx}`}
                    className={`w-2.5 h-2.5 rounded-sm ${colorClass} transition-colors duration-300 cursor-alias`}
                    title={titleText}
                    whileHover={{ scale: 1.5, zIndex: 10 }}
                  />
                );
              });
            })()}
          </div>

          {/* Color dictionary definitions */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 bg-slate-50 rounded-xl p-4 border border-slate-100 text-xs mb-6">
            <div className="flex items-center gap-2">
              <div className="w-3 h-3 rounded-full bg-emerald-500" />
              <div>
                <span className="font-semibold block text-slate-700">真阳性 / 得病确诊</span>
                <span className="text-[10px] font-mono text-slate-400">
                  约 {(1000 * prior * sens).toFixed(1)} 人
                </span>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <div className="w-3 h-3 rounded-full bg-amber-400" />
              <div>
                <span className="font-semibold block text-slate-700">假阳性 / 惊恐谎报</span>
                <span className="text-[10px] font-mono text-slate-400">
                  约 {(1000 * priorHealthy * fp).toFixed(1)} 人
                </span>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <div className="w-3 h-3 rounded-full bg-red-400" />
              <div>
                <span className="font-semibold block text-slate-700">假阴性 / 致命漏诊</span>
                <span className="text-[10px] font-mono text-slate-400">
                  约 {(1000 * prior * (1 - sens)).toFixed(1)} 人
                </span>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <div className="w-3 h-3 rounded-full bg-slate-200" />
              <div>
                <span className="font-semibold block text-slate-700">真阴性 / 真实健康</span>
                <span className="text-[10px] font-mono text-slate-400">
                  约 {(1000 * priorHealthy * (1 - fp)).toFixed(1)} 人
                </span>
              </div>
            </div>
          </div>

          {/* LaTeX Bayes Theorem Derivation Module */}
          <div className="bg-gradient-to-br from-indigo-50/40 via-white to-slate-50/60 border border-indigo-100/80 rounded-xl p-5 shadow-2xs">
            <div className="flex items-center gap-2 mb-3">
              <Sparkles className="h-4 w-4 text-indigo-600" />
              <h4 className="text-sm font-semibold text-slate-800">
                LaTeX 贝叶斯定理推导全过程 (Derivation Steps)
              </h4>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
              <div className="bg-white border border-slate-100 rounded-lg p-3 space-y-2">
                <span className="text-[10px] font-bold text-indigo-600 uppercase tracking-wider block">
                  步骤 1: 条件概率定义与乘法公式
                </span>
                <Katex math="P(A \cap B) = P(A \mid B) P(B) = P(B \mid A) P(A)" block />
                <span className="text-[10px] text-slate-400 block leading-tight">
                  联合概率可按不同条件次序展开，反映了事件双向依赖。
                </span>
              </div>

              <div className="bg-white border border-slate-100 rounded-lg p-3 space-y-2">
                <span className="text-[10px] font-bold text-indigo-600 uppercase tracking-wider block">
                  步骤 2: 移项推出贝叶斯基本式
                </span>
                <Katex math="P(A \mid B) = \frac{P(B \mid A) P(A)}{P(B)}" block />
                <span className="text-[10px] text-slate-400 block leading-tight">
                  将边际概率 P(B) 作为分母，实现由先验概率向后验概率的逆转。
                </span>
              </div>

              <div className="bg-white border border-slate-100 rounded-lg p-3 space-y-2">
                <span className="text-[10px] font-bold text-indigo-600 uppercase tracking-wider block">
                  步骤 3: 全概率公式展开分母
                </span>
                <Katex math="P(B) = P(B \mid A)P(A) + P(B \mid A^c)P(A^c)" block />
                <span className="text-[10px] text-slate-400 block leading-tight">
                  将总体边缘分布分解为“发生 A 时”与“未发生 A 时”的加权概率之和。
                </span>
              </div>

              <div className="bg-white border border-slate-100 rounded-lg p-3 space-y-2">
                <span className="text-[10px] font-bold text-indigo-600 uppercase tracking-wider block">
                  步骤 4: 完整展开式与实时代入
                </span>
                <Katex math="P(A \mid B) = \frac{P(B \mid A) P(A)}{P(B \mid A)P(A) + P(B \mid A^c)P(A^c)}" block />
                <span className="text-[10px] text-slate-400 block leading-tight">
                  包含所有条件因子的完整形态，直观揭示先验基率对最终结论的决定性影响。
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
