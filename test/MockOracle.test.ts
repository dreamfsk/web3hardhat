// test/MockOracle.test.ts
import { expect } from "chai";
import { network } from "hardhat";

const { ethers, networkHelpers } = await network.create();

async function deployMockOracleFixture() {
  const initialPrice = 180000000000n; // $1800 ETH (with 8 decimals)
  const oracle = await ethers.deployContract("MockOracle", [initialPrice]);
  return { oracle, initialPrice };
}

describe("MockOracle", function () {
  describe("Deployment", function () {
    it("Should initialize with correct initial price", async function () {
      const { oracle, initialPrice } = await networkHelpers.loadFixture(deployMockOracleFixture);
      expect(await oracle.getPrice()).to.equal(initialPrice);
    });
  });

  describe("latestRoundData", function () {
    it("Should return correct price data", async function () {
      const { oracle, initialPrice } = await networkHelpers.loadFixture(deployMockOracleFixture);
      
      const [roundId, price, startedAt, updatedAt, answeredInRound] = await oracle.latestRoundData();
      
      expect(roundId).to.equal(1n);
      expect(price).to.equal(initialPrice);
      expect(answeredInRound).to.equal(1n);
      expect(startedAt).to.be.greaterThan(0n);
      expect(updatedAt).to.be.greaterThan(0n);
    });
  });

  describe("setPrice", function () {
    it("Should update price correctly", async function () {
      const { oracle } = await networkHelpers.loadFixture(deployMockOracleFixture);
      
      const newPrice = 200000000000n; // $2000 ETH
      await oracle.setPrice(newPrice);
      
      expect(await oracle.getPrice()).to.equal(newPrice);
    });

    it("Should reflect updated price in latestRoundData", async function () {
      const { oracle } = await networkHelpers.loadFixture(deployMockOracleFixture);
      
      const newPrice = 250000000000n;
      await oracle.setPrice(newPrice);
      
      const [, price] = await oracle.latestRoundData();
      expect(price).to.equal(newPrice);
    });
  });
});
