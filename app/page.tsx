"use client";
import { useState } from "react";
import { Wallet } from "@coinbase/onchainkit/wallet";
import TokenScanner from "../src/components/TokenScanner";
import SwapModal from "../src/components/SwapModal";
import styles from "./page.module.css";

interface Token {
  address: string;
  symbol: string;
  name: string;
  decimals: number;
  logoURI?: string;
  balance: number;
  price?: number;
}

export default function Home() {
  const [isSwapModalOpen, setIsSwapModalOpen] = useState(false);
  const [tokens, setTokens] = useState<Token[]>([]);
  const [isScanning, setIsScanning] = useState(false);

  const handleTokensFound = (foundTokens: Token[]) => {
    setTokens(foundTokens);
    setIsScanning(false);
  };

  const handleScanStart = () => {
    setIsScanning(true);
  };

  const totalValue = tokens.reduce((sum, token) => sum + (token.balance * (token.price || 0)), 0);

  return (
    <div className={styles.container}>
      <header className={styles.headerWrapper}>
        <Wallet />
      </header>

      <div className={styles.content}>
        <div className={styles.mainCard}>
          <div className={styles.titleContainer}>
            <h1 className={styles.title}>Coin Route Finder</h1>
            <div className={styles.titleIcon}>🚀</div>
          </div>
          <p className={styles.subtitle}>
            Scan your wallet and discover the best routes to optimize your token portfolio
          </p>

          <TokenScanner
            onTokensFound={handleTokensFound}
            onScanStart={handleScanStart}
            isScanning={isScanning}
          />

          {tokens.length > 0 && (
            <>
              <div className={styles.stats}>
                <div className={styles.statCard}>
                  <div className={styles.statIcon}>🪙</div>
                  <span className={styles.statValue}>{tokens.length}</span>
                  <span className={styles.statLabel}>Tokens Found</span>
                </div>
                <div className={styles.statCard}>
                  <div className={styles.statIcon}>💰</div>
                  <span className={styles.statValue}>${totalValue.toFixed(2)}</span>
                  <span className={styles.statLabel}>Total Value</span>
                </div>
              </div>

              <button
                onClick={() => setIsSwapModalOpen(true)}
                className={styles.swapButton}
                disabled={tokens.length === 0}
              >
                🚀 Start Trading
              </button>
            </>
          )}
        </div>

        <SwapModal
          isOpen={isSwapModalOpen}
          onClose={() => setIsSwapModalOpen(false)}
          tokens={tokens}
        />
      </div>
    </div>
  );
}
