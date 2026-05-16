// test/AuctionLib.test.ts
import { expect } from "chai";
import { network } from "hardhat";

const { ethers, networkHelpers } = await network.create();

async function deployAuctionLibFixture() {
  const TestContract = await ethers.getContractFactory("TestAuctionLib");
  const testContract = await TestContract.deploy();
  return { testContract };
}

describe("AuctionLib", function () {
  describe("Constants", function () {
    it("Should have correct BASIS_POINTS constant", async function () {
      const { testContract } = await networkHelpers.loadFixture(deployAuctionLibFixture);
      expect(await testContract.getBasisPoints()).to.equal(10000n);
    });
  });

  describe("calcFee", function () {
    it("Should calculate fee correctly", async function () {
      const { testContract } = await networkHelpers.loadFixture(deployAuctionLibFixture);
      
      const amount = 1000n;
      const feePercent = 250n; // 2.5%
      const expectedFee = (amount * feePercent) / 10000n;
      
      const fee = await testContract.testCalcFee(amount, feePercent);
      expect(fee).to.equal(expectedFee);
    });

    it("Should return 0 when feePercent is 0", async function () {
      const { testContract } = await networkHelpers.loadFixture(deployAuctionLibFixture);
      const fee = await testContract.testCalcFee(1000n, 0n);
      expect(fee).to.equal(0n);
    });

    it("Should handle large amounts", async function () {
      const { testContract } = await networkHelpers.loadFixture(deployAuctionLibFixture);
      const amount = 1000000000n;
      const feePercent = 500n; // 5%
      const expectedFee = 50000000n;
      
      const fee = await testContract.testCalcFee(amount, feePercent);
      expect(fee).to.equal(expectedFee);
    });
  });

  describe("_toUsd", function () {
    it("Should convert amount to USD correctly", async function () {
      const { testContract } = await networkHelpers.loadFixture(deployAuctionLibFixture);
      
      const amount = 1000000000000000000n; // 1 ETH
      const decimals = 18n;
      const price = 180000000000n; // $1800 with 8 decimals
      
      const usdValue = await testContract.testToUsd(amount, decimals, price);
      expect(usdValue).to.equal(180000000000n);
    });
  });
});
