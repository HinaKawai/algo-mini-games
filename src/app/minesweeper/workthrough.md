# マインスイーパーのアルゴリズム解説

## 競技プログラミングの視点

今回のマインスイーパー実装では、競技プログラミングで頻出する重要なテクニックを2つ使用しています。

### 1. 8方向の相対座標配列
マスの周囲の爆弾を数えたり、連鎖的に開いたりする際、「上下左右・斜め」の8方向を調べます。これを愚直にif文で書くとコードが非常に長くなり、可読性が下がります。
そこで、以下のような配列を定義してループで処理するテクニックを使いました。

```typescript
const DIRECTIONS = [
  [-1, -1], [-1, 0], [-1, 1], // 上の3マス
  [0, -1],           [0, 1],  // 左右の2マス
  [1, -1],  [1, 0],  [1, 1],  // 下の3マス
];

// 使用例
for (const [dr, dc] of DIRECTIONS) {
  const nextRow = currentRow + dr;
  const nextCol = currentCol + dc;
  // ここで次のマスの処理を行う
}
```

### 2. 空白マスの連鎖オープン（幅優先探索: BFS）
マインスイーパーの最大の醍醐味である「爆弾が周りにない（数字が0の）マスを開けると、安全なマスが一気にバァーッと開く」処理です。
これは**幅優先探索 (BFS: Breadth-First Search)** というアルゴリズムそのものです。

- **キュー (Queue)** を用意し、最初にクリックしたマスを入れます。
- キューからマスを取り出し、その周囲8方向のマスを開けます。
- もし開けたマスも「0（周囲に爆弾がない）」なら、そのマスもキューに追加します。
- キューが空になるまでこれを繰り返すことで、安全なエリアを「水が広がるように」一気に探索して開示します。

```typescript
const revealEmptyCells = (startRow: number, startCol: number, currentBoard: CellState[][]) => {
  const queue = [[startRow, startCol]]; // 探索待ちのマスを入れるキュー
  
  while (queue.length > 0) {
    const [r, c] = queue.shift()!; // キューの先頭から取り出す
    
    for (const [dr, dc] of DIRECTIONS) {
      const nr = r + dr;
      const nc = c + dc;
      
      // 盤面外・既に開いている・旗がある・爆弾ならスキップ
      if (/* ...条件チェック... */) continue;
      
      neighbor.isRevealed = true; // マスを開ける
      
      // もしこのマスも安全(0)なら、さらに周囲を開けるためキューに追加
      if (neighbor.neighborMines === 0) {
        queue.push([nr, nc]); 
      }
    }
  }
};
```

このように、ゲームのロジックを通して「状態管理（ReactのState）」「探索アルゴリズム（BFS）」「可読性の高いコード設計（相対座標配列など）」を学ぶことができます。

