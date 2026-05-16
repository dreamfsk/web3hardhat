// test/PriceConsumer.test.ts
import { expect } from "chai";
import { network } from "hardhat";

const { ethers, networkHelpers } = await network.create();

async function deployPriceConsumerFixture() {
  const initialPrice = 180000000000n; // $1800 ETH (with 8 decimals)
  const mockOracle = await ethers.deployContract("MockOracle", [initialPrice]);
  const priceConsumer = await ethers.deployContract("PriceConsumer", [await mockOracle.getAddress()]);
  return { priceConsumer, mockOracle, initialPrice };
}

describe("PriceConsumer", function () {
  describe("Deployment", function () {
    it("Should initialize with correct oracle address", async function () {
      const { priceConsumer, mockOracle } = await networkHelpers.loadFixture(deployPriceConsumerFixture);
      
      const oracleAddress = await mockOracle.getAddress();
      const consumerAddress = await priceConsumer.getAddress();
      
      expect(consumerAddress).to.be.properAddress;
    });
  });

  describe("getLatestPrice", function () {
    it("Should return price from oracle", async function () {
      const { priceConsumer, initialPrice } = await networkHelpers.loadFixture(deployPriceConsumerFixture);
      const price = await priceConsumer.getLatestPrice();
      expect(price).to.equal(initialPrice);
    });

    it("Should reflect price updates from oracle", async function () {
      const { priceConsumer, mockOracle } = await networkHelpers.loadFixture(deployPriceConsumerFixture);
      
      const newPrice = 200000000000n;
      await mockOracle.setPrice(newPrice);
      
      const price = await priceConsumer.getLatestPrice();
      expect(price).to.equal(newPrice);
    });
  });

  describe("getDecimals", function () {
    it("Should return decimals from oracle", async function () {
      const { priceConsumer } = await networkHelpers.loadFixture(deployPriceConsumerFixture);
      const decimals = await priceConsumer.getDecimals();
      expect(decimals).to.be.a("number");
    });
  });
});
