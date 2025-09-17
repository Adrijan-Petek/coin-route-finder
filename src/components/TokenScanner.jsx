"use client";

import React, { useState } from "react";
import { fetchTokenList } from "../services/tokenList";
import { getERC20Balance } from "../services/onchain";
import { getPrice } from "../services/prices";
import { useAccount, usePublicClient } from "wagmi";

export default function TokenScanner({ onTokensFound, onScanStart, isScanning }) {
  const { address } = useAccount();
  const publicClient = usePublicClient();
  const [tokens, setTokens] = useState([]);
  const [error, setError] = useState(null);
  const [scanProgress, setScanProgress] = useState(0);

  async function scan() {
    if (!address) {
      alert("Please connect your wallet first");
      return;
    }

    setError(null);
    setScanProgress(0);
    onScanStart?.();

    try {
      const list = await fetchTokenList();
      const totalTokens = Math.min(list.length, 50);
      const balances = [];
      let processed = 0;

      for (const token of list.slice(0, totalTokens)) {
        try {
          const bal = await getERC20Balance(publicClient, token, address);
          if (bal > 0) {
            const price = await getPrice(token.address);
            balances.push({ ...token, balance: bal, price });
          }
        } catch (tokenError) {
          console.warn(`Failed to scan ${token.symbol}:`, tokenError);
        }

        processed++;
        setScanProgress((processed / totalTokens) * 100);
      }

      setTokens(balances);
      onTokensFound?.(balances);

      if (balances.length === 0) {
        setError("No tokens found with balance in your wallet. Try different tokens or check your connection.");
      }
    } catch (error) {
      console.error('Scan failed:', error);
      setError("Failed to scan wallet. Please check your connection and try again.");
      setTokens([]);
      onTokensFound?.([]);
    } finally {
      setScanProgress(0);
    }
  }

  return (
    <div className="w-full">
      <button
        onClick={scan}
        disabled={isScanning || !address}
        className="scan-button"
      >
        {isScanning ? (
          <>
            <div className="loading-spinner"></div>
            Scanning Wallet...
          </>
        ) : (
          <>
            🔍 Scan My Wallet
          </>
        )}
      </button>

      {isScanning && (
        <div className="progress-container">
          <div className="progress-bar">
            <div className="progress-fill" style={{ width: `${scanProgress}%` }}></div>
          </div>
          <p className="progress-text">Scanning tokens... {Math.round(scanProgress)}%</p>
        </div>
      )}

      {error && (
        <div className="error-message">
          <div className="error-icon">⚠️</div>
          <p>{error}</p>
          <button onClick={() => setError(null)} className="error-close">×</button>
        </div>
      )}

      {tokens.length > 0 && (
        <div className="tokens-list">
          <div className="tokens-header">
            <h3 className="tokens-title">📊 Your Portfolio</h3>
            <span className="tokens-count">{tokens.length} tokens</span>
          </div>
          <div className="tokens-grid">
            {tokens.map((t, index) => (
              <div
                key={t.address}
                className="token-card"
                style={{ '--index': index }}
              >
                <div className="token-header">
                  <div className="token-icon">
                    {t.logoURI ? (
                      <img src={t.logoURI} alt={t.symbol} />
                    ) : (
                      <div className="token-placeholder">{t.symbol?.[0]}</div>
                    )}
                  </div>
                  <div className="token-info">
                    <h4 className="token-symbol">{t.symbol}</h4>
                    <p className="token-name">{t.name}</p>
                  </div>
                </div>
                <div className="token-balance">
                  <div className="balance-amount">
                    {t.balance.toFixed(4)} {t.symbol}
                  </div>
                  <div className="balance-value">
                    ${t.price ? (t.balance * t.price).toFixed(2) : 'N/A'}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      <style jsx>{`
        .scan-button {
          background: linear-gradient(135deg, #667eea 0%, #764ba2 50%, #f093fb 100%);
          color: white;
          border: none;
          padding: 1rem 2rem;
          border-radius: 16px;
          font-size: 1.1rem;
          font-weight: 600;
          cursor: pointer;
          transition: all 0.3s cubic-bezier(0.4, 0, 0.2, 1);
          box-shadow:
            0 4px 15px rgba(102, 126, 234, 0.4),
            0 0 0 1px rgba(255, 255, 255, 0.1);
          display: flex;
          align-items: center;
          gap: 0.5rem;
          margin: 0 auto;
          position: relative;
          overflow: hidden;
          animation: buttonGlow 3s ease-in-out infinite;
        }

        .scan-button::before {
          content: '';
          position: absolute;
          top: 0;
          left: -100%;
          width: 100%;
          height: 100%;
          background: linear-gradient(90deg, transparent, rgba(255, 255, 255, 0.2), transparent);
          transition: left 0.6s ease;
        }

        .scan-button:hover::before {
          left: 100%;
        }

        .scan-button:hover:not(:disabled) {
          transform: translateY(-3px) scale(1.02);
          box-shadow:
            0 8px 25px rgba(102, 126, 234, 0.6),
            0 0 0 1px rgba(255, 255, 255, 0.2);
        }

        .scan-button:active {
          transform: translateY(-1px) scale(0.98);
        }

        .scan-button:disabled {
          opacity: 0.6;
          cursor: not-allowed;
          transform: none;
          animation: none;
        }

        @keyframes buttonGlow {
          0%, 100% {
            box-shadow:
              0 4px 15px rgba(102, 126, 234, 0.4),
              0 0 0 1px rgba(255, 255, 255, 0.1);
          }
          50% {
            box-shadow:
              0 4px 20px rgba(102, 126, 234, 0.6),
              0 0 0 1px rgba(255, 255, 255, 0.2);
          }
        }

        .loading-spinner {
          width: 20px;
          height: 20px;
          border: 2px solid rgba(255, 255, 255, 0.3);
          border-top: 2px solid white;
          border-radius: 50%;
          animation: spin 1s linear infinite;
        }

        .progress-container {
          margin-top: 1.5rem;
          text-align: center;
        }

        .progress-bar {
          width: 100%;
          height: 8px;
          background: rgba(229, 231, 235, 0.5);
          border-radius: 4px;
          overflow: hidden;
          margin-bottom: 0.5rem;
        }

        .progress-fill {
          height: 100%;
          background: linear-gradient(135deg, #667eea, #764ba2);
          border-radius: 4px;
          transition: width 0.3s ease;
          position: relative;
        }

        .progress-fill::after {
          content: '';
          position: absolute;
          top: 0;
          left: 0;
          right: 0;
          bottom: 0;
          background: linear-gradient(90deg, transparent, rgba(255, 255, 255, 0.3), transparent);
          animation: progressShimmer 1.5s ease-in-out infinite;
        }

        @keyframes progressShimmer {
          0% { transform: translateX(-100%); }
          100% { transform: translateX(100%); }
        }

        .progress-text {
          font-size: 0.9rem;
          color: #6b7280;
          font-weight: 500;
        }

        .error-message {
          margin-top: 1.5rem;
          padding: 1rem;
          background: linear-gradient(135deg, rgba(239, 68, 68, 0.1) 0%, rgba(220, 38, 38, 0.05) 100%);
          border: 1px solid rgba(239, 68, 68, 0.2);
          border-radius: 12px;
          display: flex;
          align-items: center;
          gap: 0.75rem;
          position: relative;
          animation: errorSlideIn 0.4s ease-out;
        }

        @keyframes errorSlideIn {
          from {
            opacity: 0;
            transform: translateY(-10px);
          }
          to {
            opacity: 1;
            transform: translateY(0);
          }
        }

        .error-icon {
          font-size: 1.25rem;
          flex-shrink: 0;
        }

        .error-message p {
          margin: 0;
          color: #dc2626;
          font-size: 0.9rem;
          flex: 1;
        }

        .error-close {
          background: none;
          border: none;
          color: #dc2626;
          font-size: 1.25rem;
          cursor: pointer;
          padding: 0;
          width: 24px;
          height: 24px;
          display: flex;
          align-items: center;
          justify-content: center;
          border-radius: 50%;
          transition: background-color 0.2s ease;
        }

        .error-close:hover {
          background: rgba(220, 38, 38, 0.1);
        }

        .tokens-list {
          margin-top: 2rem;
          width: 100%;
        }

        .tokens-header {
          display: flex;
          justify-content: space-between;
          align-items: center;
          margin-bottom: 1rem;
        }

        .tokens-title {
          font-size: 1.5rem;
          font-weight: 600;
          color: #1f2937;
          margin: 0;
        }

        .tokens-count {
          font-size: 0.875rem;
          color: #6b7280;
          background: rgba(102, 126, 234, 0.1);
          padding: 0.25rem 0.5rem;
          border-radius: 12px;
          font-weight: 500;
        }

        .tokens-grid {
          display: grid;
          grid-template-columns: repeat(auto-fill, minmax(280px, 1fr));
          gap: 1rem;
          max-height: 400px;
          overflow-y: auto;
          padding: 0.5rem;
        }

        .token-card {
          background: linear-gradient(135deg, rgba(255, 255, 255, 0.95) 0%, rgba(255, 255, 255, 0.85) 100%);
          border-radius: 16px;
          padding: 1rem;
          border: 1px solid rgba(0, 0, 0, 0.08);
          transition: all 0.4s cubic-bezier(0.4, 0, 0.2, 1);
          box-shadow:
            0 2px 8px rgba(0, 0, 0, 0.1),
            0 0 0 1px rgba(255, 255, 255, 0.5);
          position: relative;
          overflow: hidden;
          animation: cardSlideIn 0.5s ease-out both;
          animation-delay: calc(var(--index, 0) * 0.1s);
        }

        .token-card::before {
          content: '';
          position: absolute;
          top: 0;
          left: -100%;
          width: 100%;
          height: 100%;
          background: linear-gradient(90deg, transparent, rgba(102, 126, 234, 0.1), transparent);
          transition: left 0.6s ease;
        }

        .token-card:hover::before {
          left: 100%;
        }

        .token-card:hover {
          transform: translateY(-6px) scale(1.02);
          box-shadow:
            0 12px 32px rgba(0, 0, 0, 0.15),
            0 0 0 1px rgba(102, 126, 234, 0.2);
          border-color: rgba(102, 126, 234, 0.3);
        }

        @keyframes cardSlideIn {
          from {
            opacity: 0;
            transform: translateY(20px) scale(0.95);
          }
          to {
            opacity: 1;
            transform: translateY(0) scale(1);
          }
        }

        .token-header {
          display: flex;
          align-items: center;
          gap: 0.75rem;
          margin-bottom: 0.75rem;
        }

        .token-icon {
          width: 48px;
          height: 48px;
          border-radius: 12px;
          overflow: hidden;
          background: linear-gradient(135deg, #f3f4f6 0%, #e5e7eb 100%);
          display: flex;
          align-items: center;
          justify-content: center;
          box-shadow: 0 2px 8px rgba(0, 0, 0, 0.1);
          border: 2px solid rgba(255, 255, 255, 0.8);
          transition: all 0.3s ease;
        }

        .token-card:hover .token-icon {
          transform: scale(1.1);
          box-shadow: 0 4px 16px rgba(0, 0, 0, 0.2);
        }

        .token-icon img {
          width: 100%;
          height: 100%;
          object-fit: cover;
          transition: all 0.3s ease;
        }

        .token-placeholder {
          font-size: 1.4rem;
          font-weight: 700;
          color: #6b7280;
          background: linear-gradient(135deg, #6b7280, #9ca3af);
          -webkit-background-clip: text;
          -webkit-text-fill-color: transparent;
          background-clip: text;
        }

        .balance-amount {
          font-size: 1.1rem;
          font-weight: 700;
          color: #1f2937;
          margin-bottom: 0.25rem;
          transition: all 0.3s ease;
        }

        .token-card:hover .balance-amount {
          color: #667eea;
        }

        .balance-value {
          font-size: 0.95rem;
          color: #10b981;
          font-weight: 600;
          transition: all 0.3s ease;
        }

        .token-card:hover .balance-value {
          color: #059669;
          transform: scale(1.05);
        }

        @media (max-width: 640px) {
          .tokens-grid {
            grid-template-columns: 1fr;
            gap: 0.75rem;
          }

          .token-card {
            padding: 1rem;
            margin-bottom: 0.5rem;
          }

          .token-header {
            gap: 0.5rem;
          }

          .token-icon {
            width: 40px;
            height: 40px;
          }

          .token-info h4 {
            font-size: 1rem;
          }

          .token-info p {
            font-size: 0.8rem;
          }

          .balance-amount {
            font-size: 1rem;
          }

          .balance-value {
            font-size: 0.85rem;
          }

          .scan-button {
            padding: 0.875rem 1.5rem;
            font-size: 1rem;
          }

          .progress-container {
            margin-top: 1rem;
          }

          .error-message {
            padding: 0.875rem;
            margin-top: 1rem;
            gap: 0.5rem;
          }

          .error-message p {
            font-size: 0.85rem;
          }
        }
      `}</style>
    </div>
  );
}