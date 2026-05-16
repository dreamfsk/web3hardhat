// SPDX-License-Identifier: MIT
pragma solidity 0.8.28;

/**
 * @title MockOracle
 * @dev 用于测试的 Chainlink Oracle 模拟合约
 * 提供固定价格数据,用于开发环境测试
 * 实现 AggregatorV3Interface 接口
 */
contract MockOracle {
    /**
     * @dev 当前模拟价格
     */
    int256 private price;

    /**
     * @dev 构造函数
     * @param initialPrice 初始设置的价格
     */
    constructor(int256 initialPrice) {
        price = initialPrice;
    }

    /**
     * @dev 获取最新轮次数据(模拟 Chainlink Oracle)
     * @return roundId 轮次 ID(固定为 1)
     * @return answer 当前价格
     * @return startedAt 开始时间戳
     * @return updatedAt 更新时间戳
     * @return answeredInRound 回答轮次 ID(固定为 1)
     */
    function latestRoundData()
        external
        view
        returns (
            uint80 roundId,
            int256 answer,
            uint256 startedAt,
            uint256 updatedAt,
            uint80 answeredInRound
        )
    {
        return (uint80(1), price, block.timestamp, block.timestamp, uint80(1));
    }

    /**
     * @dev 设置新价格
     * @param newPrice 新的模拟价格
     * 用于测试场景中模拟价格变化
     */
    function setPrice(int256 newPrice) external {
        price = newPrice;
    }

    /**
     * @dev 获取当前价格
     * @return int256 当前价格
     */
    function getPrice() external view returns (int256) {
        return price;
    }
}