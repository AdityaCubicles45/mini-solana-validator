import express from "express";
import { handleRpc } from "./rpc";
import { rpcError } from "./rpc";

const app = express();
app.use(express.json());

app.post("/", (req, res) => {
  const body = req.body;

  if (!body || typeof body !== "object") {
    return res.json({ jsonrpc: "2.0", id: null, ...rpcError(-32600, "Invalid request") });
  }

  const { jsonrpc, id, method, params } = body;

  if (jsonrpc !== "2.0") {
    return res.json({ jsonrpc: "2.0", id: id || null, ...rpcError(-32600, "Invalid request") });
  }

  if (!method || typeof method !== "string") {
    return res.json({ jsonrpc: "2.0", id: id || null, ...rpcError(-32600, "Invalid request") });
  }

  try {
    const result = handleRpc(method, params || []);
    res.json({ jsonrpc: "2.0", id: id !== undefined ? id : null, ...result });
  } catch (err: any) {
    console.error("Internal Error:", err);
    res.json({ jsonrpc: "2.0", id: id !== undefined ? id : null, ...rpcError(-32603, "Internal error") });
  }
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(`Mini Solana Validator running on port ${PORT}`);
});
