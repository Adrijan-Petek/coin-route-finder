import { waitForTransactionReceipt } from 'wagmi/actions';

const ERC20_ABI = [
  {
    inputs: [
      { name: 'spender', type: 'address' },
      { name: 'amount', type: 'uint256' }
    ],
    name: 'approve',
    outputs: [{ name: '', type: 'bool' }],
    stateMutability: 'nonpayable',
    type: 'function',
  },
  {
    inputs: [
      { name: 'owner', type: 'address' },
      { name: 'spender', type: 'address' }
    ],
    name: 'allowance',
    outputs: [{ name: '', type: 'uint256' }],
    stateMutability: 'view',
    type: 'function',
  },
];

export async function approveIfNeeded(walletClient, tokenAddress, spender, amount) {
  const owner = walletClient.account.address;
  const allowance = await walletClient.readContract({
    address: tokenAddress,
    abi: ERC20_ABI,
    functionName: 'allowance',
    args: [owner, spender],
  });
  const amountBigInt = BigInt(amount);
  if (allowance < amountBigInt) {
    const hash = await walletClient.writeContract({
      address: tokenAddress,
      abi: ERC20_ABI,
      functionName: 'approve',
      args: [spender, 2n ** 256n - 1n], // MaxUint256
    });
    await waitForTransactionReceipt(walletClient, { hash });
  }
}