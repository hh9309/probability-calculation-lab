import { useState, useEffect, useRef } from "react";
import { Play, RotateCcw, Shuffle, Sparkles, TrendingUp, Activity, Info, BarChart2, Layers } from "lucide-react";
import { motion, AnimatePresence } from "motion/react";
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

export default function ClassicalLab() {
  const [activeSubTab, setActiveSubTab] = useState<"dice" | "cards" | "walk" | "urn" | "coin" | "stratified">("dice");

  // Dice state
  const [diceCountList, setDiceCountList] = useState<number[]>([0, 0, 0, 0, 0, 0]);
  const [totalDiceRolls, setTotalDiceRolls] = useState<number>(0);
  const [isRolling, setIsRolling] = useState<boolean>(false);
  const [lastRolledVal, setLastRolledVal] = useState<number | null>(null);
  const [rollingDiceValue, setRollingDiceValue] = useState<number>(1);

  // Cards state
  const suites = ["♥️", "♦️", "♣️", "♠️"];
  const ranks = ["A", "2", "3", "4", "5", "6", "7", "8", "9", "10", "J", "Q", "K"];
  interface Card {
    rank: string;
    suit: string;
    color: string;
    id: number;
    flipState?: boolean;
  }
  const [drawnCards, setDrawnCards] = useState<Card[]>([]);
  const [cardStats, setCardStats] = useState({
    red: 0,
    black: 0,
    hearts: 0,
    diamonds: 0,
    clubs: 0,
    spades: 0,
    face: 0,
    number: 0
  });

  // Random walk state
  const [walkSteps, setWalkSteps] = useState<number>(50);
  const [walkSpeed, setWalkSpeed] = useState<number>(50);
  const [walkPaths, setWalkPaths] = useState<number[][]>([]);
  const [walkEndpoints, setWalkEndpoints] = useState<number[]>([]);
  const [isWalking, setIsWalking] = useState<boolean>(false);
  const [walkIndex, setWalkIndex] = useState<number>(0);
  const [currentWalkPath, setCurrentWalkPath] = useState<number[]>([0]);

  // Bulk walk animation state
  const [isBulkAnimating, setIsBulkAnimating] = useState<boolean>(false);
  const [bulkPaths, setBulkPaths] = useState<number[][]>([]);
  const [bulkStepIndex, setBulkStepIndex] = useState<number>(0);

  // --- Urn & Balls (🔴🔵 摸球实验) States & Logic ---
  const [redBallsCount, setRedBallsCount] = useState<number>(8);
  const [blueBallsCount, setBlueBallsCount] = useState<number>(12);
  const [remainingRed, setRemainingRed] = useState<number>(8);
  const [remainingBlue, setRemainingBlue] = useState<number>(12);
  const [isWithReplacement, setIsWithReplacement] = useState<boolean>(true);
  const [recentDrawnBalls, setRecentDrawnBalls] = useState<("red" | "blue")[]>([]);
  const [urnStats, setUrnStats] = useState({ red: 0, blue: 0, total: 0 });
  const [isDrawingBall, setIsDrawingBall] = useState<boolean>(false);

  // Sync remaining counts with configuration counts
  useEffect(() => {
    setRemainingRed(redBallsCount);
    setRemainingBlue(blueBallsCount);
  }, [redBallsCount, blueBallsCount]);

  const resetUrn = () => {
    setRemainingRed(redBallsCount);
    setRemainingBlue(blueBallsCount);
    setRecentDrawnBalls([]);
    setUrnStats({ red: 0, blue: 0, total: 0 });
  };

  const drawUrnBall = (drawCount: number) => {
    if (isDrawingBall) return;
    setIsDrawingBall(true);

    if (isWithReplacement) {
      const total = redBallsCount + blueBallsCount;
      if (total === 0) {
        setIsDrawingBall(false);
        return;
      }
      const probRed = redBallsCount / total;

      if (drawCount === 1) {
        setTimeout(() => {
          const drawn = Math.random() < probRed ? "red" : "blue";
          setRecentDrawnBalls(prev => [drawn, ...prev].slice(0, 10) as ("red" | "blue")[]);
          setUrnStats(prev => ({
            red: prev.red + (drawn === "red" ? 1 : 0),
            blue: prev.blue + (drawn === "blue" ? 1 : 0),
            total: prev.total + 1
          }));
          setIsDrawingBall(false);
        }, 180);
      } else {
        setTimeout(() => {
          let rCount = 0;
          let bCount = 0;
          const batchSample: ("red" | "blue")[] = [];
          for (let i = 0; i < drawCount; i++) {
            const drawn = Math.random() < probRed ? "red" : "blue";
            if (i < 10) batchSample.push(drawn);
            if (drawn === "red") rCount++; else bCount++;
          }
          setRecentDrawnBalls(prev => [...batchSample, ...prev].slice(0, 10) as ("red" | "blue")[]);
          setUrnStats(prev => ({
            red: prev.red + rCount,
            blue: prev.blue + bCount,
            total: prev.total + drawCount
          }));
          setIsDrawingBall(false);
        }, 100);
      }
    } else {
      // Without Replacement (无放回摸球)
      let currentR = remainingRed;
      let currentB = remainingBlue;

      if (drawCount === 1) {
        const total = currentR + currentB;
        if (total === 0) {
          // If empty, auto replenish/refill
          currentR = redBallsCount;
          currentB = blueBallsCount;
        }
        const updatedTotal = currentR + currentB;
        if (updatedTotal === 0) {
          setIsDrawingBall(false);
          return;
        }
        setTimeout(() => {
          const probRed = currentR / updatedTotal;
          const drawn = Math.random() < probRed ? "red" : "blue";

          if (drawn === "red") {
            setRemainingRed(prev => Math.max(0, prev - 1));
          } else {
            setRemainingBlue(prev => Math.max(0, prev - 1));
          }

          setRecentDrawnBalls(prev => [drawn, ...prev].slice(0, 10) as ("red" | "blue")[]);
          setUrnStats(prev => ({
            red: prev.red + (drawn === "red" ? 1 : 0),
            blue: prev.blue + (drawn === "blue" ? 1 : 0),
            total: prev.total + 1
          }));
          setIsDrawingBall(false);
        }, 180);
      } else {
        // Bulk draws without replacement
        setTimeout(() => {
          let rCount = 0;
          let bCount = 0;
          const batchSample: ("red" | "blue")[] = [];

          for (let i = 0; i < drawCount; i++) {
            const total = currentR + currentB;
            if (total === 0) {
              // Replenish mid-run
              currentR = redBallsCount;
              currentB = blueBallsCount;
            }
            const updatedTotal = currentR + currentB;
            if (updatedTotal === 0) break;

            const probRed = currentR / updatedTotal;
            const drawn = Math.random() < probRed ? "red" : "blue";

            if (drawn === "red") {
              currentR = Math.max(0, currentR - 1);
              rCount++;
            } else {
              currentB = Math.max(0, currentB - 1);
              bCount++;
            }
            if (batchSample.length < 10) {
              batchSample.push(drawn);
            }
          }

          setRemainingRed(currentR);
          setRemainingBlue(currentB);
          setRecentDrawnBalls(prev => [...batchSample, ...prev].slice(0, 10) as ("red" | "blue")[]);
          setUrnStats(prev => ({
            red: prev.red + rCount,
            blue: prev.blue + bCount,
            total: prev.total + drawCount
          }));
          setIsDrawingBall(false);
        }, 100);
      }
    }
  };

  // --- Coin States & Logic ---
  const [coinCount, setCoinCount] = useState<number>(5);
  const [coinTossHistory, setCoinTossHistory] = useState<number[]>([]);
  const [totalTosses, setTotalTosses] = useState<number>(0);
  const [isTossingCoin, setIsTossingCoin] = useState<boolean>(false);
  const [latestTossResult, setLatestTossResult] = useState<boolean[]>([]);

  const resetCoinToss = () => {
    setCoinTossHistory([]);
    setTotalTosses(0);
    setLatestTossResult([]);
    setIsTossingCoin(false);
  };

  const getBinomialTheoretical = (N: number, k: number): number => {
    if (k < 0 || k > N) return 0;
    const factorial = (n: number | any): number => (n <= 1 ? 1 : n * factorial(n - 1));
    const combination = factorial(N) / (factorial(k) * factorial(N - k));
    return combination * Math.pow(0.5, N);
  };

  const tossCoins = (times: number) => {
    if (isTossingCoin) return;
    setIsTossingCoin(true);

    if (times === 1) {
      let iterations = 0;
      const interval = setInterval(() => {
        const randomFaces = Array.from({ length: coinCount }, () => Math.random() < 0.5);
        setLatestTossResult(randomFaces);
        iterations++;
        if (iterations > 10) {
          clearInterval(interval);
          const finalFaces = Array.from({ length: coinCount }, () => Math.random() < 0.5);
          setLatestTossResult(finalFaces);
          const heads = finalFaces.filter(f => f).length;
          setCoinTossHistory(prev => [heads, ...prev]);
          setTotalTosses(prev => prev + 1);
          setIsTossingCoin(false);
        }
      }, 50);
    } else {
      setTimeout(() => {
        const addedStreaks: number[] = [];
        let finalFaces = Array.from({ length: coinCount }, () => Math.random() < 0.5);

        for (let i = 0; i < times; i++) {
          const faces = Array.from({ length: coinCount }, () => Math.random() < 0.5);
          const heads = faces.filter(f => f).length;
          addedStreaks.push(heads);
          if (i === times - 1) finalFaces = faces;
        }

        setLatestTossResult(finalFaces);
        setCoinTossHistory(prev => [...addedStreaks, ...prev]);
        setTotalTosses(prev => prev + times);
        setIsTossingCoin(false);
      }, times > 200 ? 50 : 180);
    }
  };
  
  // --- Stratified Dice Urn (分层抽样骰子 urn) States & Logic ---
  const [d4Count, setD4Count] = useState<number>(2);
  const [d6Count, setD6Count] = useState<number>(2);
  const [d8Count, setD8Count] = useState<number>(1);
  const [d12Count, setD12Count] = useState<number>(1);

  const [lastSelectedDie, setLastSelectedDie] = useState<4 | 6 | 8 | 12 | null>(null);
  const [lastSelectedRollValue, setLastSelectedRollValue] = useState<number | null>(null);
  const [isDrawingStratified, setIsDrawingStratified] = useState<boolean>(false);

  const [stratifiedStats, setStratifiedStats] = useState<{
    total: number;
    dieDraws: Record<4 | 6 | 8 | 12, number>;
    outcomeCounts: Record<number, number>;
  }>({
    total: 0,
    dieDraws: { 4: 0, 6: 0, 8: 0, 12: 0 },
    outcomeCounts: Array.from({ length: 12 }, (_, i) => i + 1).reduce((acc, val) => {
      acc[val] = 0;
      return acc;
    }, {} as Record<number, number>)
  });

  const [recentStratifiedHistory, setRecentStratifiedHistory] = useState<{
    die: 4 | 6 | 8 | 12;
    value: number;
    id: number;
  }[]>([]);

  const resetStratifiedLab = () => {
    setLastSelectedDie(null);
    setLastSelectedRollValue(null);
    setIsDrawingStratified(false);
    setStratifiedStats({
      total: 0,
      dieDraws: { 4: 0, 6: 0, 8: 0, 12: 0 },
      outcomeCounts: Array.from({ length: 12 }, (_, i) => i + 1).reduce((acc, val) => {
        acc[val] = 0;
        return acc;
      }, {} as Record<number, number>)
    });
    setRecentStratifiedHistory([]);
  };

  const runStratifiedSimulation = (times: number) => {
    if (isDrawingStratified) return;
    const totalDice = d4Count + d6Count + d8Count + d12Count;
    if (totalDice === 0) return;

    if (times === 1) {
      setIsDrawingStratified(true);
      
      let cycleCount = 0;
      const diceTypes: (4 | 6 | 8 | 12)[] = [];
      if (d4Count > 0) diceTypes.push(4);
      if (d6Count > 0) diceTypes.push(6);
      if (d8Count > 0) diceTypes.push(8);
      if (d12Count > 0) diceTypes.push(12);

      const interval = setInterval(() => {
        const randomDie = diceTypes[Math.floor(Math.random() * diceTypes.length)] || 6;
        const randomVal = Math.floor(Math.random() * randomDie) + 1;
        setLastSelectedDie(randomDie);
        setLastSelectedRollValue(randomVal);
        cycleCount++;

        if (cycleCount > 10) {
          clearInterval(interval);
          
          const pool: (4 | 6 | 8 | 12)[] = [];
          for (let i = 0; i < d4Count; i++) pool.push(4);
          for (let i = 0; i < d6Count; i++) pool.push(6);
          for (let i = 0; i < d8Count; i++) pool.push(8);
          for (let i = 0; i < d12Count; i++) pool.push(12);

          const chosenDie = pool[Math.floor(Math.random() * pool.length)];
          const finalVal = Math.floor(Math.random() * chosenDie) + 1;

          setLastSelectedDie(chosenDie);
          setLastSelectedRollValue(finalVal);

          setStratifiedStats(prev => {
            const nextDraws = { ...prev.dieDraws };
            nextDraws[chosenDie] += 1;
            const nextOutcomes = { ...prev.outcomeCounts };
            nextOutcomes[finalVal] += 1;
            return {
              total: prev.total + 1,
              dieDraws: nextDraws,
              outcomeCounts: nextOutcomes
            };
          });

          setRecentStratifiedHistory(prev => [
            { die: chosenDie, value: finalVal, id: Date.now() + Math.random() },
            ...prev
          ].slice(0, 10));

          setIsDrawingStratified(false);
        }
      }, 70);
    } else {
      setIsDrawingStratified(true);
      setTimeout(() => {
        const pool: (4 | 6 | 8 | 12)[] = [];
        for (let i = 0; i < d4Count; i++) pool.push(4);
        for (let i = 0; i < d6Count; i++) pool.push(6);
        for (let i = 0; i < d8Count; i++) pool.push(8);
        for (let i = 0; i < d12Count; i++) pool.push(12);

        const localDraws = { ...stratifiedStats.dieDraws };
        const localOutcomes = { ...stratifiedStats.outcomeCounts };
        const batchHistory: { die: 4 | 6 | 8 | 12; value: number; id: number }[] = [];

        for (let i = 0; i < Math.min(times, 10); i++) {
          const chosenDie = pool[Math.floor(Math.random() * pool.length)];
          const finalVal = Math.floor(Math.random() * chosenDie) + 1;
          batchHistory.push({ die: chosenDie, value: finalVal, id: Date.now() + Math.random() + i });
        }

        // Run full simulations to count stats
        for (let i = 0; i < times; i++) {
          const chosenDie = pool[Math.floor(Math.random() * pool.length)];
          const finalVal = Math.floor(Math.random() * chosenDie) + 1;
          localDraws[chosenDie] += 1;
          localOutcomes[finalVal] += 1;
        }

        const lastItem = batchHistory[0];
        if (lastItem) {
          setLastSelectedDie(lastItem.die);
          setLastSelectedRollValue(lastItem.value);
        }

        setStratifiedStats(prev => ({
          total: prev.total + times,
          dieDraws: localDraws,
          outcomeCounts: localOutcomes
        }));

        setRecentStratifiedHistory(prev => [
          ...batchHistory,
          ...prev
        ].slice(0, 10));

        setIsDrawingStratified(false);
      }, times > 200 ? 50 : 180);
    }
  };

  const getTheoreticalStratifiedProb = (x: number): number => {
    const totalDice = d4Count + d6Count + d8Count + d12Count;
    if (totalDice === 0) return 0;
    
    let probSum = 0;
    if (d4Count > 0 && x <= 4) {
      probSum += (d4Count / totalDice) * (1 / 4);
    }
    if (d6Count > 0 && x <= 6) {
      probSum += (d6Count / totalDice) * (1 / 6);
    }
    if (d8Count > 0 && x <= 8) {
      probSum += (d8Count / totalDice) * (1 / 8);
    }
    if (d12Count > 0 && x <= 12) {
      probSum += (d12Count / totalDice) * (1 / 12);
    }
    return probSum;
  };

  // Dice roll function with shaking simulation
  const rollDice = (times: number) => {
    setIsRolling(true);
    if (times === 1) {
      let iterations = 0;
      const interval = setInterval(() => {
        setRollingDiceValue(Math.floor(Math.random() * 6) + 1);
        iterations++;
        if (iterations > 12) {
          clearInterval(interval);
          const finalVal = Math.floor(Math.random() * 6) + 1;
          setRollingDiceValue(finalVal);
          const newCounts = [...diceCountList];
          newCounts[finalVal - 1]++;
          setDiceCountList(newCounts);
          setTotalDiceRolls(prev => prev + 1);
          setLastRolledVal(finalVal);
          setIsRolling(false);
        }
      }, 50);
    } else {
      setTimeout(() => {
        const newCounts = [...diceCountList];
        let lastVal = 1;
        for (let i = 0; i < times; i++) {
          const val = Math.floor(Math.random() * 6) + 1;
          newCounts[val - 1]++;
          if (i === times - 1) lastVal = val;
        }
        setDiceCountList(newCounts);
        setTotalDiceRolls(prev => prev + times);
        setLastRolledVal(lastVal);
        setRollingDiceValue(lastVal);
        setIsRolling(false);
      }, times > 200 ? 50 : 250);
    }
  };

  const resetDice = () => {
    setDiceCountList([0, 0, 0, 0, 0, 0]);
    setTotalDiceRolls(0);
    setLastRolledVal(null);
    setRollingDiceValue(1);
  };

  // Drawer function
  const drawCard = () => {
    const suit = suites[Math.floor(Math.random() * 4)];
    const rank = ranks[Math.floor(Math.random() * 13)];
    const isRed = suit === "♥️" || suit === "♦️";
    const newCard: Card = {
      rank,
      suit,
      color: isRed ? "text-red-500" : "text-slate-900",
      id: Date.now() + Math.random(),
      flipState: true
    };

    setDrawnCards(prev => [newCard, ...prev].slice(0, 5));

    // Update statistics
    const isFace = ["J", "Q", "K", "A"].includes(rank);
    setCardStats(prev => ({
      red: prev.red + (isRed ? 1 : 0),
      black: prev.black + (!isRed ? 1 : 0),
      hearts: prev.hearts + (suit === "♥️" ? 1 : 0),
      diamonds: prev.diamonds + (suit === "♦️" ? 1 : 0),
      clubs: prev.clubs + (suit === "♣️" ? 1 : 0),
      spades: prev.spades + (suit === "♠️" ? 1 : 0),
      face: prev.face + (isFace ? 1 : 0),
      number: prev.number + (!isFace ? 1 : 0)
    }));
  };

  const resetCards = () => {
    setDrawnCards([]);
    setCardStats({
      red: 0,
      black: 0,
      hearts: 0,
      diamonds: 0,
      clubs: 0,
      spades: 0,
      face: 0,
      number: 0
    });
  };

  // Random walk simulation logic
  const startRandomWalk = () => {
    if (isWalking || isBulkAnimating) return;
    setIsWalking(true);
    setWalkIndex(0);
    setCurrentWalkPath([0]);
  };

  // 批量动画描述演示：并发推进 count 个随机游走路径
  const startBulkWalkAnimation = (count: number = 20) => {
    if (isWalking || isBulkAnimating) return;
    setIsBulkAnimating(true);
    setBulkStepIndex(0);
    const initialPaths = Array.from({ length: count }, () => [0]);
    setBulkPaths(initialPaths);
  };

  // Bulk runner to generate many walks instantly for CLT Demonstration
  const runMultipleWalks = (count: number) => {
    const finalEndpoints: number[] = [];
    const newPaths: number[][] = [];
    for (let i = 0; i < count; i++) {
      let pos = 0;
      const path = [0];
      for (let s = 0; s < walkSteps; s++) {
        pos += Math.random() < 0.5 ? -1 : 1;
        path.push(pos);
      }
      finalEndpoints.push(pos);
      newPaths.push(path);
    }
    setWalkEndpoints(prev => [...prev, ...finalEndpoints]);
    setWalkPaths(prev => [...prev, ...newPaths].slice(-30)); // Show trace of latest 30 lines
  };

  // Single Random Walk Animation loop
  useEffect(() => {
    if (!isWalking) return;
    if (walkIndex >= walkSteps) {
      setIsWalking(false);
      const finalPos = currentWalkPath[currentWalkPath.length - 1];
      setWalkPaths(prev => [...prev, currentWalkPath].slice(-15));
      setWalkEndpoints(prev => [...prev, finalPos]);
      return;
    }

    const timer = setTimeout(() => {
      const stepValue = Math.random() < 0.5 ? -1 : 1;
      const currentPos = currentWalkPath[currentWalkPath.length - 1];
      const nextPos = currentPos + stepValue;
      setCurrentWalkPath(prev => [...prev, nextPos]);
      setWalkIndex(prev => prev + 1);
    }, walkSpeed);

    return () => clearTimeout(timer);
  }, [isWalking, walkIndex, currentWalkPath, walkSteps, walkSpeed]);

  // Bulk Random Walk Animation loop
  useEffect(() => {
    if (!isBulkAnimating) return;
    if (bulkStepIndex >= walkSteps) {
      setIsBulkAnimating(false);
      const endpoints = bulkPaths.map(p => p[p.length - 1]);
      setWalkEndpoints(prev => [...prev, ...endpoints]);
      // Limit active showing traces of latest bulk paths
      setWalkPaths(prev => [...prev, ...bulkPaths].slice(-30));
      return;
    }

    const timer = setTimeout(() => {
      setBulkPaths(prevPaths =>
        prevPaths.map(p => {
          const lastPos = p[p.length - 1];
          const nextVal = Math.random() < 0.5 ? -1 : 1;
          return [...p, lastPos + nextVal];
        })
      );
      setBulkStepIndex(prev => prev + 1);
    }, Math.max(15, walkSpeed));

    return () => clearTimeout(timer);
  }, [isBulkAnimating, bulkStepIndex, walkSteps, walkSpeed, bulkPaths]);

  const resetWalk = () => {
    setIsWalking(false);
    setIsBulkAnimating(false);
    setWalkIndex(0);
    setBulkStepIndex(0);
    setCurrentWalkPath([0]);
    setBulkPaths([]);
    setWalkPaths([]);
    setWalkEndpoints([]);
  };

  return (
    <div id="classical-container" className="grid grid-cols-1 lg:grid-cols-12 gap-8 h-full">
      {/* Sidebar Controls */}
      <div id="classical-sidebar" className="lg:col-span-4 bg-white/70 border border-slate-100 rounded-2xl p-6 shadow-sm flex flex-col justify-between">
        <div>
          <h2 className="text-xl font-sans font-medium text-slate-800 tracking-tight flex items-center gap-2 mb-4">
            <Sparkles className="h-5 w-5 text-indigo-500" />
            古典概率实验
          </h2>
          <p className="text-sm text-slate-500 leading-relaxed mb-6">
            古典概率基于“等可能性”原则。在无数次随机试验中，观察事件发生频率如何收敛于理论概率——这便是数学史上的**大数定律 (Law of Large Numbers)**。
          </p>

          {/* Sub Tab Switcher */}
          <div className="flex flex-col gap-2 mb-6">
            <button
              onClick={() => setActiveSubTab("dice")}
              className={`w-full py-2.5 px-4 rounded-xl text-left text-sm font-medium transition-all ${
                activeSubTab === "dice"
                  ? "bg-indigo-500 text-white shadow-sm shadow-indigo-100"
                  : "bg-slate-50 text-slate-600 hover:bg-slate-100"
              }`}
            >
              🎲 掷骰子模拟器 (大数定律)
            </button>
            <button
              onClick={() => setActiveSubTab("cards")}
              className={`w-full py-2.5 px-4 rounded-xl text-left text-sm font-medium transition-all ${
                activeSubTab === "cards"
                  ? "bg-indigo-500 text-white shadow-sm shadow-indigo-100"
                  : "bg-slate-50 text-slate-600 hover:bg-slate-100"
              }`}
            >
              🃏 抽卡频率实验 (52张基本空间)
            </button>
            <button
              onClick={() => setActiveSubTab("walk")}
              className={`w-full py-2.5 px-4 rounded-xl text-left text-sm font-medium transition-all ${
                activeSubTab === "walk"
                  ? "bg-indigo-500 text-white shadow-sm shadow-indigo-100"
                  : "bg-slate-50 text-slate-600 hover:bg-slate-100"
              }`}
            >
              📈 一维等概率随机游走
            </button>
            <button
              onClick={() => setActiveSubTab("urn")}
              className={`w-full py-2.5 px-4 rounded-xl text-left text-sm font-medium transition-all ${
                activeSubTab === "urn"
                  ? "bg-indigo-500 text-white shadow-sm shadow-indigo-100"
                  : "bg-slate-50 text-slate-600 hover:bg-slate-100"
              }`}
            >
              🔴🔵 彩球摸球实验 (有无放回)
            </button>
            <button
              onClick={() => setActiveSubTab("coin")}
              className={`w-full py-2.5 px-4 rounded-xl text-left text-sm font-medium transition-all ${
                activeSubTab === "coin"
                  ? "bg-indigo-500 text-white shadow-sm shadow-indigo-100"
                  : "bg-slate-50 text-slate-600 hover:bg-slate-100"
              }`}
            >
              🪙 硬币投掷与二项分布极限
            </button>
            <button
              onClick={() => setActiveSubTab("stratified")}
              className={`w-full py-2.5 px-4 rounded-xl text-left text-sm font-medium transition-all ${
                activeSubTab === "stratified"
                  ? "bg-indigo-500 text-white shadow-sm shadow-indigo-100"
                  : "bg-slate-50 text-slate-600 hover:bg-slate-100"
              }`}
            >
              🗳️ 分层抽样骰子 urna (复合古典概率)
            </button>
          </div>
        </div>

        {/* Dynamic description of basic probability rules */}
        <div className="bg-gradient-to-tr from-slate-50 to-indigo-50/30 rounded-xl p-4 border border-indigo-100/30 space-y-2">
          <span className="text-xs font-mono text-indigo-600 font-semibold uppercase tracking-wider block mb-1">
            古典概率定义与收敛定理
          </span>
          <div className="text-xs text-slate-500 leading-normal space-y-2">
            <div>
              <Katex math="P(A) = \frac{\text{事件 } A \text{ 包含的基本结果数}}{\text{样本空间中基本结果总数}}" block />
            </div>
            <p className="font-sans text-[11px] leading-relaxed">
              当实验重复次数 <Katex math="n" /> 趋向于无穷大时，事件发生频率 <Katex math="f_n(A) = \frac{m}{n}" /> 必将无限逼近其理论概率 <Katex math="P(A)" />。
            </p>
          </div>
        </div>
      </div>

      {/* Main interaction workspace */}
      <div id="classical-workspace" className="lg:col-span-8 flex flex-col gap-6">
        {/* Dice Simulator */}
        {activeSubTab === "dice" && (
          <div id="dice-lab" className="bg-white border border-slate-100 rounded-2xl p-6 shadow-sm h-full flex flex-col justify-between">
            <div>
              <div className="flex justify-between items-center mb-6">
                <div>
                  <h3 className="text-lg font-medium text-slate-800">掷骰子概率收敛实验</h3>
                  <p className="text-xs text-slate-400">理论正六面体概率均分配 P(x=i) = 1/6 (≈16.67%)</p>
                </div>
                <div className="flex gap-2">
                  <button
                    onClick={resetDice}
                    className="p-2 border border-slate-200 rounded-lg hover:bg-slate-50 text-slate-500 transition-colors"
                  >
                    <RotateCcw className="h-4 w-4" />
                  </button>
                </div>
              </div>

              {/* Split screen: Real-time visual bouncing dice + probability bars */}
              <div className="grid grid-cols-1 md:grid-cols-12 gap-6 items-center mb-6">
                {/* Visual bouncing 3D styled dice container */}
                <div className="md:col-span-4 bg-gradient-to-br from-indigo-50/50 to-slate-50 rounded-xl p-4 border border-slate-100 flex flex-col items-center justify-center min-h-[220px]">
                  <span className="text-[9px] font-bold text-indigo-500 uppercase tracking-widest block mb-4">物理点数发生器</span>
                  <motion.div
                    animate={isRolling ? {
                      rotate: [0, 90, -180, 270, -360, 180, 0],
                      scale: [1, 1.2, 0.8, 1.15, 0.9, 1.05, 1],
                      x: [0, -15, 20, -25, 15, -10, 0],
                      y: [0, -20, 10, -15, 5, -5, 0]
                    } : {}}
                    transition={{ repeat: isRolling ? Infinity : 0, duration: 0.6, ease: "easeInOut" }}
                    className="w-24 h-24 bg-white border border-slate-200/50 rounded-3xl flex items-center justify-center shadow-xl relative"
                  >
                    {/* Render Dice dots helper */}
                    {(() => {
                      const dotsMap: Record<number, number[]> = {
                        1: [4],
                        2: [0, 8],
                        3: [0, 4, 8],
                        4: [0, 2, 6, 8],
                        5: [0, 2, 4, 6, 8],
                        6: [0, 2, 3, 5, 6, 8]
                      };
                      const activeDots = dotsMap[rollingDiceValue] || [4];
                      return (
                        <div className="grid grid-cols-3 gap-2 w-14 h-14 p-2 bg-slate-50 rounded-xl shadow-inner border border-slate-200/40">
                          {Array.from({ length: 9 }).map((_, idx) => (
                            <div key={idx} className="flex items-center justify-center w-3 h-3">
                              {activeDots.includes(idx) ? (
                                <div className={`rounded-full transition-all duration-300 ${rollingDiceValue === 1 ? "bg-rose-500 w-3 h-3" : "bg-slate-800 w-2 h-2"}`} />
                              ) : null}
                            </div>
                          ))}
                        </div>
                      );
                    })()}
                  </motion.div>
                  {lastRolledVal && (
                    <motion.span
                      initial={{ scale: 0.8, opacity: 0 }}
                      animate={{ scale: 1, opacity: 1 }}
                      className="text-xs font-semibold text-indigo-600 mt-4 bg-indigo-50 px-2 py-0.5 rounded-full"
                    >
                      刚才掷出: {lastRolledVal} 点
                    </motion.span>
                  )}
                </div>

                {/* Probability histogram */}
                <div className="md:col-span-8 flex flex-col gap-1">
                  <div className="grid grid-cols-6 gap-2.5 items-end h-44 border-b border-slate-100 pb-1 relative">
                    {/* 1/6 dashed theoretical expectation limit */}
                    <div className="absolute left-0 right-0 border-t border-dashed border-rose-300 text-[10px] text-rose-500 font-mono pl-1" style={{ bottom: "50%" }}>
                      等概率参考线 P(A) = 16.7%
                    </div>

                    {diceCountList.map((count, index) => {
                      const empirical = totalDiceRolls > 0 ? (count / totalDiceRolls) * 100 : 0;
                      // Max scale represents 33.33% expectation
                      const heightPercent = totalDiceRolls > 0 ? Math.min(100, (empirical / 33.33) * 100) : 0;

                      return (
                        <div key={index} className="flex-1 flex flex-col items-center h-full justify-end group">
                          <span className="text-[10px] font-mono text-indigo-600 font-semibold mb-0.5">
                            {empirical.toFixed(1)}%
                          </span>
                          <div className="w-full bg-slate-50 rounded-t-md overflow-hidden h-28 flex items-end">
                            <motion.div
                              animate={{ height: `${heightPercent}%` }}
                              transition={{ type: "spring", stiffness: 120, damping: 14 }}
                              className={`w-full ${
                                lastRolledVal === index + 1
                                  ? "bg-gradient-to-t from-indigo-500 to-indigo-400 brightness-110"
                                  : "bg-gradient-to-t from-slate-100 to-indigo-100 hover:from-slate-200 hover:to-indigo-200"
                              } rounded-t-sm`}
                            />
                          </div>
                          <div className="mt-1.5 w-6 h-6 rounded-md bg-white border border-slate-200 shadow-sm flex items-center justify-center text-xs font-bold text-slate-700">
                            {index + 1}
                          </div>
                          <span className="text-[9px] text-slate-400 font-mono mt-0.5">{count}次</span>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>

              <div className="flex justify-between items-center bg-slate-50 rounded-xl p-4 border border-slate-100 mb-6">
                <div className="grid grid-cols-3 gap-8 w-full text-center md:text-left">
                  <div>
                    <span className="text-slate-400 text-[10px] block font-medium">总掷出次数 (n)</span>
                    <span className="text-xl font-mono font-semibold text-slate-800">{totalDiceRolls}</span>
                  </div>
                  <div>
                    <span className="text-slate-400 text-[10px] block font-medium">最新结果</span>
                    <span className="text-xl font-sans font-semibold text-indigo-600">
                      {lastRolledVal ? `${lastRolledVal} 点` : "暂无"}
                    </span>
                  </div>
                  <div>
                    <span className="text-slate-400 text-[10px] block font-medium">波动振幅 (最大偏离值)</span>
                    <span className="text-xl font-mono font-semibold text-slate-800 animate-pulse">
                      {totalDiceRolls > 0
                        ? `${Math.max(...diceCountList.map(c => Math.abs(((c / totalDiceRolls) - 1/6) * 100))).toFixed(1)}%`
                        : "0.0%"}
                    </span>
                  </div>
                </div>
              </div>
            </div>

            {/* Click controllers for the dice rolling */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <button
                disabled={isRolling}
                onClick={() => rollDice(1)}
                className="py-3 px-4 rounded-xl bg-slate-100 hover:bg-slate-200 font-medium text-sm text-slate-700 disabled:opacity-50 transition-colors flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <Shuffle className="h-4 w-4 text-slate-500" />
                掷 1 次
              </button>
              <button
                disabled={isRolling}
                onClick={() => rollDice(50)}
                className="py-3 px-4 rounded-xl bg-slate-100 hover:bg-slate-200 font-medium text-sm text-slate-700 disabled:opacity-50 transition-colors flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <TrendingUp className="h-4 w-4 text-emerald-500" />
                快速 50 次
              </button>
              <button
                disabled={isRolling}
                onClick={() => rollDice(500)}
                className="py-3 px-4 rounded-xl bg-slate-100 hover:bg-slate-200 font-medium text-sm text-slate-700 disabled:opacity-50 transition-colors flex items-center justify-center gap-1.5 pointer-events-auto"
              >
                超级 500 次
              </button>
              <button
                disabled={isRolling}
                onClick={() => rollDice(2500)}
                className="py-3 px-4 rounded-xl bg-indigo-600 hover:bg-indigo-700 font-medium text-sm text-white disabled:opacity-50 transition-colors flex items-center justify-center gap-1.5 shadow-sm shadow-indigo-100 cursor-pointer"
              >
                极速 2500 次
              </button>
            </div>
          </div>
        )}

        {/* Cards Simulator */}
        {activeSubTab === "cards" && (
          <div id="cards-lab" className="bg-white border border-slate-100 rounded-2xl p-6 shadow-sm h-full flex flex-col justify-between">
            <div>
              <div className="flex justify-between items-center mb-6">
                <div>
                  <h3 className="text-lg font-medium text-slate-800">52张全样本空间古典分配</h3>
                  <p className="text-xs text-slate-400">抽出扑克牌，系统统计各花色与单双牌比率</p>
                </div>
                <button
                  onClick={resetCards}
                  className="p-2 border border-slate-200 rounded-lg hover:bg-slate-50 text-slate-500 transition-colors"
                >
                  <RotateCcw className="h-4 w-4" />
                </button>
              </div>

              {/* Dynamic cards drawing and statistics graphs */}
              <div className="grid grid-cols-1 md:grid-cols-12 gap-6 mb-6">
                {/* Visualizing Card drawing state */}
                <div className="md:col-span-5 bg-gradient-to-br from-indigo-50/50 to-slate-50 rounded-xl p-4 border border-slate-100 flex items-center justify-center min-h-[220px] relative overflow-hidden">
                  {/* Physical piled card layouts */}
                  <div className="absolute left-6 bottom-4 flex flex-col gap-1 select-none pointer-events-none opacity-40">
                    <span className="text-[9px] font-mono font-bold text-slate-400 rotate-90 origin-left">PHYSICAL DECK</span>
                  </div>

                  {drawnCards.length > 0 ? (
                    <div className="relative w-28 h-40">
                      {drawnCards.slice().reverse().map((card, idx) => {
                        const reversedIdx = drawnCards.length - 1 - idx;
                        return (
                          <motion.div
                            key={card.id}
                            initial={{ scale: 0.6, y: -100, rotate: -25, opacity: 0 }}
                            animate={{
                              scale: 1 - reversedIdx * 0.05,
                              y: reversedIdx * 8,
                              x: reversedIdx * -4,
                              rotate: reversedIdx * 4,
                              opacity: 1 - reversedIdx * 0.18
                            }}
                            className={`absolute inset-0 bg-white border border-slate-200 rounded-2xl shadow-[0_8px_16px_rgba(0,0,0,0.06)] p-3 flex flex-col justify-between select-none ${card.color}`}
                          >
                            <div className="text-base font-mono font-bold leading-none">{card.rank}</div>
                            <div className="text-4xl text-center self-center my-auto transition-transform hover:scale-110">{card.suit}</div>
                            <div className="text-base font-mono font-bold leading-none text-right self-end rotate-180 mb-0.5">{card.rank}</div>
                          </motion.div>
                        );
                      })}
                    </div>
                  ) : (
                    <div className="text-center p-6 text-slate-400">
                      {/* Virtual card pile stack illustration */}
                      <div className="relative w-16 h-24 mx-auto mb-3">
                        <div className="absolute inset-0 bg-indigo-500 border border-indigo-400 rounded-lg shadow-sm transform -rotate-6 translate-x-1" />
                        <div className="absolute inset-0 bg-indigo-600 border border-indigo-500 rounded-lg shadow-md transform rotate-3 -translate-x-1" />
                        <div className="absolute inset-0 bg-gradient-to-tr from-slate-800 to-indigo-900 border border-indigo-800 rounded-lg shadow-lg flex items-center justify-center">
                          <Sparkles className="h-5 w-5 text-indigo-300 animate-pulse" />
                        </div>
                      </div>
                      <p className="text-xs font-semibold text-slate-500 mt-2">牌堆整齐，等待抽取</p>
                    </div>
                  )}
                </div>

                {/* Drawn Probability stats */}
                <div className="md:col-span-7 flex flex-col gap-4 justify-center">
                  <h4 className="text-xs font-bold text-slate-400 uppercase tracking-wide">
                    花色发生概率统计 (共 {cardStats.red + cardStats.black} 次收集)
                  </h4>

                  {/* Red / Black breakdown */}
                  <div>
                    <div className="flex justify-between text-xs text-slate-600 font-mono mb-1.5">
                      <span className="font-medium">红桃+方块 (红) vs 梅花+黑桃 (黑)</span>
                      <span className="font-bold text-indigo-600">
                        {cardStats.red + cardStats.black > 0
                          ? ((cardStats.red / (cardStats.red + cardStats.black)) * 100).toFixed(1)
                          : "50.0"}%
                      </span>
                    </div>
                    <div className="h-3 bg-slate-100 rounded-full overflow-hidden flex shadow-inner">
                      <motion.div
                        animate={{ width: `${cardStats.red + cardStats.black > 0 ? (cardStats.red / (cardStats.red + cardStats.black)) * 100 : 50}%` }}
                        className="bg-rose-500"
                      />
                      <motion.div
                        animate={{ width: `${cardStats.red + cardStats.black > 0 ? (cardStats.black / (cardStats.red + cardStats.black)) * 100 : 50}%` }}
                        className="bg-slate-800"
                      />
                    </div>
                  </div>

                  {/* Suits individual breakdown */}
                  <div className="grid grid-cols-4 gap-2">
                    {[
                      { s: "♥️", name: "红桃", count: cardStats.hearts, color: "text-rose-500 bg-rose-50/50 hover:bg-rose-50 border-rose-100" },
                      { s: "♦️", name: "方块", count: cardStats.diamonds, color: "text-rose-500 bg-rose-50/50 hover:bg-rose-50 border-rose-100" },
                      { s: "♣️", name: "梅花", count: cardStats.clubs, color: "text-slate-800 bg-slate-50/50 hover:bg-slate-100 border-slate-200" },
                      { s: "♠️", name: "黑桃", count: cardStats.spades, color: "text-slate-800 bg-slate-50/50 hover:bg-slate-100 border-slate-200" }
                    ].map((item, idx) => {
                      const total = cardStats.red + cardStats.black;
                      const prob = total > 0 ? (item.count / total) * 100 : 0;
                      return (
                        <div key={idx} className={`p-2 rounded-xl border flex flex-col items-center transition-all ${item.color}`}>
                          <span className="text-xl font-bold">{item.s}</span>
                          <span className="text-[10px] text-slate-400 mt-1 font-sans">{item.name}</span>
                          <span className="text-xs font-mono font-bold mt-1 text-slate-700">{prob.toFixed(1)}%</span>
                        </div>
                      );
                    })}
                  </div>

                  {/* Face cards proportion */}
                  <div>
                    <div className="flex justify-between text-xs text-slate-600 font-mono mb-1.5">
                      <span>大牌/人头牌 (J,Q,K,A) 理论概率 30.8%</span>
                      <span className="font-bold text-indigo-600">
                        {cardStats.face + cardStats.number > 0
                          ? ((cardStats.face / (cardStats.face + cardStats.number)) * 100).toFixed(1)
                          : "30.8"}%
                      </span>
                    </div>
                    <div className="h-2 bg-slate-100 rounded-full overflow-hidden shadow-inner">
                      <motion.div
                        animate={{ width: `${cardStats.face + cardStats.number > 0 ? (cardStats.face / (cardStats.face + cardStats.number)) * 100 : 30.8}%` }}
                        className="h-full bg-indigo-500 rounded-full"
                      />
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Click controllers for the Card drawer */}
            <div className="grid grid-cols-3 gap-3">
              <button
                onClick={drawCard}
                className="col-span-2 py-3 px-4 rounded-xl bg-indigo-600 hover:bg-indigo-700 font-medium text-sm text-white transition-colors flex items-center justify-center gap-1.5 shadow-sm shadow-indigo-100 cursor-pointer"
              >
                <Shuffle className="h-4 w-4" />
                随机抽一张牌
              </button>
              <button
                onClick={() => {
                  for (let i = 0; i < 50; i++) drawCard();
                }}
                className="py-3 px-4 rounded-xl bg-slate-100 hover:bg-slate-200 font-medium text-sm text-slate-600 transition-colors cursor-pointer"
              >
                连续抽 50 张
              </button>
            </div>
          </div>
        )}

        {/* Random Walk */}
        {activeSubTab === "walk" && (
          <div id="walk-lab" className="bg-white border border-slate-100 rounded-2xl p-6 shadow-sm h-full flex flex-col justify-between">
            <div>
              <div className="flex justify-between items-center mb-4">
                <div>
                  <h3 className="text-lg font-medium text-slate-800">一维对称随机游走与大数极限</h3>
                  <p className="text-xs text-slate-400">每次 50% 等概率向左(-1)或向右(+1)，观测无数条轨迹最后的着陆形态</p>
                </div>
                <button
                  onClick={resetWalk}
                  className="p-2 border border-slate-200 rounded-lg hover:bg-slate-50 text-slate-500 transition-colors"
                >
                  <RotateCcw className="h-4 w-4" />
                </button>
              </div>

              {/* Slider variables control */}
              <div className="grid grid-cols-2 gap-4 mb-4 bg-slate-50 rounded-xl p-3 border border-slate-100">
                <div>
                  <label className="text-xs font-medium text-slate-600 block mb-1">单条游走步数设定: {walkSteps}</label>
                  <input
                    type="range"
                    min="10"
                    max="100"
                    step="10"
                    value={walkSteps}
                    onChange={(e) => setWalkSteps(Number(e.target.value))}
                    disabled={isWalking || isBulkAnimating}
                    className="w-full accent-indigo-500"
                  />
                </div>
                <div>
                  <label className="text-xs font-medium text-slate-600 block mb-1">演算帧动画周期: {walkSpeed}ms</label>
                  <input
                    type="range"
                    min="10"
                    max="150"
                    step="10"
                    value={walkSpeed}
                    onChange={(e) => setWalkSpeed(Number(e.target.value))}
                    disabled={isWalking || isBulkAnimating}
                    className="w-full accent-indigo-500"
                  />
                </div>
              </div>

              {/* Grid split: Path visualizer left, CLT Histogram right */}
              <div className="grid grid-cols-1 md:grid-cols-12 gap-6 mb-4">
                {/* Left side: Path rendering */}
                <div className="md:col-span-7 border border-slate-200 rounded-xl p-4 bg-slate-50/80 h-[340px] relative overflow-hidden flex flex-col justify-between shadow-inner">
                  {/* Grid layout decoration line */}
                  <div className="absolute top-1/2 left-0 right-0 border-t border-slate-200/80 border-dashed pointer-events-none" />

                  <svg className="w-full h-full absolute inset-0">
                    <defs>
                      <linearGradient id="indigoGrad" x1="0%" y1="0%" x2="100%" y2="0%">
                        <stop offset="0%" stopColor="#818cf8" stopOpacity="0.3" />
                        <stop offset="100%" stopColor="#4f46e5" stopOpacity="0.8" />
                      </linearGradient>
                    </defs>

                    {/* Render standard coordinate grids */}
                    <line x1="0" y1="50%" x2="100%" y2="50%" stroke="rgba(15, 23, 42, 0.1)" strokeDasharray="4 4" strokeLinecap="round" />
                    <line x1="0" y1="25%" x2="100%" y2="25%" stroke="rgba(15, 23, 42, 0.04)" strokeDasharray="3 3" />
                    <line x1="0" y1="75%" x2="100%" y2="75%" stroke="rgba(15, 23, 42, 0.04)" strokeDasharray="3 3" />

                    {/* Historical Paths */}
                    {walkPaths.map((path, pIdx) => {
                      const stepW = 100 / (walkSteps);
                      const points = path.map((pos, stepIdx) => {
                        const x = stepIdx * stepW;
                        const y = 50 - (pos * 3.5); // scale pos amplitude elegantly
                        return `${x}%,${y}%`;
                      }).join(" ");

                      return (
                        <polyline
                          key={pIdx}
                          fill="none"
                          stroke="rgba(79, 70, 229, 0.16)"
                          strokeWidth="1"
                          points={points}
                        />
                      );
                    })}

                    {/* Active Path playing (Single mode) */}
                    {currentWalkPath.length > 0 && !isBulkAnimating && (
                      <>
                        <polyline
                          fill="none"
                          stroke="#4f46e5"
                          strokeWidth="2.5"
                          points={currentWalkPath.map((pos, stepIdx) => {
                            const stepW = 100 / (walkSteps);
                            const x = stepIdx * stepW;
                            const y = 50 - (pos * 3.5);
                            return `${x}%,${y}%`;
                          }).join(" ")}
                        />
                        {/* Dynamic pulsing agent dot indicator */}
                        {(() => {
                          const lastVal = currentWalkPath[currentWalkPath.length - 1];
                          const xPct = `${(currentWalkPath.length - 1) * (100 / walkSteps)}%`;
                          const yPct = `${50 - (lastVal * 3.5)}%`;
                          return (
                            <circle
                              cx={xPct}
                              cy={yPct}
                              r="5"
                              fill="#4f46e5"
                              className="animate-ping"
                            />
                          );
                        })()}
                      </>
                    )}

                    {/* Active Paths playing (Bulk simulation mode) */}
                    {isBulkAnimating && bulkPaths.map((path, idx) => {
                      const stepW = 100 / (walkSteps);
                      const points = path.map((pos, stepIdx) => {
                        const x = stepIdx * stepW;
                        const y = 50 - (pos * 3.5);
                        return `${x}%,${y}%`;
                      }).join(" ");

                      const lastVal = path[path.length - 1] ?? 0;
                      const xPct = `${(path.length - 1) * (100 / walkSteps)}%`;
                      const yPct = `${50 - (lastVal * 3.5)}%`;

                      return (
                        <g key={`bulk-g-${idx}`}>
                          <polyline
                            fill="none"
                            stroke="url(#indigoGrad)"
                            strokeWidth="1.5"
                            className="opacity-70 animate-fadeIn"
                            points={points}
                          />
                          <circle
                            cx={xPct}
                            cy={yPct}
                            r="3.5"
                            fill="#4f46e5"
                            className="opacity-90 transition-all duration-100"
                          />
                        </g>
                      );
                    })}
                  </svg>

                  {/* Metadata display layout inside the canvas */}
                  <div className="z-10 flex justify-between">
                    <span className="text-[9px] font-mono text-indigo-700 font-semibold bg-indigo-50/90 px-2.5 py-1 rounded shadow-sm border border-indigo-100/80">
                      步进程: {isBulkAnimating ? `${bulkStepIndex} / ${walkSteps}` : `${currentWalkPath.length - 1} / ${walkSteps}`}
                    </span>
                    <span className="text-[9px] font-mono text-emerald-700 font-semibold bg-emerald-50/90 px-2.5 py-1 rounded shadow-sm border border-emerald-100/80">
                      位置坐标: {isBulkAnimating ? `并发中 (${bulkPaths.length}路)` : `${currentWalkPath[currentWalkPath.length - 1]}`}
                    </span>
                  </div>

                  <div className="z-10 self-end flex justify-between w-full font-mono text-[9px] text-slate-500">
                    <span>轨迹：{walkPaths.length} 条已封包</span>
                    <span className="text-indigo-600 font-medium">随机浮子 (X)</span>
                  </div>
                </div>

                {/* Right side: CLT bell curve histogram */}
                <div className="md:col-span-5 bg-gradient-to-br from-slate-50/60 to-indigo-50/20 border border-slate-200 rounded-xl p-4 flex flex-col justify-between h-[340px]">
                  <div className="flex justify-between items-center mb-2">
                    <div className="flex items-center gap-1">
                      <BarChart2 className="h-4 w-4 text-indigo-500" />
                      <span className="text-[11px] font-bold text-slate-700">终点分布极限直方模型</span>
                    </div>
                    <span className="text-[9px] font-mono text-indigo-600 bg-indigo-50 px-1.5 py-0.5 rounded font-bold border border-indigo-100">
                      样本集: {walkEndpoints.length} 次
                    </span>
                  </div>

                  {walkEndpoints.length > 0 ? (
                    <div className="flex-1 flex flex-col justify-end">
                      {/* Interactive bars representing Gauss curve */}
                      {(() => {
                        const bins = [-12, -10, -8, -6, -4, -2, 0, 2, 4, 6, 8, 10, 12];
                        const binCounts = bins.map(bMin => {
                          const count = walkEndpoints.filter(e => e === bMin || e === bMin + 1).length;
                          return { bin: bMin, count };
                        });
                        const maxCount = Math.max(1, ...binCounts.map(b => b.count));

                        return (
                          <div className="flex gap-1.5 h-48 items-end justify-between border-b border-slate-200 pb-1 relative">
                            {/* SVG overlay for Gaussian curve guide */}
                            <svg className="absolute inset-0 w-full h-full pointer-events-none">
                              {/* Central axis marker */}
                              <line x1="50%" y1="0" x2="50%" y2="100%" stroke="rgba(99,102,241,0.12)" strokeDasharray="3" />
                            </svg>

                            {binCounts.map((b, idx) => {
                              const htPct = (b.count / maxCount) * 100;
                              return (
                                <div key={idx} className="flex-1 flex flex-col items-center h-full justify-end group cursor-help animate-fadeIn">
                                  <span className="text-[8px] font-mono text-indigo-600 font-bold hidden group-hover:block transition-all mb-0.5 bg-indigo-50 px-0.5 rounded border border-indigo-100">
                                    {b.count}
                                  </span>
                                  <div className="w-full bg-slate-100/80 rounded-t h-full flex items-end">
                                    <motion.div
                                      animate={{ height: `${htPct}%` }}
                                      className="w-full bg-gradient-to-t from-indigo-500 to-indigo-400 rounded-t shadow-xs"
                                    />
                                  </div>
                                  <span className="text-[8px] text-slate-400 font-mono mt-1">{b.bin > 0 ? `+${b.bin}` : b.bin}</span>
                                </div>
                              );
                            })}
                          </div>
                        );
                      })()}
                      <p className="text-[9px] text-slate-400 mt-2 text-center">
                        随着游走批次增多，终点完美逼近**高斯钟形曲线**
                      </p>
                    </div>
                  ) : (
                    <div className="flex-1 flex flex-col items-center justify-center text-slate-300">
                      <BarChart2 className="h-10 w-10 stroke-1 mb-2 animate-bounce" />
                      <span className="text-[10px] text-slate-400">暂无落点统计，启动单条或批量爆刷</span>
                    </div>
                  )}
                </div>
              </div>

              {/* Show convergent histogram summary */}
              <div className="bg-indigo-50/50 border border-indigo-100/30 rounded-xl p-3 flex flex-col gap-1 mb-4">
                <span className="text-[10px] font-sans text-indigo-700 leading-relaxed block">
                  📖 <strong>中心极限定理 (CLT):</strong> 虽然每一次单独的游走充满随机性，但 100 甚至 500 个独立游走终点相加的极限和，必定服从以 0 为均值的**正态分布**。可以用下方批量跑批按钮直接引爆视觉奇迹！
                </span>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-3">
              <button
                disabled={isWalking || isBulkAnimating}
                onClick={startRandomWalk}
                className="py-3 px-4 rounded-xl bg-indigo-600 hover:bg-indigo-700 font-medium text-sm text-white disabled:opacity-50 transition-colors flex items-center justify-center gap-1.5 shadow-sm shadow-indigo-100 cursor-pointer"
              >
                <Play className="h-4 w-4" />
                单次跑道动画
              </button>
              <button
                disabled={isWalking || isBulkAnimating}
                onClick={() => startBulkWalkAnimation(20)}
                className="py-3 px-4 rounded-xl bg-indigo-50 hover:bg-indigo-100/80 font-medium text-sm text-indigo-700 disabled:opacity-50 transition-colors flex items-center justify-center gap-1.5 shadow-sm border border-indigo-100 cursor-pointer"
              >
                <Layers className="h-4 w-4 text-indigo-500" />
                批量动画演示 (20路)
              </button>
              <button
                disabled={isWalking || isBulkAnimating}
                onClick={() => runMultipleWalks(50)}
                className="py-3 px-4 rounded-xl bg-slate-100 hover:bg-indigo-50 hover:text-indigo-600 font-medium text-sm text-slate-700 disabled:opacity-50 transition-colors flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <TrendingUp className="h-4 w-4 text-emerald-500" />
                批量暴增 50 条
              </button>
              <button
                disabled={isWalking || isBulkAnimating}
                onClick={() => runMultipleWalks(250)}
                className="py-3 px-4 rounded-xl bg-slate-100 hover:bg-indigo-50 hover:text-indigo-600 font-medium text-sm text-slate-700 disabled:opacity-50 transition-colors flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <Sparkles className="h-4 w-4 text-amber-500" />
                极限催化 250 条
              </button>
            </div>
          </div>
        )}

        {/* Urn Simulator Tab */}
        {activeSubTab === "urn" && (
          <div id="urn-lab" className="bg-white border border-slate-100 rounded-2xl p-6 shadow-sm h-full flex flex-col justify-between">
            <div>
              <div className="flex justify-between items-center mb-6">
                <div>
                  <h3 className="text-lg font-medium text-slate-800">🔴🔵 双色彩球摸球实验 (有无放回)</h3>
                  <p className="text-xs text-slate-400">等可能性原则衍生：探索有放回（独立重复试验）与无放回（相关试凑）的基本古典概率区别</p>
                </div>
                <div className="flex gap-2">
                  <button
                    onClick={resetUrn}
                    className="p-2 border border-slate-200 rounded-lg hover:bg-slate-50 text-slate-500 transition-colors"
                  >
                    <RotateCcw className="h-4 w-4" />
                  </button>
                </div>
              </div>

              {/* Configurations */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6 bg-slate-50 rounded-xl p-4 border border-slate-100">
                <div>
                  <label className="text-xs font-semibold text-rose-600 block mb-1">🔴 初始红球总数: {redBallsCount}</label>
                  <input
                    type="range"
                    min="1"
                    max="20"
                    step="1"
                    value={redBallsCount}
                    onChange={(e) => setRedBallsCount(Number(e.target.value))}
                    disabled={isDrawingBall}
                    className="w-full accent-rose-500"
                  />
                </div>
                <div>
                  <label className="text-xs font-semibold text-indigo-600 block mb-1">🔵 初始蓝球总数: {blueBallsCount}</label>
                  <input
                    type="range"
                    min="1"
                    max="20"
                    step="1"
                    value={blueBallsCount}
                    onChange={(e) => setBlueBallsCount(Number(e.target.value))}
                    disabled={isDrawingBall}
                    className="w-full accent-indigo-500"
                  />
                </div>
                <div>
                  <label className="text-xs font-semibold text-slate-700 block mb-1">💼 摸球模式</label>
                  <div className="flex rounded-lg overflow-hidden border border-slate-200 h-9">
                    <button
                      onClick={() => {
                        setIsWithReplacement(true);
                        resetUrn();
                      }}
                      className={`flex-1 text-xs font-medium cursor-pointer transition-colors ${
                        isWithReplacement
                          ? "bg-indigo-600 text-white"
                          : "bg-white text-slate-600 hover:bg-slate-50"
                      }`}
                    >
                      有放回 (Binomial)
                    </button>
                    <button
                      onClick={() => {
                        setIsWithReplacement(false);
                        resetUrn();
                      }}
                      className={`flex-1 text-xs font-medium cursor-pointer transition-colors ${
                        !isWithReplacement
                          ? "bg-indigo-600 text-white"
                          : "bg-white text-slate-600 hover:bg-slate-50"
                      }`}
                    >
                      无放回 (Hypergeom)
                    </button>
                  </div>
                </div>
              </div>

              {/* Visualization Grid */}
              <div className="grid grid-cols-1 md:grid-cols-12 gap-6 items-center mb-6">
                {/* Visual Glass Jar */}
                <div className="md:col-span-5 bg-gradient-to-br from-indigo-50/30 to-slate-50 rounded-2xl p-4 border border-slate-200/50 flex flex-col items-center justify-between min-h-[300px] relative">
                  <div className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-2">等概率彩球缸</div>
                  
                  {/* Container Jar */}
                  <div className="relative w-44 h-52 bg-white/40 border-4 border-slate-300 rounded-b-4xl rounded-t-lg shadow-inner p-4 flex flex-wrap content-start gap-1 justify-center overflow-y-auto">
                    {Array.from({ length: remainingRed }).map((_, i) => (
                      <motion.div
                        key={`r-${i}`}
                        layout
                        initial={{ scale: 0 }}
                        animate={{ scale: 1 }}
                        exit={{ scale: 0 }}
                        className="w-5 h-5 rounded-full bg-gradient-to-tr from-rose-500 to-rose-400 border border-rose-600/30 shadow-sm flex items-center justify-center text-[10px] font-bold text-white select-none cursor-default"
                        title="红球"
                      >
                        🔴
                      </motion.div>
                    ))}
                    {Array.from({ length: remainingBlue }).map((_, i) => (
                      <motion.div
                        key={`b-${i}`}
                        layout
                        initial={{ scale: 0 }}
                        animate={{ scale: 1 }}
                        exit={{ scale: 0 }}
                        className="w-5 h-5 rounded-full bg-gradient-to-tr from-indigo-500 to-indigo-400 border border-indigo-600/30 shadow-sm flex items-center justify-center text-[10px] font-bold text-white select-none cursor-default"
                        title="蓝球"
                      >
                        🔵
                      </motion.div>
                    ))}
                    {(remainingRed === 0 && remainingBlue === 0) && (
                      <div className="absolute inset-0 flex flex-col items-center justify-center p-4 bg-slate-100/80 rounded-b-3xl">
                        <span className="text-xs font-semibold text-rose-500">缸内彩球已摸空！</span>
                        <span className="text-[10px] text-slate-400 mt-1 text-center">下次摸球将自动重置装满</span>
                      </div>
                    )}
                  </div>

                  <div className="w-full text-center mt-3 bg-slate-100/50 rounded-lg py-1 border border-slate-200/30 text-[11px] font-mono text-slate-600 font-medium">
                    {!isWithReplacement ? (
                      <span>剩余：红球 <b className="text-rose-500">{remainingRed}</b> / 蓝球 <b className="text-indigo-600">{remainingBlue}</b></span>
                    ) : (
                      <span>有放回模式下数量永恒</span>
                    )}
                  </div>
                </div>

                {/* Drawn Statistics Panel */}
                <div className="md:col-span-7 flex flex-col gap-4">
                  {/* Recent drawn tracker */}
                  <div>
                    <span className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider block mb-2">最近摸出轨迹 (最新最多呈现10个球):</span>
                    <div className="flex gap-2 min-h-11 bg-slate-50 rounded-xl p-2 border border-slate-100 items-center justify-start overflow-x-auto">
                      {recentDrawnBalls.length > 0 ? (
                        recentDrawnBalls.map((color, idx) => (
                          <motion.div
                            key={idx}
                            initial={{ scale: 0.2, x: -15, opacity: 0 }}
                            animate={{ scale: 1, x: 0, opacity: 1 }}
                            className={`w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold border shadow-3xs ${
                              color === "red"
                                ? "bg-rose-500 text-white border-rose-600"
                                : "bg-indigo-500 text-white border-indigo-600"
                            }`}
                          >
                            {color === "red" ? "红" : "蓝"}
                          </motion.div>
                        ))
                      ) : (
                        <span className="text-[11px] text-slate-400 px-1">暂无记录，请点击下方摸球</span>
                      )}
                    </div>
                  </div>

                  {/* Empirical frequency report */}
                  <div className="bg-slate-50 border border-slate-200/60 rounded-xl p-4 flex flex-col gap-3">
                    <div className="flex justify-between items-center text-xs font-bold text-slate-700">
                      <span>摸球古典事件统计</span>
                      <span className="text-indigo-600 bg-indigo-50 font-mono px-2 py-0.5 rounded">
                        总摸球次数: {urnStats.total}
                      </span>
                    </div>

                    {/* Red empirical stats */}
                    <div>
                      <div className="flex justify-between text-xs text-slate-600 mb-1">
                        <span className="flex items-center gap-1">🔴 <b className="font-semibold text-rose-500">红球频数:</b> {urnStats.red} 次</span>
                        <div className="font-mono text-[11px] flex gap-3">
                          <span>实际频率: <b className="text-indigo-600">{(urnStats.total > 0 ? (urnStats.red / urnStats.total * 100) : 0).toFixed(1)}%</b></span>
                          <span>理论单次概率: <b className="text-slate-500">{(redBallsCount / (redBallsCount + blueBallsCount) * 100).toFixed(1)}%</b></span>
                        </div>
                      </div>
                      <div className="h-3 bg-slate-200/60 rounded-full overflow-hidden flex shadow-inner">
                        <motion.div
                          animate={{ width: `${urnStats.total > 0 ? (urnStats.red / urnStats.total * 100) : 0}%` }}
                          className="bg-rose-500"
                        />
                      </div>
                    </div>

                    {/* Blue empirical stats */}
                    <div>
                      <div className="flex justify-between text-xs text-slate-600 mb-1">
                        <span className="flex items-center gap-1">🔵 <b className="font-semibold text-indigo-500">蓝球频数:</b> {urnStats.blue} 次</span>
                        <div className="font-mono text-[11px] flex gap-3">
                          <span>实际频率: <b className="text-indigo-600">{(urnStats.total > 0 ? (urnStats.blue / urnStats.total * 100) : 0).toFixed(1)}%</b></span>
                          <span>理论单次概率: <b className="text-slate-500">{(blueBallsCount / (redBallsCount + blueBallsCount) * 100).toFixed(1)}%</b></span>
                        </div>
                      </div>
                      <div className="h-3 bg-slate-200/60 rounded-full overflow-hidden flex shadow-inner">
                        <motion.div
                          animate={{ width: `${urnStats.total > 0 ? (urnStats.blue / urnStats.total * 100) : 0}%` }}
                          className="bg-indigo-500"
                        />
                      </div>
                    </div>
                  </div>

                  <p className="text-[11px] font-sans text-slate-500 leading-relaxed bg-indigo-50/40 p-3 rounded-lg border border-indigo-100/40">
                    💡 <strong>古典等可能定律：</strong> 在有放回模式下，每一次摸球都是相对互不干扰的**伯努利试验（次数 $n$ 递增呈现二项分布）**；在无放回模式下，红球和蓝球的总数量在不断减少，每一次抽取都影响后续的概率。这形成了典型的**超几何分布**。
                  </p>
                </div>
              </div>
            </div>

            {/* Click Controls */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <button
                disabled={isDrawingBall || (redBallsCount + blueBallsCount === 0)}
                onClick={() => drawUrnBall(1)}
                className="py-3 px-4 rounded-xl bg-slate-100 hover:bg-slate-200 font-medium text-sm text-slate-700 disabled:opacity-50 transition-colors flex items-center justify-center gap-1.5 cursor-pointer border border-slate-200"
              >
                摸 1 个球
              </button>
              <button
                disabled={isDrawingBall || (redBallsCount + blueBallsCount === 0)}
                onClick={() => drawUrnBall(10)}
                className="py-3 px-4 rounded-xl bg-slate-100 hover:bg-slate-200 font-medium text-sm text-slate-700 disabled:opacity-50 transition-colors flex items-center justify-center gap-1.5 cursor-pointer border border-slate-200"
              >
                快速摸 10 次
              </button>
              <button
                disabled={isDrawingBall || (redBallsCount + blueBallsCount === 0)}
                onClick={() => drawUrnBall(100)}
                className="py-3 px-4 rounded-xl bg-slate-100 hover:bg-slate-200 font-medium text-sm text-slate-700 disabled:opacity-50 transition-colors flex items-center justify-center gap-1.5 cursor-pointer border border-slate-200"
              >
                批量摸 100 次
              </button>
              <button
                disabled={isDrawingBall || (redBallsCount + blueBallsCount === 0)}
                onClick={() => drawUrnBall(1000)}
                className="py-3 px-4 rounded-xl bg-indigo-600 hover:bg-indigo-700 font-medium text-sm text-white disabled:opacity-50 transition-colors flex items-center justify-center gap-1.5 shadow-sm shadow-indigo-100 cursor-pointer"
              >
                极速摸 1000 次
              </button>
            </div>
          </div>
        )}

        {/* Coin Tossing Simulator Tab */}
        {activeSubTab === "coin" && (
          <div id="coin-lab" className="bg-white border border-slate-100 rounded-2xl p-6 shadow-sm h-full flex flex-col justify-between">
            <div>
              <div className="flex justify-between items-center mb-6">
                <div>
                  <h3 className="text-lg font-medium text-slate-800">🪙 共点并发硬币投掷与二项分布极限</h3>
                  <p className="text-xs text-slate-400">探寻正面/反面 (0/1) 的等可能性组合分配——经典的 $B(N, 0.5)$ 二项分布极限</p>
                </div>
                <div className="flex gap-2">
                  <button
                    onClick={resetCoinToss}
                    className="p-2 border border-slate-200 rounded-lg hover:bg-slate-50 text-slate-500 transition-colors"
                  >
                    <RotateCcw className="h-4 w-4" />
                  </button>
                </div>
              </div>

              {/* Configurations */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6 bg-slate-50 rounded-xl p-4 border border-slate-100">
                <div>
                  <label className="text-xs font-semibold text-slate-700 block mb-1">
                    同时抛掷的硬币个数 (N): <span className="text-indigo-600 font-bold">{coinCount}</span> 个
                  </label>
                  <input
                    type="range"
                    min="1"
                    max="10"
                    step="1"
                    value={coinCount}
                    onChange={(e) => {
                      setCoinCount(Number(e.target.value));
                      resetCoinToss();
                    }}
                    disabled={isTossingCoin}
                    className="w-full accent-indigo-500"
                  />
                  <span className="text-[10px] text-slate-400">改变硬币数量会自动清空当前抛币实验历史</span>
                </div>
                <div className="flex flex-col justify-center">
                  <div className="bg-indigo-50/50 rounded-xl p-3 border border-indigo-100/30 text-xs font-mono text-slate-600 leading-normal">
                    📊 <strong>硬币正面期待:</strong> 单次抛掷硬币获得正面的可能结果符合等概率古典模型 [正, 反]，正面积分概率 P = 0.5。抛掷 N 枚硬币，出现 k 个正面的概率符合经典的二项分布公式。
                  </div>
                </div>
              </div>

              {/* Visualized Grid */}
              <div className="grid grid-cols-1 md:grid-cols-12 gap-6 mb-6">
                {/* Visual Coins panel */}
                <div className="md:col-span-5 bg-gradient-to-br from-indigo-50/40 to-slate-50 border border-slate-200/50 rounded-2xl p-4 flex flex-col justify-between items-center min-h-[300px] relative overflow-hidden">
                  <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest block mb-4">
                    等概投掷舱 ({coinCount} 枚硬币)
                  </span>

                  {latestTossResult.length > 0 ? (
                    <div className="grid grid-cols-3 sm:grid-cols-4 gap-3 justify-center items-center w-full px-2">
                      {latestTossResult.map((isHead, idx) => (
                        <motion.div
                          key={idx}
                          animate={isTossingCoin ? {
                            rotateY: [0, 360, 720, 1080],
                            scale: [1, 1.2, 0.8, 1],
                            y: [0, -30, 20, 0]
                          } : {}}
                          transition={{ duration: 0.6, ease: "easeInOut" }}
                          className={`w-14 h-14 rounded-full border shadow-md flex flex-col items-center justify-center font-bold font-sans relative select-none ${
                            isHead
                              ? "bg-gradient-to-br from-amber-400 to-amber-500 text-white border-amber-600 shadow-amber-200"
                              : "bg-gradient-to-br from-slate-200 to-slate-300 text-slate-700 border-slate-400 shadow-slate-100"
                          }`}
                        >
                          <div className={`absolute inset-1 rounded-full border border-dashed flex items-center justify-center ${
                            isHead ? "border-amber-300/60" : "border-slate-400/40"
                          }`}>
                            <span className="text-sm font-bold">{isHead ? "正" : "反"}</span>
                          </div>
                        </motion.div>
                      ))}
                    </div>
                  ) : (
                    <div className="text-center text-slate-400 p-6 my-auto">
                      <div className="w-12 h-12 rounded-full border-4 border-dashed border-slate-300 flex items-center justify-center mx-auto mb-3 animate-spin">
                        🪙
                      </div>
                      <span className="text-xs font-semibold">就绪中，点击下方开始投币</span>
                    </div>
                  )}

                  <div className="mt-3 w-full bg-slate-100/50 text-[11px] font-mono rounded-lg py-1 text-slate-600 text-center border border-slate-200/20">
                    最新落点: {latestTossResult.length > 0 ? (
                      <b>正面(正) <span className="text-amber-500 font-bold">{latestTossResult.filter(f => f).length}</span>枚 / 反面(反) <span className="text-slate-500 font-bold">{latestTossResult.filter(f => !f).length}</span>枚</b>
                    ) : (
                      <span>期待投出</span>
                    )}
                  </div>
                </div>

                {/* Bell curve Histogram */}
                <div className="md:col-span-7 bg-gradient-to-br from-slate-50/70 to-indigo-50/20 border border-slate-200 rounded-2xl p-4 flex flex-col justify-between min-h-[300px]">
                  <div className="flex justify-between items-center mb-2">
                    <span className="text-[11px] font-bold text-slate-700 flex items-center gap-1">
                      二项分布样本实际概率分布 (正面个数为 $k$)
                    </span>
                    <span className="text-[9px] font-mono text-indigo-600 bg-indigo-50 border border-indigo-100 px-1.5 py-0.5 rounded font-bold">
                      总投掷次数: {totalTosses}
                    </span>
                  </div>

                  {totalTosses > 0 ? (
                    <div className="flex-1 flex flex-col justify-end mt-2 animate-fadeIn">
                      {(() => {
                        const statsMap: Record<number, number> = {};
                        for (let k = 0; k <= coinCount; k++) {
                          statsMap[k] = 0;
                        }
                        coinTossHistory.forEach(heads => {
                          if (heads <= coinCount) {
                            statsMap[heads] = (statsMap[heads] || 0) + 1;
                          }
                        });

                        const maxCount = Math.max(1, ...Object.values(statsMap));

                        return (
                          <div className="flex gap-2 h-44 items-end justify-between border-b border-slate-200 pb-1 relative">
                            {Object.keys(statsMap).map(key => {
                              const kVal = Number(key);
                              const count = statsMap[kVal];
                              const empPct = (count / totalTosses) * 100;
                              const theoPct = getBinomialTheoretical(coinCount, kVal) * 100;

                              return (
                                <div key={kVal} className="flex-1 flex flex-col items-center h-full justify-end group relative">
                                  <div className="absolute -top-12 hidden group-hover:block bg-indigo-900 text-white font-mono text-[9px] p-1.5 rounded border border-indigo-800 shadow-md z-35 pointer-events-none line-clamp-2 w-28 whitespace-normal text-center">
                                    实际: {count}次 ({empPct.toFixed(1)}%)<br/>理论: {theoPct.toFixed(1)}%
                                  </div>

                                  <div className="w-full h-32 flex items-end justify-center gap-1">
                                    {/* Empirical Bar */}
                                    <div className="w-1/2 bg-slate-100/50 h-full flex items-end rounded-t overflow-hidden">
                                      <motion.div
                                        animate={{ height: `${empPct > 0 ? (empPct / Math.max(empPct, theoPct, 1)) * 100 : 0}%` }}
                                        className="w-full bg-gradient-to-t from-amber-500 to-amber-400 rounded-t"
                                      />
                                    </div>
                                    {/* Theoretical Bar */}
                                    <div className="w-1/2 bg-slate-100/50 h-full flex items-end rounded-t overflow-hidden">
                                      <motion.div
                                        animate={{ height: `${theoPct > 0 ? (theoPct / Math.max(empPct, theoPct, 1)) * 100 : 0}%` }}
                                        className="w-full bg-gradient-to-t from-indigo-500/80 to-indigo-400/80 rounded-t border-t border-indigo-500"
                                      />
                                    </div>
                                  </div>

                                  <span className="text-[10px] text-slate-700 font-bold font-mono mt-1.5">{kVal} 正</span>
                                </div>
                              );
                            })}
                          </div>
                        );
                      })()}
                      <div className="flex justify-between items-center mt-3 font-sans text-[10px] text-slate-400">
                        <span className="flex items-center gap-1">
                          <span className="w-2.5 h-2.5 bg-amber-500 rounded-sm" /> 实际频率
                        </span>
                        <span className="flex items-center gap-1">
                          <span className="w-2.5 h-2.5 bg-indigo-500 rounded-sm" /> 理论二项分布
                        </span>
                      </div>
                    </div>
                  ) : (
                    <div className="flex-1 flex flex-col items-center justify-center text-slate-300">
                      <BarChart2 className="h-10 w-10 stroke-1 mb-2 animate-bounce" />
                      <span className="text-[10px] text-slate-400">暂无并发现象。启动单次投掷或批量极限暴刷</span>
                    </div>
                  )}
                </div>
              </div>
            </div>

            {/* Flipper Buttons */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <button
                disabled={isTossingCoin}
                onClick={() => tossCoins(1)}
                className="py-3 px-4 rounded-xl bg-slate-100 hover:bg-slate-200 font-medium text-sm text-slate-700 disabled:opacity-50 transition-colors flex items-center justify-center gap-1.5 cursor-pointer border border-slate-200"
              >
                投掷一次
              </button>
              <button
                disabled={isTossingCoin}
                onClick={() => tossCoins(100)}
                className="py-3 px-4 rounded-xl bg-slate-100 hover:bg-slate-200 font-medium text-sm text-slate-700 disabled:opacity-50 transition-colors flex items-center justify-center gap-1.5 cursor-pointer border border-slate-200"
              >
                追加投 100 次
              </button>
              <button
                disabled={isTossingCoin}
                onClick={() => tossCoins(1000)}
                className="py-3 px-4 rounded-xl bg-slate-100 hover:bg-slate-200 font-medium text-sm text-slate-700 disabled:opacity-50 transition-colors flex items-center justify-center gap-1.5 cursor-pointer border border-slate-200"
              >
                超级投 1000 次
              </button>
              <button
                disabled={isTossingCoin}
                onClick={() => tossCoins(5000)}
                className="py-3 px-4 rounded-xl bg-indigo-600 hover:bg-indigo-700 font-medium text-sm text-white disabled:opacity-50 transition-colors flex items-center justify-center gap-1.5 shadow-sm shadow-indigo-100 cursor-pointer"
              >
                极限暴推 5000 次
              </button>
            </div>
          </div>
        )}

        {/* Stratified Sampling Dice Urn Tab */}
        {activeSubTab === "stratified" && (
          <div id="stratified-lab" className="bg-white border border-slate-100 rounded-2xl p-6 shadow-sm h-full flex flex-col justify-between">
            <div>
              <div className="flex justify-between items-center mb-6">
                <div>
                  <h3 className="text-lg font-medium text-slate-800">🗳️ 复合古典空间：分层抽样骰子 Urna 实验</h3>
                  <p className="text-xs text-slate-400">
                    探究全概率公式：容器中载有不同面数骰子，经历“先随机抽一个，再骰掷”两个阶段的复合古典概率。
                  </p>
                </div>
                <div className="flex gap-2">
                  <button
                    onClick={resetStratifiedLab}
                    className="p-2 border border-slate-200 rounded-lg hover:bg-slate-50 text-slate-500 transition-colors cursor-pointer"
                    title="重置实验"
                  >
                    <RotateCcw className="h-4 w-4" />
                  </button>
                </div>
              </div>

              {/* Configurations */}
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6 bg-slate-50 rounded-xl p-4 border border-slate-100">
                {/* D4 Count */}
                <div className="flex flex-col items-center bg-white p-3 rounded-lg border border-slate-200/60 shadow-xs">
                  <span className="text-[11px] font-bold text-emerald-600 mb-1.5 flex items-center gap-1">⧓ D4 (4面)</span>
                  <div className="flex items-center gap-2">
                    <button
                      disabled={isDrawingStratified || d4Count <= 0}
                      onClick={() => {
                        setD4Count(prev => Math.max(0, prev - 1));
                        resetStratifiedLab();
                      }}
                      className="w-7 h-7 rounded bg-slate-100 text-slate-600 font-bold hover:bg-slate-200 flex items-center justify-center disabled:opacity-40 cursor-pointer"
                    >
                      -
                    </button>
                    <span className="font-mono font-bold text-sm w-4 text-center">{d4Count}</span>
                    <button
                      disabled={isDrawingStratified || d4Count >= 10}
                      onClick={() => {
                        setD4Count(prev => Math.min(10, prev + 1));
                        resetStratifiedLab();
                      }}
                      className="w-7 h-7 rounded bg-slate-100 text-slate-600 font-bold hover:bg-slate-200 flex items-center justify-center disabled:opacity-40 cursor-pointer"
                    >
                      +
                    </button>
                  </div>
                </div>

                {/* D6 Count */}
                <div className="flex flex-col items-center bg-white p-3 rounded-lg border border-slate-200/60 shadow-xs">
                  <span className="text-[11px] font-bold text-orange-600 mb-1.5 flex items-center gap-1 flex-wrap">⎔ D6 (6面)</span>
                  <div className="flex items-center gap-2">
                    <button
                      disabled={isDrawingStratified || d6Count <= 0}
                      onClick={() => {
                        setD6Count(prev => Math.max(0, prev - 1));
                        resetStratifiedLab();
                      }}
                      className="w-7 h-7 rounded bg-slate-100 text-slate-600 font-bold hover:bg-slate-200 flex items-center justify-center disabled:opacity-40 cursor-pointer"
                    >
                      -
                    </button>
                    <span className="font-mono font-bold text-sm w-4 text-center">{d6Count}</span>
                    <button
                      disabled={isDrawingStratified || d6Count >= 10}
                      onClick={() => {
                        setD6Count(prev => Math.min(10, prev + 1));
                        resetStratifiedLab();
                      }}
                      className="w-7 h-7 rounded bg-slate-100 text-slate-600 font-bold hover:bg-slate-200 flex items-center justify-center disabled:opacity-40 cursor-pointer"
                    >
                      +
                    </button>
                  </div>
                </div>

                {/* D8 Count */}
                <div className="flex flex-col items-center bg-white p-3 rounded-lg border border-slate-200/60 shadow-xs">
                  <span className="text-[11px] font-bold text-cyan-600 mb-1.5 flex items-center gap-1">⬦ D8 (8面)</span>
                  <div className="flex items-center gap-2">
                    <button
                      disabled={isDrawingStratified || d8Count <= 0}
                      onClick={() => {
                        setD8Count(prev => Math.max(0, prev - 1));
                        resetStratifiedLab();
                      }}
                      className="w-7 h-7 rounded bg-slate-100 text-slate-600 font-bold hover:bg-slate-200 flex items-center justify-center disabled:opacity-40 cursor-pointer"
                    >
                      -
                    </button>
                    <span className="font-mono font-bold text-sm w-4 text-center">{d8Count}</span>
                    <button
                      disabled={isDrawingStratified || d8Count >= 10}
                      onClick={() => {
                        setD8Count(prev => Math.min(10, prev + 1));
                        resetStratifiedLab();
                      }}
                      className="w-7 h-7 rounded bg-slate-100 text-slate-600 font-bold hover:bg-slate-200 flex items-center justify-center disabled:opacity-40 cursor-pointer"
                    >
                      +
                    </button>
                  </div>
                </div>

                {/* D12 Count */}
                <div className="flex flex-col items-center bg-white p-3 rounded-lg border border-slate-200/60 shadow-xs">
                  <span className="text-[11px] font-bold text-violet-600 mb-1.5 flex items-center gap-1">⬢ D12 (12面)</span>
                  <div className="flex items-center gap-2">
                    <button
                      disabled={isDrawingStratified || d12Count <= 0}
                      onClick={() => {
                        setD12Count(prev => Math.max(0, prev - 1));
                        resetStratifiedLab();
                      }}
                      className="w-7 h-7 rounded bg-slate-100 text-slate-600 font-bold hover:bg-slate-200 flex items-center justify-center disabled:opacity-40 cursor-pointer"
                    >
                      -
                    </button>
                    <span className="font-mono font-bold text-sm w-4 text-center">{d12Count}</span>
                    <button
                      disabled={isDrawingStratified || d12Count >= 10}
                      onClick={() => {
                        setD12Count(prev => Math.min(10, prev + 1));
                        resetStratifiedLab();
                      }}
                      className="w-7 h-7 rounded bg-slate-100 text-slate-600 font-bold hover:bg-slate-200 flex items-center justify-center disabled:opacity-40 cursor-pointer"
                    >
                      +
                    </button>
                  </div>
                </div>
              </div>

              {/* Visualization Grid */}
              <div className="grid grid-cols-1 md:grid-cols-12 gap-6 items-start mb-6">
                {/* Visual Glass Jar */}
                <div className="md:col-span-5 bg-gradient-to-br from-indigo-50/20 to-slate-50 border border-slate-200/60 rounded-2xl p-4 flex flex-col justify-between items-center min-h-[360px] relative">
                  <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest block mb-1">
                    分层微观骰子 Urna 容器
                  </span>

                  {/* Dice jar representation */}
                  <div className="w-full relative h-40 bg-white/40 border-2 border-dashed border-slate-300 rounded-xl p-3 flex flex-wrap content-start gap-1.5 justify-center overflow-y-auto">
                    {Array.from({ length: d4Count }).map((_, i) => (
                      <div key={`d4-${i}`} className="px-2 py-1 rounded bg-emerald-50 text-emerald-700 text-[10px] font-semibold flex items-center gap-1 shadow-3xs border border-emerald-200/60">
                        <span>⧓ D4</span>
                      </div>
                    ))}
                    {Array.from({ length: d6Count }).map((_, i) => (
                      <div key={`d6-${i}`} className="px-2 py-1 rounded bg-orange-50 text-orange-850 text-[10px] font-semibold flex items-center gap-1 shadow-3xs border border-orange-200/60">
                        <span>⎔ D6</span>
                      </div>
                    ))}
                    {Array.from({ length: d8Count }).map((_, i) => (
                      <div key={`d8-${i}`} className="px-2 py-1 rounded bg-cyan-50 text-cyan-700 text-[10px] font-semibold flex items-center gap-1 shadow-3xs border border-cyan-200/60">
                        <span>⬦ D8</span>
                      </div>
                    ))}
                    {Array.from({ length: d12Count }).map((_, i) => (
                      <div key={`d12-${i}`} className="px-2 py-1 rounded bg-violet-50 text-violet-700 text-[10px] font-semibold flex items-center gap-1 shadow-3xs border border-violet-200/60">
                        <span>⬢ D12</span>
                      </div>
                    ))}
                    {d4Count + d6Count + d8Count + d12Count === 0 && (
                      <div className="absolute inset-0 flex items-center justify-center bg-slate-100/60 rounded-xl">
                        <span className="text-xs text-rose-500 font-semibold">缸中无骰，请点击上方“+”放入！</span>
                      </div>
                    )}
                  </div>

                  {/* Highlighting selected info */}
                  <div className="my-4 h-24 flex flex-col items-center justify-center w-full">
                    {lastSelectedDie !== null && lastSelectedRollValue !== null ? (
                      <motion.div
                        key={`${lastSelectedDie}-${lastSelectedRollValue}`}
                        initial={{ scale: 0.8, rotate: -15, opacity: 0 }}
                        animate={{ scale: 1, rotate: 0, opacity: 1 }}
                        className="flex flex-col items-center justify-center p-3 bg-white rounded-xl border border-indigo-200 relative shadow-sm"
                      >
                        {/* Selected Dice Style Badge */}
                        <div className={`text-xs px-2.5 py-0.5 rounded-full font-bold mb-1.5 ${
                          lastSelectedDie === 4 ? "bg-emerald-100 text-emerald-800" :
                          lastSelectedDie === 6 ? "bg-orange-100 text-orange-850" :
                          lastSelectedDie === 8 ? "bg-cyan-100 text-cyan-800" :
                          "bg-violet-100 text-violet-800"
                        }`}>
                          {lastSelectedDie === 4 && "⧓ D4 骰子"}
                          {lastSelectedDie === 6 && "⎔ D6 骰子"}
                          {lastSelectedDie === 8 && "⬦ D8 骰子"}
                          {lastSelectedDie === 12 && "⬢ D12 骰子"}
                        </div>
                        {/* Big outcomes display */}
                        <div className="flex items-center gap-1.5">
                          <span className="text-[10px] text-slate-400 font-medium">掷出面值：</span>
                          <span className="text-2xl font-black font-mono text-slate-800">{lastSelectedRollValue}</span>
                        </div>
                      </motion.div>
                    ) : (
                      <div className="text-center text-slate-400">
                        <div className="w-10 h-10 rounded-full border border-dashed border-slate-300 flex items-center justify-center mx-auto mb-2 text-sm text-slate-500">
                          🗳️
                        </div>
                        <span className="text-xs">期待抽取并投掷，请点击下方交互</span>
                      </div>
                    )}
                  </div>

                  {/* Summary Text representation */}
                  <div className="text-[11px] leading-relaxed font-sans text-slate-500 bg-indigo-50/40 p-3 rounded-lg w-full border border-indigo-100/20">
                    📐 <strong>样本分层说明:</strong> 设 <Katex math="D" /> 为抽取的骰子类型，<Katex math="X" /> 为扔出的结果。根据<strong>全概率定理 (Law of Total Probability)</strong>：
                    <div className="my-1.5 overflow-x-auto">
                      <Katex math="P(X = x) = \sum_{d \in \{4,6,8,12\}} P(D = d) \cdot P(X = x \mid D = d)" block />
                    </div>
                  </div>
                </div>

                {/* Right Column: Dynamic Stats & Comparison Charts */}
                <div className="md:col-span-7 flex flex-col gap-4">
                  {/* Part 1: Selected Die distribution comparison */}
                  <div className="bg-slate-50 border border-slate-200/50 rounded-2xl p-4">
                    <span className="text-xs font-bold text-slate-700 block mb-2 font-sans flex items-center gap-1">
                      1. 阶段抽取骰子概率分布 <Katex math="P(D = d)" />
                    </span>
                    <div className="grid grid-cols-4 gap-2 text-center font-mono">
                      {[4, 6, 8, 12].map((dieSize) => {
                        const countMap: Record<number, number> = { 4: d4Count, 6: d6Count, 8: d8Count, 12: d12Count };
                        const dieCount = countMap[dieSize];
                        const totalConfigDice = d4Count + d6Count + d8Count + d12Count;
                        const empiricalCount = stratifiedStats.dieDraws[dieSize as 4 | 6 | 8 | 12] || 0;
                        const empiricalRate = stratifiedStats.total > 0 ? (empiricalCount / stratifiedStats.total) * 100 : 0;
                        const theoreticalRate = totalConfigDice > 0 ? (dieCount / totalConfigDice) * 100 : 0;
                        const isSelected = lastSelectedDie === dieSize;

                        return (
                          <motion.div
                            key={dieSize}
                            animate={{
                              scale: isSelected ? 1.08 : 1.0,
                              borderColor: isSelected
                                ? (dieSize === 4 ? "#10b981" : dieSize === 6 ? "#f97316" : dieSize === 8 ? "#06b6d4" : "#8b5cf6")
                                : "#e2e8f0",
                              boxShadow: isSelected
                                ? `0 10px 15px -3px rgba(${
                                    dieSize === 4 ? "16,185,129" : dieSize === 6 ? "249,115,22" : dieSize === 8 ? "6,182,212" : "139,92,246"
                                  }, 0.25)`
                                : "0 1px 2px 0 rgba(0,0,0,0.05)",
                            }}
                            transition={{ type: "spring", stiffness: 300, damping: 15 }}
                            className="bg-white p-2 rounded-lg border transition-all"
                          >
                            <b className={`text-xs block ${
                              dieSize === 4 ? "text-emerald-600" :
                              dieSize === 6 ? "text-orange-600" :
                              dieSize === 8 ? "text-cyan-600" :
                              "text-violet-600"
                            }`}>D{dieSize}</b>
                            <span className="text-[9px] text-slate-400 block">数量: {dieCount}只</span>
                            <div className="mt-1 flex flex-col items-center">
                              <span className="text-[10px] font-bold text-slate-700 leading-tight">
                                {empiricalRate.toFixed(1)}% <span className="text-[8px] text-slate-400 font-normal">(实)</span>
                              </span>
                              <span className="text-[9px] text-slate-400">
                                {theoreticalRate.toFixed(1)}% <span className="text-[8px] text-slate-400 font-normal">(理)</span>
                              </span>
                            </div>
                          </motion.div>
                        );
                      })}
                    </div>
                  </div>

                  {/* Part 2: Outcome 1 to 12 Composite Comparison Bar Chart */}
                  <div className="bg-gradient-to-br from-slate-50/70 to-indigo-50/20 border border-slate-200 rounded-2xl p-4 flex flex-col justify-between min-h-[220px]">
                    <div className="flex justify-between items-center mb-1">
                      <span className="text-xs font-bold text-slate-700 flex items-center gap-1.5 font-sans">
                        2. 阶段掷出面值最终全概率分布 <Katex math="P(X = x)" />
                      </span>
                      <span className="text-[9px] font-mono text-indigo-600 bg-indigo-50 border border-indigo-100 px-1.5 py-0.5 rounded font-bold">
                        总样本: {stratifiedStats.total}
                      </span>
                    </div>

                    {stratifiedStats.total > 0 ? (
                      <div className="flex-1 flex flex-col justify-end mt-2 animate-fadeIn">
                        <div className="flex gap-1 h-32 items-end justify-between border-b border-slate-200 pb-1 relative">
                          {Array.from({ length: 12 }, (_, i) => i + 1).map(xVal => {
                            const count = stratifiedStats.outcomeCounts[xVal] || 0;
                            const empPct = (count / stratifiedStats.total) * 100;
                            const theoPct = getTheoreticalStratifiedProb(xVal) * 100;

                            return (
                              <div key={xVal} className="flex-1 flex flex-col items-center h-full justify-end group relative mx-0.5">
                                <div className="absolute -top-12 hidden group-hover:block bg-indigo-900 text-white font-mono text-[9px] p-1.5 rounded border border-indigo-800 shadow-md z-35 pointer-events-none w-24 text-center">
                                  面值: {xVal}<br/>
                                  实际: {empPct.toFixed(1)}%<br/>
                                  理论: {theoPct.toFixed(1)}%
                                </div>

                                <div className="w-full h-24 flex items-end justify-center gap-0.5">
                                  {/* Empirical Bar */}
                                  <div className="w-1/2 bg-slate-100/30 h-full flex items-end rounded-xs overflow-hidden">
                                    <motion.div
                                      animate={{ height: `${empPct > 0 ? (empPct / Math.max(empPct, theoPct, 1)) * 100 : 0}%` }}
                                      className="w-full bg-amber-400"
                                    />
                                  </div>
                                  {/* Theoretical Bar */}
                                  <div className="w-1/2 bg-slate-100/30 h-full flex items-end rounded-xs overflow-hidden">
                                    <motion.div
                                      animate={{ height: `${theoPct > 0 ? (theoPct / Math.max(empPct, theoPct, 1)) * 100 : 0}%` }}
                                      className="w-full bg-indigo-500"
                                    />
                                  </div>
                                </div>

                                <span className="text-[9px] scale-90 text-slate-700 font-bold font-mono mt-1">{xVal}</span>
                              </div>
                            );
                          })}
                        </div>
                        <div className="flex justify-between items-center mt-2 font-sans text-[10px] text-slate-400">
                          <span className="flex items-center gap-1">
                            <span className="w-2.5 h-2.5 bg-amber-400 rounded-sm" /> 实际模拟频数频率
                          </span>
                          <span className="flex items-center gap-1">
                            <span className="w-2.5 h-2.5 bg-indigo-500 rounded-sm" /> 复合理论全概率 (全概率公式)
                          </span>
                        </div>
                      </div>
                    ) : (
                      <div className="flex-1 flex flex-col items-center justify-center text-slate-300">
                        <BarChart2 className="h-9 w-9 stroke-1 mb-1 animate-bounce" />
                        <span className="text-[10px] text-slate-400 text-center font-sans">
                          暂无试验数据。请点击下方投掷，见证模拟频率和大数定律最终完美契合理论极限定理
                        </span>
                      </div>
                    )}
                  </div>

                  {/* Recent drawn balls for audit */}
                  <div>
                    <span className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider block mb-1 font-sans">
                      最近抽取骰掷轨迹 (最多10条):
                    </span>
                    <div className="min-h-12 bg-slate-50 border border-slate-100 rounded-xl p-2 flex items-center justify-start overflow-hidden relative">
                      <div className="flex gap-2 w-full overflow-x-auto py-1 items-center">
                        <AnimatePresence mode="popLayout">
                          {recentStratifiedHistory.length > 0 ? (
                            recentStratifiedHistory.map((item) => (
                              <motion.div
                                key={item.id}
                                layout
                                initial={{ scale: 0.2, x: -30, opacity: 0 }}
                                animate={{ scale: 1, x: 0, opacity: 1 }}
                                exit={{ scale: 0.1, x: 30, opacity: 0 }}
                                transition={{ type: "spring", stiffness: 350, damping: 25 }}
                                className={`px-2.5 py-1 rounded-lg flex items-center justify-center text-[10px] font-mono font-bold border shadow-4xs gap-1 shrink-0 ${
                                  item.die === 4 ? "bg-emerald-50 text-emerald-800 border-emerald-300" :
                                  item.die === 6 ? "bg-orange-55 text-orange-850 border-orange-300" :
                                  item.die === 8 ? "bg-cyan-50 text-cyan-800 border-cyan-300" :
                                  "bg-violet-50 text-violet-800 border-violet-300"
                                }`}
                              >
                                <span>D{item.die}</span>
                                <span className="bg-white/80 px-1 rounded font-mono font-black">{item.value}</span>
                              </motion.div>
                            ))
                          ) : (
                            <span className="text-[10px] text-slate-400 px-1 font-sans">无轨迹信息，期待您的投掷！</span>
                          )}
                        </AnimatePresence>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Flipper Interaction Control Bar */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <button
                disabled={isDrawingStratified || (d4Count + d6Count + d8Count + d12Count === 0)}
                onClick={() => runStratifiedSimulation(1)}
                className="py-3 px-4 rounded-xl bg-slate-100 hover:bg-slate-200 font-medium text-sm text-slate-700 disabled:opacity-40 transition-colors flex items-center justify-center gap-1.5 cursor-pointer border border-slate-200"
              >
                分层抽样掷 1 次
              </button>
              <button
                disabled={isDrawingStratified || (d4Count + d6Count + d8Count + d12Count === 0)}
                onClick={() => runStratifiedSimulation(100)}
                className="py-3 px-4 rounded-xl bg-slate-100 hover:bg-slate-200 font-medium text-sm text-slate-700 disabled:opacity-40 transition-colors flex items-center justify-center gap-1.5 cursor-pointer border border-slate-200"
              >
                追加投 100 次
              </button>
              <button
                disabled={isDrawingStratified || (d4Count + d6Count + d8Count + d12Count === 0)}
                onClick={() => runStratifiedSimulation(1000)}
                className="py-3 px-4 rounded-xl bg-slate-100 hover:bg-slate-200 font-medium text-sm text-slate-700 disabled:opacity-40 transition-colors flex items-center justify-center gap-1.5 cursor-pointer border border-slate-200"
              >
                超级投 1000 次
              </button>
              <button
                disabled={isDrawingStratified || (d4Count + d6Count + d8Count + d12Count === 0)}
                onClick={() => runStratifiedSimulation(5000)}
                className="py-3 px-4 rounded-xl bg-indigo-600 hover:bg-indigo-700 font-medium text-sm text-white disabled:opacity-40 transition-colors flex items-center justify-center gap-1.5 shadow-sm shadow-indigo-100 cursor-pointer"
              >
                极限暴刷 5000 次
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
