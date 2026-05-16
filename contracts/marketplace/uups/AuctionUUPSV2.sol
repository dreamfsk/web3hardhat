// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

import "./AuctionUUPS.sol";

contract AuctionUUPSV2 is AuctionUUPS {
    /**
    * @dev 获取当前合约版本
    * @return string 版本号 "MNFTAuctionUUPSV2"
    */
    function getVersion() external pure override returns (string memory) {
        return "MNFTAuctionUUPSV2";
    }
    /**
     * @dev V2 版本新增功能示例
     * @return string 功能描述
     */
    function newFeature() external pure returns (string memory) {
        return "This is a new feature in AuctionUUPSV2";
    }
}