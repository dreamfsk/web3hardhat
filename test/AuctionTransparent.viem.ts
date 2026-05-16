import { expect } from "chai";
import hre from "hardhat";
import { describe, it } from "node:test";
import { parseUnits, zeroAddress, encodeFunctionData, getAddress } from "viem";
const { ethers, viem, networkHelpers } = await hre.network.create();

const publicClient = await viem.getPublicClient();
console.log('=====publicClient========='+await publicClient.getBlockNumber());

describe("AuctionTransparent", function () {

    const setTimestamp = async (target: bigint) => {
        await ethers.provider.send("evm_setNextBlockTimestamp", [Number(target)]);  
        await ethers.provider.send("evm_mine");
    };

    async function deployAuctionUpgradeFixture() {
        const [admin, proxyAdminSigner, seller, bidder1, bidder2] = await viem.getWalletClients();
        const impl = await viem.deployContract("AuctionUpgrade");
        const auctionAbi = (await hre.artifacts.readArtifact("AuctionUpgrade")).abi;
        const proxy = await viem.deployContract("TransparentUpgradeableProxy", [
            impl.address,
            proxyAdminSigner.account.address,
            encodeFunctionData({abi: auctionAbi,functionName: "initialize",args: [admin.account.address]})
        ]);
        console.log('=====proxy.address========='+proxy.address);

        const auction = await viem.getContractAt("AuctionUpgrade", proxy.address);

        const adminSlot = "0xb53127684a568b3173ae13b9f8a6016e243e63b6e8ee1178d6a717850b5d6103";
        const proxyAdminAddressRaw = await ethers.provider.getStorage( proxy.address, adminSlot);
        const proxyAdminAddress = getAddress("0x" + proxyAdminAddressRaw.slice(-40));
        console.log('=====proxyAdminAddress========='+proxyAdminAddress);
    
        const proxyAdmin = await viem.getContractAt("ProxyAdmin", proxyAdminAddress);

        const nft = await viem.deployContract("BasicNFT");
        const usdc = await viem.deployContract("MockERC20", ["USDC", "USDC", 6, parseUnits("1000000", 6)]);
        const ethOracle = await viem.deployContract("MockOracle", [parseUnits("3000", 8)]);
        const usdcOracle = await viem.deployContract("MockOracle", [parseUnits("1", 8)]);

        await auction.write.setTokenOracle([zeroAddress, ethOracle.address], { account: admin.account });
        await auction.write.setTokenOracle([usdc.address, usdcOracle.address], { account: admin.account });

        await nft.write.mint([seller.account.address, 1n], { account: admin.account });
        await nft.write.mint([seller.account.address, 2n], { account: admin.account });
        await nft.write.mint([seller.account.address, 10n], { account: admin.account });
        await nft.write.setApprovalForAll([auction.address, true], { account: seller.account });
        return { auction, proxy, admin, proxyAdmin, proxyAdminSigner, seller,nft,usdc,ethOracle,usdcOracle, bidder1, bidder2 };
    }

    describe("getVersion", function () {
        it("should return MNFTAuctionUpgradeV1", async function () {
            const { auction } = await networkHelpers.loadFixture(deployAuctionUpgradeFixture);
            const version = await auction.read.getVersion();
            expect(version).to.equal("MNFTAuctionUpgradeV1");
        });
    });

    describe("getPriceInDollar", function () {
        it("should return correct prices", async function () {
            const { auction,usdc } = await networkHelpers.loadFixture(deployAuctionUpgradeFixture);
            const ethPrice = await auction.read.getPriceInUSD([zeroAddress]);
            const usdcPrice = await auction.read.getPriceInUSD([usdc.address]);

            expect(ethPrice).to.be.greaterThan(0n);
            expect(usdcPrice).to.be.greaterThan(0n);
        });
    });

    describe("initialize", function () {
        it("should fail when initialized twice", async function () {
            const { auction,admin } = await networkHelpers.loadFixture(deployAuctionUpgradeFixture);
            await expect(
                auction.write.initialize([admin.account.address], { account: admin.account })
            ).to.be.rejected;
        });
    });

  describe("start", function () {
    it("should fail when not called by admin", async function () {
        const { auction,seller,nft,usdc } = await networkHelpers.loadFixture(deployAuctionUpgradeFixture);
        await expect(
            auction.write.startBid([{
                nftId: BigInt(1),
                nft: nft.address,
                seller: seller.account.address,
                startingPrice: BigInt(1000),
                duration: BigInt(3600),
                paymentToken: usdc.address,
                feePercent: BigInt(250)
            }], { account: seller.account })
        ).to.be.rejectedWith("not admin");
    });

    it("should increment auctionId", async function () {
        const { auction,seller,nft,usdc,admin } = await networkHelpers.loadFixture(deployAuctionUpgradeFixture);
        await auction.write.startBid([{
                nftId: BigInt(1),
                nft: nft.address,
                seller: seller.account.address,
                startingPrice: BigInt(1000),
                duration: BigInt(3600),
                paymentToken: usdc.address,
                feePercent: BigInt(250)
            }], { account: admin.account });
        let auctionId = await auction.read.auctionId();
        expect(auctionId).to.equal(1n);

        await auction.write.startBid([{
                nftId: BigInt(2),
                nft: nft.address,
                seller: seller.account.address,
                startingPrice: BigInt(1000),
                duration: BigInt(3600),
                paymentToken: usdc.address,
                feePercent: BigInt(250)
            }], { account: admin.account });
        auctionId = await auction.read.auctionId();
        expect(auctionId).to.equal(2n);
        });
  });

  describe("bid", function () {
    it("should fail when auction has ended", async function () {
        const { auction,seller,nft,usdc,admin } = await networkHelpers.loadFixture(deployAuctionUpgradeFixture);
        await auction.write.startBid([{
                nftId: BigInt(1),
                nft: nft.address,
                seller: seller.account.address,
                startingPrice: BigInt(1000),
                duration: BigInt(30),
                paymentToken: usdc.address,
                feePercent: BigInt(250)
            }], { account: admin.account });
      const currentAuctionId = (await auction.read.auctionId()) - 1n;
      const auctionData = await auction.read.auctions([currentAuctionId]);
      const endTime = auctionData[3] + auctionData[6];
      
      await setTimestamp(endTime);

      await expect(
        auction.write.biding([currentAuctionId, parseUnits("1", 18)], { 
          account: seller.account, 
          value: parseUnits("1", 18) 
        })
      ).to.be.rejectedWith("ended");
    });

    it("should fail when bid is lower than highest bid", async function () {
        const { auction,seller,nft,usdc,admin,bidder1 } = await networkHelpers.loadFixture(deployAuctionUpgradeFixture);
        await auction.write.startBid([{
                    nftId: BigInt(1),
                    nft: nft.address,
                    seller: seller.account.address,
                    startingPrice: BigInt(1000),
                    duration: BigInt(30),
                    paymentToken: usdc.address,
                    feePercent: BigInt(250)
                }], { account: admin.account });
        const currentAuctionId = (await auction.read.auctionId()) - 1n;

        await auction.write.biding([currentAuctionId, parseUnits("2", 18)], { 
            account: seller.account, 
            value: parseUnits("2", 18) 
        });

        await expect(
            auction.write.biding([currentAuctionId, parseUnits("1.2", 18)], { 
            account: bidder1.account, 
            value: parseUnits("1.2", 18) 
            })
        ).to.be.rejectedWith("invalid highestBid");
    });

    it("should correctly track bidding result", async function () {
        const { auction,seller,nft,usdc,admin,bidder2,bidder1 } = await networkHelpers.loadFixture(deployAuctionUpgradeFixture);
        await auction.write.startBid([{
                    nftId: BigInt(1),
                    nft: nft.address,
                    seller: seller.account.address,
                    startingPrice: BigInt(1000),
                    duration: BigInt(3600),
                    paymentToken: usdc.address,
                    feePercent: BigInt(250)
                }], { account: admin.account });
        const currentAuctionId = (await auction.read.auctionId()) - 1n;

        await auction.write.biding([currentAuctionId, parseUnits("2", 18)], { 
            account: bidder1.account, 
            value: parseUnits("2", 18) 
        });
        await auction.write.biding([currentAuctionId, parseUnits("3", 18)], { 
            account: bidder2.account, 
            value: parseUnits("3", 18) 
        });
        await auction.write.biding([currentAuctionId, parseUnits("4", 18)], { 
            account: bidder1.account, 
            value: parseUnits("4", 18) 
        });

        const auctionData = await auction.read.auctions([currentAuctionId]);
        expect(auctionData[4]).to.equal(getAddress(bidder1.account.address));
        expect(auctionData[8]).to.equal(parseUnits("4", 18));
        });
  });

  describe("upgrade", function () {
    it("should upgrade contract successfully", async function () {
        const { proxy,auction,seller,nft,usdc,admin,proxyAdmin,proxyAdminSigner } = await networkHelpers.loadFixture(deployAuctionUpgradeFixture);
        await auction.write.startBid([{
                    nftId: BigInt(10),
                    nft: nft.address,
                    seller: seller.account.address,
                    startingPrice: BigInt(1000),
                    duration: BigInt(3600),
                    paymentToken: usdc.address,
                    feePercent: BigInt(250)
                }], { account: admin.account });
        const oldAuctionId = await auction.read.auctionId();
        const newImpl = await viem.deployContract("MetaNFTAuctionV2");

        const proxyAsV2 = await viem.getContractAt(
            "@openzeppelin/contracts/proxy/transparent/TransparentUpgradeableProxy.sol:ITransparentUpgradeableProxy",
            proxy.address
        );

        await proxyAdmin.write.upgradeAndCall(
            [proxyAsV2.address, newImpl.address, "0x"],
            { account: proxyAdminSigner.account }
        );

        const upgradedAuction = await viem.getContractAt("MetaNFTAuctionV2", proxy.address);

        const newAuctionId = await upgradedAuction.read.auctionId();
        expect(newAuctionId).to.equal(oldAuctionId);

        const version = await upgradedAuction.read.getVersion();
        expect(version).to.equal("MetaNFTAuctionV2");

        const newFeature = await upgradedAuction.read.newFeature();
        expect(newFeature).to.equal("This is a new feature in V2");
    });

    it("should fail when non-admin tries to upgrade", async function () {
        const { proxy,auction,seller,nft,usdc,admin,proxyAdmin } = await networkHelpers.loadFixture(deployAuctionUpgradeFixture);
        await auction.write.startBid([{
                    nftId: BigInt(10),
                    nft: nft.address,
                    seller: seller.account.address,
                    startingPrice: BigInt(1000),
                    duration: BigInt(3600),
                    paymentToken: usdc.address,
                    feePercent: BigInt(250)
                }], { account: admin.account });
        const newImpl = await viem.deployContract("MetaNFTAuctionV2");

        const proxyAsV2 = await viem.getContractAt(
            "@openzeppelin/contracts/proxy/transparent/TransparentUpgradeableProxy.sol:ITransparentUpgradeableProxy",
            proxy.address
        );

        await expect(
            proxyAdmin.write.upgradeAndCall(
            [proxyAsV2.address, newImpl.address, "0x"],
            { account: seller.account }
            )
        ).to.be.rejected;
    });

    it("should change oracle after upgrade", async function () {
        const { proxy,auction,seller,nft,usdc,admin,proxyAdmin,proxyAdminSigner } = await networkHelpers.loadFixture(deployAuctionUpgradeFixture);
        await auction.write.startBid([{
                    nftId: BigInt(10),
                    nft: nft.address,
                    seller: seller.account.address,
                    startingPrice: BigInt(1000),
                    duration: BigInt(3600),
                    paymentToken: usdc.address,
                    feePercent: BigInt(250)
                }], { account: admin.account });
        const newEthOracle = await viem.deployContract("MockOracle", [parseUnits("3000", 8)]);
        const newImpl = await viem.deployContract("MetaNFTAuctionV2");

        const proxyAsV2 = await viem.getContractAt(
            "@openzeppelin/contracts/proxy/transparent/TransparentUpgradeableProxy.sol:ITransparentUpgradeableProxy",
            proxy.address
        );

        await proxyAdmin.write.upgradeAndCall(
            [proxyAsV2.address, newImpl.address, "0x"],
            { account: proxyAdminSigner.account }
        );

        const upgradedAuction = await viem.getContractAt("MetaNFTAuctionV2", proxy.address);

        await upgradedAuction.write.setTokenOracle([zeroAddress, newEthOracle.address], { account: admin.account });

        const newPrice = await upgradedAuction.read.getPriceInDollar([zeroAddress]);
        expect(newPrice).to.equal(parseUnits("3000", 8));
        });
  });
});