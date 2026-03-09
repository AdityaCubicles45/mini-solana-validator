"use strict";
var __assign = (this && this.__assign) || function () {
    __assign = Object.assign || function(t) {
        for (var s, i = 1, n = arguments.length; i < n; i++) {
            s = arguments[i];
            for (var p in s) if (Object.prototype.hasOwnProperty.call(s, p))
                t[p] = s[p];
        }
        return t;
    };
    return __assign.apply(this, arguments);
};
Object.defineProperty(exports, "__esModule", { value: true });
var express_1 = require("express");
var rpc_1 = require("./rpc");
var rpc_2 = require("./rpc");
var app = (0, express_1.default)();
app.use(express_1.default.json());
app.post("/", function (req, res) {
    var body = req.body;
    if (!body || typeof body !== "object") {
        return res.json(__assign({ jsonrpc: "2.0", id: null }, (0, rpc_2.rpcError)(-32600, "Invalid request")));
    }
    var jsonrpc = body.jsonrpc, id = body.id, method = body.method, params = body.params;
    if (jsonrpc !== "2.0") {
        return res.json(__assign({ jsonrpc: "2.0", id: id || null }, (0, rpc_2.rpcError)(-32600, "Invalid request")));
    }
    if (!method || typeof method !== "string") {
        return res.json(__assign({ jsonrpc: "2.0", id: id || null }, (0, rpc_2.rpcError)(-32600, "Invalid request")));
    }
    try {
        var result = (0, rpc_1.handleRpc)(method, params || []);
        res.json(__assign({ jsonrpc: "2.0", id: id !== undefined ? id : null }, result));
    }
    catch (err) {
        console.error("Internal Error:", err);
        res.json(__assign({ jsonrpc: "2.0", id: id !== undefined ? id : null }, (0, rpc_2.rpcError)(-32603, "Internal error")));
    }
});
var PORT = process.env.PORT || 3000;
app.listen(PORT, function () {
    console.log("Mini Solana Validator running on port ".concat(PORT));
});
