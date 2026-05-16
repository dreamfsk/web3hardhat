// SPDX-License-Identifier: MIT
pragma solidity 0.8.28;

import "@openzeppelin/contracts/token/ERC20/ERC20.sol";

/**
 * @title MockERC20
 * @dev 用于测试的 ERC20 代币模拟合约
 * 支持自定义精度和初始发行量
 * 继承自 OpenZeppelin 的 ERC20 标准实现
 */
contract MockERC20 is ERC20 {
    /**
     * @dev 自定义精度(小数位数)
     */
    uint8 private _decimals;

    /**
     * @dev 构造函数
     * @param name 代币名称
     * @param symbol 代币符号
     * @param decimals_ 精度(小数位数)
     * @param initialSupply 初始发行量
     * 初始发行的代币会全部发送给合约部署者
     */
    constructor(string memory name, string memory symbol, uint8 decimals_, uint256 initialSupply) ERC20(name, symbol) {
        _decimals = decimals_;
        _mint(msg.sender, initialSupply);
    }

    /**
     * @dev 获取代币精度
     * @return uint8 小数位数
     * 覆盖 ERC20 的 decimals 方法以支持自定义精度
     */
    function decimals() public view virtual override returns (uint8) {
        return _decimals;
    }

    /**
     * @dev 铸造新代币
     * @param to 接收地址
     * @param amount 铸造数量
     * 用于测试场景中增加代币供应
     */
    function mint(address to, uint256 amount) external {
        _mint(to, amount);
    }
}