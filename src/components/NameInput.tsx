"use client";

import { useState } from "react";

export default function NameInput() {
  const [name, setName] = useState("");

  return (
    <div>
      <h2>姓名输入</h2>

      <input
        type="text"
        value={name}
        placeholder="请输入姓名"
        onChange={(event) => setName(event.target.value)}
      />

      <p>你输入的姓名是：{name || "暂未输入"}</p>
    </div>
  );
}