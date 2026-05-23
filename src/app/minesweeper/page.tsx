"use client";

import React, { useState, useEffect, useCallback } from 'react';
import Link from 'next/link';
import styles from './page.module.css';

// --- Types & Constants ---
type CellState = {
  row: number;
  col: number;
  isMine: boolean;
  isRevealed: boolean;
  isFlagged: boolean;
  neighborMines: number;
};

const ROWS = 9;
const COLS = 9;
const TOTAL_MINES = 10;

// 8方向の相対座標（競プロでもよく使われるテクニック）
const DIRECTIONS = [
  [-1, -1], [-1, 0], [-1, 1],
  [0, -1],           [0, 1],
  [1, -1],  [1, 0],  [1, 1],
];

export default function Minesweeper() {
  const [board, setBoard] = useState<CellState[][]>([]);
  const [gameState, setGameState] = useState<'playing' | 'won' | 'lost'>('playing');
  const [minesLeft, setMinesLeft] = useState(TOTAL_MINES);

  // 盤面の初期化
  const initializeBoard = useCallback(() => {
    // 1. 空の盤面を作成
    let newBoard: CellState[][] = Array.from({ length: ROWS }, (_, r) =>
      Array.from({ length: COLS }, (_, c) => ({
        row: r,
        col: c,
        isMine: false,
        isRevealed: false,
        isFlagged: false,
        neighborMines: 0,
      }))
    );

    // 2. 爆弾をランダムに配置
    let minesPlaced = 0;
    while (minesPlaced < TOTAL_MINES) {
      const r = Math.floor(Math.random() * ROWS);
      const c = Math.floor(Math.random() * COLS);
      if (!newBoard[r][c].isMine) {
        newBoard[r][c].isMine = true;
        minesPlaced++;
      }
    }

    // 3. 各マスの周囲の爆弾の数を計算
    for (let r = 0; r < ROWS; r++) {
      for (let c = 0; c < COLS; c++) {
        if (newBoard[r][c].isMine) continue;
        let count = 0;
        for (const [dr, dc] of DIRECTIONS) {
          const nr = r + dr;
          const nc = c + dc;
          if (nr >= 0 && nr < ROWS && nc >= 0 && nc < COLS && newBoard[nr][nc].isMine) {
            count++;
          }
        }
        newBoard[r][c].neighborMines = count;
      }
    }

    setBoard(newBoard);
    setGameState('playing');
    setMinesLeft(TOTAL_MINES);
  }, []);

  useEffect(() => {
    initializeBoard();
  }, [initializeBoard]);

  // 【アルゴリズムのハイライト】: 幅優先探索 (BFS) を用いた空白マスの連鎖オープン
  const revealEmptyCells = (startRow: number, startCol: number, currentBoard: CellState[][]) => {
    const queue = [[startRow, startCol]];
    
    while (queue.length > 0) {
      const [r, c] = queue.shift()!;
      
      for (const [dr, dc] of DIRECTIONS) {
        const nr = r + dr;
        const nc = c + dc;
        
        // 盤面外ならスキップ
        if (nr < 0 || nr >= ROWS || nc < 0 || nc >= COLS) continue;
        
        const neighbor = currentBoard[nr][nc];
        
        // 既に開いている、または旗がある、または爆弾ならスキップ
        if (neighbor.isRevealed || neighbor.isFlagged || neighbor.isMine) continue;
        
        // マスを開ける
        neighbor.isRevealed = true;
        
        // さらに周囲の爆弾が0なら、キューに追加して連鎖させる（これがBFSの肝）
        if (neighbor.neighborMines === 0) {
          queue.push([nr, nc]);
        }
      }
    }
  };

  const handleCellClick = (row: number, col: number) => {
    if (gameState !== 'playing') return;
    
    const newBoard = [...board.map(r => [...r])];
    const cell = newBoard[row][col];

    if (cell.isRevealed || cell.isFlagged) return;

    if (cell.isMine) {
      // 爆弾を踏んだ場合：全ての爆弾を開示してゲームオーバー
      newBoard.forEach(r => r.forEach(c => {
        if (c.isMine) c.isRevealed = true;
      }));
      setBoard(newBoard);
      setGameState('lost');
      return;
    }

    // 爆弾でない場合：マスを開ける
    cell.isRevealed = true;

    // もし数字が0（周囲に爆弾がない）なら、BFSアルゴリズムで連鎖的に開ける
    if (cell.neighborMines === 0) {
      revealEmptyCells(row, col, newBoard);
    }

    setBoard(newBoard);
    checkWinCondition(newBoard);
  };

  const handleCellRightClick = (e: React.MouseEvent, row: number, col: number) => {
    e.preventDefault(); // デフォルトの右クリックメニューを無効化
    if (gameState !== 'playing') return;

    const newBoard = [...board.map(r => [...r])];
    const cell = newBoard[row][col];

    if (cell.isRevealed) return;

    cell.isFlagged = !cell.isFlagged;
    setMinesLeft(prev => cell.isFlagged ? prev - 1 : prev + 1);
    setBoard(newBoard);
  };

  const checkWinCondition = (currentBoard: CellState[][]) => {
    let unrevealedSafeCells = 0;
    for (let r = 0; r < ROWS; r++) {
      for (let c = 0; c < COLS; c++) {
        const cell = currentBoard[r][c];
        if (!cell.isMine && !cell.isRevealed) {
          unrevealedSafeCells++;
        }
      }
    }
    
    if (unrevealedSafeCells === 0) {
      setGameState('won');
    }
  };

  // セルの見た目を決定するヘルパー関数
  const getCellClassName = (cell: CellState) => {
    if (!cell.isRevealed) return `${styles.cell} ${styles.cellHidden}`;
    if (cell.isMine) return `${styles.cell} ${styles.cellMine}`;
    return `${styles.cell} ${styles.cellRevealed}`;
  };

  const getCellContent = (cell: CellState) => {
    if (!cell.isRevealed) return cell.isFlagged ? '🌙' : '';
    if (cell.isMine) return '🌟';
    return cell.neighborMines > 0 ? (
      <span className={styles[`num${cell.neighborMines}` as keyof typeof styles]}>
        {cell.neighborMines}
      </span>
    ) : '';
  };

  return (
    <main className={styles.container}>
      <header className={styles.header}>
        <h1 className={styles.title}>Starry Sweeper</h1>
        <p>左クリックで夜空を開く / 右クリックで三日月を置く</p>
      </header>

      <div className={styles.status}>
        {gameState === 'playing' && `🌙 残り: ${minesLeft}`}
        {gameState === 'won' && '🎉 クリア！美しい星空が完成しました！'}
        {gameState === 'lost' && '💥 ゲームオーバー...'}
      </div>

      <div className={styles.controls}>
        <button className={styles.button} onClick={initializeBoard}>
          リトライ (Restart)
        </button>
      </div>

      <div className={styles.boardWrapper}>
        <div className={styles.board} style={{ gridTemplateColumns: `repeat(${COLS}, 1fr)` }}>
          {board.map((row, rIdx) => 
            row.map((cell, cIdx) => (
              <div
                key={`${rIdx}-${cIdx}`}
                className={getCellClassName(cell)}
                onClick={() => handleCellClick(rIdx, cIdx)}
                onContextMenu={(e) => handleCellRightClick(e, rIdx, cIdx)}
              >
                {getCellContent(cell)}
              </div>
            ))
          )}
        </div>
      </div>

      <Link href="/" className={styles.backLink}>
        ← ホームに戻る
      </Link>
    </main>
  );
}
