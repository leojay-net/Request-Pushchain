// SPDX-License-Identifier: MIT
pragma solidity ^0.8.22;

import "openzeppelin-contracts/contracts/token/ERC20/ERC20.sol";
import "openzeppelin-contracts/contracts/access/Ownable.sol";

/**
 * @title MockUSDC
 * @dev Mock USDC token for testing purposes
 * @notice This is for testing only - DO NOT use in production
 */
contract MockUSDC is ERC20, Ownable {
    uint8 private _decimals;

    constructor() ERC20("Mock USD Coin", "MUSDC") Ownable(msg.sender) {
        _decimals = 6; // USDC has 6 decimals
        // Mint initial supply to deployer for testing
        _mint(msg.sender, 1000000 * 10**_decimals); // 1M USDC
    }

    function decimals() public view virtual override returns (uint8) {
        return _decimals;
    }

    /**
     * @dev Mint tokens to any address - for testing only
     */
    function mint(address to, uint256 amount) external onlyOwner {
        _mint(to, amount);
    }

    /**
     * @dev Faucet function - anyone can get 1000 USDC for testing
     */
    function faucet() external {
        require(balanceOf(msg.sender) < 10000 * 10**_decimals, "Already have enough tokens");
        _mint(msg.sender, 1000 * 10**_decimals); // 1000 USDC
    }
}

/**
 * @title MockUSDT
 * @dev Mock USDT token for testing purposes
 * @notice This is for testing only - DO NOT use in production
 */
contract MockUSDT is ERC20, Ownable {
    uint8 private _decimals;

    constructor() ERC20("Mock Tether USD", "MUSDT") Ownable(msg.sender) {
        _decimals = 6; // USDT has 6 decimals
        // Mint initial supply to deployer for testing
        _mint(msg.sender, 1000000 * 10**_decimals); // 1M USDT
    }

    function decimals() public view virtual override returns (uint8) {
        return _decimals;
    }

    /**
     * @dev Mint tokens to any address - for testing only
     */
    function mint(address to, uint256 amount) external onlyOwner {
        _mint(to, amount);
    }

    /**
     * @dev Faucet function - anyone can get 1000 USDT for testing
     */
    function faucet() external {
        require(balanceOf(msg.sender) < 10000 * 10**_decimals, "Already have enough tokens");
        _mint(msg.sender, 1000 * 10**_decimals); // 1000 USDT
    }
}

/**
 * @title MockDAI
 * @dev Mock DAI token for testing purposes
 * @notice This is for testing only - DO NOT use in production
 */
contract MockDAI is ERC20, Ownable {
    constructor() ERC20("Mock Dai Stablecoin", "MDAI") Ownable(msg.sender) {
        // Mint initial supply to deployer for testing
        _mint(msg.sender, 1000000 * 10**18); // 1M DAI (18 decimals)
    }

    /**
     * @dev Mint tokens to any address - for testing only
     */
    function mint(address to, uint256 amount) external onlyOwner {
        _mint(to, amount);
    }

    /**
     * @dev Faucet function - anyone can get 1000 DAI for testing
     */
    function faucet() external {
        require(balanceOf(msg.sender) < 10000 * 10**18, "Already have enough tokens");
        _mint(msg.sender, 1000 * 10**18); // 1000 DAI
    }
}
