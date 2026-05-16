import { buildModule } from "@nomicfoundation/hardhat-ignition/modules";
const auctionNFTModule = buildModule("AuctionNFTModule", (m) => {
  const auctionNFT = m.contract("AuctionNFT")
  return { auctionNFT };
});
export default auctionNFTModule;  
