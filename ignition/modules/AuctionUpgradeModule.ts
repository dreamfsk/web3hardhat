import { buildModule } from "@nomicfoundation/hardhat-ignition/modules";

import AuctionProxyModule from "./AuctionProxyModule.js";

const auctionUpgradeModule = buildModule("AuctionUpgradeModule", (m) => {
    const proxyAdminOwner = m.getAccount(0);
    const { proxy, proxyAdmin } = m.useModule(AuctionProxyModule);
    const auction2 = m.contractAt("AuctionUpgradeV2", proxy);

    m.call(proxyAdmin, "upgradeAndCall", [proxy, auction2,"0x"], {
      from: proxyAdminOwner,
    });

    const auction = m.contractAt("AuctionUpgradeV2", proxy, {
      id: "AuctionUpgradeAtProxy",  
    });

    return { auction, proxy, proxyAdmin };
});
export default auctionUpgradeModule;  

