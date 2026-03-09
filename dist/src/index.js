"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = __importDefault(require("express"));
const rpc_1 = require("./rpc");
const rpc_2 = require("./rpc");
const app = (0, express_1.default)();
app.use(express_1.default.json());
app.post("/", (req, res) => {
    const body = req.body;
    if (!body || typeof body !== "object") {
        return res.json({ jsonrpc: "2.0", id: null, ...(0, rpc_2.rpcError)(-32600, "Invalid request") });
    }
    const { jsonrpc, id, method, params } = body;
    if (jsonrpc !== "2.0") {
        return res.json({ jsonrpc: "2.0", id: id || null, ...(0, rpc_2.rpcError)(-32600, "Invalid request") });
    }
    if (!method || typeof method !== "string") {
        return res.json({ jsonrpc: "2.0", id: id || null, ...(0, rpc_2.rpcError)(-32600, "Invalid request") });
    }
    try {
        const result = (0, rpc_1.handleRpc)(method, params || []);
        res.json({ jsonrpc: "2.0", id: id !== undefined ? id : null, ...result });
    }
    catch (err) {
        console.error("Internal Error:", err);
        res.json({ jsonrpc: "2.0", id: id !== undefined ? id : null, ...(0, rpc_2.rpcError)(-32603, "Internal error") });
    }
});
const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
    console.log(`Mini Solana Validator running on port ${PORT}`);
});
