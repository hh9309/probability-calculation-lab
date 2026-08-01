import express from "express";
import path from "path";
import dotenv from "dotenv";
import { GoogleGenAI } from "@google/genai";
import { createServer as createViteServer } from "vite";

dotenv.config();

const app = express();
const PORT = 3000;

app.use(express.json());

// Initialize Google GenAI client
const apiKey = process.env.GEMINI_API_KEY;
let aiClient: GoogleGenAI | null = null;

function getAiClient() {
  if (!aiClient) {
    if (!apiKey) {
      console.warn("GEMINI_API_KEY is missing. AI functionality will be simulated or limited.");
      return null;
    }
    aiClient = new GoogleGenAI({
      apiKey,
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        },
      },
    });
  }
  return aiClient;
}

// AI Endpoint: Analyze user-provided dataset for probability distributions
app.post("/api/gemini/analyze", async (req, res) => {
  try {
    const { dataPoints, description } = req.body;
    const client = getAiClient();

    if (!client) {
      return res.status(200).json({
        success: false,
        message: "API key not configured. Here is a simulated mathematical layout for your data.",
        distribution: "Normal Distribution",
        parameters: { mu: 10, sigma: 2 },
        analysis: `### 概率分布推荐（模拟分析）\n根据输入数据，我们建议使用 **正态分布 (Normal Distribution)** 进行拟合。\n- **估算均值 (Mean):** 10.0\n- **估算标准差 (Std Dev):** 2.0\n\n#### 物理意义与背景\n在多数测量、自然界特征（如身高、考试成绩等）或大量微小独立随机变量的累加效应中，由于**中心极限定理**，数据往往天然地呈现正态分布趋势。您的数据集显示出了单峰、对称的钟形趋势，这极契合高斯分布的特征。`
      });
    }

    const prompt = `You are a world-class probability theory and mathematical statistics professor (Probability Lab AI).
The user wants to analyze a dataset or a scenario outline:
---
Dataset or description: ${description || JSON.stringify(dataPoints)}
---

Please analyze this input and complete the following:
1. Identify which common probability distribution fits this best (e.g. Normal, Binomial, Poisson, Exponential, Uniform, Geometric etc.).
2. Estimate or guess reasonable parameters for this distribution (e.g., mean, standard deviation, lambda, n, p etc.) based on the empirical data or context.
3. Provide a beautiful and engaging mathematical analysis in Markdown. Detail:
   - Why this distribution was chosen.
   - The concrete real-world mechanism/background.
   - The PDF or PMF formula and how to use it in practice.
   - A friendly suggestion on how to design a simulation in this ProbLab.

Return the result purely in JSON matching this TypeScript type:
{
  recommendedDistribution: string; // The specific distribution name like "正态分布", "泊松分布", "二项分布", "指数分布" etc.
  estimatedParameters: Record<string, number | string>; // e.g. { "mu": 12.5, "sigma": 3.1 } or { "lambda": 0.5 }
  markdownAnalysis: string; // Rich markdown tutorial for the students, very encouraging, rigorous but readable
}
Please return ONLY the JSON string. Do not wrap in Markdown code blocks like \`\`\`json.`;

    const response = await client.models.generateContent({
      model: "gemini-3.5-flash",
      contents: prompt,
      config: {
        responseMimeType: "application/json",
      },
    });

    const text = response.text || "{}";
    const result = JSON.parse(text);

    return res.json({
      success: true,
      distribution: result.recommendedDistribution,
      parameters: result.estimatedParameters,
      analysis: result.markdownAnalysis,
    });
  } catch (error: any) {
    console.error("Error in AI distribution analyzer:", error);
    return res.status(500).json({
      success: false,
      error: error.message || "AI Analysis raw error",
    });
  }
});

// AI Endpoint: Chat with the Probability Professor
app.post("/api/gemini/chat", async (req, res) => {
  try {
    const { messages } = req.body;
    const client = getAiClient();

    if (!client) {
      return res.status(200).json({
        success: true,
        text: "您好！我是概率实验实验室的 AI 导师。当前系统未配置 GEMINI_API_KEY，但我仍然很乐意用离线知识为您服务！请问您对古典概率、贝叶斯定理、常见概率分布或者蒙特卡洛模拟有什么疑问吗？（输入任意问题，我都将为您解锁概率视角的解答）",
      });
    }

    // Format chat messages
    const formattedContents = messages.map((m: any) => ({
      role: m.role === "assistant" ? "model" : "user",
      parts: [{ text: m.content }],
    }));

    const response = await client.models.generateContent({
      model: "gemini-3.5-flash",
      contents: formattedContents,
      config: {
        systemInstruction: "You are the resident AI Probability Professor of ProbLab. Your tone is supportive, academically rigorous yet accessible, and visual. Whenever explaining formulas, write them clearly in LaTeX style (e.g. P(A|B) = P(B|A)P(A)/P(B)) and connect them to real-world visual experiments, like throwing dice, picking cards, random walking, or measuring heights. Highlight key insights. Keep descriptions energetic and direct, under 250 words.",
      }
    });

    return res.json({
      success: true,
      text: response.text,
    });
  } catch (error: any) {
    console.error("Error in AI Chat:", error);
    return res.status(500).json({
      success: false,
      error: error.message,
    });
  }
});

// Configure Vite middleware or Static files hosting
async function startServer() {
  if (process.env.NODE_ENV !== "production") {
    console.log("Starting server in development mode with active Vite middlewares");
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    console.log("Starting server in production mode");
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`ProbLab Server successfully listening at http://localhost:${PORT}`);
  });
}

startServer();
