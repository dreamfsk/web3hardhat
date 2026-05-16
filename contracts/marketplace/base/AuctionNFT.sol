// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

import "@openzeppelin/contracts-upgradeable/proxy/utils/Initializable.sol";
import "@openzeppelin/contracts/token/ERC20/IERC20.sol";
import "@openzeppelin/contracts/token/ERC721/IERC721.sol";
import "@openzeppelin/contracts/token/ERC20/extensions/IERC20Metadata.sol";
import "@chainlink/contracts/src/v0.8/shared/interfaces/AggregatorV3Interface.sol";
import "../../interfaces/IAuctionMarketplace.sol";
import "../../libraries/AuctionLib.sol";

/**
 * @title AuctionNFT
 * @dev NFT 拍卖市场合约
 *      支持 ETH 和 ERC20 两种出价方式
 *      提供去中心化的 NFT 拍卖功能
 */
contract AuctionNFT is Initializable,IAuctionMarketplace {

    using AuctionLib for uint256;

    /**
     * @dev 合约管理员地址
     */
    address admin;
    /**
     * @dev 当前拍卖 ID 计数器
     * 用于生成唯一的拍卖 ID
     */
    uint256 public auctionId;

    /**
     * @dev 拍卖信息结构体
     */
    struct Auction {
        IERC721 nft;
        uint256 nftId;
        address payable seller;
        uint256 startingTime;
        address highestBidder;
        uint256 startingPrice;
        uint256 duration;
        IERC20 paymentToken;
        uint256 highestBid;
        uint256 highestBidInDollar;
        address highestBidToken;
        uint256 feePercent;
    }
    /**
     * @dev 拍卖参数结构体
     */
    struct BidParams {
        uint256 nftId;
        address nft;
        address seller;
        uint256 startingPrice;
        uint256 duration;
        address paymentToken;
        uint256 feePercent;
    }
    /**
     * @dev 代币地址到 Oracle 地址的映射
     * 用于获取特定代币的美元价格
     */
    mapping(address => address) public tokenToOracle;

    /**
     * @dev 拍卖 ID 到拍卖信息的映射
     */
    mapping(uint256 => Auction) public auctions;

    /**
     * @dev 构造函数,禁用初始化防止被调用
     * 部署时自动执行,确保代理模式下的安全性
     */
    constructor() {
       _disableInitializers();
    }

    /**
     * @dev 管理员权限修饰符
     * 要求调用者必须是合约管理员
     */
    modifier onlyAdmin() {
        require(msg.sender == admin, "not admin");
        _;
    }

    /**
     * @dev 初始化合约
     * @param admin_ 管理员地址
     * 要求: admin_ 不能是零地址
     */
    function initialize(address admin_) external initializer {
        require(admin_ != address(0), "invalid admin");
        admin = admin_;
    }

    /**
     * @dev 设置代币对应的 Chainlink Oracle 地址
     * @param token 代币地址
     * @param oracle Chainlink Oracle 聚合器地址
     * 要求: 调用者必须是管理员
     */
    function setTokenOracle(address token, address oracle) external onlyAdmin {
        require(oracle != address(0), "invalid oracle");
        tokenToOracle[token] = oracle;
    }

    /**
     * @dev 开始竞价
     * @param params 拍卖参数结构体
     * 要求: 调用者必须是管理员
     */
    function startBid(BidParams calldata params) external onlyAdmin {
        require(params.nft != address(0), "invalid nft");
        require(params.duration >= 30, "invalid duration");
        require(params.paymentToken != address(0), "invalid payment token");
        Auction storage auction = auctions[auctionId];
        auction.nft = IERC721(params.nft);
        auction.nftId = params.nftId;
        auction.seller = payable(params.seller);
        auction.startingTime = block.timestamp;
        auction.startingPrice = params.startingPrice * 10**8;
        auction.duration = params.duration;
        auction.paymentToken = IERC20(params.paymentToken);
        auction.highestBid = 0;
        auction.highestBidder = address(0);
        auction.highestBidInDollar = 0;
        auction.highestBidToken = address(0);
        auction.feePercent = params.feePercent;

        IERC721(params.nft).transferFrom(params.seller, address(this), params.nftId);
        emit BidStart(auctionId);
        auctionId++;
    }

    /**
     * @dev 以 ERC20 代币方式出价
     * @param auctionId_: 要竞价的拍卖 ID
     * @param amount: 出价金额(使用 ERC20 时为代币数量,ETH 时需与 msg.value 相等)
     */
    function biding(uint256 auctionId_, uint256 amount) external payable {
        Auction storage auction = auctions[auctionId_];

        require(auction.startingTime > 0, "not started");
        require(!isBidEnded(auctionId_), "ended");

        uint256 bidPrice;
        uint256 amount_ = msg.value;
        bool isEthBid = amount_ > 0;


        if (isEthBid) {
            require(amount == amount_, "amount mismatch");
            uint256 price = getPriceInUSD(address(0));
            bidPrice = amount_._toUsd(18, price);
        } else {
            require(amount > 0, "invalid amount");
            uint256 price = getPriceInUSD(address(auction.paymentToken));
            uint8 tokenDecimals = IERC20Metadata(address(auction.paymentToken)).decimals();
            bidPrice = amount._toUsd(tokenDecimals, price);
            IERC20(address(auction.paymentToken)).transferFrom(msg.sender, address(this), amount);
        }

        require(auction.startingPrice < bidPrice, "invalid startingPrice");
        require(auction.highestBidInDollar < bidPrice, "invalid highestBid");

        if (auction.highestBidder != address(0) && auction.highestBidder != msg.sender) {
            uint256 refundAmount = auction.highestBid;
            if (refundAmount > 0) {
                if (auction.highestBidToken == address(0)) {
                    payable(auction.highestBidder).transfer(refundAmount);
                } else {
                    IERC20(address(auction.paymentToken)).transfer(auction.highestBidder, refundAmount);
                }
            }
        }

        if (isEthBid) {
            auction.highestBid = amount_;
            auction.highestBidToken = address(0);
        } else {
            auction.highestBid = amount;
            auction.highestBidToken = address(auction.paymentToken);
        }

        auction.highestBidder = msg.sender;
        auction.highestBidInDollar = bidPrice;

        emit BidPlaced(auctionId_,msg.sender, bidPrice);
    }

    /**
     * @dev 结束拍卖（仅在拍卖到期后可调用）
     * @param auctionId_: 要结束的拍卖 ID
     * 会将 NFT 转给最高出价者，款项转给卖家
     */
    function endBid(uint256 auctionId_) external {
        Auction storage auction = auctions[auctionId_];

        require(isBidEnded(auctionId_), "not ended");
        require(auction.highestBidder != address(0), "no bids");

        auction.nft.transferFrom(address(this), auction.highestBidder, auction.nftId);

        if (auction.highestBid > 0) {
            if (auction.highestBidToken == address(0)) {
                // 1. 计算手续费
                // 使用 AuctionLib.calcFee 计算 feePercent% 的手续费
                uint256 fee = auction.highestBid.calcFee(auction.feePercent);
                // 2. 计算卖家实际收到的金额
                uint256 sellerAmount = auction.highestBid - fee;
                // 3. 将款项转给卖家
                // payable 转换 address 为可接收 ETH 的类型
                payable(auction.seller).transfer(sellerAmount);
            } else {
                IERC20(auction.highestBidToken).transfer(auction.seller, auction.highestBid);
            }
        }
        emit BidEnded(auctionId_, auction.highestBidder, auction.highestBidInDollar);
    }

    /**
     * @dev 检查拍卖是否已结束
     * @param auctionId_ 拍卖 ID
     * @return bool 拍卖是否已结束
     * 结束条件: 拍卖已开始且当前时间超过开始时间+持续时间
     */
    function isBidEnded(uint256 auctionId_) public view returns (bool) {
        Auction storage auction = auctions[auctionId_];
         // 安全检查：拍卖必须进行中
        return auction.startingTime > 0 && block.timestamp >= auction.startingTime + auction.duration;
    }
    /**
     * @dev 查询指定代币对 USD 的价格
     * @param token: 要查询的代币地址
     * @return uint256: 转换后的 USD 金额
     */
    function getPriceInUSD(address token) public view returns (uint256) {
        AggregatorV3Interface dataFeed;
        address oracle = tokenToOracle[token];
        require(oracle != address(0), "oracle not set");
        dataFeed = AggregatorV3Interface(oracle);
        (,int256 price,,,) = dataFeed.latestRoundData();
        return uint256(price);
    }
    /**
     * @dev 获取合约版本号
     * @return string: 合约版本号
     */
    function getVersion() external pure virtual returns (string memory) {
        return "MNFTAuctionNFTV1";
    }
}