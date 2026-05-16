# NFT Auction

一个基于以太坊的 NFT 拍卖智能合约项目，支持多种代币出价、Chainlink 价格预言机集成，以及可升级合约架构（透明代理和 UUPS 模式）。

## 📋 项目概述

本项目实现了一个功能完整的 NFT 拍卖系统，具有以下核心功能：

- **NFT 拍卖管理**：卖家可以发起 NFT 拍卖，设置起拍价和拍卖时长
- **多代币支持**：支持 ETH 和 ERC20 代币出价
- **价格预言机**：集成 Chainlink 价格预言机，实现不同代币之间的价格转换
- **可升级架构**：支持透明代理模式和 UUPS 模式
- **自动退款**：非最高出价者的资金会自动退还

## 🛠 技术栈

- **开发框架**: Hardhat v3
- **智能合约**: Solidity 0.8.28
- **合约库**: OpenZeppelin Contracts v5.4.0
- **价格预言机**: Chainlink
- **测试框架**:
  - Hardhat + Mocha (TypeScript 测试)
  - Ethers.js v6
  - Viem v2
- **类型支持**: TypeScript

## 📦 安装

```bash
# 克隆项目
git clone <repository-url>
cd hardhat3nft

# 安装依赖
npm install
```

## 🔧 配置

创建 `.env` 文件并配置以下环境变量：

```env
# 合约交互脚本配置
AUCTION_ADDRESS=0x你的合约地址
RPC_URL=http://127.0.0.1:8545
PRIVATE_KEY=0x你的私钥
```

## 📄 合约说明

### 核心合约

| 合约 | 说明 |
|------|------|
| `AuctionNFT.sol` | 基础拍卖合约，实现拍卖逻辑 |
| `AuctionUpgrade.sol` | 可升级拍卖合约（透明代理模式） |
| `AuctionUpgradeV2.sol` | 升级版拍卖合约，演示升级功能 |
| `AuctionUUPS.sol` | 可升级拍卖合约（UUPS 模式） |
| `AuctionUUPSV2.sol` | UUPS 升级版拍卖合约 |
| `BasicNFT.sol` | NFT 合约，用于测试 |
| `MockERC20.sol` | ERC20 测试代币合约 |
| `MockOracle.sol` | Chainlink 价格预言机 Mock 合约 |
| `PriceConsumer.sol` | 价格消费者合约 |
| `AuctionLib.sol` | 拍卖库合约 |

### 主要功能

#### IAuctionMarketplace 接口

- `initialize(address admin_)`: 初始化合约
- `setTokenOracle(address token, address oracle)`: 设置代币价格预言机
- `biding(uint256 auctionId, uint256 amount)`: 出价（支持 ETH 和 ERC20）
- `endBid(uint256 auctionId)`: 结束拍卖

## 🧪 测试

### 运行所有测试

```bash
# 编译合约
npx hardhat compile

# 运行所有测试
npx hardhat test

# 运行特定测试文件
npx hardhat test test/AuctionTransparent.test.ts
npx hardhat test test/AuctionTransparent.viem.ts
npx hardhat test test/BasicNFT.test.ts
```

### 测试覆盖

测试用例覆盖以下功能：

- ✅ 合约版本验证
- ✅ 价格查询功能
- ✅ 初始化权限控制
- ✅ 拍卖启动流程
- ✅ 出价验证（时间、金额）
- ✅ 拍卖结束逻辑
- ✅ 合约升级功能
- ✅ 升级后功能验证

## 🚀 部署

项目使用 Hardhat Ignition 进行合约部署，支持透明代理模式和 UUPS 模式。

### 本地部署

```bash
# 启动本地节点
npx hardhat node

# 在新终端部署合约
npx hardhat ignition deploy ignition/modules/AuctionProxyModule.ts --network localhost
```

### 测试网部署

```bash
# 配置 hardhat.config.ts 中的网络信息
npx hardhat ignition deploy ignition/modules/AuctionProxyModule.ts --network sepolia
```

### 部署模块说明

项目提供了多个 Ignition 部署模块：

