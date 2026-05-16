// SPDX-License-Identifier: MIT
// Solidity 编译器版本声明
pragma solidity ^0.8.28;

/**
 * @title AuctionLib
 * @dev 拍卖库，提供拍卖相关的工具函数
 *      library 是 Solidity 的库合约，用于封装可重用的逻辑
 *      库函数通过 internal 修饰符内联到调用者合约中，不产生额外的气费开销
 */
library AuctionLib {
    // ============ 常量 ============
    // basis points (基点): 金融中常用的百分比单位
    // 10000 基点 = 100% = 1
    // 使用基点而不是百分比，可以支持更精细的手续费计算
    // 例如：手续费率 2.5% = 250 基点
    uint256 public constant BASIS_POINTS = 10000;

    // ============ 工具函数 ============
    /**
     * @dev 计算指定金额的手续费
     * @param amount: 原始金额（通常为拍卖的出价金额）
     * @param feePercent: 手续费率（以基点为单位，如 250 表示 2.5%）
     * @return uint256: 返回应扣除的手续费金额
     * 计算公式：fee = amount * feePercent / BASIS_POINTS
     * 示例：
     *   amount = 1000 ETH, feePercent = 250 (2.5%)
     *   fee = 1000 * 250 / 10000 = 25 ETH
     */
    function calcFee(uint256 amount, uint256 feePercent) internal pure returns (uint256) {
        // 使用乘法优先避免精度丢失，然后除以 BASIS_POINTS
        // solidity 的整数除法会自动截断小数部分
        return (amount * feePercent) / BASIS_POINTS;
    }

    /**
     * @dev 将任意金额的代币转换为美元价值
     * @param amount 代币数量
     * @param amountDecimals 代币精度(ETH 为 18,USDC 为 6 等)
     * @param price 代币的美元价格(精度 8 位)
     * @return uint256 美元价值(精度 8 位)
     * 计算公式: usd = (amount * price) / 10^amountDecimals
     */
    function _toUsd(uint256 amount, uint256 amountDecimals, uint256 price)
        internal
        pure
        returns (uint256)
    {
        uint256 scale = 10 ** amountDecimals;
        uint256 usd = (amount * price) / scale;
        return usd;
    }
}