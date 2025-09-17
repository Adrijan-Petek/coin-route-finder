import axios from "axios";
const BASE = "https://api.1inch.io/v5.0/1"; // Ethereum mainnet

export async function get1inchQuote(fromToken, toToken, amount) {
  const url = `${BASE}/quote?fromTokenAddress=${fromToken}&toTokenAddress=${toToken}&amount=${amount}`;
  const res = await axios.get(url);
  return res.data;
}

export async function buildSwapTx(fromToken, toToken, amount, fromAddress, slippage=1) {
  const url = `${BASE}/swap?fromTokenAddress=${fromToken}&toTokenAddress=${toToken}&amount=${amount}&fromAddress=${fromAddress}&slippage=${slippage}`;
  const res = await axios.get(url);
  return res.data.tx; // send this via signer
}