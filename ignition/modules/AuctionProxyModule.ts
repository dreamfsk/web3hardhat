import { buildModule } from "@nomicfoundation/hardhat-ignition/modules";

const auctionProxyModule = buildModule("AuctionProxyModule", (m) => {

    const auctionImpl = m.contract("AuctionUpgrade")
    const proxyAdminOwner = m.getAccount(0);

    const encodedFunctionCall = m.encodeFunctionCall(
      auctionImpl,
      "initialize",
      [proxyAdminOwner],
    );

    const proxy = m.contract("TransparentUpgradeableProxy", [
      auctionImpl,
      proxyAdminOwner,
      encodedFunctionCall,
    ]);

    const proxyAdminAddress = m.readEventArgument(
      proxy,
      "AdminChanged",
      "newAdmin",
    );

    const proxyAdmin = m.contractAt("ProxyAdmin", proxyAdminAddress);

    return { proxyAdmin, proxy };
});

const auctionModule = buildModule("AuctionModule", (m) => {
    const { proxy, proxyAdmin } = m.useModule(auctionProxyModule);
    const auction = m.contractAt("AuctionUpgrade", proxy);
    return { auction, proxy, proxyAdmin };
});
export default auctionModule;  