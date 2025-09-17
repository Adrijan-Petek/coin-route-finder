import axios from "axios";

export async function getPrice(contractAddress) {
  try {
    const res = await axios.get(
      `https://api.coingecko.com/api/v3/coins/ethereum/contract/${contractAddress}`
    );
    return res.data.market_data.current_price.usd;
  } catch {
    return null;
  }
}