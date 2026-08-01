import { useState, useEffect, useRef } from "react";
import { Sparkles, Play, Pause, RotateCcw, BrainCircuit, MessageSquare, Send, CheckCircle2, CloudLightning, Settings, Key, Eye, EyeOff, Cpu, Check, AlertCircle, X, ShieldAlert } from "lucide-react";
import ReactMarkdown from "react-markdown";
import { motion } from "motion/react";

export default function AiInsightLab() {
  const [activeSubTab, setActiveSubTab] = useState<"montecarlo" | "detector" | "chat">("montecarlo");

  // --- Sub module 1: Monte Carlo Pi Estimation ---
  const [totalDarts, setTotalDarts] = useState<number>(0);
  const [insideDarts, setInsideDarts] = useState<number>(0);
  const [isSimulating, setIsSimulating] = useState<boolean>(false);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const animationRef = useRef<number | null>(null);

  const drawDartOnCanvas = (x: number, y: number, isInside: boolean) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    // Map [0, 1] coordinates to canvas width/height
    const canvasX = x * canvas.width;
    const canvasY = y * canvas.height;

    ctx.beginPath();
    ctx.arc(canvasX, canvasY, 1.8, 0, 2 * Math.PI);
    ctx.fillStyle = isInside ? "#10b981" : "#3b82f6"; // emerald for inside, blue for outside
    ctx.fill();
  };

  const throwDartsBatch = () => {
    let currentInside = 0;
    let currentTotal = 150; // batch size to speed up

    for (let i = 0; i < currentTotal; i++) {
      const x = Math.random();
      const y = Math.random();
      const distance = x*x + y*y;
      const isInside = distance <= 1;

      if (isInside) currentInside++;
      drawDartOnCanvas(x, y, isInside);
    }

    setInsideDarts(prev => prev + currentInside);
    setTotalDarts(prev => prev + currentTotal);
  };

  useEffect(() => {
    if (!isSimulating) {
      if (animationRef.current) cancelAnimationFrame(animationRef.current);
      return;
    }

    const run = () => {
      throwDartsBatch();
      animationRef.current = requestAnimationFrame(run);
    };

    animationRef.current = requestAnimationFrame(run);

    return () => {
      if (animationRef.current) cancelAnimationFrame(animationRef.current);
    };
  }, [isSimulating]);

  const resetMonteCarlo = () => {
    setIsSimulating(false);
    setTotalDarts(0);
    setInsideDarts(0);
    const canvas = canvasRef.current;
    if (canvas) {
      const ctx = canvas.getContext("2d");
      if (ctx) {
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        // Draw the circular boundary guide
        ctx.beginPath();
        ctx.arc(0, canvas.height, canvas.width, 0, Math.PI * 2);
        ctx.strokeStyle = "rgba(99, 102, 241, 0.15)";
        ctx.lineWidth = 2;
        ctx.stroke();
      }
    }
  };

  // Initialize canvas circular arc outline once loaded
  useEffect(() => {
    resetMonteCarlo();
  }, [canvasRef]);

  const estimatedPi = totalDarts > 0 ? (insideDarts / totalDarts) * 4 : 0;

  // --- Sub module 2: AI Distribution Fit / Recognition ---
  const [dataPointsText, setDataPointsText] = useState<string>("3.4, 4.1, 2.9, 3.8, 5.2, 4.7, 3.1, 4.0, 3.5, 4.2");
  const [scenarioText, setScenarioText] = useState<string>("我们在商店中测量包装巧克力的误差，额定是4盎司，测得一批巧克力的实际重量分布如上。请问最适合拟合巧克力的物理概率模型是什么？");
  const [isAnalyzing, setIsAnalyzing] = useState<boolean>(false);
  const [aiAnalysisResult, setAiAnalysisResult] = useState<{
    success: boolean;
    distribution: string;
    parameters: any;
    analysis: string;
  } | null>(null);

  // --- LLM configuration settings saved in localStorage ---
  const [showSettings, setShowSettings] = useState<boolean>(false);
  const [apiKey, setApiKey] = useState<string>(() => localStorage.getItem("problab_ai_key") || "");
  const [selectedModel, setSelectedModel] = useState<"gemini" | "deepseek">(
    () => (localStorage.getItem("problab_ai_model") as "gemini" | "deepseek") || "gemini"
  );
  const [customApiUrl, setCustomApiUrl] = useState<string>(() => localStorage.getItem("problab_ai_url") || "");
  
  // Temporary state for settings form inputs before confirmation
  const [tempApiKey, setTempApiKey] = useState<string>(apiKey);
  const [tempModel, setTempModel] = useState<"gemini" | "deepseek">(selectedModel);
  const [tempUrl, setTempUrl] = useState<string>(customApiUrl);
  const [showKey, setShowKey] = useState<boolean>(false);

  // Synchronize temp state to active whenever settings popover matches
  useEffect(() => {
    if (showSettings) {
      setTempApiKey(apiKey);
      setTempModel(selectedModel);
      setTempUrl(customApiUrl);
    }
  }, [showSettings, apiKey, selectedModel, customApiUrl]);

  const saveLlmSettings = (key: string, model: "gemini" | "deepseek", url: string) => {
    const trimmedKey = key.trim();
    const trimmedUrl = url.trim();
    localStorage.setItem("problab_ai_key", trimmedKey);
    localStorage.setItem("problab_ai_model", model);
    localStorage.setItem("problab_ai_url", trimmedUrl);
    setApiKey(trimmedKey);
    setSelectedModel(model);
    setCustomApiUrl(trimmedUrl);
    setShowSettings(false);
  };

  // Helper: cleans Markdown blocks wrapped in API outputs
  const cleanJsonText = (raw: string): string => {
    let text = raw.trim();
    if (text.startsWith("```json")) {
      text = text.substring(7);
    } else if (text.startsWith("```")) {
      text = text.substring(3);
    }
    if (text.endsWith("```")) {
      text = text.substring(0, text.length - 3);
    }
    return text.trim();
  };

  const extractJson = (raw: string) => {
    const clean = cleanJsonText(raw);
    try {
      return JSON.parse(clean);
    } catch (e) {
      // Regexp fallback for matching braces in imperfect model formats
      const pattern = /\{[\s\S]*\}/;
      const match = clean.match(pattern);
      if (match) {
        try {
          return JSON.parse(match[0]);
        } catch (e2) {
          console.error("Sub-parsing braces JSON mismatch: ", e2);
        }
      }
      throw new Error(`无法正常将大模型返回解析为JSON结构。原始返回内容：${raw.substring(0, 100)}...`);
    }
  };

  // Browser Client calling Google Gemini API or DeepSeek API for dataset distribution recommendation
  const callClientModelAnalyze = async (dataPoints: number[], desc: string) => {
    const prompt = `You are a world-class probability theory and mathematical statistics professor (Probability Lab AI).
The user wants to analyze a dataset or a scenario outline:
---
Dataset or description: ${desc || JSON.stringify(dataPoints)}
---

Please analyze this input and complete the following:
1. Identify which common probability distribution fits this best (e.g. Normal, Binomial, Poisson, Exponential, Uniform, Geometric etc.).
2. Estimate or guess reasonable parameters for this distribution (e.g., mean, standard deviation, lambda, n, p etc.) based on the empirical data or context.
3. Provide a beautiful and engaging mathematical analysis in Markdown. Detail:
   - Why this distribution was chosen (and any historical/academic support).
   - The concrete real-world mechanism/background.
   - The PDF or PMF formula in LaTeX and how to use it in practice.
   - A friendly suggestion on how to design a simulation in this ProbLab.

Return the result purely in JSON matching this TypeScript structure:
{
  "recommendedDistribution": "分布的中文名称 (例如: 正态分布, 泊松分布)",
  "estimatedParameters": { "mu": 12.5, "sigma": 3.1 },
  "markdownAnalysis": "Rich markdown tutorial string with LaTeX formulas"
}
Please return ONLY the JSON string. Do NOT wrap in Markdown code blocks like \`\`\`json.`;

    if (selectedModel === "gemini") {
      const url = customApiUrl
        ? `${customApiUrl.replace(/\/+$/, "")}/v1beta/models/gemini-2.5-flash:generateContent?key=${apiKey}`
        : `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${apiKey}`;

      const response = await fetch(url, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          contents: [{ parts: [{ text: prompt }] }],
          generationConfig: {
            responseMimeType: "application/json"
          }
        })
      });

      if (!response.ok) {
        const errText = await response.text();
        throw new Error(`Google Gemini 接口服务异常: ${response.status} - ${errText}`);
      }

      const data = await response.json();
      const rawText = data.candidates?.[0]?.content?.parts?.[0]?.text;
      if (!rawText) throw new Error("Gemini 2.5 Flash 没有返回有效分析。");

      const parsed = extractJson(rawText);
      return {
        success: true,
        distribution: parsed.recommendedDistribution || parsed.recommended_distribution || "未知分布",
        parameters: parsed.estimatedParameters || parsed.estimated_parameters || {},
        analysis: parsed.markdownAnalysis || parsed.markdown_analysis || rawText
      };
    } else {
      // DeepSeek API or compatible OpenRouter endpoint
      const endpoint = customApiUrl ? customApiUrl : "https://api.deepseek.com/chat/completions";
      const response = await fetch(endpoint, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Authorization": `Bearer ${apiKey}`
        },
        body: JSON.stringify({
          model: "deepseek-v4-pro",
          messages: [
            {
              role: "system",
              content: "You are a world-class probability theory professor. You must return a single parseable JSON object matching this schema: { \"recommendedDistribution\": \"分布名称\", \"estimatedParameters\": {}, \"markdownAnalysis\": \"详细Markdown解析\" }. Do not wrap in markdown code blocks, do not write conversational text outside JSON. Output only valid JSON."
            },
            {
              role: "user",
              content: prompt
            }
          ]
        })
      });

      if (!response.ok) {
        const errText = await response.text();
        throw new Error(`DeepSeek V4 Pro 接口服务异常: ${response.status} - ${errText}`);
      }

      const data = await response.json();
      const rawText = data.choices?.[0]?.message?.content;
      if (!rawText) throw new Error("DeepSeek V4 Pro 没有返回有效内容。");

      const reasoning = data.choices?.[0]?.message?.reasoning_content;
      const parsed = extractJson(rawText);

      let analysis = parsed.markdownAnalysis || parsed.markdown_analysis || rawText;
      if (reasoning) {
        analysis = `> **💡 DeepSeek V4 Pro 思考特征：**\n>\n` + reasoning.split('\n').map((line: string) => `> ${line}`).join('\n') + `\n\n---\n\n` + analysis;
      }

      return {
        success: true,
        distribution: parsed.recommendedDistribution || parsed.recommended_distribution || "未知分布",
        parameters: parsed.estimatedParameters || parsed.estimated_parameters || {},
        analysis: analysis
      };
    }
  };

  const analyzeDataset = async () => {
    setIsAnalyzing(true);
    setAiAnalysisResult(null);
    try {
      const pArr = dataPointsText.split(",").map(v => Number(v.trim())).filter(v => !isNaN(v));
      
      if (apiKey) {
        // Direct browser model api call
        const clientResult = await callClientModelAnalyze(pArr, scenarioText);
        setAiAnalysisResult(clientResult);
      } else {
        // Fallback to Server Proxy logic
        const res = await fetch("/api/gemini/analyze", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            dataPoints: pArr,
            description: scenarioText
          })
        });
        const data = await res.json();
        
        if (data.success === false && window.location.hostname !== "localhost" && window.location.hostname !== "127.0.0.1") {
          // GitHub pages static site warning fallback
          setAiAnalysisResult({
            success: false,
            distribution: "未配置 API 秘钥",
            parameters: {},
            analysis: `### ⚠️ 未配置本浏览器直连 API-Key\n当前项目正处于静态浏览器运行环境。为了能够让您独立发起高能大模型对话：\n\n#### ⚙️ 极速呼出设置：\n1. 请点击左侧边栏「**AI 概率洞察实验室**」标题右侧的 **⚙️ 设置小齿轮** 图标。\n2. 手动输入您的 **Gemini/DeepSeek API-Key** 密钥。\n3. 点击选择指定版本大模型并点击确认，即可在前端直接向大模型发起推导数据！`
          });
        } else {
          setAiAnalysisResult(data);
        }
      }
    } catch (e: any) {
      console.error(e);
      setAiAnalysisResult({
        success: false,
        distribution: "API 解析出错",
        parameters: {},
        analysis: `### ❌ 大模型交互遇到错误\n\n**错误代码 / 信息：**\n\`${e.message || e}\`\n\n**修正自助流程：**\n1. 请检查您的 API-Key 配置是否正确，对应的大模型余额充足。（如果是深思/OpenRouter）\n2. 检查网络访问代理是否可顺畅请求海外 API。\n3. 可通过 **⚙️ 齿轮图标** 按需配置正确的自定义代理 Endpoint 中继节点。`
      });
    } finally {
      setIsAnalyzing(false);
    }
  };

  // --- Sub module 3: Chat with AI Probability Professor ---
  const [chatMessages, setChatMessages] = useState<{ role: "user" | "assistant"; content: string }[]>([
    {
      role: "assistant",
      content: "您好！我是概率学实验室的 AI 导师。我的任务是把复杂的条件概率、大数法则、马尔可夫链和高斯积分用最好理解的方式为您解答。可以说说您今天对哪个概率定理或公式存疑吗？"
    }
  ]);
  const [chatInput, setChatInput] = useState<string>("");
  const [isSendingChat, setIsSendingChat] = useState<boolean>(false);

  // Direct browser model api call for chatting
  const callClientModelChat = async (messages: { role: "user" | "assistant"; content: string }[]) => {
    const sysInstruction = "You are the resident AI Probability Professor of ProbLab. Your tone is supportive, academically rigorous yet accessible, and visual. Whenever explaining formulas, write them clearly in LaTeX style (e.g. P(A|B) = P(B|A)P(A)/P(B)) and connect them to real-world visual experiments, like throwing dice, picking cards, random walking, or measuring heights. Highlight key insights. Keep descriptions energetic and direct, under 250 words.";

    if (selectedModel === "gemini") {
      const url = customApiUrl
        ? `${customApiUrl.replace(/\/+$/, "")}/v1beta/models/gemini-2.5-flash:generateContent?key=${apiKey}`
        : `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${apiKey}`;

      const contents = messages.map(m => ({
        role: m.role === "assistant" ? "model" : "user",
        parts: [{ text: m.content }]
      }));

      const response = await fetch(url, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          contents,
          systemInstruction: {
            parts: [{ text: sysInstruction }]
          }
        })
      });

      if (!response.ok) {
        const errText = await response.text();
        throw new Error(`Google Gemini 接口服务异常: ${response.status} - ${errText}`);
      }

      const data = await response.json();
      const rawText = data.candidates?.[0]?.content?.parts?.[0]?.text;
      if (!rawText) throw new Error("Gemini 2.5 Flash 没有返回有效指导。");

      return { text: rawText };
    } else {
      // DeepSeek
      const endpoint = customApiUrl ? customApiUrl : "https://api.deepseek.com/chat/completions";
      const apiMessages = [
        { role: "system", content: sysInstruction },
        ...messages.map(m => ({
          role: m.role,
          content: m.content
        }))
      ];

      const response = await fetch(endpoint, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Authorization": `Bearer ${apiKey}`
        },
        body: JSON.stringify({
          model: "deepseek-v4-pro",
          messages: apiMessages
        })
      });

      if (!response.ok) {
        const errText = await response.text();
        throw new Error(`DeepSeek V4 Pro 接口服务异常: ${response.status} - ${errText}`);
      }

      const data = await response.json();
      const rawText = data.choices?.[0]?.message?.content;
      if (!rawText) throw new Error("DeepSeek V4 Pro 没有返回有效内容。");

      const reasoning = data.choices?.[0]?.message?.reasoning_content;
      let finalContent = rawText;
      if (reasoning) {
        finalContent = `> **💡 DeepSeek V4 Pro 思考特征：**\n>\n` + reasoning.split('\n').map((line: string) => `> ${line}`).join('\n') + `\n\n---\n\n` + rawText;
      }

      return { text: finalContent };
    }
  };

  const sendChatMessage = async () => {
    if (!chatInput.trim() || isSendingChat) return;

    const userMsg = { role: "user" as const, content: chatInput };
    setChatMessages(prev => [...prev, userMsg]);
    setChatInput("");
    setIsSendingChat(true);

    try {
      const payloadMessages = [...chatMessages, userMsg];
      
      if (apiKey) {
        // Direct browser logic
        const responseData = await callClientModelChat(payloadMessages);
        setChatMessages(prev => [...prev, { role: "assistant", content: responseData.text }]);
      } else {
        // Fallback to Server Proxy
        const response = await fetch("/api/gemini/chat", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ messages: payloadMessages })
        });
        const data = await response.json();
        
        if (data.text?.includes("当前系统未配置 GEMINI_API_KEY") && window.location.hostname !== "localhost" && window.location.hostname !== "127.0.0.1") {
          const staticNotice = data.text + "\n\n💡 **温馨提示 (静态部署建议)**：由于项目正被部署于静态服务中。建议点击左侧标题旁的 **⚙️ 齿轮图标** 配置您自有的 API 密匙，解锁全链路大模型导师！";
          setChatMessages(prev => [...prev, { role: "assistant", content: staticNotice }]);
        } else {
          setChatMessages(prev => [...prev, { role: "assistant", content: data.text }]);
        }
      }
    } catch (error: any) {
      console.error("Chat error:", error);
      setChatMessages(prev => [
        ...prev,
        {
          role: "assistant",
          content: `❌ **名师线路失联**\n\n无法与概率大模型导师成功连接：\`${error.message || error}\`\n\n建议点击本卡片标题右上角的 **⚙️ 齿轮图标** 重新检查并保存正确的 Key 值，或换用其他接口代理。`
        }
      ]);
    } finally {
      setIsSendingChat(false);
    }
  };

  return (
    <div id="aiinsight-container" className="grid grid-cols-1 lg:grid-cols-12 gap-8 h-full">
      {/* Tab select side-rack */}
      <aside id="aiinsight-sidebar" className="relative lg:col-span-4 bg-white/70 border border-slate-100 rounded-2xl p-6 shadow-sm flex flex-col justify-between">
        <div>
          <div className="flex justify-between items-center mb-4 gap-2">
            <h2 className="text-xl font-sans font-medium text-slate-800 tracking-tight flex items-center gap-2">
              <BrainCircuit className="h-5 w-5 text-indigo-500 shrink-0" />
              AI 概率洞察实验室
            </h2>
            <button
              onClick={() => setShowSettings(!showSettings)}
              className={`p-1.5 rounded-lg border text-slate-400 transition-all cursor-pointer ${
                showSettings 
                  ? "bg-indigo-50 border-indigo-200 text-indigo-600 shadow-2xs" 
                  : apiKey 
                    ? "bg-indigo-50/45 border-indigo-100 text-indigo-500 hover:bg-slate-100 hover:text-indigo-600"
                    : "bg-transparent border-transparent hover:bg-slate-50 hover:text-slate-700"
              }`}
              title="配置大模型 API-Key"
            >
              <Settings className={`h-4.5 w-4.5 ${showSettings ? "animate-spin" : ""}`} />
            </button>
          </div>

          {/* Model selection settings popover console panel */}
          {showSettings && (
            <motion.div
              initial={{ opacity: 0, y: -10, scale: 0.95 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -10, scale: 0.95 }}
              className="absolute inset-x-4 top-16 bg-white border border-slate-200 rounded-2xl p-4 shadow-xl z-50 text-xs text-slate-700 font-sans"
            >
              <div className="flex justify-between items-center mb-3 pb-2 border-b border-slate-100">
                <span className="font-bold text-slate-800 flex items-center gap-1.5">
                  <Cpu className="h-4 w-4 text-indigo-500" />
                  大模型接入配置 (Browser LLM Hub)
                </span>
                <button
                  type="button"
                  onClick={() => setShowSettings(false)}
                  className="p-1 hover:bg-slate-100 rounded text-slate-400 hover:text-slate-600"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </div>

              <div className="space-y-3">
                {/* Mode Select */}
                <div>
                  <span className="block font-semibold text-slate-600 mb-1">选择大模型芯片：</span>
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => setTempModel("gemini")}
                      className={`p-2 rounded-lg font-medium border text-left flex flex-col justify-between transition-all cursor-pointer ${
                        tempModel === "gemini"
                          ? "border-indigo-500 bg-indigo-50/50 text-indigo-900 shadow-2xs"
                          : "border-slate-200 bg-slate-50/50 text-slate-600 hover:bg-slate-100"
                      }`}
                    >
                      <span className="font-bold text-[11px]">Gemini 2.5/3 Flash</span>
                      <span className="text-[9px] text-slate-400 mt-0.5">Google 旗舰极速</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setTempModel("deepseek")}
                      className={`p-2 rounded-lg font-medium border text-left flex flex-col justify-between transition-all cursor-pointer ${
                        tempModel === "deepseek"
                          ? "border-indigo-500 bg-indigo-50/50 text-indigo-900 shadow-2xs"
                          : "border-slate-200 bg-slate-50/50 text-slate-600 hover:bg-slate-100"
                      }`}
                    >
                      <span className="font-bold text-[11px]">DEEPSEEK V4 PRO</span>
                      <span className="text-[9px] text-slate-400 mt-0.5">旗舰专业推理计算</span>
                    </button>
                  </div>
                </div>

                {/* API-Key manual input config */}
                <div>
                  <div className="flex justify-between items-center mb-1">
                    <label className="font-semibold text-slate-600">
                      输入大模型密钥 (API-Key):
                    </label>
                    {tempApiKey && (
                      <span className="text-[9px] font-mono text-emerald-600 flex items-center gap-0.5 bg-emerald-50 px-1 rounded">
                        <Check className="h-2.5 w-2.5" /> 已有保存
                      </span>
                    )}
                  </div>
                  <div className="relative">
                    <span className="absolute left-2.5 top-2.5 text-slate-400">
                      <Key className="h-3.5 w-3.5" />
                    </span>
                    <input
                      type={showKey ? "text" : "password"}
                      value={tempApiKey}
                      onChange={(e) => setTempApiKey(e.target.value)}
                      placeholder={tempModel === "gemini" ? "请输入 Gemini API Key (AIzaSy...)" : "请输入 DeepSeek API Key (sk-...)"}
                      className="w-full pl-8 pr-8 py-2 bg-slate-50 border border-slate-200 rounded-xl font-mono text-[11px] focus:ring-1 focus:ring-indigo-500 focus:outline-none"
                    />
                    <button
                      type="button"
                      onClick={() => setShowKey(!showKey)}
                      className="absolute right-2.5 top-2.5 text-slate-400 hover:text-slate-600"
                    >
                      {showKey ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
                    </button>
                  </div>
                </div>

                {/* Custom Base URL Proxy configurations */}
                <div>
                  <label className="block font-semibold text-slate-500 mb-1 leading-normal text-[10px]">
                    自定义接口代理地址 (如境外代理中继，可空):
                  </label>
                  <input
                    type="text"
                    value={tempUrl}
                    onChange={(e) => setTempUrl(e.target.value)}
                    placeholder={tempModel === "gemini" ? "默认: 谷歌原生通道" : "默认: https://api.deepseek.com"}
                    className="w-full px-2.5 py-1.5 bg-slate-50 border border-slate-200 rounded-xl font-mono text-[11px] focus:ring-1 focus:ring-indigo-500 focus:outline-none"
                  />
                </div>

                {/* Confirm selections action */}
                <div className="pt-2 border-t border-slate-100 flex gap-2">
                  <button
                    type="button"
                    onClick={() => setShowSettings(false)}
                    className="flex-1 py-1.5 px-2 rounded-lg border border-slate-200 text-slate-500 hover:bg-slate-50 text-center font-medium cursor-pointer"
                  >
                    取消
                  </button>
                  <button
                    type="button"
                    onClick={() => saveLlmSettings(tempApiKey, tempModel, tempUrl)}
                    className="flex-1 py-1.5 px-2 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-center font-bold shadow-xs flex items-center justify-center gap-1 cursor-pointer"
                  >
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    确认大模型选择
                  </button>
                </div>

                <div className="rounded-lg bg-amber-50/70 p-2 text-[9px] text-amber-800 leading-normal flex items-start gap-1">
                  <AlertCircle className="h-3.5 w-3.5 text-amber-600 shrink-0 mt-0.5" />
                  <div>
                    部署到静态 GitHub 演示环境时由于没有系统服务端中转，大模型完全由本浏览器端安全直连发出。
                  </div>
                </div>
              </div>
            </motion.div>
          )}

          <p className="text-sm text-slate-500 leading-relaxed mb-6">
            现代人工智能的本质正是“在概率不确定性下的理性推断”。此模块将带领我们理解不确定性的生成与求解。
          </p>

          <div className="flex flex-col gap-2">
            <button
              onClick={() => setActiveSubTab("montecarlo")}
              className={`w-full py-2.5 px-4 rounded-xl text-left text-sm font-medium transition-all ${
                activeSubTab === "montecarlo"
                  ? "bg-indigo-500 text-white shadow-sm shadow-indigo-100"
                  : "bg-slate-50 text-slate-600 hover:bg-slate-100"
              }`}
            >
              🎯 蒙特卡洛投针实验 (π 极限)
            </button>
            <button
              onClick={() => setActiveSubTab("detector")}
              className={`w-full py-2.5 px-4 rounded-xl text-left text-sm font-medium transition-all ${
                activeSubTab === "detector"
                  ? "bg-indigo-500 text-white shadow-sm shadow-indigo-100"
                  : "bg-slate-50 text-slate-600 hover:bg-slate-100"
              }`}
            >
              🔬 智能分布识别与拟合器
            </button>
            <button
              onClick={() => setActiveSubTab("chat")}
              className={`w-full py-2.5 px-4 rounded-xl text-left text-sm font-medium transition-all ${
                activeSubTab === "chat"
                  ? "bg-indigo-500 text-white shadow-sm shadow-indigo-100"
                  : "bg-slate-50 text-slate-600 hover:bg-slate-100"
              }`}
            >
              🎓 概率大咖 AI 研讨室
            </button>
          </div>
        </div>

        <div className="bg-gradient-to-tr from-slate-50 to-indigo-50/40 rounded-xl p-4 border border-indigo-100/30">
          <span className="text-xs font-mono text-indigo-600 font-bold uppercase tracking-wider block mb-1">
            随机世界物理大厦
          </span>
          <p className="text-xs text-slate-500 leading-relaxed font-mono">
            蒙特卡洛利用大数法则，通过海量点采样得出精确常数。而参数推荐则展现了贝叶斯公式在先验假设下的最优拟合。
          </p>
        </div>
      </aside>

      {/* Main interaction panels */}
      <div id="aiinsight-workspace" className="lg:col-span-8 flex flex-col gap-6">
        {/* sub module 1: Monte Carlo Simulation */}
        {activeSubTab === "montecarlo" && (
          <div id="monte-carlo-panel" className="bg-white border border-slate-100 rounded-2xl p-6 shadow-sm h-full flex flex-col justify-between">
            <div>
              <div className="flex justify-between items-center mb-6">
                <div>
                  <h3 className="text-lg font-medium text-slate-800">1/4 圆极极限求 π 模拟器</h3>
                  <p className="text-xs text-slate-400">
                    在正方形区域扔飞镖。落在 $x^2 + y^2 \le 1$ （扇形区）的占比极限收敛于 $\pi / 4$
                  </p>
                </div>
                <button
                  onClick={resetMonteCarlo}
                  className="p-2 border border-slate-200 rounded-lg hover:bg-slate-50 text-slate-500 transition-colors"
                >
                  <RotateCcw className="h-4 w-4" />
                </button>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-12 gap-6 items-center">
                {/* Visual Canvas representing the Dartboard */}
                <div className="md:col-span-6 bg-slate-950 rounded-2xl overflow-hidden p-0 w-full flex items-center justify-center aspect-square relative">
                  <canvas
                    ref={canvasRef}
                    width={260}
                    height={260}
                    className="w-full h-full cursor-crosshair z-10"
                  />
                  <div className="absolute inset-0 border border-indigo-500/20 pointer-events-none rounded-2xl" />
                </div>

                {/* Simulated variables data */}
                <div className="md:col-span-6 flex flex-col gap-4">
                  <div className="p-4 bg-slate-50 border border-slate-100 rounded-xl">
                    <span className="text-xs text-slate-400 block font-medium">当前演算算力 π 估计值</span>
                    <span className="text-4xl font-mono font-bold text-indigo-600 tracking-tight block mt-1">
                      {estimatedPi.toFixed(6)}
                    </span>
                    <div className="h-1.5 w-full bg-slate-100 rounded-full mt-2.5 overflow-hidden">
                      <div className="h-full bg-indigo-500 transition-all" style={{ width: `${Math.min(100, (estimatedPi / 4.0) * 100)}%` }} />
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-4 text-xs">
                    <div className="p-3 bg-slate-50 rounded-xl border border-slate-100">
                      <span className="text-slate-400">总掷点飞镖数</span>
                      <span className="text-base font-mono font-bold block text-slate-800 mt-1">{totalDarts}</span>
                    </div>
                    <div className="p-3 bg-slate-50 rounded-xl border border-slate-100">
                      <span className="text-slate-400">落在扇区内 (S_in)</span>
                      <span className="text-base font-mono font-bold block text-emerald-600 mt-1">{insideDarts}</span>
                    </div>
                  </div>

                  <div className="bg-indigo-50/50 rounded-xl p-3 border border-indigo-100/30">
                    <p className="text-[10px] text-slate-500 font-mono leading-normal">
                      随着飞镖数递增堆叠，估算误差将按 1 / √N 速度持续缩减。
                    </p>
                  </div>
                </div>
              </div>
            </div>

            <div className="flex gap-3 mt-6">
              <button
                onClick={() => setIsSimulating(!isSimulating)}
                className={`flex-1 py-3 px-4 rounded-xl font-medium text-sm text-white transition-colors flex items-center justify-center gap-1.5 shadow-sm ${
                  isSimulating ? "bg-amber-500 hover:bg-amber-600" : "bg-indigo-600 hover:bg-indigo-700 shadow-indigo-100"
                }`}
              >
                {isSimulating ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
                {isSimulating ? "暂缓蒙特卡洛高速实验" : "启动蒙特卡洛大样本实验"}
              </button>
            </div>
          </div>
        )}

        {/* sub module 2: AI distribution recommendation */}
        {activeSubTab === "detector" && (
          <div id="ai-detector-panel" className="bg-white border border-slate-100 rounded-2xl p-6 shadow-sm h-full flex flex-col justify-between">
            <div>
              <h3 className="text-lg font-medium text-slate-800 mb-2">AI 模型拟合识别大脑</h3>
              <p className="text-xs text-slate-400 mb-6">
                输入您的物理业务背景或实验观测得到的一组离散/连续数值，AI 概率助手将智能推演出最适配的统计分布。
              </p>

              <div className="flex flex-col gap-4">
                <div>
                  <label className="text-xs font-semibold text-slate-600 block mb-1">采样样本数据集 (以逗号分隔):</label>
                  <input
                    type="text"
                    value={dataPointsText}
                    onChange={(e) => setDataPointsText(e.target.value)}
                    className="w-full px-4 py-2.5 bg-slate-50 border border-slate-100 rounded-xl text-sm font-mono text-slate-800 focus:outline-none focus:ring-1 focus:ring-indigo-500"
                  />
                </div>

                <div>
                  <label className="text-xs font-semibold text-slate-600 block mb-1">场景文字概括 (提供业务先验):</label>
                  <textarea
                    rows={3}
                    value={scenarioText}
                    onChange={(e) => setScenarioText(e.target.value)}
                    className="w-full px-4 py-2.5 bg-slate-50 border border-slate-100 rounded-xl text-sm text-slate-800 focus:outline-none focus:ring-1 focus:ring-indigo-500"
                  />
                </div>

                <button
                  disabled={isAnalyzing}
                  onClick={analyzeDataset}
                  className="py-2.5 px-4 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-sm font-medium text-white transition-all disabled:opacity-50 flex items-center justify-center gap-1.5 shadow-sm shadow-indigo-100"
                >
                  <BrainCircuit className="h-4 w-4" />
                  {isAnalyzing ? "正在调用概率拟合大脑分析中..." : "启动 AI 分布智能拟合推导"}
                </button>

                {aiAnalysisResult && (
                  <motion.div
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="bg-indigo-50/50 p-4 border border-indigo-100/50 rounded-xl mt-4 max-h-[300px] overflow-y-auto"
                  >
                    <div className="flex items-center gap-2 mb-2 font-semibold text-indigo-900 border-b border-indigo-100/50 pb-2 text-sm">
                      <CheckCircle2 className="h-5 w-5 text-indigo-500 shrink-0" />
                      <div>
                        <span>最佳推荐概率分布：</span>
                        <span className="font-bold underline decoration-indigo-400 italic text-indigo-600">
                          {aiAnalysisResult.distribution}
                        </span>
                      </div>
                    </div>

                    <div className="text-xs text-slate-700 prose prose-sm leading-relaxed max-w-none">
                      <ReactMarkdown>{aiAnalysisResult.analysis}</ReactMarkdown>
                    </div>
                  </motion.div>
                )}
              </div>
            </div>
          </div>
        )}

        {/* sub module 3: Chat with Professor */}
        {activeSubTab === "chat" && (
          <div id="ai-chat-panel" className="bg-white border border-slate-100 rounded-2xl p-6 shadow-sm h-full flex flex-col justify-between">
            <div className="flex flex-col h-[350px]">
              <div className="flex justify-between items-center border-b border-slate-100 pb-3 mb-4">
                <div>
                  <h3 className="text-lg font-medium text-slate-800">名师 AI 概率咨询窗口</h3>
                  <p className="text-xs text-slate-400">学术支持：条件概率、泊松白噪声、贝叶斯反向修正等</p>
                </div>
              </div>

              {/* Chat message streams list */}
              <div className="flex-1 overflow-y-auto space-y-4 pr-1 mb-4 flex flex-col">
                {chatMessages.map((msg, idx) => {
                  const isAssistant = msg.role === "assistant";
                  return (
                    <div
                      key={idx}
                      className={`flex flex-col max-w-[80%] ${
                        isAssistant ? "self-start align-start" : "self-end align-end"
                      }`}
                    >
                      <span className="text-[10px] text-slate-400 mb-1 px-1">
                        {isAssistant ? "🎓 AI 概率教授" : "👤 你的学习提问"}
                      </span>
                      <div
                        className={`rounded-2xl px-4 py-2.5 text-xs text-slate-700 leading-relaxed ${
                          isAssistant
                            ? "bg-slate-150 border border-slate-100 text-slate-800"
                            : "bg-indigo-600 text-white rounded-br-none font-medium"
                        }`}
                      >
                        {msg.content}
                      </div>
                    </div>
                  );
                })}
                {isSendingChat && (
                  <div className="self-start text-[10px] text-indigo-500 animate-pulse font-medium px-2">
                    教授正在思考推导中...
                  </div>
                )}
              </div>

              {/* Chat input form */}
              <div className="flex gap-2 border-t border-slate-100 pt-3">
                <input
                  type="text"
                  value={chatInput}
                  onChange={(e) => setChatInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") sendChatMessage();
                  }}
                  placeholder="提问例如: 请通俗解释什么是贝叶斯公式的物理意义..."
                  className="flex-1 bg-slate-50 px-4 py-2 text-xs rounded-xl border border-slate-100 focus:outline-none focus:ring-1 focus:ring-indigo-500 text-slate-800"
                />
                <button
                  onClick={sendChatMessage}
                  className="p-2.5 bg-indigo-600 hover:bg-indigo-700 rounded-xl text-white transition-all shadow-sm flex items-center justify-center shrink-0"
                >
                  <Send className="h-4 w-4" />
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
