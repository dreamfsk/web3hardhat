# NFT 拍卖市场技术架构设计

## 1. 整体架构图

```
┌─────────────────────────────────────────────────────────────────────────────┐
│                              前端应用 (Frontend)                              │
│                         (Hardhat Console / Frontend)                         │
└────────────────────────────────────┬────────────────────────────────────────┘
                                     │
                                     │ ethers.js / viem
                                     ▼
┌─────────────────────────────────────────────────────────────────────────────┐
│                              Hardhat Network                                  │
│  ┌─────────────────────────────────────────────────────────────────────┐    │
│  │                        AuctionMarketplace.sol                         │    │
│  │  ┌──────────────┐  ┌──────────────┐  ┌──────────────────────────┐    │    │
│  │  │ NFT 拍卖管理  │  │  价格预言机   │  │    UUPS 升级代理         │    │    │
│  │  │  - 创建拍卖   │  │  - Chainlink │  │    - 升级逻辑           │    │    │
│  │  │  - 出价      │  │  - USD转换   │  │                         │    │    │
│  │  │  - 结束拍卖   │  │              │  │                         │    │    │
│  │  └──────────────┘  └──────────────┘  └──────────────────────────┘    │    │
│  └─────────────────────────────────────────────────────────────────────┘    │
│                                      │                                        │
│                    ┌─────────────────┼─────────────────┐                     │
│                    ▼                 ▼                 ▼                     │
│            ┌──────────────┐  ┌──────────────┐  ┌──────────────┐              │
│            │ BasicNFT.sol │  │ MockERC20.sol│  │ PriceConsumer│              │
│            │   (ERC721)   │  │   (测试用)   │  │  (Chainlink) │              │
│            └──────────────┘  └──────────────┘  └──────────────┘              │
└─────────────────────────────────────────────────────────────────────────────┘
```

---

## 2. 合约架构设计

### 2.1 核心合约

| 合约名称 | 继承关系 | 功能描述 |
|---------|---------|---------|
| **BasicNFT.sol** | ERC721 | NFT 代币的铸造和转账 |
| **AuctionMarketplace.sol** | UUPSUpgradeable | 拍卖市场主逻辑 |
| **MockERC20.sol** | ERC20 | 测试用 ERC20 代币 |
| **PriceConsumer.sol** | AggregatorV3Interface | Chainlink 价格读取 |

### 2.2 合约依赖关系

```
OpenZeppelin Contracts (基础库)
    │
    ├── ERC721 ──────────────────► BasicNFT.sol
    │                                │
    ├── ERC20 ──────────────────► MockERC20.sol (测试用)
    │
    ├── UUPSUpgradeable ─────────► AuctionMarketplace.sol
    │       │
    │       └── reinitializer(1) ──► 支持初始化器模式
    │
    └── Initializable ────────────► 可升级合约基础
            │
            └── 配合 initializer 修饰符使用

Chainlink Contracts
    │
    └── AggregatorV3Interface ───► PriceConsumer.sol (价格预言机)
```

---

## 3. 数据库/状态设计

### 3.1 AuctionMarketplace 存储结构

```solidity
contract AuctionMarketplace is UUPSUpgradeable {
    /// @notice 拍卖信息映射
    mapping(uint256 => Auction) public auctions;
    
    /// @notice NFT 合约地址
    address public nftContract;
    
    /// @notice 手续费费率 (基础点数, 100 = 1%)
    uint256 public feePercent;
}

struct Auction {
    uint256 auctionId;        // 拍卖 ID
    address seller;            // 卖家
    address highestBidder;     // 最高出价者
    uint256 highestBid;        // 最高出价
    uint256 endTime;            // 结束时间
    AuctionStatus status;       // 状态: Created, Active, Completed, Cancelled
}
```

---

## 4. 业务逻辑流程

### 4.1 创建拍卖流程

```
用户 ──► 创建拍卖请求
            │
            ▼
      验证 NFT 所有权
            │
            ▼
      创建 Auction 记录
            │
            ▼
      锁定用户 NFT
            │
            ▼
      返回 auctionId
```

### 4.2 出价流程

```
用户 ──► 提交出价 (ETH 或 ERC20)
            │
            ▼
      验证拍卖进行中
            │
            ▼
      获取 Chainlink USD 价格
            │
            ▼
      验证出价 > 当前最高价
            │
            ▼
      退回前最高出价者资金
            │
            ▼
      更新最高出价者
```

