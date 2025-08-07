// SPDX-License-Identifier: MIT
pragma solidity ^0.8.22;

import "forge-std/Script.sol";
import "../src/MockTokens.sol";

contract DeployTokensScript is Script {
    function run() external {
        uint256 privateKey = vm.envUint("PRIVATE_KEY");
        console.log("=== Deploying Mock Tokens ===");
        
        vm.startBroadcast(privateKey);

        // Deploy tokens with a 2-second delay between each
        MockUSDC mockUSDC = new MockUSDC();
        console.log("MockUSDC deployed at:", address(mockUSDC));
        
        vm.sleep(2000); // 2 second delay
        
        MockUSDT mockUSDT = new MockUSDT();
        console.log("MockUSDT deployed at:", address(mockUSDT));
        
        vm.sleep(2000); // 2 second delay
        
        MockDAI mockDAI = new MockDAI();
        console.log("MockDAI deployed at:", address(mockDAI));

        vm.stopBroadcast();

        console.log("=== Token Deployment Complete ===");
        console.log("MOCK_USDC_ADDRESS=", address(mockUSDC));
        console.log("MOCK_USDT_ADDRESS=", address(mockUSDT));
        console.log("MOCK_DAI_ADDRESS=", address(mockDAI));
    }
}
