// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

import {ERC721} from "@openzeppelin/contracts/token/ERC721/ERC721.sol";

/**
 * @title BasicNFT
 * @dev 一个基础的 NFT 合约，支持铸造带 URI 的 NFT
 * 继承自 ERC721（提供 NFT 核心功能），由合约所有者（owner）铸造 NFT
 */
contract BasicNFT is ERC721 {
    /**
     * @dev 下一个可用的 NFT ID
     * 初始化为 1,确保 ID 从 1 开始递增
     */
    uint256 private _nextId = 1;

    /**
     * @dev 构造函数,初始化合约名称和符号
     * 名称: MetaNFT
     * 符号: MFT
     */
    constructor() ERC721("BasicNFT", "BNFT") {
    }

    /**
     * @dev 铸造一个新的 NFT 给指定地址
     * @param to 接收 NFT 的地址
     * @param id 要铸造的 NFT ID
     * 注意: 此方法不检查调用者权限,任何人都可以铸造 NFT
     */
    function mint(address to, uint256 id) external {
        _mint(to, id);
    }

    /**
     * @dev 铸造一个新的 NFT,并自动分配下一个可用的 ID
     * @param to 接收 NFT 的地址
     * @return id 实际分配的 NFT ID
     * 此方法先铸造 NFT,然后记录并返回所使用的 ID
     */
    function mintNext(address to) external returns (uint256) {
        _mint(to, _nextId);
        uint256 id = _nextId;
        return id;
    }

    /**
     * @dev 销毁指定 ID 的 NFT
     * @param id 要销毁的 NFT ID
     * 要求: 只有 NFT 的当前所有者才能销毁它
     */
    function burn(uint256 id) external {
        require(msg.sender == ownerOf(id), "not owner");
        _burn(id);
    }
}