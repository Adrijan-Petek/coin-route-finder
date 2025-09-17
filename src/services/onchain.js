import { formatUnits } from 'viem';

const ERC20_ABI = [
  {
    inputs: [{ name: 'account', type: 'address' }],
    name: 'balanceOf',
    outputs: [{ name: '', type: 'uint256' }],
    stateMutability: 'view',
    type: 'function',
  },
  {
    inputs: [],
    name: 'decimals',
    outputs: [{ name: '', type: 'uint8' }],
    stateMutability: 'view',
    type: 'function',
  },
];

export async function getERC20Balance(client, token, userAddress) {
  try {
    const decimals = await client.readContract({
      address: token.address,
      abi: ERC20_ABI,
      functionName: 'decimals',
    }).catch(() => 18n);
    const raw = await client.readContract({
      address: token.address,
      abi: ERC20_ABI,
      functionName: 'balanceOf',
      args: [userAddress],
    });
    return Number(formatUnits(raw, decimals));
  } catch (error) {
    console.error('Error getting balance:', error);
    return 0;
  }
}