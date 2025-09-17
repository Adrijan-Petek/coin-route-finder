"use client";

import React, { useState } from "react";
import { waitForTransactionReceipt } from 'wagmi/actions';
import { useAccount, useWalletClient } from "wagmi";
import { fetchTokenList } from "../services/tokenList";
import { get1inchQuote, buildSwapTx } from "../services/routeFinder";
import { approveIfNeeded } from "../services/swap";

export default function SwapModal({ isOpen, onClose, tokens }) {
  const { address } = useAccount();
  const { data: walletClient } = useWalletClient();
  const [fromToken, setFromToken] = useState("");
  const [toToken, setToToken] = useState("");
  const [amount, setAmount] = useState("");
  const [quote, setQuote] = useState(null);
  const [loading, setLoading] = useState(false);
  const [step, setStep] = useState('input'); // 'input', 'quote', 'confirm', 'success'

  const handleGetQuote = async () => {
    if (!fromToken || !toToken || !amount) return;
    setLoading(true);
    setStep('quote');
    try {
      const q = await get1inchQuote(fromToken, toToken, (parseFloat(amount) * 1e18).toString());
      setQuote(q);
      setStep('confirm');
    } catch (error) {
      console.error(error);
      alert("Failed to get quote. Please try again.");
      setStep('input');
    }
    setLoading(false);
  };

  const handleSwap = async () => {
    if (!quote || !walletClient) return;
    setLoading(true);
    setStep('swapping');
    try {
      await approveIfNeeded(walletClient, fromToken, quote.toTokenAddress, quote.fromTokenAmount);
      const tx = await buildSwapTx(fromToken, toToken, (parseFloat(amount) * 1e18).toString(), address);
      const hash = await walletClient.sendTransaction(tx);
      await waitForTransactionReceipt(walletClient, { hash });
      setStep('success');
      setTimeout(() => {
        onClose();
        resetModal();
      }, 3000);
    } catch (error) {
      console.error(error);
      alert("Swap failed! Please try again.");
      setStep('confirm');
    }
    setLoading(false);
  };

  const resetModal = () => {
    setFromToken("");
    setToToken("");
    setAmount("");
    setQuote(null);
    setStep('input');
  };

  const handleClose = () => {
    onClose();
    resetModal();
  };

  if (!isOpen) return null;

  const fromTokenData = tokens.find(t => t.address === fromToken);
  const toTokenData = tokens.find(t => t.address === toToken);

  return (
    <div className="modal-overlay">
      <div className="modal-content">
        <div className="modal-header">
          <h2 className="modal-title">🚀 Swap Tokens</h2>
          <button onClick={handleClose} className="close-button">×</button>
        </div>

        <div className="step-indicator">
          <div className={`step ${step === 'input' ? 'active' : step !== 'input' ? 'completed' : ''}`}></div>
          <div className={`step ${step === 'quote' || step === 'confirm' ? 'active' : ['swapping', 'success'].includes(step) ? 'completed' : ''}`}></div>
          <div className={`step ${step === 'swapping' ? 'active' : step === 'success' ? 'completed' : ''}`}></div>
          <div className={`step ${step === 'success' ? 'completed' : ''}`}></div>
        </div>

        {step === 'input' && (
          <div className="swap-form">
            <div className="token-input">
              <label className="input-label">From Token</label>
              <select
                value={fromToken}
                onChange={(e) => setFromToken(e.target.value)}
                className="token-select"
              >
                <option value="">Select Token</option>
                {tokens.map(t => (
                  <option key={t.address} value={t.address}>
                    {t.symbol} - {t.balance?.toFixed(4)} (${t.price ? (t.balance * t.price).toFixed(2) : 'N/A'})
                  </option>
                ))}
              </select>
            </div>

            <div className="swap-arrow">↓</div>

            <div className="token-input">
              <label className="input-label">To Token</label>
              <select
                value={toToken}
                onChange={(e) => setToToken(e.target.value)}
                className="token-select"
              >
                <option value="">Select Token</option>
                {tokens.map(t => <option key={t.address} value={t.address}>{t.symbol}</option>)}
              </select>
            </div>

            <div className="amount-input">
              <label className="input-label">Amount</label>
              <input
                type="number"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                placeholder="0.00"
                className="amount-field"
              />
              {fromTokenData && (
                <button
                  onClick={() => setAmount(fromTokenData.balance.toString())}
                  className="max-button"
                >
                  MAX
                </button>
              )}
            </div>

            <button
              onClick={handleGetQuote}
              disabled={loading || !fromToken || !toToken || !amount}
              className="quote-button"
            >
              {loading ? "Getting Quote..." : "Get Quote"}
            </button>
          </div>
        )}

        {step === 'quote' && (
          <div className="loading-state">
            <div className="loading-spinner"></div>
            <p>Getting best quote...</p>
          </div>
        )}

        {step === 'confirm' && quote && (
          <div className="quote-preview">
            <div className="quote-header">
              <h3>Swap Preview</h3>
            </div>

            <div className="quote-details">
              <div className="quote-row">
                <span>You pay</span>
                <span>{parseFloat(amount)} {fromTokenData?.symbol}</span>
              </div>
              <div className="quote-row">
                <span>You receive</span>
                <span>≈ {(quote.toTokenAmount / 1e18).toFixed(6)} {quote.toToken.symbol}</span>
              </div>
              <div className="quote-row fee">
                <span>Estimated fee</span>
                <span>~${((quote.estimatedGas || 0) * 0.000000001 * 2000).toFixed(2)}</span>
              </div>
            </div>

            <div className="quote-actions">
              <button onClick={() => setStep('input')} className="back-button">
                ← Back
              </button>
              <button onClick={handleSwap} disabled={loading} className="swap-confirm-button">
                {loading ? "Confirming..." : "Confirm Swap"}
              </button>
            </div>
          </div>
        )}

        {step === 'swapping' && (
          <div className="loading-state">
            <div className="loading-spinner"></div>
            <p>Processing transaction...</p>
            <p className="loading-subtitle">Please confirm in your wallet</p>
          </div>
        )}

        {step === 'success' && (
          <div className="success-state">
            <div className="success-icon">✅</div>
            <h3>Swap Successful!</h3>
            <p>Your tokens have been swapped successfully.</p>
            <p className="success-note">This modal will close automatically...</p>
          </div>
        )}
      </div>

      <style jsx>{`
        .modal-overlay {
          position: fixed;
          inset: 0;
          background: rgba(0, 0, 0, 0.8);
          backdrop-filter: blur(12px);
          display: flex;
          align-items: center;
          justify-content: center;
          z-index: 1000;
          padding: 1rem;
          animation: fadeIn 0.3s ease-out;
        }

        @keyframes fadeIn {
          from { opacity: 0; }
          to { opacity: 1; }
        }

        .modal-content {
          background: linear-gradient(135deg, #ffffff 0%, #f8fafc 100%);
          border-radius: 24px;
          width: 100%;
          max-width: 480px;
          max-height: 90vh;
          overflow-y: auto;
          box-shadow:
            0 25px 50px -12px rgba(0, 0, 0, 0.25),
            0 0 0 1px rgba(255, 255, 255, 0.2),
            inset 0 1px 0 rgba(255, 255, 255, 0.6);
          border: 1px solid rgba(255, 255, 255, 0.3);
          animation: modalSlideIn 0.4s cubic-bezier(0.34, 1.56, 0.64, 1);
          position: relative;
          overflow: hidden;
        }

        .modal-content::before {
          content: '';
          position: absolute;
          top: 0;
          left: 0;
          right: 0;
          height: 4px;
          background: linear-gradient(90deg, #667eea, #764ba2, #f093fb);
          animation: progressBar 2s ease-in-out infinite;
        }

        @keyframes progressBar {
          0%, 100% { background-position: 0% 50%; }
          50% { background-position: 100% 50%; }
        }

        @keyframes modalSlideIn {
          from {
            opacity: 0;
            transform: translateY(30px) scale(0.95);
            filter: blur(4px);
          }
          to {
            opacity: 1;
            transform: translateY(0) scale(1);
            filter: blur(0);
          }
        }

        .modal-header {
          display: flex;
          justify-content: space-between;
          align-items: center;
          padding: 1.5rem 2rem;
          border-bottom: 1px solid rgba(229, 231, 235, 0.5);
          background: linear-gradient(135deg, rgba(255, 255, 255, 0.8) 0%, rgba(248, 250, 252, 0.8) 100%);
        }

        .step-indicator {
          display: flex;
          justify-content: center;
          align-items: center;
          gap: 0.5rem;
          margin-bottom: 1rem;
        }

        .step {
          width: 8px;
          height: 8px;
          border-radius: 50%;
          background: #e5e7eb;
          transition: all 0.3s ease;
        }

        .step.active {
          background: #667eea;
          transform: scale(1.2);
        }

        .step.completed {
          background: #10b981;
        }

        .modal-title {
          font-size: 1.5rem;
          font-weight: 700;
          color: #1f2937;
          margin: 0;
        }

        .close-button {
          background: none;
          border: none;
          font-size: 2rem;
          color: #6b7280;
          cursor: pointer;
          padding: 0;
          width: 32px;
          height: 32px;
          display: flex;
          align-items: center;
          justify-content: center;
          border-radius: 50%;
          transition: all 0.2s ease;
        }

        .close-button:hover {
          background: #f3f4f6;
          color: #374151;
        }

        .swap-form {
          padding: 2rem;
        }

        .token-input {
          margin-bottom: 1.5rem;
        }

        .input-label {
          display: block;
          font-size: 0.875rem;
          font-weight: 600;
          color: #374151;
          margin-bottom: 0.5rem;
        }

        .token-select {
          width: 100%;
          padding: 0.875rem 1rem;
          border: 2px solid #e5e7eb;
          border-radius: 12px;
          font-size: 1rem;
          background: white;
          transition: border-color 0.2s ease;
        }

        .token-select:focus {
          outline: none;
          border-color: #667eea;
          box-shadow: 0 0 0 3px rgba(102, 126, 234, 0.1);
        }

        .swap-arrow {
          text-align: center;
          font-size: 1.5rem;
          color: #6b7280;
          margin: 1rem 0;
        }

        .amount-input {
          position: relative;
          margin-bottom: 2rem;
        }

        .amount-field {
          width: 100%;
          padding: 0.875rem 4rem 0.875rem 1rem;
          border: 2px solid #e5e7eb;
          border-radius: 12px;
          font-size: 1rem;
          background: white;
          transition: border-color 0.2s ease;
        }

        .amount-field:focus {
          outline: none;
          border-color: #667eea;
          box-shadow: 0 0 0 3px rgba(102, 126, 234, 0.1);
        }

        .max-button {
          position: absolute;
          right: 0.75rem;
          top: 50%;
          transform: translateY(-50%);
          background: #f3f4f6;
          color: #374151;
          border: none;
          padding: 0.375rem 0.75rem;
          border-radius: 6px;
          font-size: 0.75rem;
          font-weight: 600;
          cursor: pointer;
          transition: background-color 0.2s ease;
        }

        .max-button:hover {
          background: #e5e7eb;
        }

        .quote-button {
          width: 100%;
          background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
          color: white;
          border: none;
          padding: 1rem;
          border-radius: 12px;
          font-size: 1.1rem;
          font-weight: 600;
          cursor: pointer;
          transition: all 0.3s ease;
          box-shadow: 0 4px 15px rgba(102, 126, 234, 0.4);
        }

        .quote-button:hover:not(:disabled) {
          transform: translateY(-2px);
          box-shadow: 0 8px 25px rgba(102, 126, 234, 0.6);
        }

        .quote-button:disabled {
          opacity: 0.6;
          cursor: not-allowed;
          transform: none;
        }

        .loading-state {
          padding: 3rem 2rem;
          text-align: center;
          background: linear-gradient(135deg, rgba(255, 255, 255, 0.8) 0%, rgba(248, 250, 252, 0.8) 100%);
        }

        .loading-spinner {
          width: 56px;
          height: 56px;
          border: 4px solid rgba(229, 231, 235, 0.3);
          border-top: 4px solid #667eea;
          border-radius: 50%;
          animation: spin 1s linear infinite;
          margin: 0 auto 1.5rem;
          position: relative;
        }

        .loading-spinner::after {
          content: '';
          position: absolute;
          top: -4px;
          left: -4px;
          right: -4px;
          bottom: -4px;
          border: 4px solid transparent;
          border-top: 4px solid rgba(102, 126, 234, 0.2);
          border-radius: 50%;
          animation: spin 0.8s linear infinite reverse;
        }

        .loading-title {
          font-size: 1.25rem;
          font-weight: 600;
          color: #1f2937;
          margin-bottom: 0.5rem;
          animation: pulse 2s ease-in-out infinite;
        }

        .loading-subtitle {
          color: #6b7280;
          font-size: 0.9rem;
          animation: fadeInOut 3s ease-in-out infinite;
        }

        @keyframes pulse {
          0%, 100% { opacity: 1; }
          50% { opacity: 0.7; }
        }

        @keyframes fadeInOut {
          0%, 100% { opacity: 0.6; }
          50% { opacity: 1; }
        }

        .quote-preview {
          padding: 2rem;
        }

        .quote-header h3 {
          font-size: 1.25rem;
          font-weight: 600;
          color: #1f2937;
          margin-bottom: 1.5rem;
          text-align: center;
        }

        .quote-details {
          background: #f8fafc;
          border-radius: 12px;
          padding: 1.5rem;
          margin-bottom: 2rem;
        }

        .quote-row {
          display: flex;
          justify-content: space-between;
          align-items: center;
          padding: 0.5rem 0;
          font-size: 0.875rem;
        }

        .quote-row.fee {
          border-top: 1px solid #e5e7eb;
          margin-top: 0.5rem;
          padding-top: 0.75rem;
          color: #6b7280;
        }

        .quote-actions {
          display: flex;
          gap: 1rem;
        }

        .back-button {
          flex: 1;
          background: #f3f4f6;
          color: #374151;
          border: none;
          padding: 0.875rem;
          border-radius: 12px;
          font-weight: 600;
          cursor: pointer;
          transition: background-color 0.2s ease;
        }

        .back-button:hover {
          background: #e5e7eb;
        }

        .swap-confirm-button {
          flex: 2;
          background: linear-gradient(135deg, #10b981 0%, #059669 100%);
          color: white;
          border: none;
          padding: 0.875rem;
          border-radius: 12px;
          font-weight: 600;
          cursor: pointer;
          transition: all 0.3s ease;
          box-shadow: 0 4px 15px rgba(16, 185, 129, 0.4);
        }

        .swap-confirm-button:hover:not(:disabled) {
          transform: translateY(-2px);
          box-shadow: 0 8px 25px rgba(16, 185, 129, 0.6);
        }

        .success-state {
          padding: 3rem 2rem;
          text-align: center;
          background: linear-gradient(135deg, rgba(16, 185, 129, 0.1) 0%, rgba(5, 150, 105, 0.05) 100%);
          border-radius: 16px;
          margin: 1rem;
          animation: successBounce 0.6s cubic-bezier(0.68, -0.55, 0.265, 1.55);
        }

        @keyframes successBounce {
          0% { transform: scale(0.8); opacity: 0; }
          50% { transform: scale(1.05); }
          70% { transform: scale(0.9); }
          100% { transform: scale(1); opacity: 1; }
        }

        .success-icon {
          font-size: 4rem;
          margin-bottom: 1rem;
          animation: checkmark 0.8s ease-in-out 0.3s both;
        }

        @keyframes checkmark {
          0% { transform: scale(0) rotate(-180deg); opacity: 0; }
          50% { transform: scale(1.2) rotate(-90deg); opacity: 0.8; }
          100% { transform: scale(1) rotate(0deg); opacity: 1; }
        }

        .success-state h3 {
          color: #10b981;
          margin-bottom: 0.5rem;
          font-size: 1.5rem;
          font-weight: 700;
          animation: slideUp 0.5s ease-out 0.5s both;
        }

        .success-note {
          color: #6b7280;
          font-size: 0.9rem;
          animation: slideUp 0.5s ease-out 0.7s both;
        }

        @media (max-width: 640px) {
          .modal-overlay {
            padding: 0.5rem;
          }

          .modal-content {
            margin: 0;
            max-height: calc(100vh - 1rem);
            border-radius: 20px;
          }

          .modal-header {
            padding: 1.25rem 1.5rem;
          }

          .modal-title {
            font-size: 1.25rem;
          }

          .step-indicator {
            margin-bottom: 0.75rem;
          }

          .swap-form {
            padding: 1.5rem;
          }

          .token-input {
            margin-bottom: 1rem;
          }

          .input-label {
            font-size: 0.8rem;
          }

          .token-select, .amount-field {
            padding: 0.75rem 1rem;
            font-size: 0.9rem;
          }

          .max-button {
            padding: 0.25rem 0.5rem;
            font-size: 0.7rem;
          }

          .quote-preview {
            padding: 1.5rem;
          }

          .quote-header h3 {
            font-size: 1.1rem;
          }

          .quote-details {
            padding: 1rem;
          }

          .quote-row {
            font-size: 0.8rem;
            padding: 0.375rem 0;
          }

          .quote-actions {
            flex-direction: column;
            gap: 0.75rem;
          }

          .back-button, .swap-confirm-button, .quote-button {
            padding: 0.75rem;
            font-size: 0.95rem;
          }

          .loading-state, .success-state {
            padding: 2rem 1.5rem;
          }

          .loading-spinner {
            width: 48px;
            height: 48px;
          }

          .success-icon {
            font-size: 3rem;
          }

          .success-state h3 {
            font-size: 1.25rem;
          }
        }
      `}</style>
    </div>
  );
}