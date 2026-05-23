"use client";

import React, { useRef, useEffect, useState, useCallback } from 'react';
import Link from 'next/link';
import styles from './page.module.css';

const ROWS = 100;
const COLS = 100;
const CELL_SIZE = 6; // px
const CANVAS_WIDTH = COLS * CELL_SIZE;
const CANVAS_HEIGHT = ROWS * CELL_SIZE;

// 8方向の相対座標
const DIRECTIONS = [
  [-1, -1], [-1, 0], [-1, 1],
  [0, -1],           [0, 1],
  [1, -1],  [1, 0],  [1, 1],
];

export default function GameOfLife() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [isRunning, setIsRunning] = useState(false);
  const [generation, setGeneration] = useState(0);

  // 【パフォーマンス改善のポイント1: 状態の分離】
  // ReactのState (useState) で1万マスの配列を管理すると、毎フレーム再レンダリングが発生してフリーズします。
  // そのため、ゲームの盤面データは useRef を使って Reactのライフサイクル外（メモリ上）で高速に処理します。
  const gridRef = useRef<number[][]>([]);
  const nextGridRef = useRef<number[][]>([]);
  const requestRef = useRef<number>(0);

  const createEmptyGrid = useCallback(() => {
    return Array.from({ length: ROWS }, () => Array(COLS).fill(0));
  }, []);

  // ランダムに初期配置
  const randomizeGrid = useCallback(() => {
    const newGrid = createEmptyGrid();
    for (let r = 0; r < ROWS; r++) {
      for (let c = 0; c < COLS; c++) {
        newGrid[r][c] = Math.random() > 0.85 ? 1 : 0;
      }
    }
    gridRef.current = newGrid;
    setGeneration(0);
    drawGrid();
  }, [createEmptyGrid]);

  useEffect(() => {
    gridRef.current = createEmptyGrid();
    nextGridRef.current = createEmptyGrid();
    randomizeGrid();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // 【パフォーマンス改善のポイント2: CanvasAPIによる高速描画】
  // 1万個の <div> タグを画面に出すとブラウザが重くなりますが、Canvasなら1枚の画像として描画するため極めて軽量です。
  const drawGrid = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // 画面をリセット
    ctx.fillStyle = '#0f172a'; // Night Sky canvas
    ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);

    // 生きているセルだけを描画（計算量の削減）
    ctx.fillStyle = '#fde047'; // Bright Star Yellow (Starry Night aesthetic)
    for (let r = 0; r < ROWS; r++) {
      for (let c = 0; c < COLS; c++) {
        if (gridRef.current[r][c] === 1) {
          ctx.fillRect(c * CELL_SIZE, r * CELL_SIZE, CELL_SIZE - 1, CELL_SIZE - 1);
        }
      }
    }
  }, []);

  // ライフゲームのコアロジック（世代を進める）
  const computeNextGeneration = useCallback(() => {
    const current = gridRef.current;
    const next = nextGridRef.current;
    let hasChanges = false;

    // O(N^2) のループ。N=100なら1万回のループですが、純粋なJSの計算なので一瞬で終わります。
    for (let r = 0; r < ROWS; r++) {
      for (let c = 0; c < COLS; c++) {
        let aliveNeighbors = 0;
        
        // 周囲の生きているセルをカウント
        for (const [dr, dc] of DIRECTIONS) {
          const nr = r + dr;
          const nc = c + dc;
          // 境界チェック
          if (nr >= 0 && nr < ROWS && nc >= 0 && nc < COLS) {
            aliveNeighbors += current[nr][nc];
          }
        }

        // ライフゲームのルール適用
        if (current[r][c] === 1) {
          // 生存: 2または3なら生き残る、それ以外は過疎・過密で死滅
          next[r][c] = (aliveNeighbors === 2 || aliveNeighbors === 3) ? 1 : 0;
        } else {
          // 誕生: 死んでいるセルで周囲にちょうど3つのセルがあれば誕生
          next[r][c] = (aliveNeighbors === 3) ? 1 : 0;
        }

        if (current[r][c] !== next[r][c]) {
          hasChanges = true;
        }
      }
    }

    // 次の世代の配列を現在の配列にコピー（参照の入れ替えで高速化）
    const temp = gridRef.current;
    gridRef.current = nextGridRef.current;
    nextGridRef.current = temp;

    setGeneration(prev => prev + 1);
    drawGrid();

    return hasChanges;
  }, [drawGrid]);

  // アニメーションループ (requestAnimationFrameで60fpsを目指す)
  const loop = useCallback(() => {
    const hasChanges = computeNextGeneration();
    if (hasChanges) {
      // 少しだけ間引きして見やすくする（3フレームに1回更新など）
      setTimeout(() => {
        requestRef.current = requestAnimationFrame(loop);
      }, 50);
    } else {
      setIsRunning(false);
    }
  }, [computeNextGeneration]);

  useEffect(() => {
    if (isRunning) {
      requestRef.current = requestAnimationFrame(loop);
    } else if (requestRef.current) {
      cancelAnimationFrame(requestRef.current);
    }
    return () => {
      if (requestRef.current) cancelAnimationFrame(requestRef.current);
    };
  }, [isRunning, loop]);

  const toggleSimulation = () => {
    setIsRunning(!isRunning);
  };

  const clearGrid = () => {
    setIsRunning(false);
    gridRef.current = createEmptyGrid();
    setGeneration(0);
    drawGrid();
  };

  // Canvas上をクリック/ドラッグしてセルを配置する処理
  const handleCanvasInteraction = (e: React.MouseEvent<HTMLCanvasElement>) => {
    if (isRunning) return;
    const canvas = canvasRef.current;
    if (!canvas) return;

    const rect = canvas.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;

    const c = Math.floor(x / CELL_SIZE);
    const r = Math.floor(y / CELL_SIZE);

    if (r >= 0 && r < ROWS && c >= 0 && c < COLS) {
      // クリック時は反転、ドラッグ時は生かす
      gridRef.current[r][c] = e.type === 'mousedown' ? (gridRef.current[r][c] ? 0 : 1) : 1;
      drawGrid();
    }
  };

  return (
    <main className={styles.container}>
      <header className={styles.header}>
        <h1 className={styles.title}>Game of Life</h1>
        <p>セル・オートマトンによる生命のシミュレーション（100x100マス = 1万セル）</p>
        <p style={{ marginTop: '0.5rem', fontWeight: 600, color: 'var(--text-secondary)' }}>
          世代: {generation}
        </p>
      </header>

      <div className={styles.controls}>
        <button 
          className={`${styles.button} ${isRunning ? '' : styles.primaryButton}`} 
          onClick={toggleSimulation}
        >
          {isRunning ? '一時停止' : 'シミュレーション開始'}
        </button>
        <button className={styles.button} onClick={randomizeGrid} disabled={isRunning}>
          ランダム配置
        </button>
        <button className={styles.button} onClick={clearGrid} disabled={isRunning}>
          クリア
        </button>
      </div>

      <div className={styles.boardWrapper}>
        <div className={styles.canvasContainer}>
          <canvas
            ref={canvasRef}
            className={styles.canvas}
            width={CANVAS_WIDTH}
            height={CANVAS_HEIGHT}
            onMouseDown={handleCanvasInteraction}
            onMouseMove={(e) => {
              if (e.buttons === 1) handleCanvasInteraction(e); // 左クリックドラッグ中
            }}
          />
        </div>
      </div>

      <Link href="/" className={styles.backLink}>
        ← ホームに戻る
      </Link>
    </main>
  );
}
