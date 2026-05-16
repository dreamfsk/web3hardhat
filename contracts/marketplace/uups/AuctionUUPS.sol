// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

import "@openzeppelin/contracts-upgradeable/proxy/utils/Initializable.sol";
import "@openzeppelin/contracts-upgradeable/proxy/utils/UUPSUpgradeable.sol";
import "@openzeppelin/contracts/token/ERC20/IERC20.sol";
import "@openzeppelin/contracts/token/ERC721/IERC721.sol";
import "@openzeppelin/contracts/token/ERC20/extensions/IERC20Metadata.sol";
import "@chainlink/contracts/src/v0.8/shared/interfaces/AggregatorV3Interface.sol";
import "../../interfaces/IAuctionMarketplace.sol";
import "../../libraries/AuctionLib.sol";

contract AuctionUUPS is Initializable, IAuctionMarketplace, UUPSUpgradeable {
    using AuctionLib for uint256;

    address admin;
    uint256 public auctionId;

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

    struct BidParams {
        uint256 nftId;
        address nft;
        address seller;
        uint256 startingPrice;
        uint256 duration;
        address paymentToken;
        uint256 feePercent;
    }

    mapping(address => address) public tokenToOracle;
    mapping(uint256 => Auction) public auctions;

    /// @custom:oz-upgrades-unsafe-allow constructor
    constructor() {
        _disableInitializers();
    }

    modifier onlyAdmin() {
        require(msg.sender == admin, "not admin");
        _;
    }

    function initialize(address admin_) external initializer {
        require(admin_ != address(0), "invalid admin");
        admin = admin_;
    }

    function setTokenOracle(address token, address oracle) external onlyAdmin {
        require(oracle != address(0), "invalid oracle");
        tokenToOracle[token] = oracle;
    }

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

        emit BidPlaced(auctionId_, msg.sender, bidPrice);
    }

    function endBid(uint256 auctionId_) external {
        Auction storage auction = auctions[auctionId_];

        require(isBidEnded(auctionId_), "not ended");
        require(auction.highestBidder != address(0), "no bids");

        auction.nft.transferFrom(address(this), auction.highestBidder, auction.nftId);

        if (auction.highestBid > 0) {
            if (auction.highestBidToken == address(0)) {
                uint256 fee = auction.highestBid.calcFee(auction.feePercent);
                uint256 sellerAmount = auction.highestBid - fee;
                payable(auction.seller).transfer(sellerAmount);
            } else {
                IERC20(auction.highestBidToken).transfer(auction.seller, auction.highestBid);
            }
        }
        emit BidEnded(auctionId_, auction.highestBidder, auction.highestBidInDollar);
    }

    function isBidEnded(uint256 auctionId_) public view returns (bool) {
        Auction storage auction = auctions[auctionId_];
        return auction.startingTime > 0 && block.timestamp >= auction.startingTime + auction.duration;
    }

    function getPriceInUSD(address token) public view returns (uint256) {
        AggregatorV3Interface dataFeed;
        address oracle = tokenToOracle[token];
        require(oracle != address(0), "oracle not set");
        dataFeed = AggregatorV3Interface(oracle);
        (, int256 price, , , ) = dataFeed.latestRoundData();
        return uint256(price);
    }

    function getVersion() external pure virtual returns (string memory) {
        return "MNFTAuctionUUPSV1";
    }

    function _authorizeUpgrade(address newImplementation) internal override onlyAdmin {}
}