### 4.3 结束拍卖流程

```
时间触发 ──► 结束拍卖
                │
                ▼
          转移 NFT 给最高出价者
                │
                ▼
          转移资金给卖家
                │
                ▼
          扣除手续费
                │
                ▼
          更新拍卖状态
```

---

## 5. 项目目录结构

```
hardhat3nft/
├── contracts/
│   ├── nft/
│   │   └── BasicNFT.sol           # ERC721 NFT 合约
│   ├── marketplace/
│   │   ├── AuctionMarketplace.sol  # 拍卖市场主合约
│   │   └── AuctionMarketplaceV2.sol # 升级版本 (可选)
│   ├── mocks/
│   │   └── MockERC20.sol           # 测试用 ERC20
│   ├── interfaces/
│   │   └── IAuctionMarketplace.sol # 接口定义
│   └── libraries/
│       └── AuctionLib.sol          # 拍卖相关库
│
├── scripts/
│   ├── deploy/
│   │   ├── 00_deploy_nft.ts        # 部署 NFT 合约
│   │   ├── 01_deploy_marketplace.ts # 部署市场合约
│   │   └── 02_setup_permissions.ts # 设置权限
│   └── interaction/
│       └── auction_interact.ts     # 交互脚本
│
├── test/
│   ├── nft/
│   │   └── BasicNFT.test.ts
│   ├── marketplace/
│   │   ├── AuctionMarketplace.test.ts
│   │   └── AuctionMarketplace.integrated.test.ts
│   └── price/
│       └── PriceConsumer.test.ts
│
├── ignition/
│   └── modules/
│       └── AuctionModule.ts         # Ignition 部署模块
│
├── hardhat.config.ts
├── package.json
└── tsconfig.json
```

---

## 6. 接口设计

### 6.1 AuctionMarketplace 主要接口

```solidity
interface IAuctionMarketplace {
    /// @notice 创建拍卖
    function createAuction(
        address nftContract,
        uint256 tokenId,
        uint256 startingPrice,
        uint256 duration
    ) external returns (uint256 auctionId);
    
    /// @notice ETH 出价
    function bidETH(uint256 auctionId) external payable;
    
    /// @notice ERC20 出价
    function bidERC20(uint256 auctionId, uint256 amount) external;
    
    /// @notice 结束拍卖
    function endAuction(uint256 auctionId) external;
    
    /// @notice 获取 USD 价格
    function getPriceInUSD(uint256 ethAmount) external view returns (uint256);
}
```

---

## 7. 安全设计

| 安全措施 | 实现方式 |
|---------|---------|
| **重入防护** | 使用 CEI (Checks-Effects-Interactions) 模式 |
| **防重放** | 使用 nonce 或 EIP-712 签名 |
| **权限控制** | 初始化器模式 + onlyOwner |
| **价格操纵防护** | 使用 Chainlink 预言机 |
| **溢出防护** | OpenZeppelin SafeMath 或 Solidity 0.8+ |

---

## 8. 升级设计 (UUPS 模式)

```
┌─────────────────────────────────────────┐
│        Proxy (Transparent)               │
│   ┌─────────────────────────────────┐   │
│   │  adminOnly: upgradeTo()        │   │
│   └─────────────────────────────────┘   │
└────────────────┬────────────────────────┘
                 │ delegatecall
                 ▼
┌─────────────────────────────────────────┐
│     AuctionMarketplace Implementation   │
│   ┌─────────────────────────────────┐   │
│   │  _authorizeUpgrade(newImpl)    │   │
│   │  onlyOwner                      │   │
│   └─────────────────────────────────┘   │
└─────────────────────────────────────────┘
```

---

## 9. 技术栈总结

| 层级 | 技术选型 |
|------|---------|
| 框架 | Hardhat 3 Beta |
| 合约语言 | Solidity 0.8+ |
| 库 | OpenZeppelin Contracts 5.x |
| 预言机 | Chainlink Data Feeds |
| 测试 | Mocha + ethers.js |
| 部署 | Hardhat Ignition |
| 网络 | Sepolia (测试) |

---

是否需要我开始实现这个架构？