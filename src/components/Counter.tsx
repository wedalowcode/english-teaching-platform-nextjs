"use client";

import { useState } from "react";

export default function Counter() {
  const [count, setCount] = useState(0);

  function handleAdd() {
    setCount(count + 1);
  }

  function handleReset() {
    setCount(0);
  }

  return (
    <div>
      <h2>计数器</h2>

      <p>当前数字：{count}</p>

      <button onClick={handleAdd}>
        增加
      </button>

      <button onClick={handleReset}>
        重置
      </button>
    </div>
  );
}