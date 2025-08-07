// SPDX-License-Identifier: MIT
pragma solidity ^0.8.22;

import "forge-std/Script.sol";
import "forge-std/console.sol";
import "../src/UniversalPaymentRequest.sol";

contract SingleConfigScript is Script {
    // Deployed contract addresses
    address constant UNIVERSAL_PAYMENT_REQUEST = 0xa5fBcd968e655c701bE931869359929123e5dA17;
    address constant MOCK_USDC = 0x5cD7C0B49eE85f9d5214513bc5D7Ede293bC3aB7;

    function run() external {
        uint256 deployerPrivateKey = vm.envUint("PRIVATE_KEY");
        
        console.log("=== Adding Single Token to Test ===");
        console.log("Contract Address:", UNIVERSAL_PAYMENT_REQUEST);
        
        vm.startBroadcast(deployerPrivateKey);
        
        UniversalPaymentRequest paymentContract = UniversalPaymentRequest(payable(UNIVERSAL_PAYMENT_REQUEST));
        
        // Add just MockUSDC first
        paymentContract.setSupportedToken(MOCK_USDC, true);
        console.log("Added MockUSDC:", MOCK_USDC);
        
        vm.stopBroadcast();
        
        // Verify configuration
        console.log("MockUSDC supported:", paymentContract.supportedTokens(MOCK_USDC));
        console.log("Configuration complete!");
    }
}
