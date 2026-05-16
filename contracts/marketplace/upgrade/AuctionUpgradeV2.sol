// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

import "./AuctionUpgrade.sol";

contract AuctionUpgradeV2 is AuctionUpgrade {
    /**
     * @dev 获取当前合约版本
     * @return string 版本号 "MNFTAuctionUpgradeV2"
     */
    function getVersion() external pure override returns (string memory) {
        return "MNFTAuctionUpgradeV2";
    }

    /**
     * @dev V2 版本新增功能示例
     * @return string 功能描述
     */
    function newFeature() external pure returns (string memory) {
        return "This is a new feature in V2";
    }
}