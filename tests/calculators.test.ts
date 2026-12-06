import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  calculateCompoundInterest,
  calculateImpermanentLoss,
  getDaysBetween,
  getIRRate,
  getIOFRate,
} from '@/utils/calculators';

describe('utils/calculators', () => {
  describe('calculateCompoundInterest', () => {
    it('calculates compound interest timeline and totals accurately', () => {
      const res = calculateCompoundInterest(1000, 100, 12, 1);
      assert.equal(res.timeline.length, 12);
      assert.equal(res.totalInvested, 2200);
      assert.ok(res.finalBalance > 2200);
      assert.equal(res.totalInterestEarned, Number((res.finalBalance - res.totalInvested).toFixed(2)));
      assert.equal(res.timeline[0].month, 1);
      assert.equal(res.timeline[11].total, res.finalBalance);
    });

    it('handles zero yield and zero contribution', () => {
      const res = calculateCompoundInterest(500, 0, 0, 1);
      assert.equal(res.totalInvested, 500);
      assert.equal(res.finalBalance, 500);
      assert.equal(res.totalInterestEarned, 0);
    });
  });

  describe('calculateImpermanentLoss', () => {
    it('returns zero IL when price ratio stays constant', () => {
      const res = calculateImpermanentLoss(1, 100, 100, 1, 200, 2);
      assert.equal(res.priceRatioP, 1);
      assert.equal(res.impermanentLossPercentage, 0);
      assert.equal(res.hodlValueUSD, 400);
      assert.equal(res.poolValueUSD, 400);
      assert.equal(res.lossInUSD, 0);
    });

    it('calculates expected IL when tokenA doubles relative to tokenB', () => {
      const res = calculateImpermanentLoss(1, 100, 100, 1, 200, 1);
      assert.equal(res.priceRatioP, 2);
      // 2*sqrt(2)/(1+2) - 1 ≈ -5.7191%
      assert.equal(res.impermanentLossPercentage, 5.72);
      assert.equal(res.hodlValueUSD, 300);
      assert.ok(res.poolValueUSD < res.hodlValueUSD);
      assert.ok(res.lossInUSD > 0);
    });

    it('guards against zero denominators in price ratios', () => {
      const res = calculateImpermanentLoss(1, 1, 0, 0, 10, 0);
      assert.equal(typeof res.priceRatioP, 'number');
      assert.equal(res.lossInUSD >= 0, true);
    });
  });

  describe('getDaysBetween', () => {
    it('returns whole days elapsed since given date', () => {
      const tenDaysAgo = new Date(Date.now() - 10 * 24 * 60 * 60 * 1000).toISOString();
      const days = getDaysBetween(tenDaysAgo);
      assert.ok(days >= 9 && days <= 11);
    });
  });

  describe('getIRRate', () => {
    it('returns Brazilian regressive income tax brackets', () => {
      assert.equal(getIRRate(180), 22.5);
      assert.equal(getIRRate(181), 20.0);
      assert.equal(getIRRate(360), 20.0);
      assert.equal(getIRRate(361), 17.5);
      assert.equal(getIRRate(720), 17.5);
      assert.equal(getIRRate(721), 15.0);
    });
  });

  describe('getIOFRate', () => {
    it('returns regressive IOF for < 30 days and 0 for >= 30 days', () => {
      assert.equal(getIOFRate(0), 96);
      assert.equal(getIOFRate(1), 93);
      assert.equal(getIOFRate(14), 50);
      assert.equal(getIOFRate(15), 46);
      assert.equal(getIOFRate(29), 0);
      assert.equal(getIOFRate(30), 0);
      assert.equal(getIOFRate(45), 0);
    });
  });
});
