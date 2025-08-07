// SPDX-License-Identifier: MIT
pragma solidity ^0.8.22;

import "forge-std/Script.sol";
import "../src/MockTokens.sol";

contract TestFaucetScript is Script {
    // Deployed contract addresses
    address constant MOCK_USDC = 0x5cD7C0B49eE85f9d5214513bc5D7Ede293bC3aB7;
    address constant MOCK_USDT = 0xb7022086144015C9fbf872Fc2915456204CA3f9b;
    address constant MOCK_DAI = 0xaB0e30F0fB27Be073C01E4030250Ad59964302E0;

    function run() external {
        uint256 privateKey = vm.envUint("PRIVATE_KEY");
        address userAddress = vm.addr(privateKey);
        
        console.log("=== Testing Faucet Functions ===");
        console.log("User address:", userAddress);
        
        vm.startBroadcast(privateKey);

        // Test MockUSDC faucet
        MockUSDC mockUSDC = MockUSDC(MOCK_USDC);
        console.log("USDC balance before:", mockUSDC.balanceOf(userAddress));
        mockUSDC.faucet();
        console.log("USDC balance after:", mockUSDC.balanceOf(userAddress));

        // Small delay
        vm.sleep(1000);

        // Test MockUSDT faucet
        MockUSDT mockUSDT = MockUSDT(MOCK_USDT);
        console.log("USDT balance before:", mockUSDT.balanceOf(userAddress));
        mockUSDT.faucet();
        console.log("USDT balance after:", mockUSDT.balanceOf(userAddress));

        // Small delay
        vm.sleep(1000);

        // Test MockDAI faucet
        MockDAI mockDAI = MockDAI(MOCK_DAI);
        console.log("DAI balance before:", mockDAI.balanceOf(userAddress));
        mockDAI.faucet();
        console.log("DAI balance after:", mockDAI.balanceOf(userAddress));

        vm.stopBroadcast();

        console.log("=== Faucet Test Complete ===");
        console.log("Final balances:");
        console.log("USDC:", mockUSDC.balanceOf(userAddress));
        console.log("USDT:", mockUSDT.balanceOf(userAddress));
        console.log("DAI:", mockDAI.balanceOf(userAddress));
    }
}
