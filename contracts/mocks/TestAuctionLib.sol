// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

import "../libraries/AuctionLib.sol";

contract TestAuctionLib {
    using AuctionLib for uint256;

    function testCalcFee(uint256 amount, uint256 feePercent) external pure returns (uint256) {
        return amount.calcFee(feePercent);
    }

    function testToUsd(uint256 amount, uint256 decimals, uint256 price) external pure returns (uint256) {
        return amount._toUsd(decimals, price);
    }

    function getBasisPoints() external pure returns (uint256) {
        return AuctionLib.BASIS_POINTS;
    }
}