| 模块 | 说明 |
|------|------|
| `AuctionProxyModule.ts` | 部署拍卖合约（透明代理模式） |
| `AuctionUpgradeModule.ts` | 升级拍卖合约到 V2 版本 |
| `AuctionNFT.ts` | 部署基础拍卖合约 |
| `AuctionUpgradeV2.ts` | 部署升级版拍卖合约 |
| `BasicNFT.ts` | 部署 NFT 合约 |

### 部署流程

**首次部署（透明代理模式）：**

```bash
npx hardhat ignition deploy ignition/modules/AuctionProxyModule.ts --network <network-name>
```

这将部署：
1. AuctionUpgrade 实现合约
2. TransparentUpgradeableProxy 代理合约
3. ProxyAdmin 管理合约

**合约升级：**

```bash
npx hardhat ignition deploy ignition/modules/AuctionUpgradeModule.ts --network <network-name>
```

这将：
1. 部署新的 AuctionUpgradeV2 实现合约
2. 通过 ProxyAdmin 升级代理指向新实现

### 查看部署信息

部署完成后，可以在 `ignition/deployments/` 目录下查看：
- `deployed_addresses.json` - 已部署合约地址
- `artifacts/` - 合约 artifacts
- `journal.jsonl` - 部署日志

## 🔄 合约升级

项目支持两种可升级代理模式：

### 透明代理模式（Transparent Proxy）

1. **部署流程**：
   - 部署实现合约（Logic Contract）
   - 部署代理合约（Proxy Contract）
   - 通过代理合约调用初始化函数

2. **升级流程**：
   - 部署新的实现合约
   - 通过 ProxyAdmin 升级代理指向新的实现

### UUPS 模式

1. **特点**：
   - 逻辑合约中包含升级逻辑
   - Gas 成本更低
   - 更灵活的升级控制

2. **升级流程**：
   - 部署新的实现合约
   - 通过代理调用 upgradeTo 函数

## 📁 项目结构

```
\hardhat3nft/
 contracts/              # 智能合约
    interfaces/         # 接口定义
       IAuctionMarketplace.sol
    libraries/          # 库合约
       AuctionLib.sol
    marketplace/        # 拍卖市场合约
       base/
          AuctionNFT.sol
       upgrade/        # 透明代理模式
          AuctionUpgrade.sol
          AuctionUpgradeV2.sol
       uups/           # UUPS 模式
          AuctionUUPS.sol
          AuctionUUPSV2.sol
       PriceConsumer.sol
    mocks/              # Mock 合约
       MockERC20.sol
       MockOracle.sol
       TestAuctionLib.sol
    nft/                # NFT 合约
        BasicNFT.sol
 ignition/               # 部署模块
    modules/
       AuctionNFT.ts
       AuctionProxyModule.ts
       AuctionUpgradeModule.ts
       AuctionUpgradeV2.ts
       BasicNFT.ts
    deployments/
 test/                   # 测试文件
    AuctionLib.test.ts
    AuctionTransparent.test.ts
    AuctionTransparent.viem.ts
    BasicNFT.test.ts
    MockERC20.test.ts
    MockOracle.test.ts
    PriceConsumer.test.ts
 scripts/                # 脚本
    deploy.ethers.ts
 res/                    # 资源文档
    ARCHITECTURE.md
    record.md
    require.md
 hardhat.config.ts       # Hardhat 配置
 package.json
 README.md
```

## 🔐 安全注意事项

1. **私钥管理**：永远不要将私钥提交到版本控制系统
2. **权限控制**：管理员权限需要妥善保管
3. **Oracle 配置**：生产环境需要使用真实的 Chainlink 价格预言机
4. **NFT 授权**：启动拍卖前，卖家需要先授权合约操作其 NFT
5. **Gas 费用**：确保账户有足够的 ETH 支付 gas 费用

## 📚 相关文档

- [Hardhat 文档](https://hardhat.org/docs)
- [OpenZeppelin 文档](https://docs.openzeppelin.com/)
- [Chainlink 文档](https://docs.chain.link/)
- [Ethers.js 文档](https://docs.ethers.org/v6/)
- [Viem 文档](https://viem.sh/)

## 🤝 贡献

欢迎提交 Issue 和 Pull Request！

## 📄 许可证

MIT License
