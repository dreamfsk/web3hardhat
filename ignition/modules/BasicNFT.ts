import { buildModule } from "@nomicfoundation/hardhat-ignition/modules";
const basicNFTModule = buildModule("BasicNFTModule", (m) => {
  const basicNFT = m.contract("BasicNFT")
  return { basicNFT };
});
export default basicNFTModule;
