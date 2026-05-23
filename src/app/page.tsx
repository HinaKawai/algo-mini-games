import Link from "next/link";
import styles from "./page.module.css";
import React from "react";
import { Bomb, Compass, Network } from "lucide-react";

export default function Home() {
  const games = [
    {
      id: "minesweeper",
      title: "Minesweeper",
      icon: <Bomb size={48} strokeWidth={1.5} color="currentColor" />,
      description: "再帰関数とDFS/BFSを用いた探索アルゴリズムの基礎。",
      tags: ["DFS/BFS", "Recursion", "State"],
      path: "/minesweeper",
      rgb: "245, 158, 11" // Sunflower Gold
    },
    {
      id: "maze",
      title: "Maze Solver",
      icon: <Compass size={48} strokeWidth={1.5} color="currentColor" />,
      description: "幅優先探索やダイクストラ法を用いて、スタートからゴールまでの最短経路を可視化",
      tags: ["Graphs", "Dijkstra", "BFS"],
      path: "/maze",
      rgb: "2, 132, 199" // Starry Night Blue
    },
    {
      id: "game-of-life",
      title: "Game of Life",
      icon: <Network size={48} strokeWidth={1.5} color="currentColor" />,
      description: "セル・オートマトン。計算量の削減やCanvasAPIを用いた描画パフォーマンスチューニング。",
      tags: ["Optimization", "Canvas API", "O(N^2)"],
      path: "/game-of-life",
      rgb: "234, 88, 12" // Warm Amber
    }
  ];

  return (
    <main className={styles.container}>
      <header className={styles.header}>
        <h1 className={styles.title}>Algorithm Visualizer</h1>
        <p className={styles.subtitle}>
          ゲーム・シミュレーション集
        </p>
      </header>

      <div className={styles.grid}>
        {games.map((game) => (
          <Link
            href={game.path}
            key={game.id}
            className={`${styles.card} glass-panel`}
            style={{ "--card-color-rgb": game.rgb } as React.CSSProperties}
          >
            <div className={styles.cardIcon}>{game.icon}</div>
            <h2 className={styles.cardTitle}>{game.title}</h2>
            <p className={styles.cardDesc}>{game.description}</p>
            <div className={styles.cardTags}>
              {game.tags.map(tag => (
                <span key={tag} className={styles.tag}>{tag}</span>
              ))}
            </div>
          </Link>
        ))}
      </div>
    </main>
  );
}
