import axios from "axios";

export async function fetchTokenList() {
  const url = "https://tokens.uniswap.org";
  const res = await axios.get(url);
  return res.data.tokens.filter(t => t.chainId === 1);
}