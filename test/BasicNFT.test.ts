// test/BasicNFT.test.ts
import { expect } from "chai";
import { network } from "hardhat";

const { ethers, networkHelpers } = await network.create();

async function deployBasicNFTFixture() {
  const [owner, addr1, addr2] = await ethers.getSigners();
  const nft = await ethers.deployContract("BasicNFT");

  return { nft, owner, addr1, addr2 };
}

describe("BasicNFT", function () {
  describe("Deployment", function () {
    it("Should have correct name and symbol", async function () {
      const { nft } = await networkHelpers.loadFixture(deployBasicNFTFixture);

      expect(await nft.name()).to.equal("BasicNFT");
      expect(await nft.symbol()).to.equal("BNFT");
    });

    it("Should have valid address", async function () {
      const { nft } = await networkHelpers.loadFixture(deployBasicNFTFixture);
      const address = await nft.getAddress();

      expect(address).to.be.a("string");
      expect(address).to.have.length(42);
      expect(address).to.match(/^0x[a-fA-F0-9]{40}$/);
    });
  });

  describe("Minting", function () {
    it("Should mint a new NFT with specified ID", async function () {
      const { nft, owner } = await networkHelpers.loadFixture(deployBasicNFTFixture);

      await nft.mint(owner.address, 1);

      expect(await nft.ownerOf(1)).to.equal(owner.address);
    });

    it("Should mintNext with ID", async function () {
      const { nft, owner } = await networkHelpers.loadFixture(deployBasicNFTFixture);

      await nft.mintNext(owner.address);
      expect(await nft.ownerOf(1)).to.equal(owner.address);
    });

    it("Should track multiple NFTs", async function () {
      const { nft, owner } = await networkHelpers.loadFixture(deployBasicNFTFixture);

      await nft.mint(owner.address, 1);
      await nft.mint(owner.address, 2);

      expect(await nft.balanceOf(owner.address)).to.equal(2n);
      expect(await nft.ownerOf(1)).to.equal(owner.address);
      expect(await nft.ownerOf(2)).to.equal(owner.address);
    });

    it("Should revert when minting to zero address", async function () {
      const { nft } = await networkHelpers.loadFixture(deployBasicNFTFixture);

      await expect(nft.mint(ethers.ZeroAddress, 1))
        .to.be.revertedWithCustomError(nft, "ERC721InvalidReceiver")
        .withArgs(ethers.ZeroAddress);
    });
  });

  describe("Burning", function () {
    it("Should burn NFT by owner", async function () {
      const { nft, owner } = await networkHelpers.loadFixture(deployBasicNFTFixture);

      await nft.mint(owner.address, 1);
      await nft.connect(owner).burn(1);

      await expect(nft.ownerOf(1)).to.be.revertedWithCustomError(nft, "ERC721NonexistentToken");
    });

    it("Should revert when non-owner tries to burn", async function () {
      const { nft, addr1, addr2 } = await networkHelpers.loadFixture(deployBasicNFTFixture);

      await nft.mint(addr1.address, 1);

      await expect(nft.connect(addr2).burn(1))
        .to.be.revertedWith("not owner");
    });
  });

  describe("State Isolation", function () {
    it("Should not be affected by previous test", async function () {
      const { nft } = await networkHelpers.loadFixture(deployBasicNFTFixture);

      await expect(nft.ownerOf(1)).to.be.revertedWithCustomError(nft, "ERC721NonexistentToken");
    });
  });
});
