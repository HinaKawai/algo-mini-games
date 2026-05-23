"use client";

import React, { useState, useEffect, useCallback } from 'react';
import Link from 'next/link';
import styles from './page.module.css';

const ROWS = 15;
const COLS = 15;
const START_ROW = 7;
const START_COL = 3;
const END_ROW = 7;
const END_COL = 11;

type NodeType = {
  row: number;
  col: number;
  isStart: boolean;
  isEnd: boolean;
  isWall: boolean;
  isVisited: boolean;
  isPath: boolean;
  previousNode: NodeType | null;
};

// --- アルゴリズムロジック ---
const getUnvisitedNeighbors = (node: NodeType, grid: NodeType[][]) => {
  const neighbors: NodeType[] = [];
  const { row, col } = node;
  if (row > 0) neighbors.push(grid[row - 1][col]); // 上
  if (row < ROWS - 1) neighbors.push(grid[row + 1][col]); // 下
  if (col > 0) neighbors.push(grid[row][col - 1]); // 左
  if (col < COLS - 1) neighbors.push(grid[row][col + 1]); // 右
  return neighbors.filter(neighbor => !neighbor.isVisited && !neighbor.isWall);
};

export default function MazeSolver() {
  const [grid, setGrid] = useState<NodeType[][]>([]);
  const [isMousePressed, setIsMousePressed] = useState(false);
  const [isRunning, setIsRunning] = useState(false);

  // グリッドの初期化
  const initializeGrid = useCallback(() => {
    const initialGrid: NodeType[][] = [];
    for (let row = 0; row < ROWS; row++) {
      const currentRow: NodeType[] = [];
      for (let col = 0; col < COLS; col++) {
        currentRow.push({
          row,
          col,
          isStart: row === START_ROW && col === START_COL,
          isEnd: row === END_ROW && col === END_COL,
          isWall: false,
          isVisited: false,
          isPath: false,
          previousNode: null,
        });
      }
      initialGrid.push(currentRow);
    }
    setGrid(initialGrid);
  }, []);

  useEffect(() => {
    initializeGrid();
  }, [initializeGrid]);

  // --- マウス操作（壁を描く） ---
  const handleMouseDown = (row: number, col: number) => {
    if (isRunning) return;
    const newGrid = getNewGridWithWallToggled(grid, row, col);
    setGrid(newGrid);
    setIsMousePressed(true);
  };

  const handleMouseEnter = (row: number, col: number) => {
    if (!isMousePressed || isRunning) return;
    const newGrid = getNewGridWithWallToggled(grid, row, col);
    setGrid(newGrid);
  };

  const handleMouseUp = () => {
    setIsMousePressed(false);
  };

  const getNewGridWithWallToggled = (currentGrid: NodeType[][], row: number, col: number) => {
    const newGrid = currentGrid.slice();
    const node = newGrid[row][col];
    // スタートとゴールは壁にできない
    if (node.isStart || node.isEnd) return newGrid;
    
    const newNode = {
      ...node,
      isWall: !node.isWall,
    };
    newGrid[row][col] = newNode;
    return newGrid;
  };

  // --- 幅優先探索 (BFS) アニメーション処理 ---
  const visualizeBFS = () => {
    if (isRunning) return;
    
    // アニメーション用に、探索履歴をリセット
    const startGrid = grid.map(row => row.map(node => ({ ...node, isVisited: false, isPath: false, previousNode: null })));
    setGrid(startGrid);
    setIsRunning(true);

    const startNode = startGrid[START_ROW][START_COL];
    const endNode = startGrid[END_ROW][END_COL];
    
    const visitedNodesInOrder: NodeType[] = [];
    const queue: NodeType[] = [startNode];
    startNode.isVisited = true;
    
    let isFound = false;

    // 【アルゴリズム中核】BFSでゴールまでの最短経路を探索
    while (queue.length > 0) {
      const current = queue.shift()!;
      visitedNodesInOrder.push(current);
      
      if (current === endNode) {
        isFound = true;
        break;
      }
      
      const unvisitedNeighbors = getUnvisitedNeighbors(current, startGrid);
      for (const neighbor of unvisitedNeighbors) {
        neighbor.isVisited = true;
        neighbor.previousNode = current;
        queue.push(neighbor);
      }
    }

    // 最短経路を逆算（ゴールからスタートへ辿る）
    const shortestPathNodesInOrder: NodeType[] = [];
    let currentNode: NodeType | null = endNode;
    if (isFound) {
      while (currentNode !== null) {
        shortestPathNodesInOrder.unshift(currentNode);
        currentNode = currentNode.previousNode;
      }
    }

    // 探索のアニメーションを実行（遅延実行）
    animateAlgorithm(visitedNodesInOrder, shortestPathNodesInOrder);
  };

  const animateAlgorithm = (visitedNodesInOrder: NodeType[], shortestPathNodesInOrder: NodeType[]) => {
    for (let i = 0; i <= visitedNodesInOrder.length; i++) {
      // 全ての探索アニメーションが終わった後、最短経路をハイライトする
      if (i === visitedNodesInOrder.length) {
        setTimeout(() => {
          animateShortestPath(shortestPathNodesInOrder);
        }, 15 * i);
        return;
      }

      setTimeout(() => {
        const node = visitedNodesInOrder[i];
        if (!node.isStart && !node.isEnd) {
          setGrid(prevGrid => {
            const newGrid = prevGrid.slice();
            newGrid[node.row][node.col] = { ...node, isVisited: true };
            return newGrid;
          });
        }
      }, 15 * i);
    }
  };

  const animateShortestPath = (shortestPathNodesInOrder: NodeType[]) => {
    for (let i = 0; i < shortestPathNodesInOrder.length; i++) {
      setTimeout(() => {
        const node = shortestPathNodesInOrder[i];
        if (!node.isStart && !node.isEnd) {
          setGrid(prevGrid => {
            const newGrid = prevGrid.slice();
            newGrid[node.row][node.col] = { ...node, isPath: true };
            return newGrid;
          });
        }
        
        // 完了状態
        if (i === shortestPathNodesInOrder.length - 1) {
          setIsRunning(false);
        }
      }, 50 * i);
    }
    if (shortestPathNodesInOrder.length === 0) setIsRunning(false); // 見つからなかった場合
  };

  const clearBoard = () => {
    if (isRunning) return;
    initializeGrid();
  };

  const clearPath = () => {
    if (isRunning) return;
    setGrid(prevGrid => prevGrid.map(row => row.map(node => ({ ...node, isVisited: false, isPath: false, previousNode: null }))));
  };

  return (
    <main className={styles.container}>
      <header className={styles.header}>
        <h1 className={styles.title}>Maze Solver (BFS)</h1>
        <p>マスをドラッグして壁を描き、「探索開始」を押してください。</p>
      </header>

      <div className={styles.controls}>
        <button className={`${styles.button} ${styles.primaryButton}`} onClick={visualizeBFS} disabled={isRunning}>
          探索開始
        </button>
        <button className={styles.button} onClick={clearPath} disabled={isRunning}>
          経路のみクリア
        </button>
        <button className={styles.button} onClick={clearBoard} disabled={isRunning}>
          全てクリア
        </button>
      </div>

      <div className={styles.boardWrapper}>
        <div 
          className={styles.board} 
          style={{ gridTemplateColumns: `repeat(${COLS}, 1fr)` }}
          onMouseLeave={handleMouseUp}
        >
          {grid.map((row, rIdx) => 
            row.map((node, cIdx) => {
              let extraClass = styles.cellEmpty;
              if (node.isStart) extraClass = styles.cellStart;
              else if (node.isEnd) extraClass = styles.cellEnd;
              else if (node.isWall) extraClass = styles.cellWall;
              else if (node.isPath) extraClass = styles.cellPath;
              else if (node.isVisited) extraClass = styles.cellVisited;

              return (
                <div
                  key={`${rIdx}-${cIdx}`}
                  className={`${styles.cell} ${extraClass}`}
                  onMouseDown={() => handleMouseDown(rIdx, cIdx)}
                  onMouseEnter={() => handleMouseEnter(rIdx, cIdx)}
                  onMouseUp={handleMouseUp}
                />
              );
            })
          )}
        </div>
      </div>

      <Link href="/" className={styles.backLink}>
        ← ホームに戻る
      </Link>
    </main>
  );
}
