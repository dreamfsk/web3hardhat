// test/MockERC20.test.ts
import { expect } from "chai";
import { network } from "hardhat";

const { ethers, networkHelpers } = await network.create();

async function deployMockERC20Fixture() {
  const [owner, user, addr1] = await ethers.getSigners();
  const token = await ethers.deployContract("MockERC20", ["Mock Token", "MTK", 18, ethers.parseEther("1000000")]);

  return { token, owner, user, addr1 };
}

describe("MockERC20", function () {
  describe("Deployment", function () {
    it("Should have correct decimals", async function () {
      const { token } = await networkHelpers.loadFixture(deployMockERC20Fixture);

      expect(await token.decimals()).to.equal(18);
    });

    it("Should have valid address", async function () {
      const { token } = await networkHelpers.loadFixture(deployMockERC20Fixture);
      const address = await token.getAddress();

      expect(address).to.be.a("string");
      expect(address).to.have.length(42);
      expect(address).to.match(/^0x[a-fA-F0-9]{40}$/);
    });

    it("Should have initial supply", async function () {
      const { token, owner } = await networkHelpers.loadFixture(deployMockERC20Fixture);

      expect(await token.balanceOf(owner.address)).to.equal(ethers.parseEther("1000000"));
    });
  });

  describe("Minting", function () {
    it("Should mint tokens", async function () {
      const { token, user } = await networkHelpers.loadFixture(deployMockERC20Fixture);

      await token.mint(user.address, ethers.parseEther("1000"));

      expect(await token.balanceOf(user.address)).to.equal(ethers.parseEther("1000"));
    });
  });

  describe("Transfer", function () {
    it("Should support ERC20 transfer", async function () {
      const { token, owner, user } = await networkHelpers.loadFixture(deployMockERC20Fixture);

      await token.transfer(user.address, ethers.parseEther("50"));

      expect(await token.balanceOf(user.address)).to.equal(ethers.parseEther("50"));
      expect(await token.balanceOf(owner.address)).to.equal(ethers.parseEther("999950"));
    });

    it("Should emit Transfer event", async function () {
      const { token, owner, user } = await networkHelpers.loadFixture(deployMockERC20Fixture);

      await expect(token.transfer(user.address, ethers.parseEther("50")))
        .to.emit(token, "Transfer")
        .withArgs(owner.address, user.address, ethers.parseEther("50"));
    });
  });

  describe("State Isolation", function () {
    it("Should not be affected by previous test", async function () {
      const { token, user } = await networkHelpers.loadFixture(deployMockERC20Fixture);

      expect(await token.balanceOf(user.address)).to.equal(0n);
    });
  });
});
