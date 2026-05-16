// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

import {AggregatorV3Interface} from "@chainlink/contracts/src/v0.8/shared/interfaces/AggregatorV3Interface.sol";

/**
 * @title PriceConsumer
 * @dev Chainlink 价格消费者合约
 * 用于从 Chainlink 去中心化预言机获取资产最新价格
 */
contract PriceConsumer {
    AggregatorV3Interface internal priceFeed;

    constructor(address _priceFeed) {
        priceFeed = AggregatorV3Interface(_priceFeed);
    }

    /**
     * @dev 获取最新价格
     * @return int256: 返回最新价格（通常为 USD，精度根据数据源而定）
     * view: 不修改合约状态，可以免费调用（不消耗 gas）
     */
    function getLatestPrice() public view returns (int256) {
        (, int256 price, , ,) = priceFeed.latestRoundData();
        return price;
    }

    /**
     * @dev 获取价格数据的精度（小数位数）
     * @return uint8: 价格数据的小数位数
     * 不同数据源可能有不同的精度，常见值有 8、18 等
     */
    function getDecimals() public view returns (uint8) {
        return priceFeed.decimals();
    }
}