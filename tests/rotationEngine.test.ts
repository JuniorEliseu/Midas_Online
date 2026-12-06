import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  generatePairs,
  generatePairMatrix,
  evaluateSwapRetrospectively,
  calculatePerformance,
} from '@/features/cryptoRotation/services/rotationEngine';
import type { RotationConfig, RotationSwap } from '@/features/cryptoRotation/types';

describe('features/cryptoRotation/services/rotationEngine', () => {
  const prices = { BTC: 100000, ETH: 4000, SOL: 200 };

  describe('generatePairs', () => {
    it('returns empty array when currentAsset is missing or has zero price', () => {
      assert.deepEqual(generatePairs(['BTC', 'ETH'], '', prices, {}, 5, 80, 1), []);
      assert.deepEqual(generatePairs(['BTC', 'ETH'], 'DOGE', prices, {}, 5, 80, 1), []);
    });

    it('generates sorted pairs with TRIGGERED, NEAR, and NORMAL statuses', () => {
      // BTC/ETH current = 25, ref = 20 -> +25% gross
      // BTC/SOL current = 500, ref = 480 -> +4.166% gross -> net 3.866% (NEAR if threshold 5, near 70% => 3.5)
      const pairs = generatePairs(
        ['BTC', 'ETH', 'SOL', 'ZERO'],
        'BTC',
        prices,
        { ETH: 20, SOL: 480 },
        5,
        70,
        2,
        0.2,
        0.1
      );

      assert.equal(pairs.length, 2); // excludes BTC and ZERO
      assert.equal(pairs[0].targetAsset, 'ETH');
      assert.equal(pairs[0].status, 'TRIGGERED');
      assert.ok(pairs[0].estimatedTokensReceived > 0);

      assert.equal(pairs[1].targetAsset, 'SOL');
      assert.equal(pairs[1].status, 'NEAR');
    });

    it('forces status NORMAL when cooldown is active', () => {
      const recentTimestamp = new Date(Date.now() - 5 * 60 * 1000).toISOString();
      const pairs = generatePairs(
        ['BTC', 'ETH'],
        'BTC',
        prices,
        { ETH: 20 },
        5,
        80,
        1,
        0.2,
        0.1,
        recentTimestamp,
        30
      );
      assert.equal(pairs[0].status, 'NORMAL');
    });
  });

  describe('generatePairMatrix', () => {
    it('builds N x N ratio matrix with 1 on diagonal and 0 for missing prices', () => {
      const matrix = generatePairMatrix(['BTC', 'ETH', 'MISSING'], prices);
      assert.equal(matrix.BTC.BTC, 1);
      assert.equal(matrix.BTC.ETH, 25);
      assert.equal(matrix.ETH.BTC, 0.04);
      assert.equal(matrix.BTC.MISSING, 0);
    });
  });

  describe('evaluateSwapRetrospectively', () => {
    const baseSwap: RotationSwap = {
      id: 's1',
      cycleNumber: 1,
      timestamp: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000).toISOString(),
      fromAsset: 'BTC',
      toAsset: 'ETH',
      amountSold: 1,
      amountReceived: 25,
      priceFromUSD: 100000,
      priceToUSD: 4000,
      ratioAtExecution: 25,
      variationPercent: 5,
      feePaidUSD: 10,
    };

    it('returns undefined when prices are invalid', () => {
      assert.equal(evaluateSwapRetrospectively(baseSwap, { BTC: 0, ETH: 4000 }), undefined);
    });

    it('classifies FAVORABLE, UNFAVORABLE, and NEUTRAL correctly', () => {
      const fav = evaluateSwapRetrospectively(baseSwap, { BTC: 100000, ETH: 4500 });
      assert.equal(fav?.status, 'FAVORABLE');
      assert.ok((fav?.alphaPercent || 0) > 10);

      const unfav = evaluateSwapRetrospectively(baseSwap, { BTC: 110000, ETH: 3800 });
      assert.equal(unfav?.status, 'UNFAVORABLE');

      const neutral = evaluateSwapRetrospectively(baseSwap, { BTC: 100000, ETH: 4000 });
      assert.equal(neutral?.status, 'NEUTRAL');
    });
  });

  describe('calculatePerformance', () => {
    it('computes benchmarks, USDT benchmark, and swap statistics', () => {
      const config: RotationConfig = {
        accountId: 'acc1',
        selectedSymbols: ['BTC', 'ETH', 'SOL'],
        initialAsset: 'BTC',
        initialAssetAmount: 1,
        initialPriceUSD: 90000,
        initialCapitalUSD: 90000,
        currentAsset: 'ETH',
        currentBalance: 30,
        thresholdPercent: 5,
        nearThresholdPercent: 80,
        cooldownMinutes: 30,
        estimatedFeePercent: 0.2,
        estimatedSlippagePercent: 0.1,
        includeUsdtBenchmark: true,
        startDate: '2026-01-01',
        updatedAt: '2026-12-06',
      };

      const swaps: RotationSwap[] = [
        {
          cycleNumber: 1,
          timestamp: '2026-06-01T00:00:00Z',
          fromAsset: 'BTC',
          toAsset: 'ETH',
          amountSold: 1,
          amountReceived: 30,
          priceFromUSD: 90000,
          priceToUSD: 3000,
          ratioAtExecution: 30,
          variationPercent: 5,
          feePaidUSD: 10,
        },
        {
          cycleNumber: 2,
          timestamp: '2026-07-01T00:00:00Z',
          fromAsset: 'ETH',
          toAsset: 'SOL',
          amountSold: 10,
          amountReceived: 200,
          priceFromUSD: 3500,
          priceToUSD: 250,
          ratioAtExecution: 14,
          variationPercent: 5,
          feePaidUSD: 5,
        },
      ];

      const summary = calculatePerformance(config, swaps, prices, { BTC: 'Bitcoin' });
      assert.equal(summary.totalValueUSD, 120000);
      assert.equal(summary.totalProfitUSD, 30000);
      assert.equal(summary.benchmarks.length, 4); // BTC, ETH, SOL, USDT
      assert.equal(summary.benchmarks[0].isBest, true);
      assert.equal(summary.stats.totalSwaps, 2);
      assert.equal(summary.stats.favorableSwaps, 1);
      assert.equal(summary.stats.unfavorableSwaps, 1);
      assert.equal(summary.stats.winRate, 50);
    });
  });
});
