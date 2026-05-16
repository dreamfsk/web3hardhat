import { buildModule } from "@nomicfoundation/hardhat-ignition/modules";
const auctionUpgradeV2Module = buildModule("AuctionUpgradeV2Module", (m) => {
  const auctionUpgradeV2 = m.contract("AuctionUpgradeV2")
  return { auctionUpgradeV2 };
});
export default auctionUpgradeV2Module;  
