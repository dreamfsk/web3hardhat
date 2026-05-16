import { expect } from "chai";
import { network } from "hardhat";

const { ethers, networkHelpers } = await network.create();

async function deployAuctionTransparentFixture() {
    const [admin, proxyAdminOwner, seller, bidder1, bidder2] = await ethers.getSigners();

    const impl = await ethers.deployContract("AuctionUpgrade");
    const initData = impl.interface.encodeFunctionData("initialize", [admin.address]);
    
    const proxy = await ethers.deployContract("TransparentUpgradeableProxy", [await impl.getAddress(),proxyAdminOwner.address, initData]);

    const adminSlot = "0xb53127684a568b3173ae13b9f8a6016e243e63b6e8ee1178d6a717850b5d6103";
    const raw = await ethers.provider.getStorage(await proxy.getAddress(), adminSlot);
    const proxyAdminAddress = ethers.getAddress("0x" + raw.slice(-40));
    const proxyAdmin = await ethers.getContractAt("ProxyAdmin", proxyAdminAddress);
    
    const auction = impl.attach(await proxy.getAddress());
    
    const nft = await ethers.deployContract("BasicNFT");
    const usdc = await ethers.deployContract("MockERC20",["USDC", "USDC", 6, ethers.parseUnits("1000000", 6)]);
    const ethOracle = await ethers.deployContract("MockOracle",[ethers.parseUnits("3000", 8)]);
    const usdcOracle = await ethers.deployContract("MockOracle",[ethers.parseUnits("1", 8)]);

    const auctionContract = await ethers.getContractAt("AuctionUpgrade", await proxy.getAddress());
    await auctionContract.connect(admin).setTokenOracle(ethers.ZeroAddress, await ethOracle.getAddress());
    await auctionContract.connect(admin).setTokenOracle(await usdc.getAddress(), await usdcOracle.getAddress());

    await nft.mint(seller.address, 1);
    await nft.mint(seller.address, 2);
    await nft.mint(seller.address, 10);
    await nft.connect(seller).setApprovalForAll(await auction.getAddress(), true);

    return { auction, nft, usdc, ethOracle, usdcOracle, proxyAdmin, proxy, admin, proxyAdminOwner, seller, bidder1, bidder2 };
  }

