// SPDX-License-Identifier: MIT
pragma solidity ^0.8.22;

import "forge-std/Script.sol";
import "forge-std/console.sol";
import "../src/UniversalPaymentRequest.sol";
import "../src/MockTokens.sol";

contract DeployWithNonceFixScript is Script {
    function run() external {
        uint256 deployerPrivateKey = vm.envUint("PRIVATE_KEY");
        address deployer = vm.addr(deployerPrivateKey);
        
        console.log("=== Push Chain Deployment with Nonce Fix ===");
        console.log("Deployer:", deployer);
        console.log("Chain ID:", block.chainid);
        
        // Check current nonce and balance
        uint256 currentNonce = vm.getNonce(deployer);
        console.log("Current nonce:", currentNonce);
        console.log("Deployer balance:", deployer.balance);
        
        vm.startBroadcast(deployerPrivateKey);
        
        // Deploy contracts one by one with explicit nonce management
        console.log("\n--- Deploying Mock USDC ---");
        MockUSDC mockUSDC = new MockUSDC{salt: bytes32(uint256(1))}();
        console.log("MockUSDC deployed at:", address(mockUSDC));
        
        console.log("\n--- Deploying Mock USDT ---");
        MockUSDT mockUSDT = new MockUSDT{salt: bytes32(uint256(2))}();
        console.log("MockUSDT deployed at:", address(mockUSDT));
        
        console.log("\n--- Deploying Mock DAI ---");
        MockDAI mockDAI = new MockDAI{salt: bytes32(uint256(3))}();
        console.log("MockDAI deployed at:", address(mockDAI));
        
        console.log("\n--- Deploying Universal Payment Request ---");
        UniversalPaymentRequest paymentContract = new UniversalPaymentRequest{salt: bytes32(uint256(4))}();
        console.log("UniversalPaymentRequest deployed at:", address(paymentContract));
        
        vm.stopBroadcast();
        
        // Wait and then configure
        console.log("\n--- Configuring contracts (separate transaction) ---");
        
        vm.startBroadcast(deployerPrivateKey);
        
        // Add support for tokens
        paymentContract.setSupportedToken(address(mockUSDC), true);
        paymentContract.setSupportedToken(address(mockUSDT), true);
        paymentContract.setSupportedToken(address(mockDAI), true);
        
        // Setup supported chains
        bytes32 pushChainHash = keccak256(abi.encodePacked("push", "42101"));
        paymentContract.setSupportedChain(pushChainHash, "Push Chain Testnet", true);
        
        vm.stopBroadcast();
        
        console.log("\n=== DEPLOYMENT COMPLETE ===");
        console.log("UniversalPaymentRequest:", address(paymentContract));
        console.log("MockUSDC:", address(mockUSDC));
        console.log("MockUSDT:", address(mockUSDT));
        console.log("MockDAI:", address(mockDAI));
        
        console.log("\n--- Update your .env file ---");
        console.log("CONTRACT_ADDRESS=", address(paymentContract));
        console.log("USDC_ADDRESS=", address(mockUSDC));
        console.log("USDT_ADDRESS=", address(mockUSDT));
        console.log("DAI_ADDRESS=", address(mockDAI));
    }
}

contract SimpleDeployScript is Script {
    function run() external {
        uint256 deployerPrivateKey = vm.envUint("PRIVATE_KEY");
        
        console.log("=== Simple Push Chain Deployment ===");
        
        vm.startBroadcast(deployerPrivateKey);
        
        // Just deploy the main contract first
        UniversalPaymentRequest paymentContract = new UniversalPaymentRequest();
        console.log("UniversalPaymentRequest deployed at:", address(paymentContract));
        
        vm.stopBroadcast();
        
        console.log("CONTRACT_ADDRESS=", address(paymentContract));
    }
}
