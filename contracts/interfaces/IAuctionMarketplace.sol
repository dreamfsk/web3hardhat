// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

/**
 * @title IAuctionMarketplace
 * @dev 拍卖市场接口定义
 * 用于：
 *   1. 定义合约之间的交互标准
 *   2. 允许多个合约实现相同接口
 *   3. 便于合约间的类型转换和调用
 */
interface IAuctionMarketplace {
    /**
     * @dev 拍卖开始事件
     * @param auctionId 拍卖 ID
     */
    event BidStart(uint256 indexed auctionId);

    /**
     * @dev 用户出价事件
     * @param sender 出价者地址
     * @param amount 出价金额
     */
    event BidPlaced(uint256 indexed auctionId, address indexed sender, uint256 amount);

    /**
     * @dev 拍卖结束事件
     * @param auctionId 拍卖 ID
     * @param winner 最终获胜者地址
     * @param finalPrice 最终成交价格
     */
    event BidEnded(
        uint256 indexed auctionId, 
        address indexed winner,             
        uint256 finalPrice          
    );
    /**
     * @dev 初始化合约
     * @param admin_ 合约管理员地址
     */
    function initialize(address admin_) external;
    /**
     * @dev 设置代币 Oracle 地址
     * @param token 要设置 Oracle 地址的代币地址
     * @param oracle 要设置的 Oracle 地址
     */
    function setTokenOracle(address token, address oracle) external;
    /**
     * @dev 以 ERC20 代币方式出价
     * @param auctionId要竞价的拍卖 ID
     * @param amount 出价金额(使用 ERC20 时为代币数量,ETH 时需与 msg.value 相等)
     */
    function biding(uint256 auctionId, uint256 amount) external payable;

    /**
     * @dev 结束拍卖（仅在拍卖到期后可调用）
     * @param auctionId 要结束的拍卖 ID
     * 会将 NFT 转给最高出价者，款项转给卖家
     */
    function endBid(uint256 auctionId) external;
}