describe("AuctionTransparent", function () {
  let auctionV2: any;

  function getContractAt(address: string) {
    return ethers.getContractAt("AuctionUpgrade", address);
  }

  describe("getVersion", function () {
    it("should return AuctionV1", async function () {
      const { auction } = await networkHelpers.loadFixture(deployAuctionTransparentFixture);
      const contract = await getContractAt(await auction.getAddress());
      const version = await contract.getVersion();
      expect(version).to.equal("MNFTAuctionUpgradeV1");
    });
  });

  describe("getPriceInDollar", function () {
    it("should return correct prices", async function () {
      const { auction,usdc } = await networkHelpers.loadFixture(deployAuctionTransparentFixture);
      const contract = await getContractAt(await auction.getAddress());
      const ethPrice = await contract.getPriceInUSD(ethers.ZeroAddress);
      const usdcPrice = await contract.getPriceInUSD(await usdc.getAddress());
      expect(ethPrice).to.be.gt(0);
      expect(usdcPrice).to.be.gt(0);
    });
  });

  describe("initialize", function () {
    it("should fail when initialized twice", async function () {
      const { auction,admin } = await networkHelpers.loadFixture(deployAuctionTransparentFixture);
      const contract = await getContractAt(await auction.getAddress());
      await expect(contract.connect(admin).initialize(admin.address))
        .to.be.revertedWithCustomError(contract, "InvalidInitialization");       
    });
  });

  describe("start", function () {
    it("should fail when not called by admin", async function () {
      const { auction,seller,nft,usdc } = await networkHelpers.loadFixture(deployAuctionTransparentFixture);
      const contract = await getContractAt(await auction.getAddress());
      await expect(
        contract.connect(seller).startBid({
          nftId: 1,
          nft: await nft.getAddress(),
          seller: seller.address,
          startingPrice: 1000,
          duration: 3600,
          paymentToken: await usdc.getAddress(),
          feePercent: 250
        })
      ).to.be.revertedWith("not admin");
    });

    it("should increment auctionId", async function () {
      const { auction,admin,seller,nft,usdc } = await networkHelpers.loadFixture(deployAuctionTransparentFixture);
      const contract = await getContractAt(await auction.getAddress());
      await contract.connect(admin).startBid({
        nftId: 1,
        nft: await nft.getAddress(),
        seller: seller.address,
        startingPrice: 1000,
        duration: 3600,
        paymentToken: await usdc.getAddress(),
        feePercent: 250
      });
      expect(await contract.auctionId()).to.equal(1n);

      await contract.connect(admin).startBid({
        nftId: 2,
        nft: await nft.getAddress(),
        seller: seller.address,
        startingPrice: 1000,
        duration: 3600,
        paymentToken: await usdc.getAddress(),
        feePercent: 250
      });
      expect(await contract.auctionId()).to.equal(2n);
    });
  });

  describe("bid", function () {
    it("should fail when auction has ended", async function () {
      const { auction,admin,seller,nft,usdc } = await networkHelpers.loadFixture(deployAuctionTransparentFixture);
      const contract = await getContractAt(await auction.getAddress());
      await contract.connect(admin).startBid({
        nftId: 1,
        nft: await nft.getAddress(),
        seller: seller.address,
        startingPrice: 1000,
        duration: 3600,
        paymentToken: await usdc.getAddress(),
        feePercent: 250
      });
      const currentAuctionId = (await contract.auctionId()) - 1n;
      const auc = await contract.auctions(currentAuctionId);
      const auctionEndTime = Number(auc[3]) + Number(auc[6]);

      await ethers.provider.send("evm_setNextBlockTimestamp", [auctionEndTime]);      await ethers.provider.send("evm_mine");

      await expect(
        contract.connect(seller).biding(currentAuctionId, ethers.parseEther("1"), { value: ethers.parseEther("1") })
      ).to.be.revertedWith("ended");
    });

    it("should fail when bid is lower than highest bid", async function () {    
      const { auction,admin,seller,nft,usdc,bidder1 } = await networkHelpers.loadFixture(deployAuctionTransparentFixture);
      const contract = await getContractAt(await auction.getAddress());
      await contract.connect(admin).startBid({
        nftId: 1,
        nft: await nft.getAddress(),
        seller: seller.address,
        startingPrice: 1000,
        duration: 3600,
        paymentToken: await usdc.getAddress(),
        feePercent: 250
      });
      const currentAuctionId = (await contract.auctionId()) - 1n;

      await contract.connect(seller).biding(currentAuctionId, ethers.parseEther("2"), { value: ethers.parseEther("2") });

      await expect(
        contract.connect(bidder1).biding(currentAuctionId, ethers.parseEther("1.2"), { value: ethers.parseEther("1.2") })
      ).to.be.revertedWith("invalid highestBid");
    });

    it("should correctly track bidding result", async function () {
      const { auction,admin,seller,nft,usdc,bidder1,bidder2 } = await networkHelpers.loadFixture(deployAuctionTransparentFixture);
      const contract = await getContractAt(await auction.getAddress());
      await contract.connect(admin).startBid({
        nftId: 1,
        nft: await nft.getAddress(),
        seller: seller.address,
        startingPrice: 1000,
        duration: 3600,
        paymentToken: await usdc.getAddress(),
        feePercent: 250
      });
      const currentAuctionId = (await contract.auctionId()) - 1n;

      await contract.connect(bidder1).biding(currentAuctionId, ethers.parseEther("2"), { value: ethers.parseEther("2") });
      await contract.connect(bidder2).biding(currentAuctionId, ethers.parseEther("3"), { value: ethers.parseEther("3") });
      await contract.connect(bidder1).biding(currentAuctionId, ethers.parseEther("4"), { value: ethers.parseEther("4") });

      const auctionData = await contract.auctions(currentAuctionId);
      expect(auctionData[4]).to.equal(bidder1.address);
      expect(auctionData[8]).to.equal(ethers.parseEther("4"));
    });
  });

  describe("upgrade", function () {
    it("should upgrade contract successfully", async function () {
      const { auction,admin,seller,nft,usdc,proxy,proxyAdmin,proxyAdminOwner } = await networkHelpers.loadFixture(deployAuctionTransparentFixture);
      const contract = await ethers.getContractAt("AuctionUpgrade", await auction.getAddress());
      console.log('ProxyAdmin owner:', await proxyAdmin.owner());
      console.log('admin address:', admin.address);
      console.log('proxyAdminOwner address:', await proxyAdminOwner.getAddress());
      const newImpl = await ethers.deployContract("AuctionUpgradeV2");

      await proxyAdmin.connect(proxyAdminOwner).upgradeAndCall(
        await proxy.getAddress(),
        await newImpl.getAddress(),
        "0x"
      );

      auctionV2 = newImpl.attach(await proxy.getAddress());
      await contract.connect(admin).startBid({
        nftId: 10,
        nft: await nft.getAddress(),
        seller: seller.address,
        startingPrice: 1000,
        duration: 3600,
        paymentToken: await usdc.getAddress(),
        feePercent: 250
      });
      const oldAuctionId = await contract.auctionId();
      expect(await auctionV2.auctionId()).to.equal(oldAuctionId);
      expect(await auctionV2.getVersion()).to.equal("MNFTAuctionUpgradeV2");
      expect(await auctionV2.newFeature()).to.equal("This is a new feature in V2");
    });

    it("should fail when non-admin tries to upgrade", async function () {       
      const { auction,admin,seller,nft,usdc,proxyAdmin,proxy } = await networkHelpers.loadFixture(deployAuctionTransparentFixture);
      const contract = await getContractAt(await auction.getAddress());
      await contract.connect(admin).startBid({
        nftId: 10,
        nft: await nft.getAddress(),
        seller: seller.address,
        startingPrice: 1000,
        duration: 3600,
        paymentToken: await usdc.getAddress(),
        feePercent: 250
      });

      const newImpl = await ethers.deployContract("AuctionUpgradeV2");      

      await expect(
        proxyAdmin.connect(seller).upgradeAndCall(
          await proxy.getAddress(),
          await newImpl.getAddress(),
          "0x"
        )
      ).to.be.revertedWithCustomError(proxyAdmin, "OwnableUnauthorizedAccount");
    });

    it("should change oracle after upgrade", async function () {
      const { auction,admin,seller,nft,usdc,proxy,proxyAdmin,proxyAdminOwner } = await networkHelpers.loadFixture(deployAuctionTransparentFixture);
      const contract = await getContractAt(await auction.getAddress());
      await contract.connect(admin).startBid({
        nftId: 10,
        nft: await nft.getAddress(),
        seller: seller.address,
        startingPrice: 1000,
        duration: 3600,
        paymentToken: await usdc.getAddress(),
        feePercent: 250
      });

      const newEthOracle = await ethers.deployContract("MockOracle",[ethers.parseUnits("3000", 8)]);

      const AuctionV2Factory = await ethers.getContractFactory("AuctionUpgradeV2");
      const newImpl = await AuctionV2Factory.deploy();

      await proxyAdmin.connect(proxyAdminOwner).upgradeAndCall(
        await proxy.getAddress(),
        await newImpl.getAddress(),
        "0x"
      );
      auctionV2 = AuctionV2Factory.attach(await proxy.getAddress());
      await auctionV2.connect(admin).setTokenOracle(ethers.ZeroAddress, await newEthOracle.getAddress());
      const newPrice = await auctionV2.getPriceInUSD(ethers.ZeroAddress);    
      expect(newPrice).to.equal(ethers.parseUnits("3000", 8));
    });
  });
});
